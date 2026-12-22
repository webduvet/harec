<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { fres, tunedGain, xc, xl } from '#lib/circuits/resonance-math';
	import { plotPath } from '#lib/waves/wave';

	const w = useWidget();
	const C_MIN = 50e-12;
	const C_SPAN = 20; // 50 pF … 1000 pF
	const STEPS = 1000;
	const Q = 30;
	const STATIONS = [
		{ id: '80', band: '80 m', f: 3.65e6 },
		{ id: '40', band: '40 m', f: 7.1e6 },
		{ id: '30', band: '30 m', f: 10.12e6 },
		{ id: '20', band: '20 m', f: 14.2e6 }
	];
	const COILS = [2e-6, 8e-6];

	let L = $state(2e-6);
	let pos = $state(769); // ≈ 500 pF
	const C = $derived(C_MIN * C_SPAN ** (pos / STEPS));
	const f0 = $derived(fres(L, C));
	const x0 = $derived(xl(f0, L));
	const levels = $derived(STATIONS.map((s) => ({ ...s, g: tunedGain(s.f, f0, Q) })));
	const hearing = $derived(levels.find((s) => s.g >= 0.9) ?? null);
	const nearest = $derived([...STATIONS].sort((a, b) => Math.abs(Math.log(a.f / f0)) - Math.abs(Math.log(b.f / f0)))[0]);

	const pf = (c: number) => (c * 1e12).toFixed(c < 100e-12 ? 1 : 0);
	const mhz = (f: number) => (f / 1e6).toFixed(f < 10e6 ? 3 : 2);
	const uh = (l: number) => `${Math.round(l * 1e6)} µH`;

	// ── chart: log frequency 1.5–30 MHz, reactance 0–500 Ω ──
	const X0 = 58;
	const X1 = 580;
	const Y0 = 236;
	const Y1 = 34;
	const F_LO = 1.5e6;
	const F_HI = 30e6;
	const YMAX = 500;
	const fx = (f: number) => X0 + ((X1 - X0) * Math.log(f / F_LO)) / Math.log(F_HI / F_LO);
	const xf = (x: number) => F_LO * (F_HI / F_LO) ** ((x - X0) / (X1 - X0));
	const vy = (ohms: number) => Y0 - ((Y0 - Y1) * Math.min(ohms, YMAX)) / YMAX;
	/** path through the part of a curve that is on the chart (≤ YMAX) */
	function curvePath(fn: (f: number) => number) {
		let d = '';
		let pen = false;
		for (let i = 0; i <= 300; i++) {
			const x = X0 + ((X1 - X0) * i) / 300;
			const v = fn(xf(x));
			if (v > YMAX) {
				pen = false;
				continue;
			}
			d += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${vy(v).toFixed(1)}`;
			pen = true;
		}
		return d;
	}
	const xlPath = $derived(curvePath((f) => xl(f, L)));
	const xcPath = $derived(curvePath((f) => xc(f, C)));
	/** where each label goes: X_L at the right (or where it leaves the top), X_C at the left (or where it enters) */
	const xlLabel = $derived.by(() => {
		const fTop = YMAX / (2 * Math.PI * L);
		return fTop < F_HI ? { x: fx(fTop) + 6, y: Y1 + 14, anchor: 'start' } : { x: X1 - 4, y: vy(xl(F_HI, L)) - 10, anchor: 'end' };
	});
	/** X_C label at the right-hand end of its curve: below it while the curve is high, above it near the axis */
	const xcLabel = $derived.by(() => {
		const end = xc(F_HI, C);
		return { x: X1 - 4, y: end > 60 ? vy(end) + 18 : vy(end) - 10, anchor: 'end' };
	});
	const fresX = $derived(fx(Math.min(Math.max(f0, F_LO), F_HI)));
	const fresOn = $derived(f0 >= F_LO && f0 <= F_HI);
	const TICKS = [1.5, 2, 3, 5, 10, 20, 30];

	// ── missions ──
	const tuned = (id: string) => hearing?.id === id;
	const MISSIONS = [
		{ id: 'm40', text: 'Tune in the 40 m station on 7.100 MHz.', test: () => tuned('40') },
		{ id: 'm80', text: 'Tune in the 80 m station on 3.650 MHz.', test: () => tuned('80') },
		{ id: 'm20', text: 'Tune in the 20 m station on 14.200 MHz.', test: () => tuned('20') },
		{ id: 'm40b', text: 'Swap to the 8 µH coil and tune in 7.100 MHz again.', test: () => tuned('40') && L === 8e-6 }
	];
	let achieved = $state<Record<string, boolean>>({});
	/** the best-tuned capacitance for each station, per coil: "2-40" → { c, g } */
	let log = $state<Record<string, { c: number; g: number }>>({});
	$effect(() => {
		if (hearing) {
			const key = `${L === 2e-6 ? 2 : 8}-${hearing.id}`;
			if (!(key in log) || log[key].g < hearing.g) log[key] = { c: C, g: hearing.g };
		}
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
	const logRows = $derived(
		Object.entries(log)
			.map(([k, { c }]) => {
				const [coil, id] = k.split('-');
				const st = STATIONS.find((s) => s.id === id)!;
				return { k, text: `${st.band} (${mhz(st.f)} MHz) with the ${coil} µH coil: C = ${pf(c)} pF`, f: st.f, coil: +coil };
			})
			.sort((a, b) => a.f - b.f || a.coil - b.coil)
	);
	const quarter = $derived(log['2-40'] && log['8-40'] ? log['8-40'].c / log['2-40'].c : null);

	const net = $derived(xl(nearest.f, L) - xc(nearest.f, C));
	const sign = $derived(Math.abs(net) < 0.03 * xl(nearest.f, L) ? 'resonant' : net > 0 ? 'inductive' : 'capacitive');
	function nudge(d: number) {
		pos = Math.min(STEPS, Math.max(0, pos + d));
	}
</script>

<div class="td">
	<figure>
		<svg viewBox="0 0 600 318" role="img" aria-label="Reactance against frequency. Coil {uh(L)}, capacitor {pf(C)} picofarads. The lines cross at the resonant frequency, {mhz(f0)} megahertz.">
			{#each [0, 100, 200, 300, 400, 500] as v (v)}
				<line x1={X0} y1={vy(v)} x2={X1} y2={vy(v)} class="grid" />
				<text x={X0 - 6} y={vy(v) + 4} text-anchor="end" class="tick">{v}</text>
			{/each}
			{#each TICKS as t (t)}
				<line x1={fx(t * 1e6)} y1={Y0} x2={fx(t * 1e6)} y2={Y0 + 5} class="axis" />
				<text x={fx(t * 1e6)} y={Y0 + 17} text-anchor="middle" class="tick">{t}</text>
			{/each}
			<line x1={X0} y1={Y0} x2={X1} y2={Y0} class="axis" />
			<line x1={X0} y1={Y0} x2={X0} y2={Y1 - 10} class="axis" />
			<text x={(X0 + X1) / 2} y={Y0 + 36} text-anchor="middle" class="axt">frequency (MHz)</text>
			<text x="16" y={(Y0 + Y1) / 2} text-anchor="middle" class="axt" transform="rotate(-90 16 {(Y0 + Y1) / 2})">reactance (Ω)</text>
			<text x="6" y={Y0 + 62} class="tick">stations</text>
			{#each levels as s (s.id)}
				<path d="M{fx(s.f) - 6} {Y0 + 58} l6 -9 l6 9 z" class={['st', hearing?.id === s.id && 'on']} />
				<text x={fx(s.f)} y={Y0 + 74} text-anchor="middle" class={['stl', hearing?.id === s.id && 'on']}>{s.band}</text>
			{/each}
			<path d={xlPath} class="xl" />
			<path d={xcPath} class="xc" />
			<text x={xlLabel.x} y={xlLabel.y} text-anchor={xlLabel.anchor as 'start' | 'end'} class="lab xl-t">X<tspan baseline-shift="sub" font-size="75%">L</tspan> (coil)</text>
			<text x={xcLabel.x} y={xcLabel.y} text-anchor={xcLabel.anchor as 'start' | 'end'} class="lab xc-t">X<tspan baseline-shift="sub" font-size="75%">C</tspan> (capacitor)</text>
			{#if fresOn}
				<line x1={fresX} y1={Y0} x2={fresX} y2={Y1 - 16} class="fres" />
				<circle cx={fresX} cy={vy(x0)} r="5" class="cross" />
				<text x={Math.min(Math.max(fresX, X0 + 60), X1 - 60)} y={Y1 - 20} text-anchor="middle" class="lab">f<tspan baseline-shift="sub" font-size="75%">res</tspan> = {mhz(f0)} MHz</text>
			{:else}
				<text x={X0 + 6} y={Y1 - 20} class="lab">f<tspan baseline-shift="sub" font-size="75%">res</tspan> = {mhz(f0)} MHz (off the chart)</text>
			{/if}
		</svg>
	</figure>

	<div class="controls">
		<div class="grp">
			<span class="small">Coil</span>
			<div class="seg" role="group" aria-label="Coil">
				{#each COILS as c (c)}
					<button class={{ on: L === c }} aria-pressed={L === c} onclick={() => (L = c)}>{uh(c)}</button>
				{/each}
			</div>
		</div>
		<label class="dial">
			<span class="small">Tuning capacitor <b class="mono">C = {pf(C)} pF</b></span>
			<input type="range" min="0" max={STEPS} step="1" bind:value={pos} aria-label="Tuning capacitor, picofarads" aria-valuetext="{pf(C)} picofarads" />
			<span class="tiny muted scale"><span>50 pF</span><span>1000 pF</span></span>
		</label>
		<div class="grp">
			<span class="small">Fine tune</span>
			<div class="row" style="--gap: 0.3rem">
				<button class="btn small" onclick={() => nudge(-1)} aria-label="A little less capacitance">− C</button>
				<button class="btn small" onclick={() => nudge(1)} aria-label="A little more capacitance">+ C</button>
			</div>
		</div>
	</div>

	<div class="panel">
		<div class="meters">
			<p class="k">Signal from each station</p>
			{#each levels as s (s.id)}
				<div class="mrow">
					<span class="small mono">{s.band} · {mhz(s.f)}</span>
					<span class="track"><span class={['fill', s.g >= 0.9 && 'ok']} style="width: {Math.round(s.g * 100)}%"></span></span>
				</div>
			{/each}
			<p class={['small', 'now', hearing && 'ok']} aria-live="polite">{hearing ? `Now hearing: the ${hearing.band} station, loud and clear.` : 'Only static: no station is tuned in.'}</p>
		</div>
		<div class="readout small">
			<p>
				Resonant at <b class="mono">{mhz(f0)} MHz</b>: there X<sub>L</sub> = X<sub>C</sub> = <span class="mono">{Math.round(x0)} Ω</span>, so they cancel.
			</p>
			<p>
				At {nearest.band}’s <span class="mono">{mhz(nearest.f)} MHz</span> this circuit is
				<b>{sign}</b>{#if sign !== 'resonant'}: X = X<sub>L</sub> − X<sub>C</sub> = {Math.round(xl(nearest.f, L))} − {Math.round(xc(nearest.f, C))} =
					<span class="mono">{net > 0 ? '+' : '−'}{Math.abs(Math.round(net))} Ω</span>{/if}.
			</p>
		</div>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	{#if logRows.length}
		<div class="log small">
			<p class="k">Your tuning log</p>
			<ul>
				{#each logRows as row (row.k)}<li class="mono">{row.text}</li>{/each}
			</ul>
			{#if quarter}
				<p>
					Four times the inductance needed about <b>{quarter.toFixed(2)} ×</b> the capacitance for the same station: roughly a quarter. Resonance
					depends on L and C together.
				</p>
			{/if}
		</div>
	{/if}
</div>

<style>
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
	.xl {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.xc {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2.5;
		stroke-dasharray: 8 5;
	}
	.lab {
		font: 700 12px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.xl-t {
		fill: var(--series);
	}
	.xc-t {
		fill: var(--series-2);
	}
	.fres {
		stroke: var(--ink);
		stroke-width: 1.5;
		stroke-dasharray: 2 4;
	}
	.cross {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.st {
		fill: var(--muted);
	}
	.st.on {
		fill: var(--ok);
	}
	.stl {
		font: 700 10px var(--font-sans);
		fill: var(--muted);
	}
	.stl.on {
		fill: var(--ok);
	}
	.controls {
		display: grid;
		grid-template-columns: auto 1fr auto;
		gap: 0.75rem 1.2rem;
		align-items: end;
		margin: 0.75rem 0;
	}
	.grp,
	.dial {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.scale {
		display: flex;
		justify-content: space-between;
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
		font-size: 0.88rem;
		font-weight: 700;
		padding: 0.3rem 0.7rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.panel {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem 1.25rem;
	}
	.k {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
		margin: 0 0 0.3rem;
	}
	.mrow {
		display: grid;
		grid-template-columns: 8.5rem 1fr;
		gap: 0.5rem;
		align-items: center;
		margin-bottom: 0.25rem;
	}
	.track {
		height: 10px;
		background: var(--surface-3);
		border-radius: 99px;
		overflow: hidden;
	}
	.fill {
		display: block;
		height: 100%;
		background: var(--series);
		border-radius: 99px;
	}
	.fill.ok {
		background: var(--ok);
	}
	.now {
		margin: 0.4rem 0 0;
		font-weight: 700;
	}
	.now.ok {
		color: var(--ok);
	}
	.readout p {
		margin: 0 0 0.4rem;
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
	.log {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
	}
	.log ul {
		margin: 0 0 0.3rem;
		padding-left: 1.1rem;
	}
	.log p {
		margin: 0.3rem 0 0;
	}
	@media (max-width: 640px) {
		svg .tick,
		svg .stl {
			font-size: 15px;
		}
		svg .axt,
		svg .lab {
			font-size: 16px;
		}
	}
	@media (max-width: 640px) {
		.controls,
		.panel {
			grid-template-columns: 1fr;
		}
	}
</style>
