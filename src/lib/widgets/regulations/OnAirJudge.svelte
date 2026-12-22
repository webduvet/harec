<script lang="ts">
	import { tick } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed } from '#lib/quiz/rng';
	import { ON_AIR_FIRST, ON_AIR_POOL, ON_AIR_RULES, type OnAirCard, type RuleId } from '#lib/content/data/regulations';

	const w = useWidget();
	const GOAL = 8;

	type Result = 'full' | 'half' | 'wrong';
	let cards = $state<OnAirCard[]>([...ON_AIR_FIRST]);
	let idx = $state(0);
	let verdict = $state<boolean | null>(null);
	let rule = $state<RuleId | null>(null);
	let results = $state<Result[]>([]);
	let fbEl = $state<HTMLDivElement>();
	let topEl = $state<HTMLDivElement>();

	const card = $derived(cards[idx]);
	const answered = $derived(results.length > idx);
	const over = $derived(results.length === cards.length);
	const full = $derived(results.filter((r) => r === 'full').length);
	const accepted = $derived<RuleId[]>([card.rule, ...(card.also ?? [])]);

	$effect(() => {
		if (over && full >= GOAL) w.complete();
	});

	function pickRule(id: RuleId) {
		if (answered || verdict === null) return;
		rule = id;
		const okVerdict = verdict === card.ok;
		const okRule = accepted.includes(id);
		results = [...results, okVerdict && okRule ? 'full' : okVerdict || okRule ? 'half' : 'wrong'];
		// on a phone the feedback sits under the board: bring it into view (does nothing if it is already visible)
		tick().then(() => fbEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
	}
	function next() {
		idx++;
		verdict = null;
		rule = null;
		// on a phone the next card is back above the board: scroll up to it
		tick().then(() => topEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
	}
	function newRound() {
		const rng = makeRng(randomSeed());
		const all = [...ON_AIR_FIRST, ...ON_AIR_POOL];
		let deal: OnAirCard[];
		do deal = rng.sample(all, 10);
		while (deal.filter((c) => c.ok).length < 3 || deal.filter((c) => !c.ok).length < 3);
		cards = deal;
		idx = 0;
		verdict = null;
		rule = null;
		results = [];
		tick().then(() => topEl?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
	}
	const ruleName = (id: RuleId) => ON_AIR_RULES.find((r) => r.id === id)!.short;
	const MARK: Record<Result, string> = { full: '✓', half: '½', wrong: '✗' };
</script>

<!-- three areas: the card and its steps, the rule board, the feedback. Side by side on wide screens; on a phone the
     board comes straight after step 2 and the feedback right under the tile you tapped. -->
<div class="oj">
	<div class="top" bind:this={topEl}>
		<div class="pips" aria-label="Results so far: {full} fully right">
			{#each cards as _, i (i)}
				<span class={['pip', results[i], i === idx && !over && 'now']}>{results[i] ? MARK[results[i]] : i + 1}</span>
			{/each}
		</div>
		<div class="card">
			<p class="eyebrow">Card {Math.min(idx + 1, cards.length)} of {cards.length}</p>
			<p class="title">{card.title}</p>
			<p class="text"><AbbrText text={card.text} /></p>
		</div>

		<p class="step small"><b>1.</b> Is it allowed?</p>
		<div class="row" style="--gap: 0.5rem" role="group" aria-label="Verdict">
			<button class={['btn', 'small', verdict === true && 'primary']} aria-pressed={verdict === true} disabled={answered} onclick={() => (verdict = true)}>✓ Allowed</button>
			<button class={['btn', 'small', verdict === false && 'primary']} aria-pressed={verdict === false} disabled={answered} onclick={() => (verdict = false)}>✗ Not allowed</button>
		</div>
		<p class="step small"><b>2.</b> Which rule decides it? <span class="muted">{verdict === null ? '(choose a verdict first)' : answered ? '' : 'Tap a rule on the board.'}</span></p>
	</div>

	<div class="board" role="group" aria-label="Rule board">
		<p class="eyebrow">The rule board</p>
		{#each ON_AIR_RULES as r (r.id)}
			{const deciding = $derived(answered && accepted.includes(r.id))}
			{const wrongPick = $derived(answered && rule === r.id && !accepted.includes(r.id))}
			<button
				class={['tile', deciding && 'deciding', wrongPick && 'wrong', rule === r.id && 'picked']}
				disabled={verdict === null || answered}
				onclick={() => pickRule(r.id)}
			>
				<span class="tt">{r.short}{#if deciding}<span class="tag">deciding rule</span>{/if}{#if wrongPick}<span class="tag bad-tag">your pick</span>{/if}</span>
				<span class="td"><AbbrText text={r.text} interactive={false} /></span>
			</button>
		{/each}
	</div>

	<div class="fb" aria-live="polite" bind:this={fbEl}>
		{#if answered}
			{const r = $derived(results[idx])}
			<p class={['small', r === 'full' ? 'good' : 'bad']}>
				<b
					>{r === 'full'
						? '✓ Fully right.'
						: r === 'half'
							? verdict === card.ok
								? '½ Half right: right verdict, wrong rule.'
								: '½ Half right: right rule, wrong verdict.'
							: '✗ Not this time.'}</b
				>
				{card.ok ? 'Allowed' : 'Not allowed'}, rule “{ruleName(card.rule)}”{card.also ? ` (“${ruleName(card.also[0])}” applies too)` : ''}. <AbbrText text={card.why} />
			</p>
			{#if !over}
				<button class="btn small primary" onclick={next}>Next card →</button>
			{/if}
		{/if}
		{#if over}
			<p class={['small', full >= GOAL ? 'good' : '']}>
				<b>Round over: {full} of {cards.length} fully right.</b>
				{full >= GOAL ? 'You know the on-air rules.' : `You need ${GOAL} for the challenge.`}
			</p>
			<button class="btn small" onclick={newRound}>New round</button>
		{/if}
	</div>
</div>
<p class="tiny muted score">Fully right this round: {full} · goal {GOAL} of {cards.length}</p>

<style>
	.oj {
		display: grid;
		grid-template-columns: 1fr 1fr;
		/* the second row soaks up the board's extra height, so the feedback sits right under the steps */
		grid-template-rows: auto 1fr;
		grid-template-areas:
			'top board'
			'fb board';
		column-gap: 1rem;
	}
	.top {
		grid-area: top;
	}
	.pips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin-bottom: 0.5rem;
	}
	.pip {
		width: 1.5rem;
		height: 1.5rem;
		display: grid;
		place-items: center;
		border-radius: 50%;
		font: 700 0.72rem var(--font-mono);
		background: var(--surface-2);
		color: var(--muted);
		border: 1px solid var(--line);
	}
	.pip.now {
		border: 2px solid var(--accent);
		color: var(--ink);
	}
	.pip.full {
		background: var(--ok-soft);
		color: var(--ok);
		border-color: var(--ok);
	}
	.pip.half {
		background: var(--accent-soft);
		color: var(--accent-ink);
		border-color: var(--accent);
	}
	.pip.wrong {
		background: var(--bad-soft);
		color: var(--bad);
		border-color: var(--bad);
	}
	.card {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.7rem 0.9rem;
		border-left: 4px solid var(--accent);
	}
	.eyebrow {
		margin: 0;
		font-size: 0.7rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.title {
		font-weight: 800;
		font-size: 1.1rem;
		margin: 0.1rem 0 0.25rem;
	}
	.text {
		margin: 0;
	}
	.step {
		margin: 0.7rem 0 0.35rem;
	}
	.fb {
		grid-area: fb;
		margin-top: 0.6rem;
		align-self: start;
		scroll-margin-bottom: 1rem;
	}
	.fb p {
		margin: 0 0 0.5rem;
	}
	.good {
		color: var(--ok);
	}
	.bad {
		color: var(--bad);
	}
	.board {
		grid-area: board;
		display: grid;
		gap: 0.35rem;
		align-content: start;
	}
	.tile {
		text-align: left;
		display: grid;
		gap: 0.1rem;
		padding: 0.45rem 0.65rem;
		border-radius: var(--radius-sm);
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		font: inherit;
		cursor: pointer;
	}
	.tile:disabled {
		cursor: default;
		opacity: 0.75;
	}
	.tile:not(:disabled):hover {
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.tile.deciding {
		opacity: 1;
		border: 2.5px solid var(--accent);
		background: var(--accent-soft);
	}
	.tile.wrong {
		opacity: 1;
		border: 2.5px dashed var(--bad);
	}
	.tt {
		font-weight: 700;
		font-size: 0.9rem;
		display: flex;
		gap: 0.4rem;
		align-items: center;
		flex-wrap: wrap;
	}
	.td {
		font-size: 0.8rem;
		color: var(--ink-2);
	}
	.tag {
		font-size: 0.65rem;
		font-weight: 800;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--accent-ink);
		border: 1px solid var(--accent);
		border-radius: 999px;
		padding: 0 0.4rem;
	}
	.bad-tag {
		color: var(--bad);
		border-color: var(--bad);
	}
	.score {
		margin: 0.6rem 0 0;
	}
	@media (max-width: 640px) {
		.oj {
			grid-template-columns: 1fr;
			grid-template-rows: auto;
			grid-template-areas: 'top' 'board' 'fb';
		}
	}
</style>
