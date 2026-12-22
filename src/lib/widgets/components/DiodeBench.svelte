<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { DIODE, diodeBench, diodeCurrent, type BenchDir } from '#lib/circuits/components-models';
	import { diodeBody } from '#lib/circuits/components-symbols';
	import { resistorShape } from '#lib/circuits/network';
	import { si } from '#lib/quiz/format';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	let dir = $state<BenchDir>('forward');
	let supply = $state(0);
	let blown = $state(false);

	const r = $derived(diodeBench(dir, supply, blown));
	$effect(() => {
		if (r.blown && !blown) blown = true;
	});

	function setDir(d: BenchDir) {
		if (d === dir) return;
		dir = d;
		supply = 0;
	}

	/** A blown diode is swapped, not repaired; the ticked missions stay. */
	function newDiode() {
		supply = 0;
		blown = false;
	}

	const fmtV = (v: number) => (dir === 'forward' ? v.toFixed(2) : v.toFixed(0));
	const amps = (i: number) => (i <= 0 ? '0 A' : si(i, 'A', 3));
	/** current flows the way the battery pushes: clockwise when + is at the top */
	const clockwise = $derived(dir === 'forward');
	const flowing = $derived(r.flowing);
	const chev = $derived(Math.max(5, Math.min(12, 6 + 2 * Math.log10(r.i / 1e-4))));

	// chevron positions on the loop, with the direction for clockwise flow
	const CHEVRONS: [number, number, number, number][] = [
		[40, 80, 0, -1],
		[66, 40, 1, 0],
		[214, 40, 1, 0],
		[250, 196, 0, 1],
		[214, 210, -1, 0],
		[72, 210, -1, 0]
	];
	const chevPath = (x: number, y: number, dx: number, dy: number, s: number) => {
		const [ux, uy] = clockwise ? [dx, dy] : [-dx, -dy];
		const px = -uy;
		const py = ux;
		return `M${x - ux * s + px * s},${y - uy * s + py * s} L${x},${y} L${x - ux * s - px * s},${y - uy * s - py * s}`;
	};

	const resistor = resistorShape(92, 40, 96, 'iec');
	const diode = $derived(
		diodeBody('diode', 110, {
			fill: blown ? 'var(--bad-soft)' : flowing && dir === 'forward' ? 'var(--series)' : 'var(--surface)',
			stroke: blown ? 'var(--bad)' : 'var(--ink)'
		})
	);

	// ── I–V panels ──
	const PX0 = 46;
	const PX1 = 288;
	const PY0 = 16;
	const PY1 = 132;
	const FX = (v: number) => PX0 + (v / 1) * (PX1 - PX0);
	const FY = (mA: number) => PY1 - (mA / 60) * (PY1 - PY0);
	const RX = (v: number) => PX0 + (v / 60) * (PX1 - PX0);
	const RY = (uA: number) => PY1 - (uA / 1) * (PY1 - PY0);
	const fwdCurve = (() => {
		let d = '';
		for (let k = 0; k <= 200; k++) {
			const v = k / 200;
			const mA = diodeCurrent(v) * 1000;
			if (mA > 60) break;
			d += `${d ? 'L' : 'M'}${FX(v).toFixed(1)},${FY(mA).toFixed(1)}`;
		}
		return d;
	})();
	const leak = (v: number) => (v <= 0 ? 0 : (DIODE.leak0 + DIODE.leakPerV * v) * 1e6);
	const revCurve = `M${RX(0)},${RY(0)} ` + Array.from({ length: 50 }, (_, k) => `L${RX(k + 1).toFixed(1)},${RY(leak(k + 1)).toFixed(1)}`).join(' ');

	const fwdDot = $derived(dir === 'forward' && !blown && supply > 0 ? { x: FX(Math.min(1, r.vd)), y: FY(Math.min(60, r.i * 1000)) } : null);
	const revDot = $derived(dir === 'reverse' && !blown && supply > 0 ? { x: RX(supply), y: RY(r.i * 1e6) } : null);

	const readout = $derived.by(() => {
		if (blown) return `Blown: it now lets ${amps(r.i)} through, whichever way round it is.`;
		if (dir === 'forward')
			return `${supply.toFixed(2)} V supply = ${r.vd.toFixed(2)} V across the diode + ${r.vr.toFixed(2)} V across the resistor → ${amps(r.i)}`;
		return `${supply.toFixed(0)} V backwards: ${amps(r.i)} leaks through`;
	});

	const status = $derived.by(() => {
		if (blown)
			return {
				kind: 'bad',
				text: `Breakdown! Past its ${DIODE.piv} V peak inverse voltage the junction failed. It is now a short circuit that conducts both ways. Fit a new diode to carry on.`
			};
		if (dir === 'forward') {
			if (supply === 0) return { kind: 'info', text: 'Forward: the battery’s + goes to the anode. Raise the supply.' };
			if (!r.flowing) return { kind: 'info', text: `Only ${amps(r.i)} so far: the diode needs about 0.6 V across it before it really conducts.` };
			return {
				kind: 'good',
				text: `Conducting. The diode keeps about ${r.vd.toFixed(2)} V for itself; the resistor takes the other ${r.vr.toFixed(2)} V and sets the current.`
			};
		}
		if (supply === 0) return { kind: 'info', text: 'Reverse: now the battery’s + goes to the cathode. Raise the voltage.' };
		if (supply >= 45) return { kind: 'warn', text: `Blocking, but you are close to the ${DIODE.piv} V limit (the PIV). Only ${amps(r.i)} leaks back.` };
		return { kind: 'good', text: `Blocking: only ${amps(r.i)} leaks back, about a millionth of the forward current.` };
	});

	const MISSIONS = [
		{ id: 'on', text: 'Find the lowest supply that pushes at least 1 mA forward.', test: () => dir === 'forward' && !blown && r.i >= 1e-3 && r.i < 2e-3 },
		{ id: 'forty', text: 'Push 40 mA forward (38–42 mA) and see how little the diode’s own voltage rose.', test: () => dir === 'forward' && !blown && r.i >= 0.038 && r.i <= 0.042 },
		{ id: 'leak', text: 'Reverse it with 40 V or more (but under 50 V): how much leaks back?', test: () => dir === 'reverse' && !blown && supply >= 40 && supply <= 49 },
		{ id: 'piv', text: 'Find out what the PIV means: go past 50 V in reverse.', test: () => blown }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const ariaCircuit = $derived(
		`Test circuit: ${dir === 'forward' ? 'battery + to the anode' : 'battery + to the cathode'}, ${fmtV(supply)} volts, through a 100 ohm resistor and the diode. ${readout}`
	);
</script>

<div class="db">
	<div class="controls">
		<div class="seg" role="group" aria-label="Which way round is the battery?">
			<button class={{ on: dir === 'forward' }} aria-pressed={dir === 'forward'} onclick={() => setDir('forward')}>Forward</button>
			<button class={{ on: dir === 'reverse' }} aria-pressed={dir === 'reverse'} onclick={() => setDir('reverse')}>Reverse</button>
		</div>
		<label class="slider">
			<span class="small">Supply <b class="mono">{fmtV(supply)} V</b> {dir === 'forward' ? '(0–6 V)' : '(0–60 V)'}</span>
			{#if dir === 'forward'}
				<input type="range" min="0" max="6" step="0.05" bind:value={supply} aria-label="Supply voltage, forward, in volts" />
			{:else}
				<input type="range" min="0" max="60" step="1" bind:value={supply} aria-label="Supply voltage, reverse, in volts" />
			{/if}
		</label>
	</div>

	<div class="grid">
		<svg viewBox="0 0 300 250" class="circuit" role="img" aria-label={ariaCircuit}>
			<!-- wires -->
			<path d="M40,118 V40 H92 M188,40 H250 V60 M250,170 V210 H40 V130" class="wire" />
			{#if flowing}<path d="M40,118 V40 H250 V210 H40 V130" class={['flow', !clockwise && 'rev']} />{/if}
			{@html resistor}
			<text x="140" y="24" class="lbl" text-anchor="middle">100 Ω</text>
			<!-- battery: long plate = + -->
			{#if dir === 'forward'}
				<line x1="22" y1="118" x2="58" y2="118" class="plate" />
				<line x1="30" y1="130" x2="50" y2="130" class="plate thick" />
				<text x="12" y="116" class="sign">+</text>
				<text x="12" y="142" class="sign">−</text>
			{:else}
				<line x1="30" y1="118" x2="50" y2="118" class="plate thick" />
				<line x1="22" y1="130" x2="58" y2="130" class="plate" />
				<text x="12" y="116" class="sign">−</text>
				<text x="12" y="142" class="sign">+</text>
			{/if}
			<text x="64" y="122" class="lbl">Supply</text>
			<text x="64" y="138" class="val">{fmtV(supply)} V</text>
			<!-- diode -->
			{#if flowing && dir === 'forward' && !blown}<ellipse cx="250" cy="115" rx="26" ry="30" class="glow" />{/if}
			<g transform="translate(250 60) rotate(90)">{@html diode}</g>
			<text x="268" y="104" class="ak">A</text>
			<text x="268" y="136" class="ak">K</text>
			<text x="228" y="112" class="val" text-anchor="end">{r.vd.toFixed(r.vd < 10 ? 2 : 1)} V</text>
			<text x="228" y="126" class="tiny-lbl" text-anchor="end">across it</text>
			{#if blown}
				<path d="M240,106 L247,112 L243,118 L252,124 L248,130" class="crack" />
				<g class="smoke">
					<circle cx="262" cy="92" r="6" />
					<circle cx="272" cy="78" r="8" />
					<circle cx="284" cy="62" r="10" />
				</g>
				<text x="292" y="160" class="blown" text-anchor="end">blown</text>
			{/if}
			<!-- current meter on the bottom wire -->
			<rect x="108" y="196" width="84" height="28" rx="5" class="meter" />
			<text x="150" y="215" class="meter-val" text-anchor="middle">{amps(r.i)}</text>
			<text x="150" y="240" class="tiny-lbl" text-anchor="middle">current</text>
			<!-- conventional current -->
			{#if flowing}
				{#each CHEVRONS as [x, y, dx, dy], i (i)}
					<path d={chevPath(x, y, dx, dy, chev)} class="chev" />
				{/each}
			{/if}
		</svg>

		<div class="panels">
			<svg viewBox="0 0 300 160" class={['panel', dir !== 'forward' && 'dim']} role="img" aria-label="Forward current against diode voltage: almost nothing below 0.5 volts, then a steep rise around 0.6 to 0.7 volts.">
				<rect x={FX(0.6)} y={PY0} width={FX(0.7) - FX(0.6)} height={PY1 - PY0} class="band" />
				<text x={FX(0.6) - 4} y={PY0 + 12} class="tick" text-anchor="end">silicon turn-on</text>
				<line x1={PX0} y1={PY1} x2={PX1} y2={PY1} class="axis" />
				<line x1={PX0} y1={PY0} x2={PX0} y2={PY1} class="axis" />
				{#each [0, 0.2, 0.4, 0.6, 0.8, 1] as v (v)}<text x={FX(v)} y={PY1 + 13} class="tick" text-anchor="middle">{v}</text>{/each}
				{#each [0, 20, 40, 60] as m (m)}<text x={PX0 - 5} y={FY(m) + 4} class="tick" text-anchor="end">{m}</text>{/each}
				<text x={PX1} y="157" class="axl" text-anchor="end">diode voltage (V)</text>
				<text x={PX0 + 4} y={PY0 + 2} class="axl">current (mA)</text>
				<path d={fwdCurve} class="curve" />
				{#if fwdDot}
					<circle cx={fwdDot.x} cy={fwdDot.y} r="5" class="dot" />
					<text x={fwdDot.x - 8} y={Math.min(PY1 - 26, Math.max(PY0 + 26, fwdDot.y - 8))} class="dot-lbl" text-anchor="end">{r.vd.toFixed(2)} V · {amps(r.i)}</text>
				{/if}
				<text x={PX0 + 8} y={PY1 - 8} class="ttl">Forward</text>
			</svg>
			<svg viewBox="0 0 300 160" class={['panel', dir !== 'reverse' && 'dim']} role="img" aria-label="Reverse leakage against reverse voltage: well under a microamp up to the 50 volt peak inverse voltage, then breakdown.">
				<line x1={PX0} y1={PY1} x2={PX1} y2={PY1} class="axis" />
				<line x1={PX0} y1={PY0} x2={PX0} y2={PY1} class="axis" />
				{#each [0, 10, 20, 30, 40, 50, 60] as v (v)}<text x={RX(v)} y={PY1 + 13} class="tick" text-anchor="middle">{v}</text>{/each}
				{#each [0, 0.5, 1] as u (u)}<text x={PX0 - 5} y={RY(u) + 4} class="tick" text-anchor="end">{u}</text>{/each}
				<text x={PX1} y="157" class="axl" text-anchor="end">reverse voltage (V)</text>
				<text x={PX0 + 4} y={PY0 + 2} class="axl">leakage (µA)</text>
				<path d={revCurve} class="curve" />
				<line x1={RX(50)} y1={PY0} x2={RX(50)} y2={PY1} class="piv" />
				<text x={RX(50) - 4} y={PY0 + 26} class="piv-lbl" text-anchor="end">PIV 50 V</text>
				<path d="M{RX(50)},{PY1 - 10} Q{RX(51)},{PY1 - 40} {RX(52)},{PY0 + 4}" class="brk" />
				<text x={RX(53)} y={PY0 + 44} class="piv-lbl">break-</text>
				<text x={RX(53)} y={PY0 + 56} class="piv-lbl">down</text>
				{#if revDot}
					<circle cx={revDot.x} cy={revDot.y} r="5" class="dot" />
					<text
						x={revDot.x < RX(30) ? revDot.x + 8 : Math.min(revDot.x, RX(46))}
						y={Math.min(PY1 - 38, revDot.y - 12)}
						class="dot-lbl"
						text-anchor={revDot.x < RX(30) ? 'start' : 'end'}>{supply} V · {amps(r.i)}</text>
				{/if}
				<text x={PX0 + 8} y={PY1 - 22} class="ttl">Reverse</text>
			</svg>
		</div>
	</div>

	<p class="small mono readout">{readout}</p>
	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>
	{#if blown}<button class="btn small" onclick={newDiode}>Fit a new diode</button>{/if}

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.5rem;
		align-items: end;
	}
	.slider {
		display: flex;
		flex-direction: column;
		flex: 1 1 240px;
	}
	.seg {
		display: inline-flex;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-weight: 700;
		padding: 0.35rem 0.8rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		margin-top: 0.75rem;
		align-items: start;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.panels {
		display: grid;
		gap: 0.5rem;
	}
	.panel {
		transition: opacity 0.2s;
	}
	.panel.dim {
		opacity: 0.4;
	}
	.wire {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2;
	}
	.plate {
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.plate.thick {
		stroke-width: 5;
	}
	.sign {
		font: 800 15px var(--font-sans);
		fill: var(--ink);
		text-anchor: middle;
	}
	.lbl {
		font: 700 12px var(--font-sans);
		fill: var(--ink);
	}
	.val {
		font: 700 12px var(--font-mono);
		fill: var(--ink-2);
	}
	.tiny-lbl {
		font: 600 10px var(--font-sans);
		fill: var(--muted);
	}
	.ak {
		font: 800 13px var(--font-sans);
		fill: var(--ink);
	}
	.glow {
		fill: var(--series-soft);
	}
	.crack {
		fill: none;
		stroke: var(--bad);
		stroke-width: 2.5;
	}
	.smoke circle {
		fill: var(--muted);
		opacity: 0.35;
		animation: rise 2.4s ease-out infinite;
	}
	.smoke circle:nth-child(2) {
		animation-delay: 0.6s;
	}
	.smoke circle:nth-child(3) {
		animation-delay: 1.2s;
	}
	@keyframes rise {
		from {
			transform: translateY(8px);
			opacity: 0.5;
		}
		to {
			transform: translateY(-8px);
			opacity: 0.1;
		}
	}
	.blown {
		font: 800 13px var(--font-sans);
		fill: var(--bad);
	}
	.meter {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.meter-val {
		font: 700 13px var(--font-mono);
		fill: var(--ink);
	}
	.flow {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
		stroke-dasharray: 3 13;
		opacity: 0.7;
		animation: flow 0.9s linear infinite;
	}
	.flow.rev {
		animation-direction: reverse;
	}
	@keyframes flow {
		to {
			stroke-dashoffset: -16;
		}
	}
	.chev {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@media (prefers-reduced-motion: reduce) {
		.flow,
		.smoke circle {
			animation: none;
		}
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.axl {
		font: 600 10px var(--font-sans);
		fill: var(--muted);
	}
	.ttl {
		font: 800 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.band {
		fill: var(--series-soft);
		opacity: 0.8;
	}
	.curve {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
	}
	.dot {
		fill: var(--series-2);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.dot-lbl {
		font: 700 11px var(--font-mono);
		fill: var(--ink);
	}
	.piv {
		stroke: var(--bad);
		stroke-width: 1.5;
		stroke-dasharray: 5 4;
	}
	.piv-lbl {
		font: 700 10px var(--font-sans);
		fill: var(--bad);
	}
	.brk {
		fill: none;
		stroke: var(--bad);
		stroke-width: 2;
	}
	.readout {
		margin: 0.6rem 0 0.2rem;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.4rem 0;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.status.warn,
	.status.info {
		background: var(--info-soft);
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
		/* the drawings shrink to ~94 % on a phone: keep the smallest text at ~10 px on screen */
		.tiny-lbl,
		.tick,
		.axl,
		.piv-lbl {
			font-size: 11px;
		}
		.dot-lbl {
			font-size: 11.5px;
		}
	}
	@media (max-width: 640px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
