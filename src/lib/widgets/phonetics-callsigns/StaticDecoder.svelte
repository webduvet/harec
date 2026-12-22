<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { CODE_LEGEND, DECODER_ROUNDS, PLAIN_LEGEND, clean, hearBoth, type DecoderRound, type Fragment } from '#lib/content/data/phonetic';
	import { PLACES, stationFrom } from '#lib/content/data/callsigns';

	const w = useWidget();
	const GOAL = 3;

	// the first three rounds are fixed (server and browser must agree); later ones are random
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));
	function randomRound(r: Rng): DecoderRound {
		let call = '';
		do call = stationFrom(r, r.pick(PLACES), { suffix: [2, 3] });
		while (call.includes('0'));
		return { call, share: r.pick([0.45, 0.55, 0.6]), start: r.next(), level: 'very heavy' };
	}

	let round = $state<DecoderRound>(DECODER_ROUNDS[0]);
	let played = $state(0);
	let copy = $state('');
	let result = $state<boolean[] | null>(null);
	/** Check was pressed with nothing readable in the box */
	let blank = $state(false);
	let decoded = $state(0);
	let looked = $state({ plain: false, code: false });
	let inspect = $state<{ lane: 'plain' | 'code'; i: number } | null>(null);

	const codeWord = (ch: string) => CODE_LEGEND.find((e) => e.ch === ch)!.word;
	const lost = (f: Fragment, word: string) => word.length - f.pre.length - f.post.length;
	const tokens = $derived(
		[...round.call].map((ch) => {
			const t = hearBoth(ch, round.share, round.start);
			const plainName = PLAIN_LEGEND.find((e) => e.ch === ch)!.word;
			return { ...t, lostPlain: lost(t.plain, plainName), lostCode: lost(t.code, codeWord(ch)) };
		})
	);
	const frag = $derived(inspect ? (inspect.lane === 'plain' ? tokens[inspect.i].plain : tokens[inspect.i].code) : null);
	const fitting = $derived(inspect ? (inspect.lane === 'plain' ? tokens[inspect.i].plainFits : tokens[inspect.i].codeFits) : []);
	const show = (f: Fragment) => `${f.pre}▒${f.post}`;

	const note = $derived.by(() => {
		if (!inspect || !frag) return 'Tap any word on the receiver to see which characters still fit what got through. Go by sound: say the bits you can hear out loud.';
		const n = fitting.length;
		const list = fitting.map((e) => (inspect!.lane === 'plain' ? `${e.ch} (${e.word})` : `${e.word} → ${e.ch}`)).join(', ');
		if (n > 1) return `“${show(frag)}” fits ${n} characters: ${list}. You would have to guess.`;
		if (inspect.lane === 'code') return `“${show(frag)}” fits just 1 code word: ${list}. No doubt at all.`;
		return `“${show(frag)}” fits just 1 name: ${list}. Digits are whole words in both lanes, so they survive. It’s the letter names that need help.`;
	});

	function tap(lane: 'plain' | 'code', i: number) {
		inspect = inspect && inspect.lane === lane && inspect.i === i ? null : { lane, i };
		if (inspect) looked[lane] = true;
		check();
	}

	// only the characters count: spaces, dashes and full stops are ignored
	const got = $derived(clean(copy).replace(/[^A-Z0-9]/g, ''));

	function submit() {
		blank = !got;
		if (!got) {
			result = null;
			return;
		}
		// one box per character, extra typed ones included, so a too-long copy shows what is wrong
		result = Array.from({ length: Math.max(round.call.length, got.length) }, (_, i) => got[i] === round.call[i]);
		if (result.every(Boolean)) decoded++;
		check();
	}
	const solved = $derived(!!result && result.every(Boolean));

	function next() {
		played++;
		round = played < DECODER_ROUNDS.length ? DECODER_ROUNDS[played] : randomRound(random());
		copy = '';
		result = null;
		blank = false;
		inspect = null;
	}

	function check() {
		if (looked.plain && looked.code && decoded >= GOAL) w.complete();
	}

	const fitSet = $derived(new Set(fitting.map((e) => e.ch)));
</script>

