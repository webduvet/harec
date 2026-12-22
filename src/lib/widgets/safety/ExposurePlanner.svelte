<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import {
		ANTENNAS,
		POWERS,
		SCENE,
		LIMIT,
		nearOf,
		fieldAt,
		reach,
		personRatio,
		groundRatio,
		balconyRatio,
		houseRatio,
		unsafeGround,
		type AntennaId
	} from '#lib/content/data/safety-exposure';

	const w = useWidget();
	let h = $state(6);
	let watts = $state(400);
	let ant = $state<AntennaId>('yagi');
	let probe = $state<{ x: number; y: number } | null>(null);
	let doubled = $state<{ from: number; to: number } | null>(null);

	// plot: −6…40 m across, 0…16 m up, same scale both ways
	const L = 36;
	const S = 556 / (SCENE.xMax - SCENE.xMin);
	const GROUND_Y = 16 + SCENE.yMax * S;
	const X = (m: number) => L + (m - SCENE.xMin) * S;
	const Y = (m: number) => GROUND_Y - m * S;

	const ground = $derived(groundRatio(watts, ant, h));
	const balcony = $derived(balconyRatio(watts, ant, h));
	const house = $derived(houseRatio(watts, ant, h));
	const allSafe = $derived(ground <= 1 && balcony <= 1 && house <= 1);
	const bad = $derived(unsafeGround(watts, ant, h));
	/** the longest stretch of unsafe ground gets the label */
	const widest = $derived(bad.length ? bad.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a)) : null);
	const near = $derived(nearOf(ant));
	/** "over the limit here" goes on the widest unsafe stretch, moved aside if a person would cover it */
	const groundLabelX = $derived.by(() => {
		if (!widest) return 0;
		const mid = (widest[0] + widest[1]) / 2;
		const half = 4.6; // half the width of the words, m
		const free = (x: number) => x >= -1.5 && SCENE.walkers.every((p) => Math.abs(p - x) >= half);
		return [mid, ...SCENE.walkers.flatMap((p) => [p - half, p + half])].filter(free).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0] ?? mid;
	});

	const zone = $derived.by(() => {
		const pts: string[] = [];
		for (let k = 0; k <= 360; k++) {
			const th = (k / 360) * 2 * Math.PI - Math.PI;
			const r = reach(watts, ant, th);
			pts.push(`${X(r * Math.cos(th)).toFixed(1)},${Y(h + r * Math.sin(th)).toFixed(1)}`);
		}
		return 'M' + pts.join(' L') + ' Z';
	});
	const tip = $derived(reach(watts, ant, 0));
	/** highest point of the zone in front of the mast (the dipole's label sits above its lobe) */
	const crest = $derived.by(() => {
		let best = { x: 0, y: h };
		for (let k = 0; k <= 90; k++) {
			const th = (k / 180) * Math.PI;
			const r = reach(watts, ant, th);
			const y = h + r * Math.sin(th);
			if (y > best.y) best = { x: r * Math.cos(th), y };
		}
		return best;
	});

	const people = $derived([
		...SCENE.walkers.map((x) => ({ x, y0: 0, r: personRatio(watts, ant, h, x, 0) })),
		// the neighbour stands for anyone on the balcony, so the mark follows the worst spot on it
		{ x: SCENE.neighbour, y0: SCENE.balcony.y, r: balconyRatio(watts, ant, h) }
	]);

	const probeE = $derived(probe ? fieldAt(watts, ant, probe.x, probe.y - h) : 0);
	const probeD = $derived(probe ? Math.hypot(probe.x, probe.y - h) : 0);
	const inPlot = (p: { x: number; y: number }) => p.x >= SCENE.xMin && p.x <= SCENE.xMax && p.y >= 0 && p.y <= SCENE.yMax;
	const doubleTarget = $derived(probe ? { x: probe.x * 2, y: h + (probe.y - h) * 2 } : null);
	const canDouble = $derived(!!doubleTarget && inPlot(doubleTarget) && probeD >= near);

	let svgEl = $state<SVGSVGElement>();
	function drop(e: PointerEvent) {
		const m = svgEl?.getScreenCTM();
		if (!m) return;
		const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
		const pt = { x: SCENE.xMin + (p.x - L) / S, y: (GROUND_Y - p.y) / S };
		if (!inPlot(pt)) return;
		probe = { x: Math.round(pt.x * 10) / 10, y: Math.round(pt.y * 10) / 10 };
		doubled = null;
	}
	let twice = $state(false);
	function double() {
		if (!probe || !doubleTarget || !canDouble) return;
		const before = probeE;
		const d0 = probeD;
		probe = doubleTarget;
		doubled = { from: before, to: fieldAt(watts, ant, probe.x, probe.y - h) };
		if (d0 >= near) twice = true;
	}
	// the field under a fixed probe changes when the set-up changes, so the doubling result goes stale
	function setWatts(p: number) {
		watts = p;
		doubled = null;
	}
	function setAnt(a: AntennaId) {
		ant = a;
		doubled = null;
	}

	const MISSIONS = [
		{ id: 'ground', text: '400 W into the Yagi: raise the mast until nobody on the ground is over the limit.', test: () => watts === 400 && ant === 'yagi' && ground <= 1 },
		{ id: 'upstairs', text: 'Keep 400 W: raise the mast until the balcony and the house are safe too.', test: () => watts === 400 && ant === 'yagi' && allSafe },
		{ id: 'power', text: 'Put the Yagi back at 8 m. What is the most power on the list that keeps everyone safe?', test: () => h === 8 && ant === 'yagi' && watts === 50 && allSafe },
		{ id: 'double', text: 'Drop a probe outside the dotted circle, then double the distance. What happens to the field?', test: () => twice }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const pc = (r: number) => `${Math.round(r * 100)} %`;
	const verdict = (r: number) => (r > 1 ? `over the limit (${pc(r)})` : `safe (${pc(r)} of the limit)`);
	const label = $derived(
		`${ANTENNAS[ant].label} on a ${h} metre mast, ${watts} watts average. Ground: ${verdict(ground)}. Balcony: ${verdict(balcony)}. House: ${verdict(house)}.`
	);
	const fmtE = (e: number) => (e >= 100 ? Math.round(e).toString() : e.toFixed(1));
</script>

<div class="ep">
	<div class="controls">
		<label>
			<span class="small">Mast height <b class="mono">{h} m</b></span>
			<input type="range" min={SCENE.hMin} max={SCENE.hMax} step="1" bind:value={h} oninput={() => (doubled = null)} aria-label="Mast height in metres" />
		</label>
		<div>
			<span class="small lbl">Average power</span>
			<div class="opts">
				{#each POWERS as p (p)}
					<button class={['btn', 'small', 'mono', watts === p && 'primary']} aria-pressed={watts === p} onclick={() => setWatts(p)}>{p} W</button>
				{/each}
			</div>
		</div>
		<div>
			<span class="small lbl">Antenna</span>
			<div class="opts">
				{#each Object.entries(ANTENNAS) as [id, a] (id)}
					<button class={['btn', 'small', ant === id && 'primary']} aria-pressed={ant === id} onclick={() => setAnt(id as AntennaId)} title={a.note}>{a.label}</button>
				{/each}
			</div>
			<span class="tiny muted">{ANTENNAS[ant].note}</span>
		</div>
	</div>

	<svg
		bind:this={svgEl}
		viewBox="0 0 600 262"
		role="img"
		aria-label={label}
		onpointerdown={drop}
	>
		<defs>
			<clipPath id="ep-plot"><rect x={L} y={Y(SCENE.yMax)} width={X(SCENE.xMax) - L} height={SCENE.yMax * S} /></clipPath>
		</defs>
		<!-- axes -->
		{#each [0, 4, 8, 12, 16] as m (m)}
			<line x1={L - 4} y1={Y(m)} x2={L} y2={Y(m)} class="tick" />
			<text x={L - 6} y={Y(m) + 3.5} class="tk" text-anchor="end">{m}</text>
		{/each}
		<text x="10" y={Y(8)} class="tk" text-anchor="middle" transform="rotate(-90 10 {Y(8)})">height (m)</text>
		{#each [-5, 0, 5, 10, 15, 20, 25, 30, 35, 40] as m (m)}
			<line x1={X(m)} y1={GROUND_Y} x2={X(m)} y2={GROUND_Y + 4} class="tick" />
			<text x={X(m)} y={GROUND_Y + 15} class="tk" text-anchor="middle">{m}</text>
		{/each}
		<text x={X(17)} y={GROUND_Y + 30} class="tk" text-anchor="middle">distance from the mast (m)</text>

		<!-- house and balcony -->
		<rect x={X(SCENE.house.x0)} y={Y(SCENE.house.roof)} width={(SCENE.house.x1 - SCENE.house.x0) * S} height={SCENE.house.roof * S} class={['house', house > 1 && 'hit']} />
		{#each [2, 5] as wx (wx)}
			<!-- ground-floor windows sit high enough to leave room for the "over the limit here" label -->
			{#each [1.5, 3.9] as wy (wy)}
				<rect x={X(SCENE.house.x0 + wx)} y={Y(wy + 1.2)} width={1.6 * S} height={1.2 * S} class="window" />
			{/each}
		{/each}
		<text x={X((SCENE.house.x0 + SCENE.house.x1) / 2)} y={Y(SCENE.house.roof) - 4} class="lab" text-anchor="middle">neighbour’s house</text>
		<rect x={X(SCENE.balcony.x0)} y={Y(SCENE.balcony.y)} width={(SCENE.balcony.x1 - SCENE.balcony.x0) * S} height="4" class="slab" />
		<line x1={X(SCENE.balcony.x0)} y1={Y(SCENE.balcony.y)} x2={X(SCENE.balcony.x0)} y2={Y(SCENE.balcony.y + 1)} class="rail" />
		<line x1={X(SCENE.balcony.x0)} y1={Y(SCENE.balcony.y + 1)} x2={X(SCENE.balcony.x1)} y2={Y(SCENE.balcony.y + 1)} class="rail" />

		<!-- ground -->
		<line x1={L} y1={GROUND_Y} x2={X(SCENE.xMax)} y2={GROUND_Y} class="ground" />
		{#each bad as [a, b] (a)}
			<line x1={X(a)} y1={GROUND_Y - 1} x2={X(b)} y2={GROUND_Y - 1} class="badground" />
		{/each}
		{#if widest}
			<text x={X(groundLabelX)} y={GROUND_Y - 6} class="lab bad-t" text-anchor="middle">over the limit here</text>
		{/if}
		<text x={X(-3)} y={GROUND_Y + 30} class="lab" text-anchor="middle">your garden</text>
		<text x={X(36.5)} y={GROUND_Y - 4} class="lab" text-anchor="middle">footpath</text>

		<!-- keep-out zone and near field -->
		<g clip-path="url(#ep-plot)">
			<path d={zone} class="zone" />
		</g>
		<circle cx={X(0)} cy={Y(h)} r={near * S} class="near" />
		{#if ant === 'dipole' && Y(crest.y) - 6 >= Y(SCENE.yMax) + 12}
			<text x={X(Math.max(crest.x, 2))} y={Y(crest.y) - 6} class="lab bad-t extra" text-anchor="middle">over the limit inside</text>
		{:else if ant === 'dipole'}
			<text x={X(Math.max(tip, 2)) + 4} y={Y(h) + 4} class="lab bad-t extra">over the limit inside</text>
		{:else if tip < SCENE.xMax - 6}
			<text x={X(tip) + 4} y={Y(h) - 10} class="lab bad-t extra">over the limit inside</text>
		{:else}
			<text x={X(SCENE.xMax) - 2} y={Y(h) - 6} class="lab bad-t extra" text-anchor="end">over the limit inside</text>
		{/if}

		<!-- mast and antenna -->
		<line x1={X(0)} y1={GROUND_Y} x2={X(0)} y2={Y(ant === 'yagi' ? h : h - 0.6)} class="mast" />
		{#if ant === 'yagi'}
			<line x1={X(-1)} y1={Y(h)} x2={X(2.6)} y2={Y(h)} class="boom" />
			{#each Array.from({ length: 8 }, (_, i) => -1 + i * 0.5) as ex (ex)}
				<line x1={X(ex)} y1={Y(h) - (ex < -0.6 ? 7 : 5)} x2={X(ex)} y2={Y(h) + (ex < -0.6 ? 7 : 5)} class="el" />
			{/each}
		{:else}
			<!-- half a wavelength at 144 MHz is about 1 m: two 0.5 m halves, fed in the middle -->
			<line x1={X(0)} y1={Y(h - 0.5)} x2={X(0)} y2={Y(h) + 1.5} class="dip" />
			<line x1={X(0)} y1={Y(h) - 1.5} x2={X(0)} y2={Y(h + 0.5)} class="dip" />
		{/if}
		<text x={X(0)} y={Y(h) - near * S - 4} class="lab extra" text-anchor="middle">near field</text>

		<!-- people -->
		{#each people as p, i (i)}
			{const over = $derived(p.r > 1)}
			<g class={['who', over && 'over']}>
				<circle cx={X(p.x)} cy={Y(p.y0 + 1.6)} r="3.2" />
				<line x1={X(p.x)} y1={Y(p.y0 + 1.4)} x2={X(p.x)} y2={Y(p.y0 + 0.7)} />
				<line x1={X(p.x)} y1={Y(p.y0 + 0.7)} x2={X(p.x - 0.35)} y2={Y(p.y0)} />
				<line x1={X(p.x)} y1={Y(p.y0 + 0.7)} x2={X(p.x + 0.35)} y2={Y(p.y0)} />
				<text x={X(p.x)} y={Y(p.y0 + 2.1)} class="mark" text-anchor="middle">{over ? '!' : '✓'}</text>
			</g>
		{/each}

		<!-- probe -->
		{#if probe}
			<line x1={X(0)} y1={Y(h)} x2={X(probe.x)} y2={Y(probe.y)} class="ray" />
			<circle cx={X(probe.x)} cy={Y(probe.y)} r="5" class="probe" />
			<line x1={X(probe.x) - 8} y1={Y(probe.y)} x2={X(probe.x) + 8} y2={Y(probe.y)} class="probe-x" />
			<line x1={X(probe.x)} y1={Y(probe.y) - 8} x2={X(probe.x)} y2={Y(probe.y) + 8} class="probe-x" />
		{/if}
	</svg>
	<p class="tiny muted cap">
		Tap the picture to drop a field probe. Rough estimate at 144 MHz, with an allowance for reflections off the ground; limit {LIMIT} V/m
		(the <Abbr t="ICNIRP" /> level for the general public at this frequency). Detailed computer modelling of this very set-up (an 8-element Yagi 8 m up,
		400 W average) found spots on the ground over the limit, and none at 50 W; this model is tuned to agree. Inside the dotted circle, the
		reactive near field, the estimate means nothing, and within about 12 m of a beam this long it is only rough. Real assessments model or
		measure.
	</p>

	<div class="status" aria-live="polite">
		<span class={['chip', ground > 1 ? 'bad' : 'ok']}>Ground: {verdict(ground)}</span>
		<span class={['chip', balcony > 1 ? 'bad' : 'ok']}>Balcony: {verdict(balcony)}</span>
		<span class={['chip', house > 1 ? 'bad' : 'ok']}>Inside the house: {verdict(house)}</span>
	</div>
	{#if probe}
		<p class="small mono probe-read">
			Probe: E = {fmtE(probeE)} V/m · {pc(probeE / LIMIT)} of the limit · {probeD.toFixed(1)} m from the antenna{#if probeD < near}{' '}· near field: don’t trust this number{/if}
		</p>
	{/if}
	{#if doubled}
		<p class="small good-t" aria-live="polite">Double the distance: {fmtE(doubled.from)} → {fmtE(doubled.to)} V/m. The field strength halved.</p>
	{:else if probe && !canDouble}
		<p class="small muted" aria-live="polite">
			{probeD < near
				? 'The probe is inside the near field, where this estimate means nothing. Drop it outside the dotted circle to try doubling the distance.'
				: 'Twice that distance would be off the picture. Drop the probe closer to the antenna to try doubling.'}
		</p>
	{/if}
	{#if h === 8 && ant === 'yagi' && allSafe && watts < 50 && !achieved.power}
		<p class="small note" aria-live="polite">Everyone is safe at {watts} W, but that is not the most you can run. Try the next power up.</p>
	{/if}
	{#if ant === 'dipole' && !allSafe}
		<p class="small note">A dipole spreads its power out, but at {watts} W from this low mast it still puts someone over the limit.</p>
	{:else if ant === 'dipole'}
		<p class="small note">Same power, no beam: the zone around the dipole is far smaller than the Yagi’s, which squeezes that power into one direction.</p>
	{/if}
	<div class="row" style="--gap: 0.4rem">
		<button class="btn small" onclick={double} disabled={!canDouble} title={canDouble ? 'Move the probe twice as far from the antenna, along the same line' : 'Drop a probe first, outside the near field and not too far out'}
			>Double the distance</button
		>
		<button class="btn small" onclick={() => ((probe = { x: SCENE.neighbour, y: SCENE.balcony.y + 1.6 }), (doubled = null))}>Probe the neighbour’s head</button>
		{#if probe}<button class="btn small ghost" onclick={() => ((probe = null), (doubled = null))}>Remove probe</button>{/if}
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.controls {
		display: grid;
		grid-template-columns: 1fr 1.6fr 1fr;
		gap: 0.75rem;
		align-items: start;
		margin-bottom: 0.5rem;
	}
	.controls label {
		display: flex;
		flex-direction: column;
	}
	.lbl {
		font-weight: 600;
		display: block;
	}
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		cursor: crosshair;
		touch-action: manipulation;
	}
	.tick {
		stroke: var(--muted);
	}
	.tk {
		font: 500 10px var(--font-mono);
		fill: var(--muted);
	}
	.lab {
		font: 600 10.5px var(--font-sans);
		fill: var(--ink-2);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
		stroke-linejoin: round;
	}
	.bad-t {
		fill: var(--bad);
		font-weight: 800;
	}
	.house {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.house.hit {
		stroke: var(--bad);
		stroke-width: 2.5;
	}
	.window {
		fill: var(--surface-3);
		stroke: var(--line-strong);
	}
	.slab {
		fill: var(--ink-2);
	}
	.rail {
		stroke: var(--ink-2);
		stroke-width: 1.2;
	}
	.ground {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.badground {
		stroke: var(--bad);
		stroke-width: 5;
		stroke-dasharray: 8 4;
	}
	.zone {
		fill: var(--bad);
		fill-opacity: 0.16;
		stroke: var(--bad);
		stroke-width: 1.5;
		stroke-dasharray: 5 3;
	}
	.near {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1;
		stroke-dasharray: 2 3;
	}
	.mast {
		stroke: var(--ink-2);
		stroke-width: 3;
	}
	.boom {
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.el {
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.dip {
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.who {
		stroke: var(--ok);
		stroke-width: 1.8;
		fill: var(--surface);
		stroke-linecap: round;
	}
	.who.over {
		stroke: var(--bad);
	}
	.mark {
		font: 800 10px var(--font-sans);
		fill: var(--ok);
		stroke: none;
	}
	.who.over .mark {
		fill: var(--bad);
	}
	.ray {
		stroke: var(--info);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}
	.probe {
		fill: var(--info);
		fill-opacity: 0.25;
		stroke: var(--info);
		stroke-width: 2;
	}
	.probe-x {
		stroke: var(--info);
		stroke-width: 1.2;
	}
	.cap {
		margin: 0.3rem 0;
	}
	.status {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin: 0.3rem 0;
	}
	.probe-read {
		margin: 0.3rem 0;
	}
	.good-t {
		color: var(--ok);
		font-weight: 600;
		margin: 0.2rem 0;
	}
	.note {
		background: var(--accent-soft);
		padding: 0.4rem 0.7rem;
		border-radius: var(--radius-sm);
		margin: 0.3rem 0;
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.6rem 0 0.25rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.controls {
			grid-template-columns: 1fr;
		}
		.lab {
			font-size: 15px;
		}
		.tk,
		.mark {
			font-size: 13px;
		}
		.extra {
			display: none;
		}
	}
</style>
