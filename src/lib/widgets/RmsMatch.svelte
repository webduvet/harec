<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { plotPath } from '#lib/waves/wave';
	import Abbr from '#lib/components/lesson/Abbr.svelte';

	const w = useWidget();
	const R = 10; // both lamps
	const PEAKS = [10, 16, 20];

	let peak = $state(10);
	let dc = $state(10);
	let t = $state(0); // seconds of animation time
	let reduced = $state(false);

	const pAvg = $derived((peak * peak) / (2 * R));
	const pPeak = $derived((peak * peak) / R);
	const pDc = $derived((dc * dc) / R);
	const matched = $derived(Math.abs(pDc - pAvg) / pAvg <= 0.015);
	// slow motion: one cycle every 2 seconds
	const phase = $derived(2 * Math.PI * (t / 2));
	const vNow = $derived(peak * Math.sin(phase));
	const pNow = $derived((vNow * vNow) / R);
	const PMAX = (20 * 20) / R; // brightest possible, for scaling the glow
	// perceived brightness grows roughly with the square root of power
	const glowAc = $derived(Math.sqrt((reduced ? pAvg : pNow) / PMAX));
	const glowDc = $derived(Math.sqrt(Math.min(pDc, PMAX) / PMAX));

	$effect(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduced) return;
		let last = performance.now();
		let raf = requestAnimationFrame(function tick(now) {
			t += (now - last) / 1000;
			last = now;
			raf = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(raf);
	});

	let matchedPeaks = $state<number[]>([]);
	// a match counts once it is held for a moment, not when the battery slider merely sweeps past it
	$effect(() => {
		const p = peak;
		if (!matched) return;
		const timer = setTimeout(() => {
			if (!matchedPeaks.includes(p)) matchedPeaks = [...matchedPeaks, p];
		}, 500);
		return () => clearTimeout(timer);
	});
	$effect(() => {
		if (matchedPeaks.length >= 2) w.complete();
	});

	// graph: two cycles of voltage and heat
	const GX0 = 30;
	const GX1 = 510;
	const GX = (c: number) => GX0 + ((GX1 - GX0) * c) / 2;
	const vY = (v: number) => 68 - (v / peak) * 40;
	// heat graph scaled to whatever is bigger, so the AC heat curve always fills its strip
	const gMax = $derived(Math.max(pPeak, pDc) * 1.05);
	const pY = $derived((p: number) => 208 - (p / gMax) * 78);
	const vPath = $derived(plotPath((c) => peak * Math.sin(2 * Math.PI * c), 0, 2, GX, vY));
	const pPath = $derived(plotPath((c) => (peak * Math.sin(2 * Math.PI * c)) ** 2 / R, 0, 2, GX, pY));
	const cursor = $derived(GX(((t / 2) % 2 + 2) % 2));
	// the two line labels keep at least 13 px apart, even when their lines almost coincide
	const avgLabelY = $derived(pY(pAvg) + 4);
	const dcLabelY = $derived(Math.abs(pY(pDc) + 4 - avgLabelY) >= 13 ? pY(pDc) + 4 : avgLabelY + (pDc > pAvg ? -13 : 13));
	const fmt = (v: number) => (v < 10 ? v.toFixed(2) : v.toFixed(1));
</script>

