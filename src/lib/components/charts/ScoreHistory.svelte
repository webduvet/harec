<script lang="ts">
	import { MODULE_BY_SLUG } from '#lib/content/modules';

	interface Point {
		id: string;
		kind: string;
		module: string | null;
		pct: number;
		score: number;
		total: number;
		at: number;
	}
	let { points }: { points: Point[] } = $props();

	const W = 720;
	const H = 240;
	const pad = { l: 40, r: 16, t: 14, b: 28 };
	const iw = W - pad.l - pad.r;
	const ih = H - pad.t - pad.b;

	const x = (i: number) => pad.l + (points.length <= 1 ? iw / 2 : (i / (points.length - 1)) * iw);
	const y = (p: number) => pad.t + (1 - p) * ih;
	const path = $derived(points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.pct).toFixed(1)}`).join(' '));
	const kindLabel: Record<string, string> = { chapter: 'Chapter quiz', review: 'Review', exam: 'Mock exam' };

	let hover = $state<number | null>(null);
	let table = $state(false);
	let svg = $state<SVGSVGElement>();

	function move(e: PointerEvent) {
		if (!points.length) return;
		if (!svg) return;
		const rect = svg.getBoundingClientRect();
		const px = ((e.clientX - rect.left) / rect.width) * W;
		let best = 0;
		for (let i = 1; i < points.length; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
		hover = best;
	}
	const label = (p: Point) =>
		`${kindLabel[p.kind] ?? p.kind}${p.module ? `: ${MODULE_BY_SLUG.get(p.module)?.title ?? p.module}` : ''}`;
	const h = $derived(hover !== null ? points[hover] : null);
</script>

<div class="chart">
	<div class="spread">
		<span class="small muted">Score per quiz, oldest → newest · dashed line = 60 % pass mark</span>
		<button class="btn ghost small" onclick={() => (table = !table)}>{table ? 'Show chart' : 'Show as table'}</button>
	</div>
	{#if table}
		<table>
			<thead><tr><th>When</th><th>What</th><th>Score</th></tr></thead>
			<tbody>
				{#each [...points].reverse() as p (p.id)}
					<tr><td>{new Date(p.at).toLocaleString()}</td><td><a href="/quiz/{p.id}">{label(p)}</a></td><td class="mono">{p.score}/{p.total} ({Math.round(p.pct * 100)} %)</td></tr>
				{/each}
			</tbody>
		</table>
	{:else}
		<div class="wrap">
			<svg
				bind:this={svg}
				viewBox="0 0 {W} {H}"
				role="img"
				aria-label="Quiz scores over time, {points.length} quizzes"
				onpointermove={move}
				onpointerleave={() => (hover = null)}
			>
				{#each [0, 0.25, 0.5, 0.75, 1] as g (g)}
					<line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} class="grid" />
					<text x={pad.l - 8} y={y(g) + 4} class="axis" text-anchor="end">{g * 100}%</text>
				{/each}
				<line x1={pad.l} x2={W - pad.r} y1={y(0.6)} y2={y(0.6)} class="pass" />
				<text x={W - pad.r} y={y(0.6) - 5} class="axis" text-anchor="end">pass 60 %</text>
				{#if hover !== null}
					<line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} class="cross" />
				{/if}
				<path d={path} class="line" />
				{#each points as p, i (p.id)}
					<circle cx={x(i)} cy={y(p.pct)} r={hover === i ? 6 : 4.5} class="dot" class:exam={p.kind === 'exam'} />
				{/each}
			</svg>
			{#if h && hover !== null}
				<div class="tip" style:left="{(x(hover) / W) * 100}%" style:top="{(y(h.pct) / H) * 100}%">
					<b>{Math.round(h.pct * 100)} %</b> <span class="mono">({h.score}/{h.total})</span>
					<div class="tiny">{label(h)}</div>
					<div class="tiny muted">{new Date(h.at).toLocaleDateString()}</div>
				</div>
			{/if}
		</div>
	{/if}
</div>

<style>
	.wrap {
		position: relative;
	}
	svg {
		width: 100%;
		height: auto;
		display: block;
		touch-action: pan-y;
	}
	.grid {
		stroke: var(--line);
		stroke-width: 1;
	}
	.axis {
		font: 11px var(--font-sans);
		fill: var(--muted);
	}
	.pass {
		stroke: var(--ink-2);
		stroke-width: 1.2;
		stroke-dasharray: 5 4;
	}
	.cross {
		stroke: var(--ink-2);
		stroke-width: 1;
		opacity: 0.5;
	}
	.line {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.dot {
		fill: var(--series);
		stroke: var(--surface);
		stroke-width: 2;
	}
	.dot.exam {
		fill: var(--surface);
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.tip {
		position: absolute;
		transform: translate(-50%, calc(-100% - 12px));
		background: var(--surface);
		border: 1px solid var(--line-strong);
		box-shadow: var(--shadow-lg);
		border-radius: 8px;
		padding: 0.4rem 0.6rem;
		pointer-events: none;
		white-space: nowrap;
		font-size: 0.85rem;
	}
</style>
