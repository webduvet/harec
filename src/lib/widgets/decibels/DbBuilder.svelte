<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { exactRatio, ratioOf, ratioText, recipe, signed } from '#lib/content/data/decibels';

	const w = useWidget();
	const MIN = -20;
	const MAX = 30;
	const X0 = 52; // room for the big end labels on a phone
	const PER = 12; // viewBox units per dB
	const X = (db: number) => X0 + (db - MIN) * PER;
	const RULER_Y = 112;
	const H = 188;
	const VW = X0 * 2 + (MAX - MIN) * PER;

	const HOPS = [
		{ db: 10, ratio: '×10' },
		{ db: 3, ratio: '×2' },
		{ db: -3, ratio: '÷2' },
		{ db: -10, ratio: '÷10' }
	] as const;

	let steps = $state<number[]>([]);
	let note = $state('Press a hop button. Each one moves you along the ruler and multiplies the power.');

	const db = $derived(steps.reduce((s, x) => s + x, 0));
	const tens = $derived(steps.filter((s) => s === 10).length - steps.filter((s) => s === -10).length);
	const threes = $derived(steps.filter((s) => s === 3).length - steps.filter((s) => s === -3).length);
	/** the ratio this exact route gives, with every 3 dB counted as exactly ×2 */
	const routeRatio = $derived(Number((10 ** tens * 2 ** threes).toPrecision(10)));
	/** the one ratio for this many dB: the shortest route of 10s and 3s, as in the table */
	const tableRatio = $derived(ratioOf(db));
	/** the shortest route, for the note when the student's route drifts from it */
	const shortest = $derived(recipe(db).dbs);
	const trueRatio = $derived(Number(exactRatio(db).toPrecision(3)));
	const prev = $derived(steps.length ? db - steps[steps.length - 1] : null);

	const MISSIONS = [
		{ id: 'r100', text: 'Make ×100.', test: () => db === 20, done: '×10 × 10 = ×100, and 10 + 10 = 20 dB.' },
		{
			id: 'r8',
			text: 'Make ×8 using only +3 hops.',
			test: () => steps.length === 3 && steps.every((s) => s === 3),
			done: '×2 × 2 × 2 = ×8, and 3 + 3 + 3 = 9 dB.'
		},
		{ id: 'r5', text: 'Make ×5. (There is no ×5 button: think ×10, then halve.)', test: () => db === 7, done: '×10 ÷ 2 = ×5, and 10 − 3 = 7 dB.' },
		{ id: 'r14', text: 'Make a quarter, ×¼.', test: () => db === -6, done: '÷2 ÷ 2 = ×¼, and −3 − 3 = −6 dB.' },
		{ id: 'r400', text: 'Make ×400.', test: () => db === 26, done: '×100 × 4 = ×400, and 20 + 6 = 26 dB.' }
	];
	let achieved = $state<Record<string, boolean>>({});
	// A mission counts only where the student stops: it is checked after a short pause, so passing through
	// 20 dB on the way to 30 dB (or ×8 on the way to ×128) doesn't tick anything.
	const SETTLE_MS = 900;
	$effect(() => {
		void steps;
		const t = setTimeout(() => {
			for (const m of MISSIONS)
				if (!achieved[m.id] && m.test()) {
					achieved[m.id] = true;
					note = `✓ ${m.done}`;
				}
			if (MISSIONS.every((m) => achieved[m.id])) w.complete();
		}, SETTLE_MS);
		return () => clearTimeout(t);
	});

	function hop(d: number) {
		const before = routeRatio;
		steps = [...steps, d];
		const r = d === 10 ? 'multiplies the power by 10' : d === 3 ? 'doubles the power' : d === -3 ? 'halves the power' : 'divides the power by 10';
		note = `${signed(d)} dB ${r}: ${ratioText(before)} → ${ratioText(routeRatio)}.`;
	}
	function undo() {
		steps = steps.slice(0, -1);
		note = 'Undone: back one hop.';
	}
	function clear() {
		steps = [];
		note = 'Back to the start: 0 dB, ×1. Nothing has changed yet.';
	}

	const routeDb = $derived(steps.length ? `${steps.map((s) => signed(s)).join(' ')} = ${signed(db, false)} dB` : '0 dB (no hops yet)');
	const routeTimes = $derived(
		steps.length ? `${steps.map((s) => (s === 10 ? '×10' : s === 3 ? '×2' : s === -3 ? '÷2' : '÷10')).join(' ')} = ${ratioText(routeRatio)}` : '×1'
	);
	const MAJOR = [-20, -10, 0, 10, 20, 30];
	const MINOR: [number, string][] = [
		[3, '×2'],
		[6, '×4']
	];
	// the arc of the most recent hop
	const arc = $derived.by(() => {
		if (prev === null) return null;
		const a = X(prev);
		const b = X(db);
		const h = 26 + Math.abs(b - a) * 0.22;
		const mid = (a + b) / 2;
		const y0 = RULER_Y - 10;
		const up = steps[steps.length - 1] > 0;
		// arrowhead along the curve's direction at its end (from the control point to the tip)
		const vx = b - mid;
		const vy = 2 * h;
		const len = Math.hypot(vx, vy);
		const wing = (deg: number) => {
			const r = (deg * Math.PI) / 180;
			const ux = (vx * Math.cos(r) - vy * Math.sin(r)) / len;
			const uy = (vx * Math.sin(r) + vy * Math.cos(r)) / len;
			return `${(b - 11 * ux).toFixed(1)} ${(y0 - 11 * uy).toFixed(1)}`;
		};
		return {
			d: `M${a} ${y0} Q${mid} ${y0 - 2 * h} ${b} ${y0}`,
			head: `M${wing(28)} L${b} ${y0} L${wing(-28)}`,
			lx: mid,
			ly: y0 - h - 6,
			up,
			label: `${signed(steps[steps.length - 1])} dB`
		};
	});
	const visited = $derived([...new Set(steps.map((_, i) => steps.slice(0, i).reduce((s, x) => s + x, 0)))]);