{#snippet lamp(glow: number, label: string)}
	<svg viewBox="0 0 120 130" class="lamp" aria-hidden="true">
		<circle cx="60" cy="52" r={20 + glow * 38} fill="var(--glow)" opacity={glow * 0.75} />
		<circle cx="60" cy="52" r="26" fill={glow > 0.02 ? 'var(--glow)' : 'var(--surface-2)'} fill-opacity={0.25 + glow * 0.75} stroke="var(--ink-2)" stroke-width="2" />
		<!-- a zig-zag filament: a wavy one reads as the “AC” symbol, wrong on the DC lamp -->
		<path d="M53 78 L50 56 L54 47 L57 56 L60 47 L63 56 L66 47 L70 56 L67 78" fill="none" stroke="var(--ink-2)" stroke-width="1.5" />
		<rect x="47" y="78" width="26" height="18" rx="3" fill="var(--surface-2)" stroke="var(--ink-2)" stroke-width="2" />
		<text x="60" y="120" text-anchor="middle" class="lamp-t">{label}</text>
	</svg>
{/snippet}

<div class="rms">
	<div class="lamps">
		<div class="side">
			{@render lamp(glowAc, 'AC lamp')}
			<div class="seg" role="group" aria-label="AC peak voltage">
				{#each PEAKS as p (p)}
					<button class={{ on: peak === p }} onclick={() => (peak = p)}>{p} V peak</button>
				{/each}
			</div>
			<p class="small mono">average heat <b>{fmt(pAvg)} W</b></p>
		</div>
		<div class="vs" aria-hidden="true">{matched ? '=' : '≠'}</div>
		<div class="side">
			{@render lamp(glowDc, 'DC lamp')}
			<label class="dc">
				<span class="small">Battery <b class="mono">{dc.toFixed(2)} V</b></span>
				<input type="range" min="0" max="20" step="0.01" bind:value={dc} aria-label="Battery voltage" />
			</label>
			<div class="row fine" style="--gap: 0.3rem">
				<button class="btn small" onclick={() => (dc = Math.max(0, +(dc - 0.05).toFixed(2)))} aria-label="Battery down 0.05 V">−</button>
				<button class="btn small" onclick={() => (dc = Math.min(20, +(dc + 0.05).toFixed(2)))} aria-label="Battery up 0.05 V">+</button>
			</div>
			<p class="small mono">heat <b>{fmt(pDc)} W</b></p>
		</div>
	</div>

	<svg viewBox="0 0 600 220" class="graph" role="img" aria-label="AC voltage and the heat it makes over two cycles. Average heat {fmt(pAvg)} watts.">
		<text x={GX0} y="16" class="cap">AC voltage ({peak} V peak)</text>
		<line x1={GX0} y1={vY(0)} x2={GX1} y2={vY(0)} class="zero" />
		<path d={vPath} class="v" />
		<text x={GX0} y="122" class="cap">heat in the lamp</text>
		<line x1={GX0} y1={pY(0)} x2={GX1} y2={pY(0)} class="zero" />
		<path d={pPath} class="p" />
		<line x1={GX0} y1={pY(pAvg)} x2={GX1} y2={pY(pAvg)} class="avg" />
		<text x={GX1 + 8} y={avgLabelY} class="lbl">AC average</text>
		{#if !matched}
			<line x1={GX0} y1={pY(pDc)} x2={GX1} y2={pY(pDc)} class="dcline" />
			<text x={GX1 + 8} y={dcLabelY} class="lbl">DC lamp</text>
		{/if}
		{#if !reduced}<line x1={cursor} y1="24" x2={cursor} y2="210" class="cursor" />{/if}
	</svg>
	<p class="tiny muted legend">
		<!-- each entry's text sits in one span, so the flex gap does not split words around an abbreviation -->
		<span class="sw v"></span> <span><Abbr t="AC" /> voltage (slowed right down)</span> <span class="sw p"></span> heat it makes in the lamp
		<span class="sw a"></span> average heat <span class="sw d"></span> <span><Abbr t="DC" /> lamp's heat</span>
	</p>

	<div aria-live="polite">
		{#if matched}
			<p class="small aha">
				<b>Matched!</b> {dc.toFixed(2)} V of <Abbr t="DC" /> heats the lamp as much as <Abbr t="AC" /> with a {peak} V peak. {dc.toFixed(2)} ÷ {peak} ≈
				<b>0.707</b>. That number is the same for every sine wave: this DC-equivalent is the <b><Abbr t="rms" /></b> value.
			</p>
		{:else}
			<p class="small muted">
				{#if pDc > pAvg}
					The <Abbr t="DC" /> lamp makes <b>more</b> heat than the <Abbr t="AC" /> lamp: turn the battery down.
				{:else}
					The <Abbr t="DC" /> lamp makes <b>less</b> heat than the <Abbr t="AC" /> lamp: turn the battery up.
				{/if}
			</p>
		{/if}
	</div>
	<p class="tiny muted">Matched: {matchedPeaks.length ? matchedPeaks.map((p) => `${p} V peak ✓`).join(' · ') : 'none yet'}</p>
</div>

<style>
	.lamps {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		gap: 0.5rem;
		align-items: start;
	}
	.side {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
		text-align: center;
	}
	.side p {
		margin: 0;
	}
	.lamp {
		width: 120px;
	}
	.lamp-t {
		font: 700 12px var(--font-sans);
		fill: var(--ink);
	}
	.vs {
		font-size: 2rem;
		font-weight: 800;
		color: var(--muted);
		align-self: center;
	}
	.seg {
		display: inline-flex;
		flex-wrap: wrap;
		justify-content: center;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.82rem;
		font-weight: 700;
		padding: 0.3rem 0.6rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.dc {
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 240px;
	}
	.graph {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0.75rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.zero {
		stroke: var(--line-strong);
	}
	.v {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.p {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2.5;
	}
	.avg {
		stroke: var(--series-2);
		stroke-width: 1.5;
		stroke-dasharray: 6 4;
	}
	.dcline {
		stroke: var(--ink);
		stroke-width: 1.5;
		stroke-dasharray: 2 4;
	}
	.cursor {
		stroke: var(--muted);
		stroke-opacity: 0.5;
	}
	.lbl {
		font: 600 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.cap {
		font: 700 10px var(--font-sans);
		fill: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.5rem;
		align-items: center;
		justify-content: center;
		margin: 0.35rem 0 0.5rem;
	}
	.sw {
		display: inline-block;
		width: 18px;
		height: 0;
		border-top: 3px solid;
		margin-left: 0.4rem;
	}
	.sw.v {
		border-color: var(--series);
	}
	.sw.p {
		border-color: var(--series-2);
	}
	.sw.a {
		border-top: 2px dashed var(--series-2);
	}
	.sw.d {
		border-top: 2px dotted var(--ink);
	}
	.aha {
		background: var(--ok-soft);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.25rem 0;
	}
	@media (max-width: 560px) {
		.lamps {
			grid-template-columns: 1fr;
		}
		.vs {
			display: none;
		}
	}
</style>
