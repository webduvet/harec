<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed } from '#lib/quiz/rng';
	import { CASES, CAUSES, CAUSE_ORDER, TOOLS, TOOL_ORDER, OPENING, toolInText, type Cause, type Tool } from '#lib/content/data/emc-cases';

	const w = useWidget();
	const GOAL = 4;
	const HINT: Record<Cause, string> = {
		breakthrough: 'Look at the clues again. Is there any sign that your signal is dirty? If it is clean and the device still reacts, the device simply can’t cope.',
		spurious: 'Look at the clues again. Something from you really is on a frequency where it shouldn’t be: a good receiver tuned there would hear it.',
		'common-mode': 'Look at where the trouble is: in your own shack, on the things wired to your station. How is the RF getting there?',
		'not-me': 'Look at the clues again. Does it depend on you transmitting at all?'
	};
	const WHERE: Record<Cause, string> = {
		breakthrough: 'Your signal is clean, so the cure is to make the victim tougher or the field there weaker.',
		spurious: 'The junk comes from your transmitter, so the cure has to be at your transmitter.',
		'common-mode': 'The cure is to stop the current on the outside of your feeder.',
		'not-me': 'The noise isn’t yours, so nothing you change at your station will cure it.'
	};

	let caseId = $state(OPENING[0]);
	let clues = $state(0);
	let cause = $state<Cause | null>(null);
	let causeOk = $state(false);
	let tried = $state<Tool[]>([]);
	let partly = $state<Tool[]>([]);
	let fixed = $state<Tool | null>(null);
	let solved = $state<string[]>([]);
	/** counts every case opened, so a repeated case still gets a new number */
	let caseNo = $state(1);
	let note = $state<{ ok: boolean; part?: boolean; text: string } | null>(null);

	const c = $derived(CASES.find((x) => x.id === caseId)!);

	function pickCause(k: Cause) {
		cause = k;
		if (k === c.cause) {
			causeOk = true;
			note = { ok: true, text: `Yes: ${CAUSES[k].short.toLowerCase()}. ${WHERE[k]} Now pick a fix.` };
		} else note = { ok: false, text: `Not quite. ${HINT[c.cause]}${clues < 3 ? ' Investigating more might help.' : ''}` };
	}
	function pickTool(t: Tool) {
		if (fixed) return;
		if (c.good.includes(t)) {
			fixed = t;
			note = null;
			if (!solved.includes(c.id)) solved = [...solved, c.id];
		} else if (c.partly[t]) {
			if (!partly.includes(t)) partly = [...partly, t];
			note = { ok: false, part: true, text: `Helps a little, but it isn’t the cure. ${c.partly[t]}` };
		} else {
			if (!tried.includes(t)) tried = [...tried, t];
			note = { ok: false, text: c.why[t] ?? 'That won’t cure this one.' };
		}
	}
	function load(id: string) {
		caseNo++;
		caseId = id;
		clues = 0;
		cause = null;
		causeOk = false;
		tried = [];
		partly = [];
		fixed = null;
		note = null;
	}
	function next() {
		const left = OPENING.filter((id) => !solved.includes(id));
		if (left.length) return load(left[0]);
		const rng = makeRng(randomSeed());
		// cases you haven’t solved yet come first
		const fresh = CASES.filter((x) => !solved.includes(x.id));
		load(rng.pick(fresh.length ? fresh : CASES.filter((x) => x.id !== caseId)).id);
	}
	$effect(() => {
		if (solved.length >= GOAL) w.complete();
	});
</script>