</script>

<div class="dbb">
	<div class="readout" aria-live="polite">
		<span class="big mono">{signed(db, false)} dB</span>
		<span class="eq">=</span>
		<span class="big mono ratio">{ratioText(tableRatio)}</span>
		<span class="small muted">the power</span>
	</div>

	<svg viewBox="0 0 {VW} {H}" role="img" aria-label="Decibel ruler from minus 20 to plus 30 dB. You are at {db} dB, which is {ratioText(tableRatio)} the power.">
		<line x1={X(MIN) - 10} y1={RULER_Y} x2={X(MAX) + 10} y2={RULER_Y} class="axis" />
		{#each Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i) as d (d)}
			<line x1={X(d)} y1={RULER_Y - (d % 10 === 0 ? 9 : 4)} x2={X(d)} y2={RULER_Y + (d % 10 === 0 ? 9 : 4)} class={['tk', d % 10 === 0 && 'major']} />
		{/each}
		{#each MAJOR as d (d)}
			<text x={X(d)} y={RULER_Y + 34} class="lab db" text-anchor="middle">{signed(d)} dB</text>
			<text x={X(d)} y={RULER_Y + 66} class="lab r" text-anchor="middle">{ratioText(ratioOf(d))}</text>
		{/each}
		{#each MINOR as [d, t] (d)}
			<text x={X(d)} y={RULER_Y + 66} class="lab r minor" text-anchor="middle">{t}</text>
		{/each}
		{#each visited as v (v)}
			<circle cx={X(v)} cy={RULER_Y} r="4" class="trail" />
		{/each}
		{#if arc}
			<path d={arc.d} class={['arc', !arc.up && 'down']} />
			<path d={arc.head} class={['arc', 'head', !arc.up && 'down']} />
			<text x={arc.lx} y={arc.ly} class={['lab', 'hop', !arc.up && 'down']} text-anchor="middle">{arc.label}</text>
		{/if}
		<circle cx={X(db)} cy={RULER_Y} r="8" class="you" />
	</svg>

	<div class="hops" role="group" aria-label="Hop buttons">
		{#each HOPS as h (h.db)}
			<button class={['btn', 'hop', h.db > 0 ? 'up' : 'down']} disabled={db + h.db > MAX || db + h.db < MIN} onclick={() => hop(h.db)}>
				<b class="mono">{signed(h.db)} dB</b>
				<span class="mono">{h.ratio}</span>
			</button>
		{/each}
		<button class="btn small ghost" disabled={!steps.length} onclick={undo}>Undo</button>
		<button class="btn small ghost" disabled={!steps.length} onclick={clear}>Back to 0 dB</button>
	</div>

	<div class="sums mono small">
		<div><span class="k">add the dB</span> {routeDb}</div>
		<div><span class="k">multiply</span> {routeTimes}</div>
	</div>
	{#if steps.length && routeRatio !== tableRatio}
		<p class="small drift">
			Your route counts each 3 dB hop as exactly ×2 (really ×1.995), so it lands on {ratioText(routeRatio)}. The table uses the shortest route,
			{shortest} dB, which gives {ratioText(tableRatio)}. The true value is {ratioText(trueRatio)}: both are close, and the exam uses the table’s.
		</p>
	{/if}
	<p class="small status" aria-live="polite"><AbbrText text={note} /></p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.readout {
		display: flex;
		align-items: baseline;
		justify-content: center;
		gap: 0.6rem;
		flex-wrap: wrap;
	}
	.big {
		font-size: 1.6rem;
		font-weight: 800;
	}
	.big.ratio {
		color: var(--series);
	}
	.eq {
		font-size: 1.3rem;
		color: var(--muted);
	}
	svg {
		width: 100%;
		max-width: 720px;
		display: block;
		margin: 0.5rem auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.tk {
		stroke: var(--line-strong);
		stroke-width: 1;
	}
	.tk.major {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.lab {
		font: 700 15px var(--font-sans);
		fill: var(--ink);
	}
	.lab.r {
		fill: var(--series);
	}
	.lab.minor {
		font-weight: 600;
		opacity: 0.75;
	}
	.lab.hop {
		fill: var(--series);
		font-size: 16px;
	}
	.lab.hop.down {
		fill: var(--series-2);
	}
	.arc {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
		stroke-linecap: round;
	}
	.arc.down {
		stroke: var(--series-2);
		stroke-dasharray: 7 4;
	}
	.arc.head {
		stroke-dasharray: none;
	}
	.trail {
		fill: var(--muted);
		opacity: 0.45;
	}
	.you {
		fill: var(--accent);
		stroke: var(--surface);
		stroke-width: 2.5;
	}
	.hops {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		justify-content: center;
		align-items: center;
	}
	.hop {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 5.2rem;
		line-height: 1.25;
	}
	.hop.up {
		border-color: var(--series);
	}
	.hop.down {
		border-color: var(--series-2);
		border-style: dashed;
	}
	.sums {
		margin: 0.75rem 0 0.25rem;
		padding: 0.5rem 0.75rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		display: grid;
		gap: 0.2rem;
		overflow-wrap: anywhere;
	}
	.k {
		display: inline-block;
		min-width: 6.5rem;
		color: var(--muted);
		font-family: var(--font-sans);
		font-weight: 600;
	}
	.drift {
		margin: 0.25rem 0;
		color: var(--ink-2);
	}
	.status {
		padding: 0.45rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--info-soft);
		margin: 0.5rem 0;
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
		/* the ruler shrinks to under half size on a phone: grow its labels to match */
		.lab {
			font-size: 26px;
		}
		.lab.minor {
			display: none;
		}
		.lab.hop {
			font-size: 28px;
		}
	}
</style>
