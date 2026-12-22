<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed } from '#lib/quiz/rng';
	import { DESIGNATOR_SLOTS, DESIGNATOR_TASKS, knownAs } from '#lib/content/data/regulations';
	import { MediaQuery } from 'svelte/reactivity';
	import { emissionSketch } from '#lib/waves/regulations-emissions';

	const w = useWidget();
	const BUILD = DESIGNATOR_TASKS.slice(0, 5);
	const BLIND_FIRST = DESIGNATOR_TASKS.slice(5, 8);
	const STYLE = ['solid', 'dashed', 'dotted'];
	const COL = ['var(--series)', 'var(--series-2)', 'var(--series-3)'];
	const ORD = ['1st', '2nd', '3rd'];

	let slots = $state<(string | null)[]>(['A', '3', 'E']);
	let built = $state<boolean[]>(BUILD.map(() => false));
	let mode = $state<'build' | 'blind'>('build');
	let blindTasks = $state(BLIND_FIRST);
	let blindAt = $state(0);
	let blindFailed = $state(false);
	let blindPassed = $state(false);
	let feedback = $state<{ ok: boolean; text: string } | null>(null);

	const code = $derived(slots.map((s) => s ?? '_').join(''));
	const complete = $derived(slots.every(Boolean));
	const buildAt = $derived(built.findIndex((b) => !b));
	const task = $derived(mode === 'build' ? (buildAt >= 0 ? BUILD[buildAt] : null) : blindPassed || blindFailed ? null : blindTasks[blindAt]);
	// a narrower drawing on phones keeps the labels readable
	const narrow = new MediaQuery('max-width: 560px', false);
	const W = $derived(narrow.current ? 340 : 600);
	const sketch = $derived(emissionSketch(complete ? code : 'A3E', { x0: 20, x1: W - 20, msgY: 62, airY: 160, amp: 30 }));
	const parts = $derived(slots.map((s, i) => DESIGNATOR_SLOTS[i].options.find((o) => o.s === s) ?? null));
	const showHelp = $derived(mode === 'build' || blindPassed || blindFailed);

	$effect(() => {
		if (built.every(Boolean) && blindPassed) w.complete();
	});

	function set(i: number, s: string) {
		slots[i] = s;
		// after a failed blind round, keep its verdict (with the right code) on screen while the student explores
		if (!blindFailed) feedback = null;
	}

	function check() {
		// `task` is derived and turns null as soon as the round ends, so hold on to it first
		const t = task;
		if (!t || !complete) return;
		const wrong = [0, 1, 2].filter((i) => code[i] !== t.code[i]);
		if (mode === 'build') {
			if (!wrong.length) {
				built[buildAt] = true;
				feedback = { ok: true, text: `✓ ${code}: ${knownAs(code) ?? 'correct'}.` };
			} else {
				const which = wrong.length === 3 ? 'all three characters are' : `the ${wrong.map((i) => ORD[i]).join(' and ')} character${wrong.length > 1 ? 's are' : ' is'}`;
				feedback = { ok: false, text: `Not yet: ${which} wrong.` };
			}
			return;
		}
		if (!wrong.length) {
			feedback = { ok: true, text: `✓ ${code}.` };
			if (blindAt === blindTasks.length - 1) blindPassed = true;
			else {
				blindAt++;
				slots = [null, null, null];
			}
		} else {
			feedback = { ok: false, text: `✗ “${t.text}” is ${t.code}, not ${code}. One mistake ends a blind round.` };
			blindFailed = true;
		}
	}

	function startBlind(fresh: boolean) {
		mode = 'blind';
		blindTasks = fresh
			? makeRng(randomSeed())
					.sample(DESIGNATOR_TASKS, 3)
			: BLIND_FIRST;
		blindAt = 0;
		blindFailed = false;
		blindPassed = false;
		slots = [null, null, null];
		feedback = null;
	}
