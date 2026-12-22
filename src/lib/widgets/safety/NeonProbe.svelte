<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { levelsAt, neonGlow, ARC_AT, TOUCH_HEIGHT, type AntennaKind } from '#lib/content/data/safety-antenna';

	const w = useWidget();
	const TABS: { id: AntennaKind; label: string }[] = [
		{ id: 'dipole', label: 'Half-wave dipole' },
		{ id: 'vertical', label: 'Quarter-wave vertical' },
		{ id: 'inverted-v', label: 'Inverted-V' }
	];
	let kind = $state<AntennaKind>('dipole');
	let pos = $state(0.3);
	let endH = $state(1.5);
	let curves = $state(false);

	// geometry (SVG units). Inverted-V: 22 px per metre above the ground at y = 240.
	const GROUND = 240;
	const PX_M = 22;
	const yOf = (m: number) => GROUND - m * PX_M;
	const APEX = { x: 300, y: yOf(8) };
	type Pt = { x: number; y: number };

	/** point on the antenna, and the unit normal pointing to the side where the probe is held */
	function geom(k: AntennaKind, p: number, h: number): { pt: Pt; n: Pt } {
		if (k === 'dipole') return { pt: { x: 80 + 440 * p, y: 90 }, n: { x: 0, y: -1 } };
		if (k === 'vertical') return { pt: { x: 300, y: 226 - 180 * p }, n: { x: -1, y: 0 } };
		const end = p <= 0.5 ? { x: 80, y: yOf(h) } : { x: 520, y: yOf(h) };
		const t = p <= 0.5 ? 1 - p / 0.5 : (p - 0.5) / 0.5; // 0 at the apex, 1 at the end
		const pt = { x: APEX.x + (end.x - APEX.x) * t, y: APEX.y + (end.y - APEX.y) * t };
		const dx = end.x - APEX.x;
		const dy = end.y - APEX.y;
		const len = Math.hypot(dx, dy);
		// normal pointing upwards (away from the garden)
		let n = { x: dy / len, y: -dx / len };
		if (n.y > 0) n = { x: -n.x, y: -n.y };
		return { pt, n };
	}

	const lv = $derived(levelsAt(kind, pos));
	const g = $derived(geom(kind, pos, endH));
	const glow = $derived(neonGlow(lv.v));
	const probeSide = $derived(g.n);
	const head = $derived({ x: g.pt.x + probeSide.x * 26, y: g.pt.y + probeSide.y * 26 });
	const pct = (x: number) => Math.round(x * 100);

	// the full curves: a separate chart, position along the antenna across, level up
	const CX = (p: number) => 40 + 440 * p;
	const CY = (l: number) => 112 - 84 * l;
	function curve(which: 'v' | 'i'): string {
		const pts: string[] = [];
		for (let k = 0; k <= 100; k++) {
			const p = k / 100;
			pts.push(`${CX(p).toFixed(1)},${CY(levelsAt(kind, p)[which]).toFixed(1)}`);
		}
		return 'M' + pts.join(' L');
	}
	const vPath = $derived(curve('v'));
	const iPath = $derived(curve('i'));
	const lowEnds = $derived(kind === 'inverted-v' && endH < TOUCH_HEIGHT);

	let svgEl = $state<SVGSVGElement>();
	function fromPointer(e: PointerEvent) {
		if (!svgEl) return;
		const m = svgEl.getScreenCTM();
		if (!m) return;
		const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
		let best = 0;
		let bestD = Infinity;
		for (let k = 0; k <= 200; k++) {
			const q = geom(kind, k / 200, endH).pt;
			const d = Math.hypot(q.x - p.x, q.y - p.y);
			if (d < bestD) {
				bestD = d;
				best = k / 200;
			}
		}
		if (bestD < 70) pos = best;
	}
	let dragging = false;

	const MISSIONS = [
		{ id: 'dends', text: 'Dipole: find where the neon glows brightest.', test: () => kind === 'dipole' && (pos <= 0.05 || pos >= 0.95) },
		{ id: 'dcentre', text: 'Dipole: find where the RF current is highest.', test: () => kind === 'dipole' && Math.abs(pos - 0.5) <= 0.05 },
		{ id: 'vtop', text: 'Quarter-wave vertical: find where the neon glows brightest.', test: () => kind === 'vertical' && pos >= 0.95 },
		{ id: 'vends', text: `Inverted-V: raise the ends out of reach, at least ${TOUCH_HEIGHT} m above the garden.`, test: () => kind === 'inverted-v' && endH >= TOUCH_HEIGHT }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) {
			curves = true;
			w.complete();
		}
	});

	const where = $derived(
		kind === 'vertical' ? `${pct(pos)} % of the way from the base to the top` : pos === 0.5 ? 'at the centre' : `${pct(pos)} % of the way along from the left end`
	);
