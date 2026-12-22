<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import {
		BROKEN_REASONS,
		REASON_TEXT,
		RULES,
		SPLITTER_CARDS,
		checkSections,
		diagnose,
		isValid,
		randomBroken,
		randomValid,
		validSplits,
		type BrokenReason
	} from '#lib/content/data/callsigns';
	import { showCall } from '#lib/content/data/phonetic';

	const w = useWidget();
	const GOAL = 3;

	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));

	let deck = $state(0);
	let card = $state(SPLITTER_CARDS[0]);
	let cuts = $state<number[]>([]);
	let asking = $state(false);
	let fb = $state<{ ok: boolean; text: string } | null>(null);
	let solved = $state(false);
	let validDone = $state(0);
	let brokenDone = $state(0);

	const chars = $derived([...card.call]);
	// character boxes with a narrow gap button between each pair; columns shrink on small screens
	const cols = $derived(chars.map(() => 'minmax(1.5rem, 2.6rem)').join(' minmax(0.6rem, 1.1rem) '));
	const valid = $derived(isValid(card.call));
	const sections = $derived.by(() => {
		if (cuts.length < 2) return null;
		const [a, b] = cuts;
		return { prefix: card.call.slice(0, a + 1), digit: card.call.slice(a + 1, b + 1), suffix: card.call.slice(b + 1) };
	});
	const rules = $derived(sections ? checkSections(sections.prefix, sections.digit, sections.suffix) : null);
	const spans = $derived.by(() => {
		if (cuts.length < 2) return [];
		const [a, b] = cuts;
		return [
			{ id: 'prefix', from: 0, to: a, label: 'prefix' },
			{ id: 'digit', from: a + 1, to: b, label: 'digit' },
			{ id: 'suffix', from: b + 1, to: chars.length - 1, label: 'suffix' }
		].filter((s) => s.to >= s.from);
	});

	function toggle(k: number) {
		if (solved) return;
		fb = null;
		asking = false;
		if (cuts.includes(k)) cuts = cuts.filter((c) => c !== k);
		else cuts = [...(cuts.length >= 2 ? cuts.slice(1) : cuts), k].sort((x, y) => x - y);
	}

	function finish(text: string) {
		solved = true;
		fb = { ok: true, text };
		if (validDone >= GOAL && brokenDone >= GOAL) w.complete();
	}

	function checkSplit() {
		if (!rules) return;
		asking = false;
		const bad = rules.filter((r) => !r.ok);
		if (!bad.length) {
			validDone++;
			const s = sections!;
			finish(`✓ Valid: prefix ${showCall(s.prefix)}, digit ${s.digit}, suffix ${showCall(s.suffix)}. All three rules are met.`);
		} else if (valid) {
			fb = { ok: false, text: `Not this split: ${bad.map((r) => r.why).join(' ')} Move a divider. Tip: find the single digit first.` };
		} else {
			fb = { ok: false, text: `This split breaks a rule: ${bad[0].why} Try other splits. If none can work, the call sign is broken.` };
		}
	}

	function sayBroken() {
		fb = null;
		if (valid) {
			const s = validSplits(card.call).slice(-1)[0]; // S59AB: hint the 9 (prefix S5), not the 5
			fb = { ok: false, text: `Look again: there is a split that works. Hint: the digit is ${s.digit}.` };
			return;
		}
		asking = true;
	}

	function pickReason(r: BrokenReason) {
		const real = diagnose(card.call)!;
		if (r !== real) {
			// EI25KITE looks like it has no single digit: say which digit counts. Place 3 wins over place 2,
			// because in S59ABCDE the 5 belongs to the prefix (S5)
			const at = [2, 1].find((k) => /\d/.test(card.call[k] ?? ''));
			const hint =
				r === 'digit' && at !== undefined
					? `There is a digit in place ${at + 1}: the ${showCall(card.call[at])}. Everything after it, further digits included, is the suffix. Now check what is in front of it and behind it.`
					: 'Check in order: does it end in a letter? Is there a digit in place 2 or 3? What is in front of it and after it?';
			fb = { ok: false, text: `“${REASON_TEXT[r]}” isn’t the problem here. ${hint}` };
			return;
		}
		asking = false;
		brokenDone++;
		const extra = card.bonus
			? ' …and yet you might really hear it! Special event stations can be given call signs that break the normal rules.'
			: '';
		finish(`✓ Broken: ${REASON_TEXT[real].toLowerCase()}.${extra}`);
	}

	function next() {
		deck++;
		if (deck < SPLITTER_CARDS.length) card = SPLITTER_CARDS[deck];
		else {
			const r = random();
			card = { call: r.chance(0.5) ? randomValid(r) : randomBroken(r, r.pick(BROKEN_REASONS).id) };
		}
		cuts = [];
		fb = null;
		asking = false;
		solved = false;
	}
</script>