</script>

<div class="db">
	<div class="task" aria-live="polite">
		{#if mode === 'build'}
			{#if task}
				<p class="eyebrow">Build {buildAt + 1} of {BUILD.length}</p>
				<p class="desc"><AbbrText text={task.text} /></p>
			{:else}
				<p class="eyebrow">All five built</p>
				<p class="desc">Now the blind round: the labels disappear, and one mistake ends it.</p>
				<button class="btn small primary" onclick={() => startBlind(false)}>Start the blind round</button>
			{/if}
		{:else if blindPassed}
			<p class="eyebrow">Blind round</p>
			<p class="desc">✓ Clean round: three out of three without the labels.</p>
		{:else if blindFailed}
			<p class="eyebrow">Blind round over</p>
			<p class="desc">Have another go: a fresh set of three.</p>
			<button class="btn small primary" onclick={() => startBlind(true)}>New blind round</button>
		{:else if task}
			<p class="eyebrow">Blind round · {blindAt + 1} of 3 · labels hidden</p>
			<p class="desc"><AbbrText text={task.text} /></p>
		{/if}
	</div>

	<div class="slots">
		{#each DESIGNATOR_SLOTS as slot, i (i)}
			<div class="slot" role="group" aria-label="{ORD[i]} character: {slot.title}">
				<p class="sh"><span class="n" style="--c: {COL[i]}; --s: {STYLE[i]}">{i + 1}</span> {slot.title}</p>
				{#each slot.options as o (o.s)}
					<button
						class={['opt', slots[i] === o.s && 'on']}
						style="--c: {COL[i]}"
						aria-pressed={slots[i] === o.s}
						aria-label={showHelp ? `${o.s}: ${o.short}` : o.s}
						onclick={() => set(i, o.s)}
					>
						<span class="big mono">{o.s}</span>
						{#if showHelp}<span class="lab">{o.short}</span>{/if}
					</button>
				{/each}
			</div>
		{/each}
	</div>

	<div class="readout">
		<p class="code mono" aria-label="Your designator: {code}">
			{#each code.split('') as ch, i (i)}<span style="--c: {COL[i]}; --s: {STYLE[i]}">{ch}</span>{/each}
		</p>
		<div class="say">
			{#if showHelp && complete}
				<p class="small">
					{#each parts as p, i (i)}{#if p}<b>{p.s}</b> <AbbrText text={p.long} />{i < 2 ? ' · ' : ''}{/if}{/each}
				</p>
				<p class="small known">
					<AbbrText text={knownAs(code) ? `Known as: ${knownAs(code)}` : 'Not one of the common amateur designators.'} />
				</p>
			{:else if !complete}
				<p class="small muted">Pick one option in each column.</p>
			{:else}
				<p class="small muted">Labels hidden: trust what you learned.</p>
			{/if}
		</div>
		{#if task}<button class="btn primary small" onclick={check} disabled={!complete}>Check</button>{/if}
	</div>
	<div aria-live="polite">
		{#if feedback}<p class={['small', 'fb', feedback.ok ? 'good' : 'bad']}><AbbrText text={feedback.text} /></p>{/if}
	</div>

	{#if showHelp}
		<figure>
			<svg viewBox="0 0 {W} 220" role="img" aria-label="Sketch of {complete ? code : 'A3E'}. Message: {sketch.messageText}. On the air: {sketch.airText}.">
				<text x="20" y="20" class="lane">Your message</text>
				<line x1="20" y1="62" x2={W - 20} y2="62" class="zero" />
				<path d={sketch.message} class="msg" />
				<text x="20" y="118" class="lane">On the air</text>
				<line x1="20" y1="160" x2={W - 20} y2="160" class="zero" />
				{#if sketch.envelope}<path d={sketch.envelope} class="env" />{/if}
				<path d={sketch.air} class="air" />
				{#each sketch.flips as x (x)}<path d="M{x} 126l-5 -7h10z" class="flip" />{/each}
				<text x={W - 20} y="214" text-anchor="end" class="tick">sketch, not to scale · time →</text>
			</svg>
			<figcaption class="small">
				<span><span class="sw m" aria-hidden="true"></span><b>Your message:</b> {sketch.messageText}</span>
				<span><span class="sw a" aria-hidden="true"></span><b>On the air:</b> {sketch.airText}</span>
			</figcaption>
		</figure>
	{/if}

	<ul class="missions">
		{#each BUILD as b, i (i)}
			<li class={{ done: built[i] }}><span aria-hidden="true">{built[i] ? '✓' : '○'}</span> {built[i] ? b.code : '???'}: <AbbrText text={b.text} /></li>
		{/each}
		<li class={{ done: blindPassed }}><span aria-hidden="true">{blindPassed ? '✓' : '○'}</span> A clean blind round (3 in a row, no labels)</li>
	</ul>
</div>

<style>
	.task {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.9rem;
		border-left: 4px solid var(--accent);
		margin-bottom: 0.75rem;
	}
	.eyebrow {
		margin: 0;
		font-size: 0.7rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.desc {
		margin: 0.15rem 0 0.4rem;
		font-weight: 600;
	}
	.slots {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.6rem;
	}
	.slot {
		display: grid;
		gap: 0.3rem;
		align-content: start;
	}
	.sh {
		margin: 0 0 0.1rem;
		font-weight: 700;
		font-size: 0.85rem;
		display: flex;
		gap: 0.35rem;
		align-items: center;
	}
	.n {
		font: 800 0.75rem var(--font-mono);
		border-bottom: 3px var(--s) var(--c);
		padding: 0 0.2rem;
	}
	.opt {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		text-align: left;
		padding: 0.3rem 0.5rem;
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--ink);
		font: inherit;
		cursor: pointer;
	}
	.opt.on {
		border-color: var(--c);
		box-shadow: inset 0 0 0 1.5px var(--c);
		background: var(--surface-2);
	}
	.big {
		font-size: 1.15rem;
		font-weight: 800;
		min-width: 1.1rem;
		text-align: center;
	}
	.lab {
		font-size: 0.8rem;
		color: var(--ink-2);
		line-height: 1.2;
	}
	.readout {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin: 0.9rem 0 0.4rem;
		flex-wrap: wrap;
	}
	.code {
		font-size: 2.4rem;
		font-weight: 800;
		margin: 0;
		letter-spacing: 0.08em;
	}
	.code span {
		border-bottom: 5px var(--s) var(--c);
		margin-right: 0.12rem;
	}
	.say {
		flex: 1;
		min-width: 220px;
	}
	.say p {
		margin: 0.1rem 0;
	}
	.known {
		font-weight: 700;
	}
	.fb {
		margin: 0.2rem 0 0.5rem;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
	}
	figure {
		margin: 0.5rem 0;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.lane {
		font: 700 13px var(--font-sans);
		fill: var(--ink);
	}
	figcaption {
		display: grid;
		gap: 0.15rem;
		margin-top: 0.35rem;
	}
	.sw {
		display: inline-block;
		width: 16px;
		margin-right: 0.35rem;
		vertical-align: middle;
		border-top: 3px solid var(--series-2);
	}
	.sw.a {
		border-top-color: var(--series);
	}
	.zero {
		stroke: var(--line-strong);
	}
	.msg {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2;
	}
	.air {
		fill: none;
		stroke: var(--series);
		stroke-width: 1.3;
	}
	.env {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1;
		stroke-dasharray: 4 3;
	}
	.flip {
		fill: var(--ink);
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.6rem 0 0;
		display: grid;
		gap: 0.25rem;
		font-size: 0.88rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.slots {
			grid-template-columns: 1fr;
		}
		.code {
			font-size: 2rem;
		}
	}
</style>