<div class="sd">
	<div class="rx" role="group" aria-label="Receiver: the same call sign heard two ways">
		<div class="rx-head">
			<span class="live"><span class="dot" aria-hidden="true"></span> Receiving call sign {played + 1}</span>
			<span>Static: {round.level}</span>
		</div>
		<div class="lane">
			<span class="lane-name">A · Plain letter names</span>
			<div class="toks">
				{#each tokens as t, i (i)}
					<button
						class={['tok', inspect?.lane === 'plain' && inspect.i === i && 'on']}
						onclick={() => tap('plain', i)}
						aria-label="Plain word {i + 1}: {t.plain.pre} static {t.plain.post}"
						aria-pressed={inspect?.lane === 'plain' && inspect.i === i}
						>{t.plain.pre}<span class="burst" style="--n: {Math.max(1, t.lostPlain)}" aria-hidden="true"></span>{t.plain.post}</button
					>
				{/each}
			</div>
		</div>
		<div class="lane">
			<span class="lane-name">B · Code words</span>
			<div class="toks">
				{#each tokens as t, i (i)}
					<button
						class={['tok', inspect?.lane === 'code' && inspect.i === i && 'on']}
						onclick={() => tap('code', i)}
						aria-label="Code word {i + 1}: {t.code.pre} static {t.code.post}"
						aria-pressed={inspect?.lane === 'code' && inspect.i === i}
						>{t.code.pre}<span class="burst" style="--n: {Math.max(1, t.lostCode)}" aria-hidden="true"></span>{t.code.post}</button
					>
				{/each}
			</div>
		</div>
	</div>
	<p class={['small', 'note', inspect && (fitting.length === 1 ? 'one' : 'many')]} aria-live="polite">
		{#if inspect}<b class="count">{fitting.length === 1 ? '1 fit' : `${fitting.length} fit`}</b>{/if}
		{note}
	</p>

	<div class="legends">
		<div class={['legend', inspect?.lane === 'plain' && 'active']}>
			<p class="eyebrow">Lane A: plain names</p>
			<div class="chips">
				{#each PLAIN_LEGEND as e (e.ch)}
					<span class={['chip-l', inspect?.lane === 'plain' && (fitSet.has(e.ch) ? 'fit' : 'dim')]}><b>{e.ch}</b> {e.word}</span>
				{/each}
			</div>
		</div>
		<div class={['legend', inspect?.lane === 'code' && 'active']}>
			<p class="eyebrow">Lane B: code words</p>
			<div class="chips">
				{#each CODE_LEGEND as e (e.ch)}
					<span class={['chip-l', inspect?.lane === 'code' && (fitSet.has(e.ch) ? 'fit' : 'dim')]}><b>{e.ch}</b> {e.word}</span>
				{/each}
			</div>
		</div>
	</div>

	<div class="copy">
		<label class="small" for="sd-copy"><b>Your copy:</b> what was the call sign?</label>
		<div class="row" style="--gap: 0.5rem">
			<input
				id="sd-copy"
				class="mono"
				bind:value={copy}
				maxlength="24"
				autocomplete="off"
				spellcheck="false"
				placeholder="e.g. AB1CD"
				disabled={solved}
				onkeydown={(e) => e.key === 'Enter' && submit()}
				oninput={() => {
					result = null;
					blank = false;
				}}
			/>
			{#if !solved}
				<button class="btn small primary" onclick={submit} disabled={!copy.trim()}>Check</button>
			{:else}
				<button class="btn small primary" onclick={next}>Next call sign →</button>
			{/if}
		</div>
		{#if blank}
			<p class="small bad" aria-live="polite">Nothing to check yet: type the letters and digits you copied.</p>
		{:else if result}
			<div class="boxes" aria-label="Your copy, character by character">
				{#each result as ok, i (i)}
					<span class={['box', 'mono', ok ? 'ok' : 'bad']}>
						{got[i] ?? '·'}<span class="mark" aria-hidden="true">{ok ? '✓' : '✗'}</span>
					</span>
				{/each}
			</div>
			<p class={['small', solved ? 'good' : 'bad']} aria-live="polite">
				{#if solved}✓ Copied: {round.call}, spelled {[...round.call].map(codeWord).join(' ')}.
				{:else}Not quite: the ✗ boxes are wrong{got.length !== round.call.length ? ` (the call sign has ${round.call.length} characters, you typed ${got.length})` : ''}. Lane B is the reliable one.{/if}
			</p>
		{/if}
	</div>

	<ul class="missions">
		<li class={[looked.plain && 'done']}><span aria-hidden="true">{looked.plain ? '✓' : '○'}</span> Tap a word in lane A: how many characters could it be?</li>
		<li class={[looked.code && 'done']}><span aria-hidden="true">{looked.code ? '✓' : '○'}</span> Tap a word in lane B: how many could it be?</li>
		<li class={[decoded >= GOAL && 'done']}>
			<span aria-hidden="true">{decoded >= GOAL ? '✓' : '○'}</span> Copy {GOAL} call signs correctly ({Math.min(decoded, GOAL)}/{GOAL})
		</li>
	</ul>
</div>

<style>
	.rx {
		background: radial-gradient(120% 140% at 0% 0%, var(--night-2), var(--night));
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.7rem 0.85rem 0.85rem;
	}
	.rx-head {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		flex-wrap: wrap;
		font-size: 0.75rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: #aab3c4;
		margin-bottom: 0.4rem;
	}
	.live {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}
	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--glow);
		box-shadow: 0 0 6px var(--glow);
	}
	.lane {
		display: grid;
		grid-template-columns: 9.5rem 1fr;
		gap: 0.6rem;
		align-items: center;
		padding: 0.35rem 0;
		border-top: 1px solid #ffffff1a;
	}
	.lane-name {
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--glow);
	}
	.toks {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.tok {
		font: 600 1rem var(--font-mono);
		color: var(--night-ink);
		background: #ffffff10;
		border: 1px solid #ffffff2e;
		border-radius: 6px;
		padding: 0.2rem 0.45rem;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
	}
	.tok:hover,
	.tok:focus-visible {
		background: #ffffff22;
	}
	.tok.on {
		border-color: var(--glow);
		box-shadow: 0 0 0 2px var(--glow);
	}
	.burst {
		display: inline-block;
		width: calc(var(--n) * 0.6em);
		min-width: 0.7em;
		height: 1.05em;
		margin: 0 1px;
		border-radius: 2px;
		background: repeating-linear-gradient(135deg, #9aa3b5 0 2px, #3a4459 2px 4px);
		opacity: 0.9;
	}
	.note {
		margin: 0.6rem 0;
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}
	.note.many {
		background: var(--bad-soft);
	}
	.note.one {
		background: var(--ok-soft);
	}
	.count {
		display: inline-block;
		margin-right: 0.35rem;
		padding: 0 0.45rem;
		border-radius: 999px;
		background: var(--surface);
		border: 1px solid var(--line-strong);
		font-size: 0.8rem;
	}
	.legends {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}
	.legend {
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		padding: 0.45rem 0.55rem;
	}
	.legend.active {
		border-color: var(--accent);
	}
	.legend .eyebrow {
		margin: 0 0 0.3rem;
	}
	.chips {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(6.2rem, 1fr));
		gap: 0.2rem 0.35rem;
	}
	.chip-l {
		font-size: 0.78rem;
		padding: 0.05rem 0.3rem;
		border-radius: 4px;
		white-space: nowrap;
		color: var(--ink-2);
		transition: opacity 0.15s;
	}
	.chip-l b {
		display: inline-block;
		width: 0.9rem;
		color: var(--ink);
		font-family: var(--font-mono);
	}
	.chip-l.fit {
		background: var(--accent-soft);
		color: var(--ink);
		font-weight: 700;
	}
	.chip-l.dim {
		opacity: 0.35;
	}
	.copy {
		margin-top: 0.85rem;
	}
	.copy label {
		display: block;
		margin-bottom: 0.25rem;
	}
	.copy input {
		width: 11rem;
		text-transform: uppercase;
		font-size: 1.05rem;
		letter-spacing: 0.08em;
	}
	.copy input::placeholder {
		text-transform: none;
		letter-spacing: 0;
	}
	.boxes {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0.5rem 0 0.2rem;
	}
	.box {
		position: relative;
		width: 2.1rem;
		height: 2.3rem;
		display: grid;
		place-items: center;
		font-size: 1.1rem;
		font-weight: 700;
		border-radius: 6px;
		border: 2px solid;
	}
	.box.ok {
		border-color: var(--ok);
		background: var(--ok-soft);
	}
	.box.bad {
		border-color: var(--bad);
		background: var(--bad-soft);
	}
	.mark {
		position: absolute;
		top: -0.55rem;
		right: -0.4rem;
		font-size: 0.75rem;
		background: var(--surface);
		border-radius: 50%;
		width: 1rem;
		height: 1rem;
		display: grid;
		place-items: center;
	}
	.box.ok .mark {
		color: var(--ok);
	}
	.box.bad .mark {
		color: var(--bad);
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.75rem 0 0.25rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.lane {
			grid-template-columns: 1fr;
			gap: 0.3rem;
		}
		.legends {
			grid-template-columns: 1fr;
		}
	}
</style>