<div class="det">
	<div class="head">
		<span class="small muted">Case {caseNo}</span>
		<div class="dots" aria-label="Solved {solved.length} of {GOAL}" role="img">
			{#each Array.from({ length: GOAL }, (_, i) => i) as i (i)}
				<span class={['dot', i < solved.length && 'on']}></span>
			{/each}
			<span class="small">Solved <b>{solved.length}</b>{solved.length < GOAL ? ` of ${GOAL}` : ''}</span>
		</div>
	</div>

	<article class="card">
		<h4><AbbrText text={c.title} /></h4>
		<p class="story"><AbbrText text={c.story} /></p>
		<ul class="clues" aria-live="polite">
			{#each c.clues.slice(0, clues) as cl, i (i)}
				<li class="small"><span class="tag">Clue {i + 1}</span> <AbbrText text={cl} /></li>
			{/each}
		</ul>
		{#if clues < 3 && !fixed}
			<button class="btn small" onclick={() => clues++}>Investigate ({3 - clues} {3 - clues === 1 ? 'clue' : 'clues'} left)</button>
		{/if}
	</article>

	<div class="step">
		<p class="small"><b>1. What is the root of the problem?</b></p>
		<div class="choices">
			{#each CAUSE_ORDER as k (k)}
				<button
					class={['btn', 'small', 'choice', causeOk && k === c.cause && 'ok', cause === k && !causeOk && 'wrong']}
					aria-pressed={cause === k}
					disabled={causeOk && k !== c.cause}
					onclick={() => pickCause(k)}><span><AbbrText text={CAUSES[k].long} interactive={false} /></span></button
				>
			{/each}
		</div>
	</div>

	{#if causeOk}
		<div class="step">
			<p class="small"><b>2. Pick a fix that cures it</b></p>
			<div class="tools">
				{#each TOOL_ORDER as t (t)}
					<button
						class={['chip', 'tool', fixed === t && 'good', tried.includes(t) && 'tried', partly.includes(t) && 'partly']}
						aria-pressed={fixed === t}
						disabled={!!fixed && fixed !== t}
						onclick={() => pickTool(t)}><span><AbbrText text={TOOLS[t]} interactive={false} /></span></button
					>
				{/each}
			</div>
		</div>
	{/if}

	{#if note}
		<p class={['small', 'note', note.ok ? 'good' : note.part ? 'part' : 'bad']} aria-live="polite"><AbbrText text={note.text} /></p>
	{/if}

	{#if fixed}
		<div class="verdict" aria-live="polite">
			<p class="small"><b>Case closed.</b> <AbbrText text={c.verdict} /></p>
			{#if c.good.length > 1}
				<p class="tiny muted">Also works: <AbbrText text={c.good.filter((t) => t !== fixed).map(toolInText).join('; ')} />.</p>
			{/if}
			<button class="btn small primary" onclick={next}>{solved.length >= OPENING.length ? 'New case' : 'Next case'}</button>
		</div>
	{/if}
</div>

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
	}
	.dots {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.dot {
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 50%;
		border: 2px solid var(--line-strong);
	}
	.dot.on {
		background: var(--ok);
		border-color: var(--ok);
	}
	.dots .small {
		margin-left: 0.3rem;
	}
	.card {
		margin: 0.5rem 0 0.75rem;
		padding: 0.75rem 0.9rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		border-left: 4px solid var(--series-2);
	}
	.card h4 {
		margin: 0 0 0.3rem;
	}
	.story {
		margin: 0 0 0.5rem;
	}
	.clues {
		list-style: none;
		padding: 0;
		margin: 0 0 0.5rem;
		display: grid;
		gap: 0.3rem;
	}
	.clues .tag {
		display: inline-block;
		padding: 0 0.4rem;
		margin-right: 0.3rem;
		border-radius: 999px;
		background: var(--info-soft);
		color: var(--info);
		font-weight: 700;
		font-size: 0.85em;
	}
	.step {
		margin: 0.6rem 0;
	}
	.step p {
		margin: 0 0 0.35rem;
	}
	.choices {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem;
	}
	.choice {
		text-align: left;
		white-space: normal;
		line-height: 1.3;
		height: auto;
		padding-block: 0.45rem;
	}
	.choice.wrong {
		border-color: var(--bad);
		background: var(--bad-soft);
	}
	.choice:disabled,
	.tool:disabled {
		opacity: 0.45;
	}
	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.tool {
		cursor: pointer;
		text-align: left;
		font: inherit;
		font-size: 0.85rem;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
	}
	.tool.tried {
		text-decoration: line-through;
		color: var(--muted);
		border-color: var(--bad);
	}
	.tool.partly {
		border-style: dashed;
		border-color: var(--series-2);
		color: var(--muted);
	}
	.tool.good {
		background: var(--ok-soft);
		border-color: var(--ok);
		font-weight: 700;
	}
	.note {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
	}
	.good {
		background: var(--ok-soft);
	}
	.bad {
		background: var(--bad-soft);
	}
	.part {
		background: var(--info-soft);
	}
	.verdict {
		padding: 0.6rem 0.8rem;
		border-radius: var(--radius-sm);
		background: var(--ok-soft);
	}
	.verdict p {
		margin: 0 0 0.4rem;
	}
	@media (max-width: 640px) {
		.choices {
			grid-template-columns: 1fr;
		}
	}
</style>
