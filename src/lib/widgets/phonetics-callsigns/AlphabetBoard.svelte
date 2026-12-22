<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, hashString } from '#lib/quiz/rng';
	import { IMPOSTORS, LETTERS, LETTER_BY_CH, findImpostor, impostorNote, isCodeWord, letterOfCodeWord, normWord } from '#lib/content/data/phonetic';

	const w = useWidget();

	// fixed order (server and browser must agree)
	let queue = $state<string[]>(makeRng(26).shuffle(LETTERS.map((l) => l.ch)));
	let lit = $state<Record<string, 'chose' | 'typed'>>({});
	let misses = $state<Record<string, number>>({});
	let mode = $state<'choose' | 'type'>('choose');
	let typed = $state('');
	let feedback = $state<{ ok: boolean; html: string } | null>(null);

	const current = $derived(queue[0]);
	const letter = $derived(current ? LETTER_BY_CH.get(current)! : null);
	const options = $derived(
		letter ? makeRng(hashString(letter.ch) + 31 * (misses[letter.ch] ?? 0)).shuffle([letter.word, ...IMPOSTORS[letter.ch].slice(0, 3).map((i) => i.word)]) : []
	);
	const count = $derived(Object.keys(lit).length);
	const stars = $derived(Object.values(lit).filter((v) => v === 'typed').length);

	// after each answer the next letter's buttons appear under the pointer: ignore clicks for a moment so a
	// double-click can't answer the next letter too
	let lockedUntil = 0;
	const lock = () => (lockedUntil = performance.now() + 350);

	function right(how: 'chose' | 'typed', note = '') {
		const l = letter!;
		lock();
		lit[l.ch] = how;
		feedback = { ok: true, html: `✓ ${l.ch} is <b>${l.word}</b>, said ${l.say}${l.alt ? ` or ${l.alt}` : ''}.${note}` };
		queue = queue.slice(1);
		typed = '';
		if (Object.keys(lit).length === LETTERS.length) w.complete();
	}
	/** Why a word is wrong for this letter: another letter's code word, a known impostor, or simply not a code word. */
	function whyWrong(said: string, l: (typeof LETTERS)[number]): string {
		const other = letterOfCodeWord(said);
		if (other) return `“${other.word}” is ${other.ch}. ${l.ch} is <b>${l.word}</b>.`;
		const imp = findImpostor(said);
		if (imp) return `${l.ch} is <b>${l.word}</b>. ${impostorNote(imp.word)}`;
		// typed text goes into {@html}: escape it
		const safe = said.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
		return `${l.ch} is <b>${l.word}</b>. “${safe}” is not one of the 26 code words.`;
	}
	function wrong(said: string) {
		const l = letter!;
		lock();
		misses[l.ch] = (misses[l.ch] ?? 0) + 1;
		feedback = { ok: false, html: `✗ ${whyWrong(said, l)} ${l.ch} will come round again.` };
		const rest = queue.slice(1);
		rest.splice(Math.min(3, rest.length), 0, l.ch);
		queue = rest;
		typed = '';
	}
	function choose(word: string) {
		if (!letter || performance.now() < lockedUntil) return;
		if (word === letter.word) right('chose');
		else wrong(word);
	}
	function submitTyped() {
		if (!letter) return;
		const t = normWord(typed);
		if (!t) {
			feedback = { ok: false, html: 'Nothing to check yet: type the code word in letters.' };
			return;
		}
		const ok = isCodeWord(letter.ch, t);
		if (ok === 'exact') right('typed', ' ★ Typed from memory!');
		else if (ok === 'variant') right('typed', ` ★ Typed from memory. (The official spelling is ${letter.word}.)`);
		else wrong(t[0].toUpperCase() + t.slice(1));
	}
</script>