</script>

<div class="np">
	<div class="tabs" role="tablist" aria-label="Antenna">
		{#each TABS as t (t.id)}
			<button role="tab" aria-selected={kind === t.id} class={['btn', 'small', kind === t.id && 'primary']} onclick={() => (kind = t.id)}>{t.label}</button>
		{/each}
	</div>

	<svg
		bind:this={svgEl}
		viewBox="0 0 600 260"
		role="img"
		aria-label="{TABS.find((t) => t.id === kind)?.label}, probe {where}: RF voltage {pct(lv.v)} percent of maximum, RF current {pct(lv.i)} percent."
		onpointerdown={(e) => {
			dragging = true;
			(e.currentTarget as Element).setPointerCapture?.(e.pointerId);
			fromPointer(e);
		}}
		onpointermove={(e) => dragging && fromPointer(e)}
		onpointerup={() => (dragging = false)}
		onpointercancel={() => (dragging = false)}
	>
		<line x1="0" y1={GROUND} x2="600" y2={GROUND} class="ground" />
		<text x="590" y={GROUND + 14} class="t" text-anchor="end">ground</text>

		{#if kind === 'dipole'}
			<line x1="50" y1="80" x2="50" y2={GROUND} class="pole" />
			<line x1="550" y1="80" x2="550" y2={GROUND} class="pole" />
			<line x1="50" y1="90" x2="74" y2="90" class="rope" />
			<line x1="526" y1="90" x2="550" y2="90" class="rope" />
			<line x1="80" y1="90" x2="520" y2="90" class="wire" />
			<rect x="294" y="84" width="12" height="12" rx="2" class="feed" />
			<line x1="300" y1="96" x2="300" y2={GROUND} class="coax" />
			<text x="306" y="200" class="t">coax to the radio</text>
			<!-- labels sit below the wire: the probe is held above it -->
			<text x="310" y="114" class="t">feed point</text>
			<text x="80" y="114" class="t" text-anchor="middle">end</text>
			<text x="520" y="114" class="t" text-anchor="middle">end</text>
		{:else if kind === 'vertical'}
			<line x1="300" y1="46" x2="300" y2="226" class="wire" />
			<rect x="294" y="226" width="12" height="10" rx="2" class="feed" />
			{#each [-1, 1] as s (s)}
				<line x1="300" y1="234" x2={300 + s * 120} y2={GROUND} class="radial" />
			{/each}
			<line x1="306" y1="232" x2="420" y2="232" class="coax" />
			<text x="232" y="230" class="t" text-anchor="end">feed point</text>
			<text x="314" y="50" class="t">top</text>
			<text x="380" y="254" class="t" text-anchor="middle">radials on the ground</text>
		{:else}
			{#each [0, 2, 4, 6, 8] as m (m)}
				<line x1="33" y1={yOf(m)} x2="39" y2={yOf(m)} class="tick" />
				<text x="30" y={yOf(m) + 4} class="t tk" text-anchor="end">{m} m</text>
			{/each}
			<line x1="39" y1={yOf(0)} x2="39" y2={yOf(8)} class="tick" />
			<line x1="44" y1={yOf(TOUCH_HEIGHT)} x2="590" y2={yOf(TOUCH_HEIGHT)} class="reach" />
			<text x="596" y={yOf(TOUCH_HEIGHT) - 5} class="t tk ok-t" text-anchor="end">{TOUCH_HEIGHT} m reach</text>
			<line x1="300" y1={APEX.y} x2="300" y2={GROUND} class="pole" />
			<line x1="80" y1={yOf(endH)} x2="300" y2={APEX.y} class={['wire', lowEnds && 'low']} />
			<line x1="300" y1={APEX.y} x2="520" y2={yOf(endH)} class={['wire', lowEnds && 'low']} />
			<line x1="80" y1={yOf(endH)} x2="80" y2={GROUND} class="rope" />
			<line x1="520" y1={yOf(endH)} x2="520" y2={GROUND} class="rope" />
			<rect x="294" y={APEX.y - 6} width="12" height="12" rx="2" class="feed" />
			<text x="310" y={APEX.y - 8} class="t">feed point, top of an 8 m mast</text>
			<!-- a person in the garden, 1.8 m tall, near the left end -->
			<circle cx="104" cy={yOf(1.62)} r="5" class="person" />
			<line x1="104" y1={yOf(1.5)} x2="104" y2={yOf(0.8)} class="body" />
			<line x1="104" y1={yOf(0.8)} x2="98" y2={GROUND} class="body" />
			<line x1="104" y1={yOf(0.8)} x2="110" y2={GROUND} class="body" />
			<line x1="104" y1={yOf(1.4)} x2="114" y2={yOf(2.1)} class="body" />
			{#if lowEnds}
				<text x="510" y={yOf(endH) + 18} class="t bad-t" text-anchor="end">ends can be touched!</text>
			{/if}
		{/if}


		<!-- the probe: an insulated rod holding a neon bulb near the wire; the glow stays clear of the height axis -->
		<defs>
			<clipPath id="np-clip"><rect x="44" y="0" width="556" height={GROUND} /></clipPath>
		</defs>
		<line x1={g.pt.x + probeSide.x * 6} y1={g.pt.y + probeSide.y * 6} x2={head.x} y2={head.y} class="rod" />
		<circle cx={head.x} cy={head.y} r={9 + glow * 20} class="glow" style="opacity: {glow * 0.75}" clip-path="url(#np-clip)" />
		<circle cx={head.x} cy={head.y} r="7" class={['bulb', glow > 0 && 'lit']} />
		{#if lv.v >= ARC_AT}
			<text x={Math.min(Math.max(head.x + probeSide.x * 60, 92), 508)} y={head.y + probeSide.y * 34 + 4} class="t bad-t halo" text-anchor="middle">arc risk!</text>
		{/if}
		<circle cx={g.pt.x} cy={g.pt.y} r="4" class="spot" />
	</svg>

	{#if kind === 'inverted-v'}
		<p class="tiny muted cap">Green dashed line: {TOUCH_HEIGHT} m above the garden, out of anyone’s reach. The person is 1.8 m tall.</p>
	{/if}

	{#if curves}
		<svg class="chart" viewBox="0 0 600 134" role="img" aria-label="RF voltage and current along the whole {TABS.find((t) => t.id === kind)?.label.toLowerCase()}: {kind === 'vertical' ? 'current highest at the base, voltage highest at the top' : 'current highest at the centre, voltage highest at both ends'}.">
			<line x1={CX(0)} y1={CY(0)} x2={CX(1)} y2={CY(0)} class="axis" />
			<line x1={CX(0)} y1={CY(0)} x2={CX(0)} y2={CY(1)} class="axis" />
			<text x={CX(0) - 6} y={CY(1) + 4} class="t tk" text-anchor="end">max</text>
			<text x={CX(0) - 6} y={CY(0) + 4} class="t tk" text-anchor="end">0</text>
			{#if kind === 'vertical'}
				<text x={CX(0)} y="128" class="t" text-anchor="start">base (feed point)</text>
				<text x={CX(1)} y="128" class="t" text-anchor="end">top</text>
			{:else}
				<text x={CX(0)} y="128" class="t" text-anchor="start">left end</text>
				<text x={CX(0.5)} y="128" class="t" text-anchor="middle">centre (feed point)</text>
				<text x={CX(1)} y="128" class="t" text-anchor="end">right end</text>
			{/if}
			<line x1={CX(pos)} y1={CY(0)} x2={CX(pos)} y2={CY(1) - 4} class="here" />
			<path d={iPath} class="cur" />
			<path d={vPath} class="volt" />
			<circle cx={CX(pos)} cy={CY(lv.i)} r="4" class="dot-i" />
			<circle cx={CX(pos)} cy={CY(lv.v)} r="4" class="dot-v" />
			<text x={CX(1) + 8} y={CY(1) + 4} class="cl volt-t">voltage</text>
			<text x={CX(1) + 8} y={CY(0) + 4} class="cl cur-t">current</text>
		</svg>
	{/if}

	<div class="controls">
		<label>
			<span class="small">Probe position along the antenna: <b>{where}</b></span>
			<input type="range" min="0" max="1" step="0.01" bind:value={pos} aria-label="Probe position along the antenna, 0 to 100 percent" />
		</label>
		{#if kind === 'inverted-v'}
			<label>
				<span class="small">Height of the ends above the garden: <b class="mono">{endH.toFixed(1)} m</b></span>
				<input type="range" min="1" max="4" step="0.1" bind:value={endH} aria-label="Height of the antenna ends above the garden in metres" />
			</label>
		{/if}
	</div>

	<div class="readout" aria-live="polite">
		<div class="meter">
			<span class="small"><Abbr t="RF" /> voltage here</span>
			<span class="bar"><span class="fill v" style="width: {pct(lv.v)}%"></span></span>
			<b class="mono">{pct(lv.v)} %</b>
		</div>
		<div class="meter">
			<span class="small"><Abbr t="RF" /> current here</span>
			<span class="bar"><span class="fill i" style="width: {pct(lv.i)}%"></span></span>
			<b class="mono">{pct(lv.i)} %</b>
		</div>
		{#if lv.v < 0.15}
			<p class="small note">Low here, but not zero: at the feed point of a 100 W station there are still about 70 volts of <Abbr t="RF" />. Never touch any part of an antenna that is transmitting.</p>
		{/if}
		<p class="tiny muted">Percent of the highest value anywhere on this antenna. Drag along the wire, or use the slider.</p>
	</div>

	<div class="row" style="--gap: 0.5rem">
		<label class="row tog" style="--gap: 0.35rem"><input type="checkbox" bind:checked={curves} /> <span class="small">Show the full curves</span></label>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin-bottom: 0.5rem;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		/* sideways drags move the probe; up-and-down swipes still scroll the page */
		touch-action: pan-y;
		cursor: pointer;
	}
	.t {
		font: 600 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.bad-t {
		fill: var(--bad);
		font-weight: 800;
	}
	.halo {
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.note {
		background: var(--accent-soft);
		padding: 0.3rem 0.6rem;
		border-radius: var(--radius-sm);
		margin: 0.15rem 0;
	}
	.ground {
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.pole {
		stroke: var(--ink-2);
		stroke-width: 3;
		opacity: 0.5;
	}
	.rope {
		stroke: var(--muted);
		stroke-width: 1.2;
		stroke-dasharray: 3 3;
	}
	.wire {
		stroke: var(--ink);
		stroke-width: 3;
	}
	.wire.low {
		stroke: var(--bad);
	}
	.feed {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.coax {
		stroke: var(--ink-2);
		stroke-width: 4;
		opacity: 0.6;
	}
	.radial {
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.tick {
		stroke: var(--muted);
	}
	.reach {
		stroke: var(--ok);
		stroke-width: 1.5;
		stroke-dasharray: 6 4;
	}
	.person {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.body {
		stroke: var(--ink-2);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.ok-t {
		fill: var(--ok);
	}
	.chart {
		margin-top: 0.5rem;
		cursor: default;
		touch-action: auto;
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.here {
		stroke: var(--accent);
		stroke-width: 1.5;
		stroke-dasharray: 3 3;
	}
	.dot-i {
		fill: var(--series);
	}
	.dot-v {
		fill: var(--series-2);
	}
	.cap {
		margin: 0.3rem 0 0;
	}
	.cur {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
	}
	.volt {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 7 4;
	}
	.cl {
		font: 700 11px var(--font-sans);
	}
	.cur-t {
		fill: var(--series);
	}
	.volt-t {
		fill: var(--series-2);
	}
	.rod {
		stroke: var(--accent);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.glow {
		fill: #ff7a3d;
	}
	.bulb {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.bulb.lit {
		fill: #ff9a5c;
	}
	.spot {
		fill: var(--accent);
	}
	.controls {
		display: grid;
		gap: 0.4rem;
		margin: 0.6rem 0 0.3rem;
	}
	.controls label {
		display: flex;
		flex-direction: column;
	}
	.readout {
		display: grid;
		gap: 0.25rem;
		margin: 0.4rem 0;
	}
	.meter {
		display: grid;
		grid-template-columns: 8.5rem 1fr 3.2rem;
		gap: 0.5rem;
		align-items: center;
	}
	.meter b {
		white-space: nowrap;
		text-align: right;
	}
	.bar {
		height: 0.7rem;
		border-radius: 999px;
		background: var(--surface-3);
		overflow: hidden;
	}
	.fill {
		display: block;
		height: 100%;
	}
	.fill.v {
		background: var(--series-2);
	}
	.fill.i {
		background: var(--series);
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.5rem 0 0.25rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.meter {
			grid-template-columns: 7rem 1fr 3.6rem;
		}
		.t,
		.cl {
			font-size: 17px;
		}
		.t.tk {
			font-size: 13px;
		}
	}
</style>
