<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { project, wavePath } from '#lib/waves/radio-waves-figs';

	const w = useWidget();
	// The antenna is horizontal here (the figure above the widget shows a vertical one), so the electric field swings
	// across the path and the magnetic field up and down.
	// Wide screens: the direction arrows sit to the right of the wave. Narrow screens: a squarer drawing with the arrows
	// underneath and bigger lettering.
	let cw = $state(700);
	const narrow = $derived(cw < 560);
	const geo = $derived(
		narrow
			? { W: 440, H: 400, OX: 130, OY: 150, LEN: 200, LAM: 133, GX: 360, GY: 335, ANT: -64 }
			: { W: 640, H: 300, OX: 150, OY: 145, LEN: 330, LAM: 165, GX: 578, GY: 205, ANT: -78 }
	);
	const AMP_E = 76; // across the path
	const AMP_H = 62; // up and down
	const PROBE = $derived(1.25 * geo.LAM);
	const P = $derived(project(geo.OX, geo.OY));
	const G = $derived(project(geo.GX, geo.GY)); // direction arrows
	const STEP = 15;
	const SPEED = 60; // degrees per second: one cycle every 6 s

	let phase = $state(60); // E at the probe = cos(phase): starts at +50 %
	let playing = $state(false);
	const e = $derived(Math.sin(2 * Math.PI * 1.25 - (phase * Math.PI) / 180));
	const ePath = $derived(wavePath(geo.OX, geo.OY, geo.LEN, geo.LAM, AMP_E, 'across', phase));
	// negative: with E towards the viewer, H must start downwards so that E × H points along the path
	const hPath = $derived(wavePath(geo.OX, geo.OY, geo.LEN, geo.LAM, -AMP_H, 'up', phase));

	$effect(() => {
		if (!playing) return;
		let raf = 0;
		let last = performance.now();
		const tick = (now: number) => {
			phase = (phase + (Math.min(100, now - last) / 1000) * SPEED) % 360;
			last = now;
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	type Pick = '' | 'E' | 'H' | 'travel';
	const OPTIONS: { v: Pick; t: string }[] = [
		{ v: '', t: 'choose…' },
		{ v: 'E', t: 'electric field E (V/m)' },
		{ v: 'H', t: 'magnetic field H (A/m)' },
		{ v: 'travel', t: 'direction of travel' }
	];
	const RIGHT: Record<'A' | 'B' | 'C', Pick> = { A: 'H', B: 'E', C: 'travel' };
	let picks = $state<Record<'A' | 'B' | 'C', Pick>>({ A: '', B: '', C: '' });
	let checked = $state<null | 'right' | 'wrong'>(null);
	let labelled = $state(false);
	const hint = $derived.by(() => {
		if (picks.B !== 'E') return 'Look at the antenna: it lies flat, across the path. Far away, the electric field swings parallel to the wire that sent it.';
		if (picks.C !== 'travel') return 'Neither field points along the path: both swing across it, at right angles to the way the wave moves.';
		return 'E and H are at right angles to each other as well as to the path.';
	});
	function check() {
		const ok = (['A', 'B', 'C'] as const).every((k) => picks[k] === RIGHT[k]);
		checked = ok ? 'right' : 'wrong';
		if (ok) labelled = true;
	}

	const MISSIONS = [
		{ id: 'label', text: 'Label the three arrows A, B and C.', aha: 'E is parallel to the antenna wire, H is at right angles to E, and both are at right angles to the direction of travel.', test: () => labelled },
		{
			id: 'peak',
			text: 'Pause when the electric field at the probe is at its strongest (either way).',
			aha: 'Look at the H bar: the magnetic field is at its strongest at the same moment. They peak together.',
			test: () => labelled && !playing && Math.abs(e) >= 0.95
		},
		{
			id: 'zero',
			text: 'Pause when the electric field at the probe is zero.',
			aha: 'So is the magnetic field. At right angles in space, but in step in time: in phase.',
			test: () => labelled && !playing && Math.abs(e) <= 0.08
		}
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const [pX0, pY0] = $derived(P(PROBE, 0, 0));
	const probeOutline = $derived(
		[P(PROBE, 74, -94), P(PROBE, 74, 94), P(PROBE, -74, 94), P(PROBE, -74, -94)].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
	);
	const [probeLabX, probeLabY] = $derived(P(PROBE, 74, -94));
	const [eTipX, eTipY] = $derived(P(PROBE, 0, AMP_E * e));
	const [hTipX, hTipY] = $derived(P(PROBE, -AMP_H * e, 0));
	const pct = (v: number) => `${v >= 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)} %`;
	const [aEndX, aEndY] = $derived(G(0, 54, 0));
	const [bEndX, bEndY] = $derived(G(0, 0, 66));
	const [cEndX, cEndY] = $derived(G(40, 0, 0));
	const [gX, gY] = $derived(G(0, 0, 0));
	const [axEndX, axEndY] = $derived(P(geo.LEN + 12, 0, 0));
	// the antenna lies across the path, a little way behind the start of the wave
	const [antAX, antAY] = $derived(P(geo.ANT, 0, 62));
	const [antBX, antBY] = $derived(P(geo.ANT, 0, -62));
	const [antLabX, antLabY] = $derived(P(geo.ANT, 0, 0));
	// curve labels: beyond the far end of the wave, outside the space each curve swings through
	const [eLabX, eLabY] = $derived(P(geo.LEN + 10, 0, -(AMP_E + 36)));
	const [hLabX, hLabY] = $derived(P(geo.LEN + 10, AMP_H + 14, 0));
</script>

<div class="wa" bind:clientWidth={cw}>
	<svg
		viewBox="0 0 {geo.W} {geo.H}"
		class={{ narrow }}
		role="img"
		aria-label="A radio wave travelling to the right from a horizontal antenna. Two fields swing at right angles: wave 1 from side to side, wave 2 up and down. At the probe, wave 1 is at {pct(e)} and wave 2 at {pct(e)} of their peaks."
	>
		<defs>
			<marker id="wa-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto">
				<path d="M0 0L10 5L0 10z" class="headfill" />
			</marker>
		</defs>
		<!-- antenna -->
		<line x1={antAX} y1={antAY} x2={antBX} y2={antBY} class="ant" />
		{#each narrow ? ['transmitting', 'antenna', '(horizontal)'] : ['transmitting antenna', '(horizontal)'] as t, k (k)}
			<text x={antLabX} y={antLabY - (narrow ? 82 - k * 20 : 54 - k * 15)} text-anchor="middle" class="lab">{t}</text>
		{/each}
		<!-- travel axis -->
		<line x1={geo.OX} y1={geo.OY} x2={axEndX} y2={axEndY} class="axis" />
		<!-- probe plane -->
		<polygon points={probeOutline} class="plane" />
		<text x={probeLabX} y={probeLabY - 6} text-anchor="middle" class="lab">probe</text>
		<!-- the two waves -->
		<path d={hPath.stems} class="stems h" />
		<path d={hPath.d} class="wave h" />
		<path d={ePath.stems} class="stems e" />
		<path d={ePath.d} class="wave e" />
		<!-- values at the probe -->
		<line x1={pX0} y1={pY0} x2={hTipX} y2={hTipY} class="pv h" />
		<line x1={pX0} y1={pY0} x2={eTipX} y2={eTipY} class="pv e" />
		<circle cx={pX0} cy={pY0} r="3" class="dot" />
		<!-- curve labels -->
		{#if narrow}
			<!-- no room beyond the far end: stack both labels in the top right corner, H over E -->
			<text x={geo.W - 8} y="62" text-anchor="end" class={['clab', 'h']}>{labelled ? 'H' : 'wave 2'}</text>
			<text x={geo.W - 8} y="100" text-anchor="end" class={['clab', 'e']}>{labelled ? 'E' : 'wave 1'}</text>
		{:else}
			<text x={eLabX} y={eLabY + 6} text-anchor="middle" class={['clab', 'e']}>{labelled ? 'E' : 'wave 1'}</text>
			<text x={hLabX} y={hLabY} text-anchor="middle" class={['clab', 'h']}>{labelled ? 'H' : 'wave 2'}</text>
		{/if}
		<!-- direction arrows -->
		<line x1={gX} y1={gY} x2={aEndX} y2={aEndY} class="garrow" marker-end="url(#wa-head)" />
		<line x1={gX} y1={gY} x2={bEndX} y2={bEndY} class="garrow" marker-end="url(#wa-head)" />
		<line x1={gX} y1={gY} x2={cEndX} y2={cEndY} class="garrow" marker-end="url(#wa-head)" />
		<text x={aEndX} y={aEndY - 9} text-anchor="middle" class="glet">A</text>
		<text x={bEndX - 12} y={bEndY + 18} text-anchor="middle" class="glet">B</text>
		<text x={cEndX + 15} y={cEndY + 7} text-anchor="middle" class="glet">C</text>
		{#if narrow}
			<text x={gX - 120} y={gY - 8} text-anchor="middle" class="lab">three directions,</text>
			<text x={gX - 120} y={gY + 12} text-anchor="middle" class="lab">all at right angles</text>
		{:else}
			<text x={gX} y={gY + 70} text-anchor="middle" class="lab">three directions,</text>
			<text x={gX} y={gY + 83} text-anchor="middle" class="lab">all at right angles</text>
		{/if}
	</svg>
	<p class="tiny muted legend">
		<span class="key"><span class="sw e"></span> {labelled ? 'E, electric field' : 'wave 1'} (solid)</span>
		<span class="key"><span class="sw h"></span> {labelled ? 'H, magnetic field' : 'wave 2'} (dashed)</span>
		<span>· the wave moves to the right, away from the antenna</span>
	</p>

	<div class="bars" aria-live="polite">
		{#each [{ k: 'e', name: labelled ? 'E at the probe' : 'wave 1 at the probe' }, { k: 'h', name: labelled ? 'H at the probe' : 'wave 2 at the probe' }] as b (b.k)}
			<div class="bar">
				<span class="small">{b.name}</span>
				<div class="track" aria-hidden="true">
					<span class="mid"></span>
					<span class={['fill', b.k]} style="left: {e >= 0 ? 50 : 50 + e * 50}%; width: {Math.abs(e) * 50}%"></span>
				</div>
				<span class="mono small val">{pct(e)}</span>
			</div>
		{/each}
	</div>

	<div class="row" style="--gap: 0.4rem">
		<button class="btn small primary" onclick={() => (playing = !playing)} aria-pressed={playing}>{playing ? '⏸ Pause' : '▶ Play'}</button>
		<button class="btn small" onclick={() => (phase = (phase + STEP) % 360)} disabled={playing}>+1/24 cycle</button>
	</div>

	<div class="labels">
		<p class="small"><b>What does each arrow show?</b></p>
		<div class="sel">
			{#each ['A', 'B', 'C'] as const as k (k)}
				<label>
					<span class="letter">{k}</span>
					<select bind:value={picks[k]} onchange={() => (checked = null)} disabled={labelled} aria-label="Arrow {k} shows">
						{#each OPTIONS as o (o.v)}<option value={o.v}>{o.t}</option>{/each}
					</select>
				</label>
			{/each}
			{#if !labelled}
				<button class="btn small primary" onclick={check} disabled={!picks.A || !picks.B || !picks.C}>Check</button>
			{/if}
		</div>
		{#if checked === 'wrong' && !labelled}
			<p class="small bad" aria-live="polite">Not yet. {hint}</p>
		{:else if labelled}
			<p class="small good">✓ Right: wave 1, swinging parallel to the horizontal antenna, is the electric field E; wave 2 is the magnetic field H.</p>
		{/if}
	</div>

	<ul class="missions">
		{#each MISSIONS as m, i (m.id)}
			<li class={{ done: achieved[m.id], wait: i > 0 && !labelled }}>
				<span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span>
				<span>{m.text}{#if i > 0 && !labelled}{' '}<i class="tiny muted">(label the arrows first)</i>{/if}{#if achieved[m.id]}<span class="aha">{m.aha}</span>{/if}</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	svg {
		width: 100%;
		max-width: 720px;
		display: block;
		margin: 0 auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.ant {
		stroke: var(--ink);
		stroke-width: 5;
		stroke-linecap: round;
	}
	.axis {
		stroke: var(--muted);
		stroke-width: 1.5;
	}
	.plane {
		fill: var(--ink);
		fill-opacity: 0.04;
		stroke: var(--ink-2);
		stroke-dasharray: 2 4;
	}
	.wave {
		fill: none;
		stroke-width: 2.5;
	}
	.wave.e {
		stroke: var(--series);
	}
	.wave.h {
		stroke: var(--series-2);
		stroke-dasharray: 7 4;
	}
	.stems {
		stroke-width: 1;
		stroke-opacity: 0.5;
	}
	.stems.e {
		stroke: var(--series);
	}
	.stems.h {
		stroke: var(--series-2);
	}
	.pv {
		stroke-width: 4;
		stroke-linecap: round;
	}
	.pv.e {
		stroke: var(--series);
	}
	.pv.h {
		stroke: var(--series-2);
	}
	.dot {
		fill: var(--ink);
	}
	.lab {
		font: 600 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.clab {
		font: 800 16px var(--font-sans);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
	}
	.clab.e {
		fill: var(--series);
	}
	.clab.h {
		fill: var(--series-2);
	}
	.garrow {
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.headfill {
		fill: var(--ink);
	}
	.glet {
		font: 800 19px var(--font-sans);
		fill: var(--ink);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		margin: 0.3rem 0 0.5rem;
	}
	.key {
		white-space: nowrap;
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
	}
	.key + .key {
		margin-left: 0.4rem;
	}
	.sw {
		display: inline-block;
		width: 18px;
		border-top: 3px solid var(--series);
	}
	.sw.h {
		border-top: 3px dashed var(--series-2);
	}
	/* narrow screens: the drawing is shrunk, so its lettering is drawn larger */
	.narrow .lab {
		font-size: 18px;
	}
	.narrow .clab {
		font-size: 22px;
	}
	.narrow .glet {
		font-size: 26px;
	}
	.bars {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem 1.2rem;
		margin-bottom: 0.6rem;
	}
	.bar {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 0.5rem;
	}
	.track {
		position: relative;
		height: 14px;
		background: var(--surface-3);
		border-radius: 7px;
		overflow: hidden;
	}
	.mid {
		position: absolute;
		left: 50%;
		top: 0;
		bottom: 0;
		width: 2px;
		margin-left: -1px;
		background: var(--ink-2);
		z-index: 1;
	}
	.fill {
		position: absolute;
		top: 2px;
		bottom: 2px;
		border-radius: 4px;
	}
	.fill.e {
		background: var(--series);
	}
	.fill.h {
		background: repeating-linear-gradient(90deg, var(--series-2) 0 7px, transparent 7px 10px);
	}
	.val {
		min-width: 3.6rem;
		text-align: right;
	}
	.labels {
		margin-top: 0.8rem;
		padding: 0.6rem 0.8rem;
		border: 1px dashed var(--line-strong);
		border-radius: var(--radius-sm);
	}
	.labels p {
		margin: 0 0 0.4rem;
	}
	.sel {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 0.9rem;
		align-items: center;
	}
	.sel label {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}
	.sel select {
		width: auto;
	}
	.letter {
		font-weight: 800;
	}
	.bad {
		color: var(--bad);
		margin-top: 0.5rem !important;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
		margin-top: 0.5rem !important;
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.75rem 0 0.25rem;
		display: grid;
		gap: 0.35rem;
	}
	.missions li {
		display: flex;
		gap: 0.45rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	.missions li.wait {
		opacity: 0.75;
	}
	.aha {
		display: block;
		font-weight: 400;
		font-size: 0.85rem;
		color: var(--ink-2);
	}
	@media (max-width: 640px) {
		.bars {
			grid-template-columns: 1fr;
		}
	}
</style>
