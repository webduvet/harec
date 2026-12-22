<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';

	const w = useWidget();
	let h1 = $state(10);
	let h2 = $state(20);
	const TARGET = 60; // km to the repeater
	const MAX_MAST = 15;
	const horizon = (h: number) => 4.12 * Math.sqrt(h);
	const d1 = $derived(horizon(h1));
	const d2 = $derived(horizon(h2));
	// judge the figure that is shown (one decimal), so "60.0 km" never reads as "0.0 km short"
	const total = $derived(Math.round((d1 + d2) * 10) / 10);
	const ok = $derived(total >= TARGET);
	$effect(() => {
		if (ok && h1 <= MAX_MAST) w.complete();
	});

	// drawing (curvature hugely exaggerated so it is visible)
	const W = 640,
		H = 260,
		VIEW_KM = 80,
		A_KM = 10,
		CURVE = 0.0005;
	const xOf = (km: number) => 30 + (km / VIEW_KM) * (W - 60);
	const groundY = (km: number) => 190 + CURVE * Math.pow(xOf(km) - W / 2, 2);
	const groundPath = Array.from({ length: 61 }, (_, i) => (i * VIEW_KM) / 60)
		.map((km, i) => `${i ? 'L' : 'M'}${xOf(km).toFixed(1)} ${groundY(km).toFixed(1)}`)
		.join(' ');
	// tied to the curve, so the drawn sight line touches the ground exactly at the calculated horizon
	const mastPx = (h: number) => CURVE * Math.pow(xOf(horizon(h)) - xOf(0), 2);

	const B_KM = A_KM + TARGET;
	const ax = xOf(A_KM);
	const bx = xOf(B_KM);
	const ay = $derived(groundY(A_KM) - mastPx(h1));
	const by = $derived(groundY(B_KM) - mastPx(h2));
	const hA = $derived(Math.min(A_KM + d1, VIEW_KM));
	const hB = $derived(Math.max(B_KM - d2, 0));
</script>

<div class="rh">
	<svg viewBox="0 0 {W} {H}" role="img" aria-label="Radio horizon: {total.toFixed(1)} kilometres of reach, repeater {TARGET} kilometres away">
		<path d="{groundPath} L{W - 30} {H} L30 {H} Z" class="earth" />
		{#if !ok}
			<path d="M{xOf(hA)} {groundY(hA)} L{xOf(hB)} {groundY(hB)}" class="shadow" />
			<text x={(xOf(hA) + xOf(hB)) / 2} y={Math.min(groundY(hA), groundY(hB)) - 10} text-anchor="middle" class="gap">blocked by the bulge</text>
		{/if}
		<line x1={ax} y1={groundY(A_KM)} x2={ax} y2={ay} class="mast" />
		<line x1={bx} y1={groundY(B_KM)} x2={bx} y2={by} class="mast" />
		{#if ok}
			<line x1={ax} y1={ay} x2={bx} y2={by} class="los" />
		{:else}
			<line x1={ax} y1={ay} x2={xOf(hA)} y2={groundY(hA)} class="ray" />
			<line x1={bx} y1={by} x2={xOf(hB)} y2={groundY(hB)} class="ray" />
		{/if}
		<circle cx={ax} cy={ay} r="4" class="tip" />
		<circle cx={bx} cy={by} r="4" class="tip" />
		<text x={ax} y={ay - 8} text-anchor="middle" class="lbl">You · {h1} m</text>
		<text x={bx} y={by - 8} text-anchor="middle" class="lbl">Repeater · {h2} m</text>
		<text x={W / 2} y={H - 10} text-anchor="middle" class="note">Earth's curvature hugely exaggerated · {TARGET} km apart</text>
	</svg>
	<div class="controls">
		<label>Your antenna height <span class="mono">{h1} m</span><input type="range" min="1" max="60" bind:value={h1} /></label>
		<label>Repeater site height <span class="mono">{h2} m</span><input type="range" min="1" max="400" bind:value={h2} /></label>
	</div>
	<p class="calc mono small">
		<span>d ≈ 4.12 × (√{h1} + √{h2}) = 4.12 × ({Math.sqrt(h1).toFixed(2)} + {Math.sqrt(h2).toFixed(2)}) = <b>{total.toFixed(1)} km</b></span>
		<span class={ok ? 'ok' : 'bad'}>{ok ? '✓ line of sight' : `✗ ${(TARGET - total).toFixed(1)} km short`}</span>
	</p>
	{#if ok && h1 > MAX_MAST}
		<p class="small muted">It works, but a {h1} m mast is a big ask. Can you do it with {MAX_MAST} m or less at your end?</p>
	{/if}
</div>

<style>
	svg {
		width: 100%;
		height: auto;
		display: block;
		background: linear-gradient(#dbe9f7, #f3f7fb);
		border-radius: var(--radius-sm);
	}
	@media (prefers-color-scheme: dark) {
		svg {
			background: linear-gradient(#162236, #1f2b40);
		}
	}
	.earth {
		fill: #7d9a5a;
	}
	.mast {
		stroke: var(--ink);
		stroke-width: 3;
	}
	.tip {
		fill: var(--ink);
	}
	.ray {
		stroke: var(--series);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.los {
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.shadow {
		stroke: var(--bad);
		stroke-width: 6;
		opacity: 0.4;
		stroke-linecap: round;
	}
	.gap {
		font: 700 11px var(--font-sans);
		fill: var(--bad);
	}
	.lbl {
		font: 700 12px var(--font-sans);
		fill: var(--ink);
	}
	.note {
		font: 11px var(--font-sans);
		fill: #f4f7ee;
	}
	.controls {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		margin-top: 0.75rem;
	}
	.controls label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.controls .mono {
		color: var(--accent-ink);
		font-weight: 700;
	}
	.calc {
		margin: 0.6rem 0 0;
		display: flex;
		gap: 1rem;
		flex-wrap: wrap;
	}
	.ok {
		color: var(--ok);
		font-weight: 700;
	}
	.bad {
		color: var(--bad);
		font-weight: 700;
	}
	@media (max-width: 640px) {
		.controls {
			grid-template-columns: 1fr;
		}
		/* the drawing shrinks to phone width: enlarge its text to match */
		.lbl {
			font-size: 22px;
		}
		.gap,
		.note {
			font-size: 20px;
		}
	}
</style>
