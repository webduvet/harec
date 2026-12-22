<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { FILTER_PASS, OSC_F0, OSC_T0, oscillator, type OscFilter } from '#lib/circuits/resonance-math';
	import { plotPath } from '#lib/waves/wave';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const GAINS = [1, 1.5, 2.5, 4, 8];
	const FILTERS: { id: OscFilter; name: string }[] = [
		{ id: 'none', name: 'None' },
		{ id: 'lc', name: 'LC circuit, 7 MHz' },
		{ id: 'crystal', name: 'Quartz crystal, 7 MHz' }
	];

	let gain = $state(1.5);
	let inStep = $state(false);
	let filter = $state<OscFilter>('lc');
	let overtone = $state<1 | 3>(1);
	let temp = $state(15);
	let on = $state(false);
	let progress = $state(0);

	const xtal = $derived(filter === 'crystal');
	const osc = $derived(oscillator({ gain, inStep, filter, overtone: xtal ? overtone : 1, temp }));
	const runs = $derived(on && (osc.state === 'clean' || osc.state === 'distorted' || osc.state === 'wild'));
	const loopTxt = $derived(osc.loop.toFixed(2).replace(/\.?0+$/, ''));

	let raf = 0;
	function power() {
		on = !on;
		cancelAnimationFrame(raf);
		if (!on) {
			progress = 0;
			return;
		}
		const t0 = performance.now();
		const step = (now: number) => {
			progress = Math.min(1, Math.max(0, (now - t0) / 1300));
			if (progress < 1) raf = requestAnimationFrame(step);
		};
		raf = requestAnimationFrame(step);
	}
	$effect(() => () => cancelAnimationFrame(raf));

	// ── start-up view: 36 cycles across, envelope by state ──
	const SX0 = 12;
	const SX1 = 388;
	const MID = 70;
	const AMP = 54;
	const sx = (u: number) => SX0 + (SX1 - SX0) * u;
	const clip = (v: number, k: number) => Math.max(-k, Math.min(k, v));
	const wild = (u: number) => Math.sin(2 * Math.PI * 23 * u) + 0.8 * Math.sin(2 * Math.PI * 37.3 * u + 1.3) + 0.6 * Math.sin(2 * Math.PI * 9.7 * u + 0.4);
	const startup = $derived.by(() => {
		const st = osc.state;
		const cyc = 36 * (filter === 'crystal' && overtone === 3 ? 1.5 : 1);
		if (!on) return (_u: number) => 0;
		if (st === 'cancelled') return (u: number) => 0.35 * Math.exp(-u * 40) * Math.sin(2 * Math.PI * cyc * u);
		if (st === 'dies') return (u: number) => 0.35 * Math.exp(-u * 9) * Math.sin(2 * Math.PI * cyc * u);
		const rate = st === 'distorted' ? 26 : st === 'wild' ? 18 : 11;
		const env = (u: number) => 1 / (1 + 30 * Math.exp(-rate * u));
		if (st === 'wild') return (u: number) => clip(1.4 * env(u) * wild(u), 0.95);
		if (st === 'distorted') return (u: number) => clip(2.2 * env(u) * Math.sin(2 * Math.PI * cyc * u), 0.8);
		return (u: number) => 0.8 * env(u) * Math.sin(2 * Math.PI * cyc * u);
	});
	const startPath = $derived(plotPath(startup, 0, 1, sx, (v) => MID - v * AMP, 1400));

	// ── close-up: 0.45 µs of the settled output ──
	const ZX0 = 30;
	const ZX1 = 220;
	const zx = (us: number) => ZX0 + ((ZX1 - ZX0) * us) / 0.45;
	const closeFn = $derived.by(() => {
		const f = osc.f ?? OSC_F0;
		const cyc = (us: number) => 2 * Math.PI * (f / 1e6) * us;
		if (!runs) return (_us: number) => 0;
		if (osc.state === 'wild') return (us: number) => clip(1.4 * wild(us / 1.9), 0.95);
		if (osc.state === 'distorted') return (us: number) => clip(2.2 * Math.sin(cyc(us)), 0.8);
		return (us: number) => 0.8 * Math.sin(cyc(us));
	});
	const closePath = $derived(plotPath(closeFn, 0, 0.45, zx, (v) => MID - v * AMP, 500));

	const freqText = $derived(runs && osc.f ? (osc.f / 1e6).toFixed(6).replace(/(\.\d{3})/, '$1 ') : '– – –');
	const driftText = $derived.by(() => {
		if (!runs || osc.f === null) return '';
		const d = osc.drift;
		const s = Math.abs(d) >= 1000 ? `${(Math.abs(d) / 1000).toFixed(1)} kHz` : `${Math.round(Math.abs(d))} Hz`;
		return temp === OSC_T0 ? 'set exactly at 15 °C' : `drift since 15 °C: ${d < 0 ? '−' : '+'}${s}`;
	});
	const shapeNote = $derived(
		!runs ? 'no output' : osc.state === 'clean' ? 'a clean sine wave' : osc.state === 'distorted' ? 'flattened tops: distorted, full of harmonics' : 'frequency not controlled'
	);
	const status = $derived.by(() => {
		if (!on) return 'Power is off. Set up the loop, then switch on.';
		const g = `Loop gain = amplifier ×${gain}${filter === 'none' ? '' : ` × filter ${FILTER_PASS}`} = ${loopTxt}`;
		switch (osc.state) {
			case 'cancelled':
				return 'The feedback arrives upside down, so every trip round the loop it cancels the signal instead of adding to it. Nothing builds up.';
			case 'dies':
				return `${g}: less than 1. Each trip round the loop the signal shrinks, so any little wobble dies away.`;
			case 'clean':
				return `${g}: just over 1. The signal grows every trip until the amplifier can’t make it any bigger, then settles. Clean.`;
			case 'distorted':
				return `${g}: far more than needed. The wave slams into the amplifier’s limits and its tops are flattened.`;
			case 'wild':
				return `${g}, but there is no filter in the loop, so nothing chooses one frequency. It howls at whatever the wiring happens to favour.`;
		}
	});

	const MISSIONS = [
		{ id: 'run', text: 'Get it oscillating.', test: () => runs },
		{ id: 'clean', text: 'Make a clean sine wave at 7 MHz.', test: () => runs && osc.state === 'clean' && Math.abs((osc.f ?? 0) - OSC_F0) < 20e3 },
		{
			id: 'stable',
			text: 'Warm the room to 35 °C and still stay within 100 Hz of 7 MHz (cleanly).',
			test: () => runs && osc.state === 'clean' && temp >= 35 && Math.abs((osc.f ?? 0) - OSC_F0) <= 100
		},
		{ id: 'overtone', text: 'Run the crystal on its 3rd overtone: a clean 21 MHz.', test: () => runs && osc.state === 'clean' && filter === 'crystal' && overtone === 3 }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		if (progress < 1) return;
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
	const filterLabel = $derived(filter === 'none' ? 'no filter: just a wire' : filter === 'lc' ? 'LC tuned circuit' : overtone === 3 ? 'crystal (3rd overtone)' : 'quartz crystal');
</script>

<div class="ol">
	<figure class="diagram">
		<svg viewBox="0 0 600 196" role="img" aria-label="Oscillator loop: an amplifier with gain {gain}, its output fed back {inStep ? 'in step' : 'upside down'} through {filterLabel}. {status}">
			<defs>
				<marker id="ol-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" class="ahf" /></marker>
				<marker id="ol-ahb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" class="ahb" /></marker>
			</defs>
			<!-- DC supply -->
			<text x="244" y="16" text-anchor="middle" class="lbl">DC in</text>
			<line x1="244" y1="22" x2="244" y2="60" class="wire" marker-end="url(#ol-ah)" />
			<!-- amplifier -->
			<path d="M200 50 L200 120 L290 85 Z" class="amp" />
			<text x="226" y="90" text-anchor="middle" class="big">×{gain}</text>
			<text x="244" y="140" text-anchor="middle" class="lbl muted-t">amplifier</text>
			<!-- input junction -->
			<line x1="111" y1="85" x2="196" y2="85" class="wire" marker-end="url(#ol-ah)" />
			<circle cx="96" cy="85" r="15" class={['junc', inStep ? 'plus' : 'minus']} />
			<text x="96" y="91" text-anchor="middle" class="big">{inStep ? '+' : '−'}</text>
			<text x="96" y="58" text-anchor="middle" class="lbl">{inStep ? 'in step' : 'upside down'}</text>
			<!-- output -->
			<line x1="290" y1="85" x2="540" y2="85" class={['wire', runs && 'live']} marker-end="url(#ol-ah)" />
			<circle cx="420" cy="85" r="3.6" class="node" />
			<text x="560" y="80" text-anchor="middle" class="lbl">AC</text>
			<text x="560" y="96" text-anchor="middle" class="lbl">out</text>
			<!-- feedback loop -->
			<path d="M420 85 L420 168 L404 168" class={['wire', 'fbk', runs && 'live']} />
			<rect x="176" y="150" width="228" height="36" rx="8" class={['filt', filter]} />
			<text x="290" y="173" text-anchor="middle" class="lbl">{filterLabel}</text>
			<path d="M176 168 L96 168 L96 103" class={['wire', 'fbk', runs && 'live']} marker-end="url(#ol-ahb)" />
			<text x="136" y="187" text-anchor="middle" class="lbl muted-t">feedback</text>
		</svg>
	</figure>

	<div class="controls">
		<div class="grp">
			<span class="small">Amplifier gain</span>
			<div class="seg" role="group" aria-label="Amplifier gain">
				{#each GAINS as g (g)}
					<button class={{ on: gain === g }} aria-pressed={gain === g} onclick={() => (gain = g)}>×{g}</button>
				{/each}
			</div>
		</div>
		<div class="grp">
			<span class="small">Feedback arrives</span>
			<div class="seg" role="group" aria-label="Feedback">
				<button class={{ on: inStep }} aria-pressed={inStep} onclick={() => (inStep = true)}>In step (+)</button>
				<button class={{ on: !inStep }} aria-pressed={!inStep} onclick={() => (inStep = false)}>Upside down (−)</button>
			</div>
		</div>
		<div class="grp">
			<span class="small">Filter in the loop</span>
			<div class="seg" role="group" aria-label="Filter in the feedback loop">
				{#each FILTERS as fl (fl.id)}
					<button class={{ on: filter === fl.id }} aria-pressed={filter === fl.id} onclick={() => (filter = fl.id)}><AbbrText text={fl.name} interactive={false} /></button>
				{/each}
			</div>
		</div>
		<div class="grp">
			<span class="small">Crystal runs on its {#if filter !== 'crystal'}<span class="tiny muted">(choose the crystal first)</span>{/if}</span>
			<div class="seg" role="group" aria-label="Crystal mode">
				<button class={{ on: xtal && overtone === 1 }} aria-pressed={xtal && overtone === 1} disabled={!xtal} onclick={() => (overtone = 1)}>Fundamental</button>
				<button class={{ on: xtal && overtone === 3 }} aria-pressed={xtal && overtone === 3} disabled={!xtal} onclick={() => (overtone = 3)}>3rd overtone</button>
			</div>
		</div>
		<label class="temp">
			<span class="small">Room temperature <b class="mono">{temp} °C</b></span>
			<input type="range" min="15" max="35" step="1" bind:value={temp} aria-label="Room temperature in degrees Celsius" />
		</label>
		<button class={['btn', on ? '' : 'primary', 'pw']} onclick={power}>{on ? 'Power off' : 'Power on'}</button>
	</div>

	<div class="screens">
		<figure class="scope">
			<figcaption class="cap">Output after switching on</figcaption>
			<svg viewBox="0 0 400 150" role="img" aria-label="Output after switching on: {on ? status : 'power off'}">
				<rect x="0" y="0" width="400" height="150" rx="10" class="screen" />
				<line x1={SX0} y1={MID} x2={SX1} y2={MID} class="sgrid" />
				<clipPath id="ol-clip"><rect x="0" y="0" width={SX0 + (SX1 - SX0) * progress} height="150" /></clipPath>
				<path d={startPath} class="trace" clip-path="url(#ol-clip)" />
				<text x={SX0} y="140" class="stt">switch on</text>
				<text x={SX1} y="140" text-anchor="end" class="stt">time →</text>
				{#if !on}<text x="200" y="64" text-anchor="middle" class="stt big-t">power off</text>{/if}
			</svg>
		</figure>
		<figure class="scope">
			<figcaption class="cap">Close-up, once it has settled</figcaption>
			<svg viewBox="0 0 250 150" role="img" aria-label="Close-up of the output: {progress >= 1 ? shapeNote : 'not ready'}">
				<rect x="0" y="0" width="250" height="150" rx="10" class="screen" />
				<line x1={ZX0} y1={MID} x2={ZX1} y2={MID} class="sgrid" />
				{#each [0, 0.2, 0.4] as t (t)}
					<line x1={zx(t)} y1="12" x2={zx(t)} y2="128" class="sgrid" />
					<text x={zx(t)} y="142" text-anchor="middle" class="stt">{t}</text>
				{/each}
				<text x={ZX1 + 6} y="142" class="stt">µs</text>
				{#if progress >= 1}
					<path d={closePath} class="trace" />
					<text x="125" y="13" text-anchor="middle" class="stt note">{shapeNote}</text>
				{/if}
			</svg>
		</figure>
		<div class="counter" aria-live="polite">
			<span class="cap">Frequency counter</span>
			<span class="mono freq">{progress >= 1 ? freqText : '– – –'} <small>MHz</small></span>
			<span class="small">{progress >= 1 ? driftText : ''}</span>
		</div>
	</div>

	<p class={['small', 'status', runs ? (osc.state === 'clean' ? 'good' : 'warn') : on ? 'bad' : '']} aria-live="polite">{status}</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	<p class="tiny muted">
		Illustrative values: the filter passes half the signal at its resonant frequency; warmth shifts the <Abbr t="LC" /> circuit by −50 parts per million per °C and
		the crystal by only 0.5.
	</p>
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
	.wire {
		stroke: var(--ink);
		stroke-width: 2.5;
		fill: none;
	}
	.wire.live {
		stroke: var(--series);
	}
	.fbk {
		stroke-dasharray: 7 5;
	}
	.ahf {
		fill: var(--ink);
	}
	.ahb {
		fill: var(--ink);
	}
	.amp {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.big {
		font: 800 16px var(--font-sans);
		fill: var(--ink);
	}
	.lbl {
		font: 700 12px var(--font-sans);
		fill: var(--ink);
	}
	.muted-t {
		fill: var(--muted);
	}
	.junc {
		fill: var(--surface);
		stroke-width: 2.5;
	}
	.junc.plus {
		stroke: var(--ok);
	}
	.junc.minus {
		stroke: var(--bad);
	}
	.node {
		fill: var(--ink);
	}
	.filt {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.filt.none {
		stroke-dasharray: 4 4;
		stroke: var(--muted);
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.1rem;
		align-items: end;
		margin: 0.7rem 0;
	}
	.grp,
	.temp {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.temp {
		min-width: 12rem;
		flex: 1;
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
		font-size: 0.86rem;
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
	.seg button:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
	.screens {
		display: grid;
		grid-template-columns: 1.6fr 1fr 0.9fr;
		gap: 0.6rem;
		align-items: stretch;
	}
	.cap {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
	}
	.screen {
		fill: var(--night);
	}
	.sgrid {
		stroke: #ffffff;
		stroke-opacity: 0.18;
	}
	.trace {
		fill: none;
		stroke: var(--glow);
		stroke-width: 1.8;
	}
	.stt {
		font: 600 10px var(--font-sans);
		fill: var(--night-ink);
		opacity: 0.8;
	}
	.big-t {
		font-size: 14px;
	}
	.note {
		font-size: 11px;
		font-weight: 800;
		opacity: 1;
	}
	.counter {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.3rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem;
	}
	.freq {
		font-size: 1.15rem;
		font-weight: 800;
	}
	.freq small {
		font-size: 0.75rem;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		margin: 0.6rem 0;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.warn {
		background: var(--accent-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.5rem 0 0.4rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.diagram .lbl {
			font-size: 16px;
		}
		.diagram .big {
			font-size: 20px;
		}
	}
	@media (max-width: 640px) {
		.screens {
			grid-template-columns: 1fr;
		}
	}
</style>