<div class="ab">
	<div class="top">
		<div class="card-now" aria-live="polite">
			{#if letter}
				<span class="eyebrow">Code word for</span>
				<span class="big mono">{letter.ch}</span>
			{:else}
				<span class="big done-all" aria-label="All done">✓</span>
				<span class="small">All 26 lit!</span>
			{/if}
		</div>
		<div class="answer">
			<div class="seg" role="group" aria-label="Answer mode">
				<button class={['btn', 'small', mode === 'choose' ? 'primary' : 'ghost']} aria-pressed={mode === 'choose'} onclick={() => (mode = 'choose')}
					>Choose</button
				>
				<button class={['btn', 'small', mode === 'type' ? 'primary' : 'ghost']} aria-pressed={mode === 'type'} onclick={() => (mode = 'type')}
					>Type it ★</button
				>
			</div>
			{#if letter}
				{#if mode === 'choose'}
					<div class="opts" role="group" aria-label="Pick the code word for {letter.ch}">
						{#each options as o (o)}
							<button class="btn opt" onclick={() => choose(o)}>{o}</button>
						{/each}
					</div>
				{:else}
					<div class="row" style="--gap: 0.4rem">
						<input
							bind:value={typed}
							aria-label="Type the code word for {letter.ch}"
							placeholder="Code word for {letter.ch}"
							autocomplete="off"
							spellcheck="false"
							onkeydown={(e) => e.key === 'Enter' && submitTyped()}
						/>
						<button class="btn small primary" onclick={submitTyped} disabled={!typed.trim()}>Check</button>
					</div>
					<p class="tiny muted">Typed from memory earns a ★.</p>
				{/if}
			{/if}
		</div>
	</div>

	{#if feedback}
		<p class={['small', 'fb', feedback.ok ? 'ok' : 'bad']} aria-live="polite">{@html feedback.html}</p>
	{/if}

	<p class="small progress" aria-live="polite"><b>{count}/26 lit</b> · {stars} ★ typed from memory</p>
	<div class="board" role="list" aria-label="The alphabet board">
		{#each LETTERS as l (l.ch)}
			<div class={['tile', lit[l.ch] && 'lit', current === l.ch && 'now']} role="listitem" aria-label={lit[l.ch] ? `${l.ch}: ${l.word}` : `${l.ch}: not lit yet`}>
				<span class="t-ch mono">{l.ch}{#if lit[l.ch] === 'typed'}<span class="star" aria-hidden="true">★</span>{/if}</span>
				{#if lit[l.ch]}
					<span class="t-word">{l.word}</span>
					<span class="t-say">{l.say}</span>
				{:else}
					<span class="t-word muted">?</span>
				{/if}
			</div>
		{/each}
	</div>
</div>

<style>
	.top {
		display: grid;
		grid-template-columns: 8rem 1fr;
		gap: 1rem;
		align-items: center;
	}
	.card-now {
		display: grid;
		justify-items: center;
		gap: 0.1rem;
		padding: 0.6rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		border: 2px solid var(--accent);
	}
	.card-now .eyebrow {
		margin: 0;
	}
	.big {
		font-size: 3rem;
		font-weight: 800;
		line-height: 1;
		color: var(--accent-ink);
	}
	.done-all {
		color: var(--ok);
	}
	.seg {
		display: flex;
		gap: 0.3rem;
		margin-bottom: 0.5rem;
	}
	.opts {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.4rem;
	}
	.opt {
		justify-content: center;
		font-weight: 600;
	}
	.fb {
		margin: 0.6rem 0 0;
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
	}
	.fb.ok {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.progress {
		margin: 0.6rem 0 0.4rem;
	}
	.board {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(5.4rem, 1fr));
		gap: 0.35rem;
	}
	.tile {
		display: grid;
		gap: 0;
		padding: 0.3rem 0.4rem;
		border-radius: 7px;
		background: var(--surface-2);
		border: 1.5px solid var(--line);
		min-height: 3.6rem;
	}
	.tile.lit {
		background: var(--ok-soft);
		border-color: var(--ok);
	}
	.tile.now {
		border-color: var(--accent);
		box-shadow: 0 0 0 2px var(--accent-soft);
	}
	.t-ch {
		font-weight: 800;
		font-size: 1rem;
		display: flex;
		justify-content: space-between;
	}
	.star {
		color: var(--accent);
		font-size: 0.85rem;
	}
	.t-word {
		font-size: 0.82rem;
		font-weight: 600;
		line-height: 1.2;
	}
	.t-say {
		font-size: 0.68rem;
		color: var(--ink-2);
		font-family: var(--font-mono);
	}
	@media (max-width: 640px) {
		.top {
			grid-template-columns: 1fr;
		}
		.opts {
			grid-template-columns: 1fr 1fr;
		}
	}
</style>
