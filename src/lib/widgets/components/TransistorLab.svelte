<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { bjtSolve, IC_MAX } from '#lib/circuits/components-models';
	import { bjtBody } from '#lib/circuits/components-symbols';
	import { resistorShape } from '#lib/circuits/network';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { readNumber } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';

	const w = useWidget();
	const uid = $props.id();
	const POOL = [80, 100, 120, 150, 200, 250, 300];
	let beta = $state(150);
	let serial = $state(1);
	let vbb = $state(0);
	let guess = $state('');
	let verdict = $state<null | { ok: boolean; text: string }>(null);
	/** β of the transistor in the socket has been measured, so its label may show it */
	let solved = $state(false);
	let rng: Rng | null = null;

	const r = $derived(bjtSolve(vbb, beta));
	/** Three significant figures on every meter, keeping trailing zeros (22.0 mA beside 21.9 mA). */
	const amps = (i: number) => {
		if (i <= 0) return '0 A';
		const [f, p] = i >= 0.9995 ? [1, ''] : i >= 0.9995e-3 ? [1e-3, 'm'] : i >= 0.9995e-6 ? [1e-6, 'µ'] : [1e-9, 'n'];
		return `${(i / f).toPrecision(3)} ${p}A`;
	};
	const mA = (i: number) => (i * 1000).toFixed(i < 0.01 ? 3 : 2);

	function newTransistor() {
		rng ??= makeRng(randomSeed());
		beta = rng.pick(POOL.filter((b) => b !== beta));
		serial++;
		guess = '';
		verdict = null;
		solved = false;
	}

	function check() {
		const read = readNumber(guess);
		if (read.value === null) {
			verdict = {
				ok: false,
				text: read.problem
					? 'Not checked: see the note under the box.'
					: 'Type a number in the box first: the collector current divided by the base current.'
			};
			return;
		}
		const g = read.value;
		const near = (target: number) => Math.abs(g - target) <= 0.03 * target;
		if (near(beta)) {
			verdict = { ok: true, text: `Yes: β = ${beta}. This transistor’s collector current is ${beta} times its base current.` };
			solved = true;
			achieved.beta = true;
			return;
		}
		const hint = near(beta / 1000)
			? '1000 times too small: that divides milliamps by microamps. Put both currents in the same unit first (1 mA = 1000 µA).'
			: near(beta * 1000)
				? '1000 times too big: check the unit change. 1 mA = 1000 µA.'
				: near(1 / beta) || near(1000 / beta)
					? 'That is upside down (I<sub>B</sub> ÷ I<sub>C</sub>). β is the big current divided by the small one: I<sub>C</sub> ÷ I<sub>B</sub>.'
					: r.saturated
						? 'It is saturated right now (lamp fully on), so I<sub>C</sub> can’t grow any more and the ratio comes out too small. Turn the base supply down until the lamp is no longer fully on, then divide again.'
						: r.ic < 1e-3
							? 'The currents are still tiny. Turn the base supply up a little first, then divide I<sub>C</sub> by I<sub>B</sub>.'
							: 'Not quite. Divide the collector current by the base current, with both in the same unit (1 mA = 1000 µA).';
		verdict = { ok: false, text: hint };
	}

	// ── circuit geometry ──
	const BY = 150;
	const t = bjtBody('npn', 230, BY);
	const statics = resistorShape(54, BY, 70, 'iec');
	const glow = $derived(Math.min(1, (r.ic / IC_MAX) ** 2));
	const arrowW = (i: number) => Math.max(1.5, Math.min(4, 1.5 + 0.8 * Math.log10(Math.max(i, 1e-6) / 1e-6)));
	const tri = (x: number, y: number, dx: number, dy: number, s: number) =>
		`${x},${y} ${x - dx * s - dy * s * 0.6},${y - dy * s + dx * s * 0.6} ${x - dx * s + dy * s * 0.6},${y - dy * s - dx * s * 0.6}`;

	// ── graph ──
	const GX0 = 52;
	const GX1 = 360;
	const GY0 = 18;
	const GY1 = 176;
	const IB_MAX = 2;
	const IC_TOP = 120;
	const GX = (ibmA: number) => GX0 + (Math.min(ibmA, IB_MAX) / IB_MAX) * (GX1 - GX0);
	const GY = (icmA: number) => GY1 - (icmA / IC_TOP) * (GY1 - GY0);
	const kneeIb = $derived((IC_MAX / beta) * 1000);
	const dot = $derived({ x: GX(r.ib * 1000), y: GY(r.ic * 1000) });

	const status = $derived.by(() => {
		if (r.ic < 1e-4)
			return {
				kind: 'info',
				text: `V<sub>BE</sub> is only ${r.vbe.toFixed(2)} V. Below about 0.6 V the base–emitter junction is off, like a diode, so no base current flows and the transistor stays off.`
			};
		if (r.ic < 2e-3)
			return { kind: 'good', text: `Switching on: V<sub>BE</sub> ≈ ${r.vbe.toFixed(2)} V, and the base–emitter junction has just started to conduct, like a diode. A trickle of base current lets a bigger collector current through.` };
		if (r.saturated)
			return {
				kind: 'warn',
				text: `Saturated: the transistor is a closed switch. The lamp already gets all the current the circuit allows (about ${(IC_MAX * 1000).toFixed(0)} mA), so more base current changes nothing.`
			};
		return { kind: 'good', text: `Amplifying: a small base current (${amps(r.ib)}) controls a much bigger collector current (${amps(r.ic)}). Change one, and the other follows.` };
	});

	const MISSIONS = [
		{ id: 'on', text: 'Raise the base supply until collector current first appears (0.5–2 mA).', test: () => r.ic >= 5e-4 && r.ic <= 2e-3 },
		{ id: 'thirty', text: 'Set the collector current to 30 mA (±1 mA).', test: () => Math.abs(r.ic - 0.03) <= 0.001 },
		{ id: 'beta', text: 'Measure β from the meters and type it in.', test: () => false },
		{ id: 'sat', text: 'Use it as a switch: turn the lamp fully on.', test: () => r.saturated }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const aria = $derived(
		`Transistor circuit. Base supply ${vbb.toFixed(2)} volts through 2.2 kilohms. Base current ${amps(r.ib)}, collector current ${amps(r.ic)}, emitter current ${amps(r.ie)}. V B E ${r.vbe.toFixed(2)} volts. Lamp ${r.saturated ? 'fully on' : r.ic > 0.005 ? 'glowing' : 'off'}.`
	);
</script>

<div class="tl">
	<div class="controls">
		<label class="slider">
			<span class="small">Base supply <b class="mono">{vbb.toFixed(2)} V</b></span>
			<input type="range" min="0" max="5" step="0.01" bind:value={vbb} aria-label="Base supply in volts" />
		</label>
		<div class="row tr" style="--gap: 0.5rem">
			<span class="chip">Transistor #{serial}: β = {solved ? beta : '?'}</span>
			<button class="btn small" onclick={newTransistor}>New transistor</button>
		</div>
	</div>

	<div class="grid">
		<svg viewBox="0 0 420 290" role="img" aria-label={aria}>
			<!-- wires -->
			<path d="M34,196 V{BY} H54 M124,{BY} H230 M{t.c.x},{t.c.y} V69 M{t.c.x},43 V22 H404 M{t.e.x},{t.e.y} V262 M34,206 V262 H404" class="wire" />
			{@html statics}
			{@html t.body}
			<text x="89" y={BY - 16} class="lbl" text-anchor="middle">2.2 kΩ</text>
			<!-- base supply battery (long plate +) -->
			<line x1="18" y1="196" x2="50" y2="196" class="plate" />
			<line x1="25" y1="206" x2="43" y2="206" class="plate thick" />
			<text x="10" y="194" class="sign">+</text>
			<text x="10" y="218" class="sign">−</text>
			<text x="56" y="200" class="lbl">Base supply</text>
			<text x="56" y="215" class="val">{vbb.toFixed(2)} V</text>
			<!-- lamp -->
			<circle cx={t.c.x} cy="56" r="22" class="lampglow" style="opacity: {glow}" />
			<circle cx={t.c.x} cy="56" r="13" class="lamp" />
			<path d="M{t.c.x - 9},47 L{t.c.x + 9},65 M{t.c.x + 9},47 L{t.c.x - 9},65" class="wire" />
			<text x={t.c.x + 28} y="52" class="lbl">lamp 120 Ω</text>
			{#if r.saturated}<text x={t.c.x + 28} y="68" class="on">fully ON</text>{/if}
			<text x="404" y="16" class="lbl" text-anchor="end">+12 V</text>
			<text x="404" y="280" class="lbl" text-anchor="end">0 V</text>
			<text x="238" y={BY - 8} class="tlbl">B</text>
			<text x={t.c.x + 8} y={t.c.y + 6} class="tlbl">C</text>
			<text x={t.e.x + 8} y={t.e.y} class="tlbl">E</text>
			<!-- V_BE bracket -->
			<path d="M244,{BY + 6} V{BY + 52} H{t.e.x - 4}" class="bracket" />
			<text x="238" y={BY + 34} class="val" text-anchor="end">V<tspan baseline-shift="sub" font-size="72%">BE</tspan> {r.vbe.toFixed(2)} V</text>
			<!-- meters on the leads -->
			<rect x="136" y={BY - 10} width="84" height="20" rx="4" class="meter" />
			<text x="178" y={BY + 4} class="mval" text-anchor="middle">I<tspan baseline-shift="sub" font-size="72%">B</tspan> {amps(r.ib)}</text>
			<rect x={t.c.x - 42} y="76" width="84" height="20" rx="4" class="meter" />
			<text x={t.c.x} y="90" class="mval" text-anchor="middle">I<tspan baseline-shift="sub" font-size="72%">C</tspan> {amps(r.ic)}</text>
			<rect x={t.e.x - 42} y="216" width="84" height="20" rx="4" class="meter" />
			<text x={t.e.x} y="230" class="mval" text-anchor="middle">I<tspan baseline-shift="sub" font-size="72%">E</tspan> {amps(r.ie)}</text>
			<!-- conventional current: into base, into collector, out of emitter -->
			{#if r.ib > 1e-6}
				<polygon points={tri(230, BY, 1, 0, 3 + arrowW(r.ib) * 2)} class="cur" />
				<polygon points={tri(t.c.x, 108, 0, 1, 3 + arrowW(r.ic) * 2)} class="cur" />
				<polygon points={tri(t.e.x, 252, 0, 1, 3 + arrowW(r.ie) * 2)} class="cur" />
			{/if}
		</svg>

		<div>
			<svg viewBox="0 0 380 218" role="img" aria-label="Graph of collector current against base current: a straight line of slope beta, then flat once the transistor is saturated. Now {amps(r.ib)} base, {amps(r.ic)} collector.">
				<line x1={GX0} y1={GY1} x2={GX1} y2={GY1} class="axis" />
				<line x1={GX0} y1={GY0} x2={GX0} y2={GY1} class="axis" />
				{#each [0, 0.5, 1, 1.5, 2] as v (v)}<text x={GX(v)} y={GY1 + 14} class="tick" text-anchor="middle">{v}</text>{/each}
				{#each [0, 40, 80, 120] as v (v)}<text x={GX0 - 6} y={GY(v) + 4} class="tick" text-anchor="end">{v}</text>{/each}
				<text x={GX1} y="209" class="axl" text-anchor="end">base current I<tspan baseline-shift="sub" font-size="72%">B</tspan> (mA)</text>
				<text x={GX0 + 6} y={GY0 + 4} class="axl">collector current I<tspan baseline-shift="sub" font-size="72%">C</tspan> (mA)</text>
				<path d="M{GX(0)},{GY(0)} L{GX(Math.min(kneeIb, IB_MAX))},{GY(Math.min(IC_MAX * 1000, beta * IB_MAX))}" class="line" />
				{#if kneeIb < IB_MAX}
					<path d="M{GX(kneeIb)},{GY(IC_MAX * 1000)} H{GX1}" class="ceil" />
					<text x={GX1} y={GY(IC_MAX * 1000) - 7} class="ceil-lbl" text-anchor="end">saturated: switched fully on</text>
				{/if}
				<circle cx={dot.x} cy={dot.y} r="5" class="dot" />
				<text x={Math.max(GX0 + 4, Math.min(dot.x + 9, GX1 - 150))} y={Math.min(GY1 - 8, dot.y + 18)} class="dot-lbl">{amps(r.ib)} → {amps(r.ic)}</text>
			</svg>
			<p class="small mono sum">I<sub>E</sub> = I<sub>C</sub> + I<sub>B</sub> = {mA(r.ic)} + {mA(r.ib)} = {mA(r.ie)} mA</p>
			<form
				class="row betaform"
				style="--gap: 0.5rem"
				onsubmit={(e) => {
					e.preventDefault();
					check();
				}}
			>
				<label class="small" for="{uid}-beta">β = I<sub>C</sub> ÷ I<sub>B</sub> =</label>
				<input
					id="{uid}-beta"
					class="mono num"
					bind:value={guess}
					oninput={() => (verdict = null)}
					inputmode="decimal"
					autocomplete="off"
					aria-label="Your measured beta"
				/>
				<button class="btn small primary" type="submit">Check</button>
				<NumberNote text={guess} />
			</form>
			<div aria-live="polite">
				{#if verdict}<p class={['small', 'verdict', verdict.ok ? 'ok' : 'bad']}>{@html verdict.text}</p>{/if}
			</div>
		</div>
	</div>

	<p class={['small', 'status', status.kind]} aria-live="polite">{@html status.text}</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.5rem;
		align-items: end;
	}
	.slider {
		display: flex;
		flex-direction: column;
		flex: 1 1 260px;
	}
	.grid {
		display: grid;
		grid-template-columns: 1.1fr 1fr;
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
		font: 800 14px var(--font-sans);
		fill: var(--ink);
		text-anchor: middle;
	}
	.lbl {
		font: 700 12px var(--font-sans);
		fill: var(--ink);
	}
	.tlbl {
		font: 800 12px var(--font-sans);
		fill: var(--muted);
	}
	.val {
		font: 700 12px var(--font-mono);
		fill: var(--ink-2);
	}
	.on {
		font: 800 12px var(--font-sans);
		fill: var(--series-2);
	}
	.lamp {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.lampglow {
		fill: var(--glow);
	}
	.bracket {
		fill: none;
		stroke: var(--muted);
		stroke-width: 1.2;
		stroke-dasharray: 3 3;
	}
	.meter {
		fill: var(--surface);
		stroke: var(--series);
		stroke-width: 1.5;
	}
	.mval {
		font: 700 11px var(--font-mono);
		fill: var(--ink);
	}
	.cur {
		fill: var(--series);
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
	.line {
		stroke: var(--series);
		stroke-width: 2;
	}
	.ceil {
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.ceil-lbl {
		font: 700 10px var(--font-sans);
		fill: var(--series-2);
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
	.sum {
		margin: 0.4rem 0;
	}
	.betaform {
		flex-wrap: wrap;
		align-items: center;
	}
	.num {
		width: 6rem;
	}
	.verdict {
		margin: 0.3rem 0;
	}
	.verdict.ok {
		color: var(--ok);
		font-weight: 600;
	}
	.verdict.bad {
		color: var(--bad);
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0.4rem;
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
		/* the drawings shrink to ~67–74 % on a phone: bigger text keeps them at ~9–10 px on screen */
		.lbl,
		.val,
		.tlbl,
		.on {
			font-size: 15px;
		}
		.sign {
			font-size: 17px;
		}
		/* the meter boxes are 84 wide: this is the most that fits */
		.mval {
			font-size: 13px;
		}
		.tick,
		.axl,
		.ceil-lbl,
		.dot-lbl {
			font-size: 13.5px;
		}
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
