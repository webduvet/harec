<script lang="ts">
	import { untrack } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { coilInductance, coilLengthCm, riseFraction, type Core, type Winding } from '#lib/circuits/resonance-math';
	import { si } from '#lib/quiz/format';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const START = { turns: 10, diameterCm: 2, winding: 'tight' as Winding, core: 'air' as Core };
	/** resistance of the test circuit (sets the time constant L/R) */
	const R_LOOP = 0.5;
	/** the graph shows the first 40 µs after closing the switch, replayed in 1.6 s */
	const T_MAX = 40e-6;
	const REPLAY_MS = 1600;

	let turns = $state(START.turns);
	let diameterCm = $state(START.diameterCm);
	let winding = $state<Winding>(START.winding);
	let core = $state<Core>(START.core);
	let closed = $state(false);
	let progress = $state(0);
	let spark = $state(false);
	/** set when the coil was changed while the switch was closed, so the test started again */
	let rerun = $state(false);

	const spec = $derived({ turns, diameterCm, winding, core });
	const L = $derived(coilInductance(spec));
	const L0 = coilInductance(START);
	const ratio = $derived(L / L0);
	const lengthCm = $derived(coilLengthCm(spec));
	const tau = $derived(L / R_LOOP);
	/** the time constant of the coil that was in the circuit for the run on the graph (fixed when the switch closes) */
	let runTau = $state(coilInductance(START) / R_LOOP);
	/** how far through the replay we are (frozen when the switch opens) */
	const tNow = $derived(progress * T_MAX);
	const iNow = $derived(closed ? riseFraction(tNow, runTau) : 0);
	/** the back-emf arrow shows while the replay is running and the current is still climbing */
	const changing = $derived(closed && progress < 1 && iNow < 0.97);

	// ── the coil picture ────────────────────────────────
	const PX = 44; // px per cm
	const CY = 112;
	const coilLeft = $derived(Math.max(92, 232 - (lengthCm * PX) / 2));
	const CX = $derived(coilLeft + (lengthCm * PX) / 2);
	const coilH = $derived(diameterCm * PX);
	const pitch = $derived((lengthCm * PX) / turns);
	const loops = $derived(Array.from({ length: turns }, (_, i) => coilLeft + i * pitch));

	// ── the graph ───────────────────────────────────────
	const GX0 = 52;
	const GX1 = 340;
	const GY0 = 170;
	const GY1 = 28;
	const gx = (t: number) => GX0 + ((GX1 - GX0) * t) / T_MAX;
	const gy = (frac: number) => GY0 - (GY0 - GY1) * frac;
	const curve = $derived.by(() => {
		if (progress === 0) return '';
		let d = '';
		const n = 120;
		for (let i = 0; i <= n; i++) {
			const t = (tNow * i) / n;
			d += `${i ? 'L' : 'M'}${gx(t).toFixed(1)} ${gy(riseFraction(t, runTau)).toFixed(1)}`;
		}
		return d;
	});

	/**
	 * Where the curve's name goes. Early in the run: just right of the moving dot (nothing is drawn there yet).
	 * Later: left of the end dot. Below the curve once it is near 100 % (further down while it still bends, so the
	 * text clears it), above it while it is still climbing steeply.
	 */
	const curveLabel = $derived.by(() => {
		const i = riseFraction(tNow, runTau);
		const x = gx(tNow);
		const y = gy(i);
		if (progress < 0.7) return { x: x + 8, y: Math.min(GY0 - 6, y + 16), anchor: 'start' as const };
		if (i >= 0.95) return { x: x - 8, y: y + 22, anchor: 'end' as const };
		if (i >= 0.8) return { x: x - 8, y: y + 30, anchor: 'end' as const };
		return { x: x - 8, y: y - 10, anchor: 'end' as const };
	});

	let raf = 0;
	let sparkTimer: ReturnType<typeof setTimeout> | undefined;
	function replay() {
		cancelAnimationFrame(raf);
		const t0 = performance.now();
		const step = (now: number) => {
			progress = Math.min(1, Math.max(0, (now - t0) / REPLAY_MS));
			if (progress < 1) raf = requestAnimationFrame(step);
			else achieved.close = true;
		};
		raf = requestAnimationFrame(step);
	}
	function toggle() {
		rerun = false;
		if (!closed) {
			closed = true;
			runTau = tau;
			progress = 0;
			replay();
			return;
		}
		const flowing = iNow > 0.05;
		cancelAnimationFrame(raf);
		closed = false;
		if (flowing) {
			spark = true;
			achieved.spark = true;
			clearTimeout(sparkTimer);
			sparkTimer = setTimeout(() => (spark = false), 1800);
		}
	}
	$effect(() => () => {
		cancelAnimationFrame(raf);
		clearTimeout(sparkTimer);
	});
	// a different coil while the switch is closed: run the test again from the moment of switch-on, with the new coil
	$effect(() => {
		const t = tau;
		untrack(() => {
			if (closed && t !== runTau) {
				runTau = t;
				rerun = true;
				progress = 0;
				replay();
			}
		});
	});

	const MISSIONS = [
		{ id: 'close', text: 'Close the switch and watch the coil hold the current back.' },
		{ id: 'double', text: 'Make L at least twice as big as at the start, without adding turns.' },
		{ id: 'brass', text: 'Find a core that makes L smaller than it is with just air.' },
		{ id: 'spark', text: 'Open the switch while current is flowing.' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		if (!achieved.double && turns <= START.turns && ratio >= 2) achieved.double = true;
		if (!achieved.brass && core === 'brass') achieved.brass = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const status = $derived.by(() => {
		if (spark) return 'Switch opened: the magnetic field collapsed and the back emf tried to keep the current going. It jumped the gap as a spark.';
		if (!closed) return progress ? 'Switch open: no current.' : 'Switch open. Close it to send current from the cell through your coil.';
		if (progress < 1)
			return `${rerun ? 'New coil, so the test starts again from switch-on. ' : ''}The current is building up. The coil’s back emf pushes against the change, so it can’t jump straight to full.`;
		if (iNow < 0.97) return `After 40 µs the current has only reached ${Math.round(iNow * 100)} %: this coil is still holding it back.`;
		return 'The current has settled. With a steady current the coil no longer fights: it is just a piece of wire.';
	});
	const coreName: Record<Core, string> = { air: 'air (no core)', ferrite: 'ferrite rod', brass: 'brass slug' };
	const fmtRatio = $derived(ratio > 0.995 && ratio < 1.005 ? 'same as at the start' : `×${ratio.toFixed(ratio < 10 ? 2 : 1)} compared with the start`);
</script>

<div class="cl">
	<div class="top">
		<figure class="pic">
			<svg viewBox="0 0 460 222" role="img" aria-label="Your coil: {turns} turns, {diameterCm} centimetres across, {lengthCm.toFixed(1)} centimetres long, core: {coreName[core]}. Inductance {si(L, 'H')}.">
				{#if core !== 'air'}
					<rect x={coilLeft - 22} y={CY - coilH * 0.22} width={lengthCm * PX + 44} height={coilH * 0.44} rx="4" class={['core', core]} />
				{/if}
				{#each loops as x, i (i)}
					<line x1={x + pitch * 0.5} y1={CY + coilH / 2} x2={x + pitch} y2={CY - coilH / 2} class="back" />
				{/each}
				{#each loops as x, i (i)}
					<line x1={x} y1={CY - coilH / 2} x2={x + pitch * 0.5} y2={CY + coilH / 2} class="front" />
				{/each}
				<!-- dimensions -->
				<line x1={coilLeft - 34} y1={CY - coilH / 2} x2={coilLeft - 34} y2={CY + coilH / 2} class="dim" />
				<line x1={coilLeft - 39} y1={CY - coilH / 2} x2={coilLeft - 29} y2={CY - coilH / 2} class="dim" />
				<line x1={coilLeft - 39} y1={CY + coilH / 2} x2={coilLeft - 29} y2={CY + coilH / 2} class="dim" />
				<text x={coilLeft - 42} y={CY + 4} text-anchor="end" class="lbl">⌀ {diameterCm} cm</text>
				<line x1={coilLeft} y1={CY + coilH / 2 + 16} x2={coilLeft + lengthCm * PX} y2={CY + coilH / 2 + 16} class="dim" />
				<line x1={coilLeft} y1={CY + coilH / 2 + 11} x2={coilLeft} y2={CY + coilH / 2 + 21} class="dim" />
				<line x1={coilLeft + lengthCm * PX} y1={CY + coilH / 2 + 11} x2={coilLeft + lengthCm * PX} y2={CY + coilH / 2 + 21} class="dim" />
				<text x={CX} y={CY + coilH / 2 + 34} text-anchor="middle" class="lbl">length {lengthCm.toFixed(1)} cm</text>
				<text x={CX} y={CY - coilH / 2 - 12} text-anchor="middle" class="lbl">{turns} turns</text>
				{#if core !== 'air'}
					<text x={coilLeft + lengthCm * PX + 28} y={CY + 4} class="lbl core-l">{coreName[core]}</text>
				{/if}
			</svg>
		</figure>
		<div class="meter" aria-live="polite">
			<span class="k">Inductance</span>
			<span class="v mono">L = {si(L, 'H')}</span>
			<span class={['chip', ratio >= 2 ? 'ok' : ratio < 0.995 ? 'bad' : '']}>{fmtRatio}</span>
			<span class="tiny muted">Start coil: {si(L0, 'H')}</span>
		</div>
	</div>

	<div class="controls">
		<label class="turns">
			<span class="small">Turns <b class="mono">{turns}</b></span>
			<input type="range" min="5" max="30" step="1" bind:value={turns} aria-label="Number of turns" />
		</label>
		<div class="grp">
			<span class="small">Diameter</span>
			<div class="seg" role="group" aria-label="Coil diameter">
				{#each [1, 2, 3] as d (d)}
					<button class={{ on: diameterCm === d }} aria-pressed={diameterCm === d} onclick={() => (diameterCm = d)}>{d} cm</button>
				{/each}
			</div>
		</div>
		<div class="grp">
			<span class="small">Winding</span>
			<div class="seg" role="group" aria-label="Turn spacing">
				<button class={{ on: winding === 'tight' }} aria-pressed={winding === 'tight'} onclick={() => (winding = 'tight')}>Tight</button>
				<button class={{ on: winding === 'spaced' }} aria-pressed={winding === 'spaced'} onclick={() => (winding = 'spaced')}>Spaced out</button>
			</div>
		</div>
		<div class="grp">
			<span class="small">Core</span>
			<div class="seg" role="group" aria-label="Core material">
				{#each ['air', 'ferrite', 'brass'] as c (c)}
					<button class={{ on: core === c }} aria-pressed={core === c} onclick={() => (core = c as Core)}>{c[0].toUpperCase() + c.slice(1)}</button>
				{/each}
			</div>
		</div>
	</div>

	<div class="bottom">
		<figure class="circ">
			<figcaption class="cap">Test circuit</figcaption>
			<svg viewBox="0 0 300 190" role="img" aria-label="A cell, a switch, a current meter and your coil in a loop. Switch {closed ? 'closed' : 'open'}.{spark ? ' A spark jumps across the switch.' : ''}">
				<!-- loop: cell on the left, switch on top, coil on the right, meter on the bottom -->
				<line x1="40" y1="30" x2="40" y2="82" class="w" />
				<line x1="40" y1="108" x2="40" y2="160" class="w" />
				<line x1="22" y1="82" x2="58" y2="82" class="w thick" />
				<line x1="31" y1="92" x2="49" y2="92" class="w fat" />
				<text x="64" y="80" class="lbl">+</text>
				<text x="16" y="124" class="lbl" text-anchor="middle">cell</text>
				<line x1="40" y1="30" x2="110" y2="30" class="w" />
				<circle cx="110" cy="30" r="3.5" class="node" />
				<circle cx="160" cy="30" r="3.5" class="node" />
				{#if closed}
					<line x1="110" y1="30" x2="160" y2="30" class="w lever" />
				{:else}
					<line x1="110" y1="30" x2="154" y2="6" class="w lever" />
				{/if}
				<text x="135" y={closed ? 50 : 50} text-anchor="middle" class="lbl">switch</text>
				{#if spark}
					<g class="spark">
						<path d="M136 28 l7 -12 l2 9 l8 -11 l-3 13 l8 -4" />
						<text x="190" y="14" class="lbl sparkt">back emf kick!</text>
					</g>
				{/if}
				<line x1="160" y1="30" x2="250" y2="30" class="w" />
				<line x1="250" y1="30" x2="250" y2="62" class="w" />
				<path d="M250 62 a8 8 0 0 1 0 16 a8 8 0 0 1 0 16 a8 8 0 0 1 0 16 a8 8 0 0 1 0 16" class="w coil" />
				<line x1="250" y1="126" x2="250" y2="160" class="w" />
				<text x="262" y="98" class="lbl">coil</text>
				{#if closed}
					<g class={['bemf', !changing && 'gone']}>
						<line x1="232" y1="72" x2="232" y2="112" />
						<path d="M226 80 l6 -10 l6 10 z" />
						<text x="224" y="128" text-anchor="end" class="lbl bemf-t">back emf</text>
						<text x="224" y="142" text-anchor="end" class="lbl bemf-t">pushes back</text>
					</g>
				{/if}
				<line x1="40" y1="160" x2="128" y2="160" class="w" />
				<circle cx="145" cy="160" r="16" class="meterc" />
				<text x="145" y="165" text-anchor="middle" class="lbl">A</text>
				<line x1="162" y1="160" x2="250" y2="160" class="w" />
				<text x="106" y="185" text-anchor="end" class="barl">current</text>
				<rect x="112" y="178" width="66" height="7" rx="3" class="bar-bg" />
				<rect x="112" y="178" width={66 * iNow} height="7" rx="3" class="bar" />
			</svg>
		</figure>
		<figure class="graph">
			<figcaption class="cap">Current after closing the switch <span class="tiny">(slow motion)</span></figcaption>
			<svg viewBox="0 0 360 210" role="img" aria-label="Graph of current against time. {closed ? `With your coil the current has reached ${Math.round(iNow * 100)} percent after ${Math.round(tNow * 1e6)} microseconds.` : 'Switch open.'}">
				{#each [0, 0.5, 1] as v (v)}
					<line x1={GX0} y1={gy(v)} x2={GX1} y2={gy(v)} class="grid" />
					<text x={GX0 - 6} y={gy(v) + 4} text-anchor="end" class="tick">{v * 100}</text>
				{/each}
				{#each [0, 10, 20, 30, 40] as t (t)}
					<text x={gx(t * 1e-6)} y={GY0 + 15} text-anchor="middle" class="tick">{t}</text>
				{/each}
				<line x1={GX0} y1={GY0} x2={GX1} y2={GY0} class="axis" />
				<line x1={GX0} y1={GY0} x2={GX0} y2={GY1 - 8} class="axis" />
				<text x={(GX0 + GX1) / 2} y={GY0 + 32} text-anchor="middle" class="axt">time after closing the switch (µs)</text>
				<text x="14" y={(GY0 + GY1) / 2} text-anchor="middle" class="axt" transform="rotate(-90 14 {(GY0 + GY1) / 2})">current (% of final)</text>
				<path d="M{GX0} {GY0} L{GX0} {gy(1)} L{GX1} {gy(1)}" class="ref" />
				<text x={GX0 + 6} y={gy(1) - 6} class="lbl reft">without a coil: instantly full</text>
				{#if curve}
					<path d={curve} class={['coilline', !closed && 'old']} />
					{#if closed}
						<circle cx={gx(tNow)} cy={gy(iNow)} r="4.5" class="dot" />
					{/if}
					<text x={curveLabel.x} y={curveLabel.y} text-anchor={curveLabel.anchor} class="lbl coilt">{closed ? 'with your coil' : 'last run'}</text>
				{/if}
			</svg>
		</figure>
	</div>

	<div class="row" style="--gap: 0.6rem; align-items: center">
		<button class={['btn', 'small', closed ? '' : 'primary']} onclick={toggle}>{closed ? 'Open the switch' : 'Close the switch'}</button>
		<p class="small status" aria-live="polite"><AbbrText text={status} /></p>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	<p class="tiny muted">
		Inductance from a standard coil formula; the core factors are rough estimates (a brass slug lowers L at radio frequencies, which is where
		it is used). The graph replays the first 40 millionths of a second very slowly.
	</p>
</div>

<style>
	.top {
		display: grid;
		grid-template-columns: 1.6fr 1fr;
		gap: 0.75rem;
		align-items: center;
	}
	figure {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	svg {
		width: 100%;
		display: block;
	}
	.meter {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.35rem;
	}
	.k,
	.cap {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
	}
	.cap .tiny {
		text-transform: none;
		letter-spacing: 0;
		font-weight: 600;
	}
	.v {
		font-size: 1.6rem;
		font-weight: 800;
	}
	.controls {
		display: grid;
		grid-template-columns: 1.2fr auto auto auto;
		gap: 0.75rem 1rem;
		align-items: end;
		margin: 0.75rem 0;
	}
	.turns,
	.grp {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.seg {
		display: inline-flex;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
		flex-wrap: wrap;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.88rem;
		font-weight: 700;
		padding: 0.3rem 0.65rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.bottom {
		display: grid;
		grid-template-columns: 1fr 1.25fr;
		gap: 0.75rem;
		margin-bottom: 0.6rem;
	}
	/* coil picture */
	.front {
		stroke: var(--accent);
		stroke-width: 2.6;
		stroke-linecap: round;
	}
	.back {
		stroke: var(--accent);
		stroke-opacity: 0.35;
		stroke-width: 2;
		stroke-linecap: round;
	}
	.core.ferrite {
		fill: var(--ink-2);
		fill-opacity: 0.55;
	}
	.core.brass {
		fill: var(--glow);
		stroke: var(--accent-ink);
		stroke-width: 1;
	}
	.core.front {
		fill-opacity: 0;
		stroke: none;
	}
	.dim {
		stroke: var(--muted);
		stroke-width: 1.2;
	}
	.lbl {
		font: 600 12px var(--font-sans);
		fill: var(--ink);
	}
	.core-l {
		font-size: 11px;
		fill: var(--ink-2);
	}
	/* circuit */
	.w {
		stroke: var(--ink);
		stroke-width: 2;
		fill: none;
		stroke-linecap: round;
	}
	.w.thick {
		stroke-width: 2.5;
	}
	.w.fat {
		stroke-width: 5;
	}
	.node {
		fill: var(--ink);
	}
	.lever {
		stroke-width: 2.5;
	}
	.meterc {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.bar-bg {
		fill: var(--surface-3);
	}
	.bar {
		fill: var(--series);
	}
	.spark path {
		fill: none;
		stroke: var(--bad);
		stroke-width: 3;
		stroke-linejoin: round;
		animation: flash 0.25s steps(2) 4;
	}
	.sparkt {
		fill: var(--bad);
		font-weight: 800;
	}
	.bemf line {
		stroke: var(--series-2);
		stroke-width: 3;
	}
	.bemf path {
		fill: var(--series-2);
	}
	.bemf-t {
		fill: var(--series-2);
		font-size: 11px;
		font-weight: 800;
	}
	.bemf {
		transition: opacity 0.6s;
	}
	.bemf.gone {
		opacity: 0;
	}
	.barl {
		font: 600 10px var(--font-sans);
		fill: var(--muted);
	}
	@keyframes flash {
		50% {
			opacity: 0.2;
		}
	}
	/* graph */
	.grid {
		stroke: var(--line);
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.axt {
		font: 600 11px var(--font-sans);
		fill: var(--muted);
	}
	.ref {
		fill: none;
		stroke: var(--muted);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.reft {
		fill: var(--muted);
		font-size: 11px;
	}
	.coilline {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.coilline.old {
		stroke-opacity: 0.45;
	}
	.coilt {
		fill: var(--series);
		font-weight: 800;
	}
	.dot {
		fill: var(--series);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.status {
		margin: 0;
		flex: 1;
		min-width: 14rem;
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.75rem 0 0.4rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.top,
		.bottom,
		.controls {
			grid-template-columns: 1fr;
		}
	}
</style>
