<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { DIGIT_BY_CH, IMPOSTORS, SPELLER_CALLS, impostorNote, sayWords, showCall, spellWords, stressHtml } from '#lib/content/data/phonetic';
	import { PLACES, stationFrom } from '#lib/content/data/callsigns';

	const w = useWidget();
	const GOAL = 3;

	type Tile = { id: number; word: string; fake: boolean };

	// fixed first calls and palettes (server and browser must agree); random after that
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));

	function deal(call: string, r: Rng): Tile[] {
		const words = spellWords(call);
		const letterChars = [...new Set([...call].filter((c) => /[A-Z]/.test(c)))];
		const digit = [...call].find((c) => /\d/.test(c))!;
		const fakes = [
			...r.sample(letterChars, 2).map((c) => r.pick(IMPOSTORS[c]).word),
			DIGIT_BY_CH.get(digit)!.figure
		];
		return r.shuffle([...words.map((word) => ({ word, fake: false })), ...fakes.map((word) => ({ word, fake: true }))]).map((t, id) => ({ ...t, id }));
	}

	let idx = $state(0);
	let call = $state(SPELLER_CALLS[0]);
	let tiles = $state<Tile[]>(deal(SPELLER_CALLS[0], makeRng(31)));
	let slots = $state<number[]>([]);
	let checked = $state<boolean[] | null>(null);
	let missed = $state(false);
	let solved = $state(0);
	let firstTry = $state(0);

	const want = $derived(spellWords(call));
	const done = $derived(!!checked && checked.every(Boolean) && checked.length === want.length);
	const tileById = (id: number) => tiles.find((t) => t.id === id)!;
	const usedFakes = $derived(checked ? slots.map(tileById).filter((t) => t.fake) : []);

	function place(t: Tile) {
		if (done || slots.length >= want.length || slots.includes(t.id)) return;
		slots = [...slots, t.id];
		checked = null;
	}
	function undo() {
		slots = slots.slice(0, -1);
		checked = null;
	}
	function clear() {
		slots = [];
		checked = null;
	}
	function check() {
		checked = want.map((word, i) => slots[i] !== undefined && tileById(slots[i]).word === word);
		if (checked.every(Boolean)) {
			solved++;
			if (!missed) firstTry++;
			if (solved >= GOAL) w.complete();
		} else missed = true;
	}
	function next() {
		idx++;
		if (idx < SPELLER_CALLS.length) {
			call = SPELLER_CALLS[idx];
			tiles = deal(call, makeRng(31 + idx));
		} else {
			const r = random();
			let c = '';
			do c = stationFrom(r, r.pick(PLACES), { suffix: [2, 3] });
			while (new Set(c).size !== c.length);
			call = c;
			tiles = deal(call, r);
		}
		slots = [];
		checked = null;
		missed = false;
	}
</script>

<div class="cs">
	<div class="head">
		<span class="eyebrow">Spell this call sign</span>
		<span class="call mono" aria-label="Call sign {[...call].join(' ')}">{showCall(call)}</span>
	</div>

	<div class="slots" style="--n: {want.length}" aria-label="Your spelling, one word per character">
		{#each want as _, i (i)}
			{const t = $derived(slots[i] !== undefined ? tileById(slots[i]) : null)}
			<div class={['slot', checked && (checked[i] ? 'ok' : 'bad'), !checked && slots.length === i && 'next']}>
				<span class="s-ch mono">{showCall(call[i])}</span>
				<span class="s-word">{t ? t.word : '…'}</span>
				{#if checked}<span class="s-mark" aria-hidden="true">{checked[i] ? '✓' : '✗'}</span>{/if}
			</div>
		{/each}
	</div>

	{#if !done}
		<div class="palette" role="group" aria-label="Word tiles: tap them in order">
			{#each tiles as t (t.id)}
				<button class="btn small word" disabled={slots.includes(t.id) || slots.length >= want.length} onclick={() => place(t)}>{t.word}</button>
			{/each}
		</div>
		<div class="row" style="--gap: 0.4rem">
			<button class="btn small primary" onclick={check} disabled={slots.length < want.length}>Check</button>
			<button class="btn small ghost" onclick={undo} disabled={!slots.length}>↶ Undo</button>
			<button class="btn small ghost" onclick={clear} disabled={!slots.length}>Clear</button>
			<span class="tiny muted">{slots.length}/{want.length} words placed. Careful: {tiles.length - want.length} tiles are impostors.</span>
		</div>
	{/if}

	<div aria-live="polite">
		{#if checked && !done}
			<p class="small fb bad">
				✗ The red slots are wrong. {#each usedFakes as f (f.id)}<AbbrText text={impostorNote(f.word)} />{" "}{/each}Undo or clear, then try again.
			</p>
		{:else if done}
			<div class="fb ok">
				<p class="small"><b>✓ Spelled right!</b> Now say it, leaning on the <b>bold</b> syllables:</p>
				<p class="say">{@html sayWords(call).map(stressHtml).join(' · ')}</p>
				<button class="btn small primary" onclick={next}>Next call sign →</button>
			</div>
		{/if}
	</div>
	<p class="tiny muted">Spelled correctly: {Math.min(solved, GOAL)}/{GOAL}{solved ? ` · right first time: ${firstTry} of ${solved}` : ''}</p>
</div>

<style>
	.head {
		display: flex;
		align-items: baseline;
		gap: 0.8rem;
		flex-wrap: wrap;
	}
	.head .eyebrow {
		margin: 0;
	}
	.call {
		font-size: 2rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		color: var(--accent-ink);
	}
	.slots {
		display: grid;
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
		gap: 0.35rem;
		margin: 0.6rem 0 0.75rem;
	}
	.slot {
		position: relative;
		display: grid;
		justify-items: center;
		padding: 0.3rem 0.2rem;
		border-radius: 7px;
		border: 1.5px dashed var(--line-strong);
		background: var(--surface-2);
		min-height: 3.4rem;
	}
	.slot.next {
		border-color: var(--accent);
		border-style: solid;
	}
	.slot.ok {
		border: 2px solid var(--ok);
		background: var(--ok-soft);
	}
	.slot.bad {
		border: 2px solid var(--bad);
		background: var(--bad-soft);
	}
	.s-ch {
		font-weight: 800;
		font-size: 1.1rem;
	}
	.s-word {
		font-size: 0.8rem;
		font-weight: 600;
		text-align: center;
		overflow-wrap: anywhere;
	}
	.s-mark {
		position: absolute;
		top: 0.15rem;
		right: 0.3rem;
		font-size: 0.75rem;
		font-weight: 800;
	}
	.slot.ok .s-mark {
		color: var(--ok);
	}
	.slot.bad .s-mark {
		color: var(--bad);
	}
	.palette {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-bottom: 0.6rem;
	}
	.word:disabled {
		opacity: 0.3;
	}
	.fb {
		margin: 0.6rem 0 0.3rem;
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
	}
	.fb p {
		margin: 0 0 0.35rem;
	}
	.fb.ok {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.say {
		font-family: var(--font-mono);
		font-size: 1rem;
	}
	@media (max-width: 640px) {
		.slots {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