<div class="cs">
	<p class="small muted how">Tap the gaps to place two dividers, then decide. Card {deck + 1}{card.bonus ? ' (bonus)' : ''}.</p>
	<div class="callgrid" style="grid-template-columns: {cols}" role="group" aria-label="Call sign {chars.join(' ')} with dividers">
		{#each chars as ch, i (i)}
			<span class="ch mono" style="grid-column: {2 * i + 1}; grid-row: 1">{showCall(ch)}</span>
			{#if i < chars.length - 1}
				<button
					class={['gap', cuts.includes(i) && 'cut']}
					style="grid-column: {2 * i + 2}; grid-row: 1"
					aria-label="Divider after character {i + 1}"
					aria-pressed={cuts.includes(i)}
					disabled={solved}
					onclick={() => toggle(i)}><span class="bar" aria-hidden="true"></span></button
				>
			{/if}
		{/each}
		{#each spans as s (s.id)}
			<span class={['bracket', s.id]} style="grid-column: {2 * s.from + 1} / {2 * s.to + 2}; grid-row: 2" aria-hidden="true"></span>
			<span class={['blabel', s.id]} style="grid-column: {2 * s.from + 1} / {2 * s.to + 2}; grid-row: 3">{s.label}</span>
		{/each}
	</div>

	<ul class="rules" aria-live="polite">
		{#each RULES as rule, k (rule.id)}
			{const r = $derived(rules?.[k])}
			<li class={[r && (r.ok ? 'ok' : 'bad')]}>
				<span class="mark" aria-hidden="true">{r ? (r.ok ? '✓' : '✗') : '·'}</span>
				<span><b>{k + 1} {rule.name}:</b> {rule.text}. {#if r}<span class="why">{r.why}</span>{/if}</span>
			</li>
		{/each}
	</ul>

	{#if !solved}
		<div class="row" style="--gap: 0.4rem">
			<button class="btn small primary" onclick={checkSplit} disabled={cuts.length < 2}>Valid: check my split</button>
			<button class="btn small" onclick={sayBroken}>Broken: no split works</button>
		</div>
		{#if asking}
			<div class="reasons" role="group" aria-label="Why is it broken?">
				<p class="small"><b>Why is it broken?</b></p>
				{#each BROKEN_REASONS as b (b.id)}
					<button class="btn small" onclick={() => pickReason(b.id)}>{b.text}</button>
				{/each}
			</div>
		{/if}
	{/if}

	<div aria-live="polite">
		{#if fb}
			<p class={['small', 'fb', fb.ok ? 'ok' : 'bad']}>{fb.text}</p>
		{/if}
	</div>
	{#if solved}
		<button class="btn small primary" onclick={next}>Next card →</button>
	{/if}

	<p class="small counters" aria-live="polite">
		<span class={[validDone >= GOAL && 'done']}>{validDone >= GOAL ? '✓' : '○'} Valid ones split: {Math.min(validDone, GOAL)}/{GOAL}</span>
		<span class={[brokenDone >= GOAL && 'done']}>{brokenDone >= GOAL ? '✓' : '○'} Broken ones caught: {Math.min(brokenDone, GOAL)}/{GOAL}</span>
	</p>
</div>

<style>
	.how {
		margin: 0 0 0.4rem;
	}
	.callgrid {
		display: grid;
		justify-content: center;
		align-items: stretch;
		row-gap: 0.25rem;
		margin: 0.4rem 0 0.6rem;
	}
	.ch {
		display: grid;
		place-items: center;
		height: 3rem;
		font-size: 1.6rem;
		font-weight: 800;
		background: var(--surface-2);
		border: 1.5px solid var(--line-strong);
		border-radius: 7px;
	}
	.gap {
		position: relative;
		z-index: 1;
		background: none;
		border: none;
		padding: 0;
		cursor: pointer;
		display: grid;
		place-items: center;
	}
	/* a wider, invisible hit area that reaches a little under the neighbouring boxes (thumb-sized on phones) */
	.gap::before {
		content: '';
		position: absolute;
		inset: -0.25rem -0.55rem;
	}
	.gap .bar {
		width: 2px;
		height: 70%;
		border-left: 2px dotted var(--line-strong);
	}
	.gap:hover .bar,
	.gap:focus-visible .bar {
		border-left-color: var(--accent);
	}
	.gap.cut .bar {
		width: 5px;
		height: 100%;
		border-left: none;
		background: var(--ink);
		border-radius: 3px;
	}
	.gap:disabled {
		cursor: default;
	}
	.bracket {
		height: 0.55rem;
		margin: 0 0.15rem;
		border: 0 solid;
		border-bottom-width: 3px;
		border-left-width: 2px;
		border-right-width: 2px;
		border-radius: 0 0 4px 4px;
	}
	.bracket.prefix {
		border-color: var(--series);
	}
	.bracket.digit {
		border-color: var(--series-2);
		border-style: dashed;
	}
	.bracket.suffix {
		border-color: var(--series-3);
		border-style: dotted;
	}
	.blabel {
		text-align: center;
		font-size: 0.75rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	.blabel.prefix {
		color: var(--series);
	}
	.blabel.digit {
		color: var(--series-2);
	}
	.blabel.suffix {
		color: var(--series-3);
	}
	.rules {
		list-style: none;
		padding: 0;
		margin: 0 0 0.6rem;
		display: grid;
		gap: 0.2rem;
	}
	.rules li {
		display: flex;
		gap: 0.5rem;
		font-size: 0.9rem;
		padding: 0.25rem 0.5rem;
		border-radius: 6px;
	}
	.rules li.ok {
		background: var(--ok-soft);
	}
	.rules li.bad {
		background: var(--bad-soft);
	}
	.mark {
		font-weight: 800;
		width: 1rem;
		flex: none;
	}
	.rules li.ok .mark {
		color: var(--ok);
	}
	.rules li.bad .mark {
		color: var(--bad);
	}
	.why {
		color: var(--ink-2);
	}
	.reasons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
		margin-top: 0.5rem;
	}
	.reasons p {
		margin: 0 0.3rem 0 0;
	}
	.fb {
		margin: 0.6rem 0 0.4rem;
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
	}
	.fb.ok {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.counters {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.2rem;
		margin: 0.6rem 0 0;
	}
	.counters .done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.ch {
			font-size: 1.3rem;
			height: 2.6rem;
		}
	}
</style>
