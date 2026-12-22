<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { PSU, regulatorHeat, rippleRate, secondaryPeak, simulatePsu, stats, type Rectifier } from '#lib/circuits/components-psu';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	type Probe = 'TP1' | 'TP2' | 'TP3';
	const CAPS = [
		{ uF: 0, label: 'none' },
		{ uF: 4700, label: '4 700 µF' },
		{ uF: 22000, label: '22 000 µF' },
		{ uF: 68000, label: '68 000 µF' }
	];
	const PROBES: { id: Probe; name: string }[] = [
		{ id: 'TP1', name: 'transformer output' },
		{ id: 'TP2', name: 'after the rectifier and capacitor' },
		{ id: 'TP3', name: 'what the radio gets' }
	];

	let mains = $state(230);
	let rect = $state<Rectifier>('half');
	let capUF = $state(0);
	let reg = $state(false);
	let tx = $state(false);
	let probe = $state<Probe>('TP1');

	const settings = $derived({ mains, rect, cap: capUF * 1e-6, reg, load: tx ? 20 : 1 });
	const trace = $derived(simulatePsu(settings));
	const shown = $derived(probe === 'TP1' ? trace.ac : probe === 'TP2' ? trace.dc : trace.out);
	const st = $derived(stats(shown));
	const dcStats = $derived(stats(trace.dc));
	const outStats = $derived(stats(trace.out));
	const heat = $derived(regulatorHeat(trace, settings));
	const peak = $derived(secondaryPeak(mains));

	// ── scope ──
	const SX0 = 40;
	const SX1 = 448;
	const SY0 = 14;
	const SY1 = 214;
	const SX = (ms: number) => SX0 + (ms / 40) * (SX1 - SX0);
	const SY = (v: number) => SY0 + ((30 - v) / 60) * (SY1 - SY0);
	const pathOf = (ys: number[]) => {
		let d = '';
		for (let k = 0; k < ys.length; k += 2) d += `${k ? 'L' : 'M'}${SX(trace.t[k]).toFixed(1)},${SY(Math.max(-30, Math.min(30, ys[k]))).toFixed(1)}`;
		return d;
	};
	const tracePath = $derived(pathOf(shown));
	const refPath = $derived(probe === 'TP1' ? '' : pathOf(trace.ac));

	const f1 = (v: number) => v.toFixed(1);
	const readout = $derived.by(() => {
		if (probe === 'TP1') return `AC: ${f1(peak)} V peak (${f1((peak / Math.SQRT2))} V rms), ${PSU.f} Hz`;
		let s = `Average ${f1(st.avg)} V · Ripple ${st.ripple < 0.05 ? '0.0' : f1(st.ripple)} V peak-to-peak · Ripple rate ${rippleRate(rect)} Hz`;
		if (probe === 'TP3' && reg) s += ` · Regulator heat ${heat.toFixed(0)} W`;
		return s;
	});

	const status = $derived.by(() => {
		if (probe === 'TP1')
			return { kind: 'info', text: `TP1, the transformer’s output: still AC, swinging to +${f1(peak)} V and −${f1(peak)} V ${PSU.f} times a second.` };
		if (probe === 'TP2') {
			if (capUF === 0)
				return rect === 'half'
					? { kind: 'info', text: 'One diode passes only the halves that push the right way: bumps with gaps between them, 50 a second.' }
					: { kind: 'info', text: 'The bridge turns the negative halves up as well: a bump every half-cycle, 100 a second. No gaps, but still very bumpy.' };
			if (dcStats.ripple >= 3)
				return {
					kind: 'warn',
					text: `The capacitor tops up at each peak and feeds the radio in between, but ${tx ? 'transmitting draws 20 A and drains it fast' : 'it is draining'}: ${f1(dcStats.ripple)} V of ripple. A bigger capacitor, or more frequent top-ups, would help.`
				};
			return { kind: 'good', text: `Smooth-ish: the capacitor holds the voltage up between top-ups, leaving ${f1(dcStats.ripple)} V of ripple at ${rippleRate(rect)} Hz.` };
		}
		if (!reg)
			return {
				kind: 'bad',
				text: `No regulator: the radio gets whatever the capacitor holds, ${f1(outStats.avg)} V on average${outStats.ripple > 0.1 ? `, wobbling by ${f1(outStats.ripple)} V` : ''}. That is not the steady 13.8 V it needs.`
			};
		if (dcStats.min < PSU.target + PSU.headroom - 0.01)
			return {
				kind: 'warn',
				text: `The regulator has run out of headroom. It needs its input at least ${PSU.headroom} V above ${PSU.target} V (${PSU.target + PSU.headroom} V), but the dips reach ${f1(dcStats.min)} V, so they get through to the radio.`
			};
		return {
			kind: 'good',
			text: `Rock steady: ${f1(outStats.avg)} V. The regulator turns the extra ${f1(dcStats.avg - outStats.avg)} V × ${settings.load} A = ${heat.toFixed(0)} W into heat${heat > 50 ? ' (that’s why linear supplies need big heatsinks)' : ''}.`
		};
	});

	const MISSIONS = [
		{ id: 'half', text: 'Look at a half-wave rectifier’s output (TP2).', test: () => probe === 'TP2' && rect === 'half' },
		{ id: 'bridge', text: 'Switch to a bridge: how often do the bumps come now?', test: () => probe === 'TP2' && rect === 'bridge' },
		{ id: 'ripple', text: 'Get the ripple at TP2 below 3 V while transmitting (20 A).', test: () => probe === 'TP2' && tx && capUF > 0 && dcStats.ripple < 3 },
		{
			id: 'steady',
			text: 'Rock steady: 13.8 V at TP3 with under 0.1 V of ripple, while transmitting, with the mains sagging to 207 V.',
			test: () => probe === 'TP3' && tx && reg && mains <= 207 && Math.abs(outStats.avg - PSU.target) < 0.05 && outStats.ripple < 0.1
		}
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const aria = $derived(`Oscilloscope at ${probe}, ${PROBES.find((p) => p.id === probe)?.name}. ${readout}.`);
</script>

<div class="psu">
	<div class="chain">
		<div class="card">
			<span class="eyebrow">Mains</span>
			<span class="mono v">{mains} V · 50 Hz</span>
			<input type="range" min="207" max="253" step="1" bind:value={mains} aria-label="Mains voltage in volts, 207 to 253" />
		</div>
		<div class="card">
			<span class="eyebrow">Transformer</span>
			<span class="mono v">230 V : 18 V</span>
			<span class={['tp', probe === 'TP1' && 'on']}>TP1</span>
		</div>
		<div class="card">
			<span class="eyebrow">Rectifier</span>
			<div class="opts" role="group" aria-label="Rectifier">
				<button class={{ on: rect === 'half' }} aria-pressed={rect === 'half'} onclick={() => (rect = 'half')}>1 diode</button>
				<button class={{ on: rect === 'bridge' }} aria-pressed={rect === 'bridge'} onclick={() => (rect = 'bridge')}>Bridge</button>
			</div>
		</div>
		<div class="card">
			<span class="eyebrow">Smoothing capacitor</span>
			<div class="opts" role="group" aria-label="Smoothing capacitor">
				{#each CAPS as c (c.uF)}
					<button class={{ on: capUF === c.uF }} aria-pressed={capUF === c.uF} onclick={() => (capUF = c.uF)}>{c.label}</button>
				{/each}
			</div>
			<span class={['tp', probe === 'TP2' && 'on']}>TP2</span>
		</div>
		<div class="card">
			<span class="eyebrow">Regulator 13.8 V</span>
			<div class="opts" role="group" aria-label="Regulator">
				<button class={{ on: !reg }} aria-pressed={!reg} onclick={() => (reg = false)}>off</button>
				<button class={{ on: reg }} aria-pressed={reg} onclick={() => (reg = true)}>on</button>
			</div>
			<span class={['tp', probe === 'TP3' && 'on']}>TP3</span>
		</div>
		<div class="card">
			<span class="eyebrow">Radio</span>
			<div class="opts" role="group" aria-label="What the radio is doing">
				<button class={{ on: !tx }} aria-pressed={!tx} onclick={() => (tx = false)}>receive 1 A</button>
				<button class={{ on: tx }} aria-pressed={tx} onclick={() => (tx = true)}>transmit 20 A</button>
			</div>
		</div>
	</div>

	<div class="row probes" style="--gap: 0.4rem" role="group" aria-label="Probe here">
		<span class="small">Probe a test point (TP):</span>
		{#each PROBES as p (p.id)}
			<button class={['btn', 'small', probe === p.id ? 'primary' : 'ghost']} aria-pressed={probe === p.id} onclick={() => (probe = p.id)}>{p.id}: {p.name}</button>
		{/each}
	</div>

	<svg viewBox="0 0 460 240" class="scope" role="img" aria-label={aria}>
		{#each [-30, -20, -10, 0, 10, 20, 30] as v (v)}
			<line x1={SX0} y1={SY(v)} x2={SX1} y2={SY(v)} class={['grid', v === 0 && 'axis']} />
			<text x={SX0 - 6} y={SY(v) + 4} class="tick" text-anchor="end">{v > 0 ? `+${v}` : v}</text>
		{/each}
		{#each [0, 10, 20, 30, 40] as ms (ms)}
			<line x1={SX(ms)} y1={SY0} x2={SX(ms)} y2={SY1} class="grid" />
			<text x={SX(ms)} y="230" class="tick" text-anchor={ms === 40 ? 'end' : 'middle'}>{ms === 40 ? '40 ms' : ms}</text>
		{/each}
		<text x={SX0 + 6} y={SY0 + 12} class="ttl">{probe}: {PROBES.find((p) => p.id === probe)?.name}</text>
		<text x={SX0 - 6} y={SY(30) + 21} class="tick vunit" text-anchor="end">V</text>
		<text x="10" y={SY(0) + 4} class="tick vlbl" text-anchor="start" transform="rotate(-90 10 {SY(0)})" dx="-14">volts</text>
		{#if refPath}
			<path d={refPath} class="ref" />
			<text x={SX(20.6)} y={SY(-19)} class="ref-lbl">dashed: the</text>
			<text x={SX(20.6)} y={SY(-25)} class="ref-lbl">transformer output</text>
		{/if}
		<line x1={SX0} y1={SY(PSU.target)} x2={SX1} y2={SY(PSU.target)} class="target" />
		<text x={SX1 - 4} y={SY(PSU.target) - 5} class="target-lbl" text-anchor="end">13.8 V target</text>
		<path d={tracePath} class="trace" />
	</svg>

	<p class="small mono readout"><AbbrText text={readout} /></p>
	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.chain {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 0.4rem;
	}
	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		padding: 0.5rem 0.5rem 0.6rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		min-width: 0;
	}
	.card + .card::before {
		content: '→';
		position: absolute;
		left: -0.4rem;
		top: 0.35rem;
		transform: translateX(-50%);
		color: var(--muted);
		font-weight: 800;
	}
	.eyebrow {
		font-size: 0.7rem;
	}
	.v {
		font-size: 0.8rem;
		font-weight: 700;
	}
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem;
	}
	.opts button {
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink-2);
		font: inherit;
		font-size: 0.75rem;
		font-weight: 700;
		padding: 0.2rem 0.4rem;
		border-radius: 6px;
		cursor: pointer;
	}
	.opts button.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	.tp {
		align-self: flex-end;
		margin-top: auto;
		font: 800 0.7rem var(--font-mono);
		padding: 0.1rem 0.35rem;
		border-radius: 999px;
		border: 1.5px dashed var(--muted);
		color: var(--muted);
	}
	.tp.on {
		border-style: solid;
		border-color: var(--series);
		background: var(--series);
		color: #fff;
	}
	.probes {
		flex-wrap: wrap;
		margin-top: 0.6rem;
	}
	.scope {
		width: 100%;
		max-width: 680px;
		display: block;
		margin: 0.6rem auto 0;
		background: var(--night);
		border-radius: var(--radius-sm);
	}
	.grid {
		stroke: var(--night-2);
		stroke-width: 1;
	}
	.grid.axis {
		stroke: var(--night-ink);
		stroke-opacity: 0.4;
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--night-ink);
		opacity: 0.7;
	}
	.ttl {
		font: 700 13px var(--font-sans);
		fill: var(--night-ink);
	}
	.ref {
		fill: none;
		stroke: var(--night-ink);
		stroke-opacity: 0.35;
		stroke-width: 1.2;
		stroke-dasharray: 4 4;
	}
	.ref-lbl {
		font: 600 11px var(--font-sans);
		fill: var(--night-ink);
		opacity: 0.6;
	}
	.target {
		stroke: var(--series-3);
		stroke-width: 1.5;
		stroke-dasharray: 7 5;
	}
	.target-lbl {
		font: 700 11px var(--font-sans);
		fill: var(--series-3);
	}
	.trace {
		fill: none;
		stroke: var(--glow);
		stroke-width: 2.2;
		stroke-linejoin: round;
	}
	.readout {
		margin: 0.5rem 0 0.2rem;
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
	@media (max-width: 900px) {
		.chain {
			grid-template-columns: repeat(3, 1fr);
		}
		.card + .card::before {
			display: none;
		}
	}
	.vunit {
		display: none;
	}
	@media (max-width: 640px) {
		.chain {
			grid-template-columns: 1fr 1fr;
		}
		/* the scope shrinks to ~60 % on a phone: bigger text keeps it at ~10 px on screen */
		.tick {
			font-size: 16px;
		}
		.ttl {
			font-size: 18px;
		}
		.ref-lbl,
		.target-lbl {
			font-size: 16px;
		}
		.vlbl {
			display: none;
		}
		.vunit {
			display: inline;
		}
	}
</style>
