<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { decayFraction, riseFraction, xc, xl } from '#lib/circuits/resonance-math';
	import { makeRng, randomSeed } from '#lib/quiz/rng';
	import { plotPath } from '#lib/waves/wave';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	type Kind = 'R' | 'L' | 'C';
	interface Box {
		kind: Kind;
		/** only the oscilloscope works on this box */
		phaseOnly: boolean;
	}
	const w = useWidget();
	const GOAL = 4;
	const V = 5; // volts rms (and volts DC)
	const RG = 100; // generator's internal resistance
	const PART = { R: 470, L: 50e-3, C: 1e-6 };
	const FREQS = [100, 200, 500, 1000, 2000, 5000, 10000];
	const NAME: Record<Kind, string> = { R: 'resistor', L: 'coil', C: 'capacitor' };
	const FINGER: Record<Kind, { dc: string; sweep: string; phase: string }> = {
		R: {
			dc: 'the current jumps straight to a steady value and stays there',
			sweep: 'the current is the same at every frequency',
			phase: 'current and voltage peak together (in phase)'
		},
		L: {
			dc: 'the current starts at zero and climbs gradually to a steady value',
			sweep: 'the current gets smaller as the frequency rises',
			phase: 'the current peaks a quarter-cycle after the voltage (it lags)'
		},
		C: {
			dc: 'a quick burst of current, which dies away to nothing',
			sweep: 'the current gets bigger as the frequency rises',
			phase: 'the current peaks a quarter-cycle before the voltage (it leads)'
		}
	};

	// first set fixed (server and browser must agree); "New set" is random
	let boxes = $state<Box[]>([
		{ kind: 'L', phaseOnly: false },
		{ kind: 'C', phaseOnly: false },
		{ kind: 'R', phaseOnly: false },
		{ kind: 'C', phaseOnly: true }
	]);
	let idx = $state(0);
	let mode = $state<'dc' | 'ac'>('ac');
	let fIdx = $state(3);
	let marks = $state(false);
	let visited = $state<number[]>([3]);
	let dcSeen = $state(false);
	let phaseSeen = $state(false);
	let pick = $state<Kind | null>(null);
	let result = $state<'right' | 'wrong' | null>(null);
	let solved = $state(0);

	const box = $derived(boxes[idx]);
	const f = $derived(FREQS[fIdx]);
	const mA = (kind: Kind, freq: number) => {
		const z = kind === 'R' ? { re: PART.R, im: 0 } : kind === 'L' ? { re: 0, im: xl(freq, PART.L) } : { re: 0, im: -xc(freq, PART.C) };
		return (1000 * V) / Math.hypot(RG + z.re, z.im);
	};
	const current = $derived(mA(box.kind, f));
	/** current phase relative to the box voltage, degrees (+ = leads) */
	const phase = $derived(box.kind === 'R' ? 0 : box.kind === 'L' ? -90 : 90);

	$effect(() => {
		if (mode === 'ac' && !visited.includes(fIdx)) visited = [...visited, fIdx];
	});
	$effect(() => {
		if (mode === 'dc') dcSeen = true;
		if (mode === 'ac' && marks) phaseSeen = true;
	});

	// ── DC switch-on graph: 0–5 ms, 0–50 mA ──────────────
	const DX0 = 50;
	const DX1 = 560;
	const DY0 = 170;
	const DY1 = 22;
	const dx = (ms: number) => DX0 + ((DX1 - DX0) * ms) / 5;
	const dy = (ma: number) => DY0 - ((DY0 - DY1) * ma) / 50;
	const dcCurrent = (kind: Kind, ms: number) => {
		const t = ms / 1000;
		if (kind === 'R') return (1000 * V) / (RG + PART.R);
		const full = (1000 * V) / RG;
		return kind === 'L' ? full * riseFraction(t, PART.L / RG) : full * decayFraction(t, RG * PART.C);
	};
	const dcPath = $derived(
		`M${dx(0)} ${dy(0)} ` + plotPath((ms) => dcCurrent(box.kind, Math.max(ms, 1e-6)), 0, 5, dx, dy, 500).replace(/^M/, 'L')
	);

	// ── scope: 1.5 cycles, from −60° ─────────────────────
	const SX0 = 16;
	const SX1 = 384;
	const SMID = 92;
	const SAMP = 62;
	const TH0 = -60;
	const TH1 = 480;
	const sx = (deg: number) => SX0 + ((SX1 - SX0) * (deg - TH0)) / (TH1 - TH0);
	const sin = (deg: number) => Math.sin((deg * Math.PI) / 180);
	const vPath = plotPath((d) => sin(d), TH0, TH1, sx, (v) => SMID - v * SAMP, 300);
	const iPath = $derived(plotPath((d) => sin(d + phase), TH0, TH1, sx, (v) => SMID - v * SAMP * 0.8, 300));
	/** first positive peak in the window, in degrees */
	const peakOf = (ph: number) => {
		let p = 90 - ph;
		while (p < TH0) p += 360;
		while (p - 360 >= TH0) p -= 360;
		return p;
	};
	const vPeak = 90;
	/** end labels: V and I sit at the right-hand end of their traces; push I clear of V when the traces nearly coincide */
	const vLabelY = SMID - sin(TH1) * SAMP + 4;
	const iLabelY = $derived.by(() => {
		const y = SMID - sin(TH1 + phase) * SAMP * 0.8 + 4;
		return Math.abs(y - vLabelY) < 16 ? vLabelY + 16 : y;
	});
	const iPeak = $derived(peakOf(phase));
	const phaseText = $derived(
		phase === 0
			? 'V and I peak at the same moment: in phase.'
			: phase > 0
				? 'I peaks a quarter-cycle (90°) before V: the current leads.'
				: 'I peaks a quarter-cycle (90°) after V: the current lags.'
	);

	// ── sweep chart: current against frequency ───────────
	const WX0 = 44;
	const WX1 = 250;
	const WY0 = 130;
	const WY1 = 16;
	const wx = (hz: number) => WX0 + ((WX1 - WX0) * Math.log10(hz / 100)) / 2;
	const wy = (ma: number) => WY0 - ((WY0 - WY1) * ma) / 50;
	const sweepPts = $derived([...visited].sort((a, b) => a - b).map((i) => ({ i, hz: FREQS[i], ma: mA(box.kind, FREQS[i]) })));
	const sweepDone = $derived(visited.length >= 3);
	const fmtHz = (hz: number) => (hz >= 1000 ? `${hz / 1000} kHz` : `${hz} Hz`);

	function choose(k: Kind) {
		if (result === 'right') return;
		pick = k;
		result = null;
	}
	function check() {
		if (!pick) return;
		result = pick === box.kind ? 'right' : 'wrong';
		if (result === 'right') {
			solved++;
			if (solved >= GOAL) w.complete();
		}
	}
	function resetBox() {
		mode = 'ac';
		fIdx = 3;
		marks = false;
		visited = [3];
		dcSeen = false;
		phaseSeen = false;
		pick = null;
		result = null;
	}
	function next() {
		idx++;
		resetBox();
	}
	function newSet() {
		const r = makeRng(randomSeed());
		const kinds = Array.from({ length: GOAL }, () => r.pick<Kind>(['R', 'L', 'C']));
		boxes = kinds.map((kind, i) => ({ kind, phaseOnly: i === GOAL - 1 }));
		idx = 0;
		solved = 0;
		resetBox();
	}
	const hint = $derived.by(() => {
		if (!pick || result !== 'wrong') return '';
		const unused: string[] = [];
		if (!box.phaseOnly && !dcSeen) unused.push('try the DC switch-on test');
		if (!box.phaseOnly && !sweepDone) unused.push('sweep the frequency');
		if (!phaseSeen) unused.push('mark the peaks on the scope');
		return `Not a ${NAME[pick]}: with a ${NAME[pick]}, ${FINGER[pick].phase}${box.phaseOnly ? '' : `, and ${FINGER[pick].sweep}`}.${unused.length ? ` Clue: ${unused.join(', ')}.` : ''}`;
	});
	const praise = $derived(
		result === 'right'
			? `Yes, a ${NAME[box.kind]}. ${box.phaseOnly ? '' : `On DC ${FINGER[box.kind].dc}; `}${box.phaseOnly ? FINGER[box.kind].phase[0].toUpperCase() + FINGER[box.kind].phase.slice(1) : FINGER[box.kind].phase}.`
			: ''
	);
</script>

<div class="mb">
	<div class="head">
		<div class="boxpic" aria-hidden="true">
			<svg viewBox="0 0 120 64">
				<line x1="4" y1="32" x2="30" y2="32" class="lead" />
				<line x1="90" y1="32" x2="116" y2="32" class="lead" />
				<rect x="30" y="8" width="60" height="48" rx="6" class="blk" />
				<text x="60" y="41" text-anchor="middle" class="q">?</text>
			</svg>
		</div>
		<div>
			<p class="small"><b>Box {idx + 1} of {boxes.length}.</b> Inside is one part: a resistor, a coil or a capacitor. Test it, then decide.</p>
			<p class="clues tiny">
				{#if !box.phaseOnly}
					<span class={['chip', dcSeen && 'ok']}>{dcSeen ? '✓' : '○'} <span><Abbr t="DC" /> test</span></span>
					<span class={['chip', sweepDone && 'ok']}>{sweepDone ? '✓' : '○'} frequency sweep</span>
				{/if}
				<span class={['chip', phaseSeen && 'ok']}>{phaseSeen ? '✓' : '○'} phase</span>
				<span class="chip accent">Solved {solved}/{GOAL}</span>
			</p>
		</div>
	</div>

	{#if box.phaseOnly}
		<p class="banner small">Only the oscilloscope works on this box: no <Abbr t="DC" /> test, and the generator is stuck at 1 kHz. Read the phase.</p>
	{/if}

	<div class="controls">
		<div class="seg" role="group" aria-label="Test">
			<button class={{ on: mode === 'dc' }} aria-pressed={mode === 'dc'} disabled={box.phaseOnly} onclick={() => (mode = 'dc')}><AbbrText text="DC: switch on" interactive={false} /></button>
			<button class={{ on: mode === 'ac' }} aria-pressed={mode === 'ac'} onclick={() => (mode = 'ac')}><AbbrText text="AC generator" interactive={false} /></button>
		</div>
		{#if mode === 'ac'}
			<label class="freq">
				<span class="small">Frequency <b class="mono">{fmtHz(f)}</b></span>
				<input type="range" min="0" max={FREQS.length - 1} step="1" bind:value={fIdx} disabled={box.phaseOnly} aria-label="Generator frequency" aria-valuetext={fmtHz(f)} />
			</label>
			<label class="row tog" style="--gap: 0.4rem"><input type="checkbox" bind:checked={marks} /> <span class="small">Mark the peaks</span></label>
		{/if}
	</div>

	{#if mode === 'dc'}
		<figure>
			<figcaption class="cap">Current through the box after switching on 5 V <Abbr t="DC" /></figcaption>
			<svg viewBox="0 0 600 214" role="img" aria-label="Current through the box against time after switching on: {FINGER[box.kind].dc}.">
				{#each [0, 25, 50] as v (v)}
					<line x1={DX0} y1={dy(v)} x2={DX1} y2={dy(v)} class="grid" />
					<text x={DX0 - 6} y={dy(v) + 4} text-anchor="end" class="tick">{v}</text>
				{/each}
				{#each [0, 1, 2, 3, 4, 5] as t (t)}
					<text x={dx(t)} y={DY0 + 16} text-anchor="middle" class="tick">{t}</text>
				{/each}
				<line x1={DX0} y1={DY0} x2={DX1} y2={DY0} class="axis" />
				<line x1={DX0} y1={DY0} x2={DX0} y2={DY1 - 6} class="axis" />
				<text x={(DX0 + DX1) / 2} y={DY0 + 36} text-anchor="middle" class="axt">time after switching on (ms)</text>
				<text x="14" y={(DY0 + DY1) / 2} text-anchor="middle" class="axt" transform="rotate(-90 14 {(DY0 + DY1) / 2})">current (mA)</text>
				<path d={dcPath} class="dcline" />
			</svg>
		</figure>
	{:else}
		<div class="ac">
			<figure class="scope">
				<figcaption class="cap">Oscilloscope</figcaption>
				<svg viewBox="0 0 400 200" role="img" aria-label="Oscilloscope: voltage across the box and current through it. {marks ? phaseText : 'Peaks not marked.'}">
					<rect x="0" y="0" width="400" height="200" rx="10" class="screen" />
					{#each [0, 1, 2, 3, 4, 5, 6, 7, 8] as i (i)}
						<line x1={SX0 + (i * (SX1 - SX0)) / 8} y1="16" x2={SX0 + (i * (SX1 - SX0)) / 8} y2="168" class="sgrid" />
					{/each}
					<line x1={SX0} y1={SMID} x2={SX1} y2={SMID} class="sgrid mid" />
					<path d={vPath} class="vtrace" />
					<path d={iPath} class="itrace" />
					<text x={SX1 + 4} y={vLabelY} class="stl v">V</text>
					<text x={SX1 + 4} y={iLabelY} class="stl i">I</text>
					{#if marks}
						<path d="M{sx(vPeak) - 6} {SMID - SAMP - 14} l6 9 l6 -9 z" class="mk v" />
						<path d="M{sx(iPeak) - 6} {SMID - SAMP * 0.8 - 14} l6 9 l6 -9 z" class="mk i" />
					{/if}
					<text x={SX0} y="188" class="stt">time →</text>
					<text x={SX1} y="188" text-anchor="end" class="stt">the wave further left peaks first (leads)</text>
				</svg>
				<p class="tiny legend"><span class="sw v"></span> V: voltage across the box <span class="sw i"></span> I: current through it <span class="muted">(each scaled to fit)</span></p>
				{#if marks}<p class="small phase" aria-live="polite">{phaseText}</p>{/if}
			</figure>
			<figure class="sweep">
				<figcaption class="cap">Current at each frequency you tried</figcaption>
				{#if box.phaseOnly}
					<p class="small off">
						Not on this box: the generator is stuck at 1 kHz and the current meter is covered up. The oscilloscope is your only clue.
					</p>
				{:else}
					<svg viewBox="0 0 270 168" role="img" aria-label="Current through the box: {sweepPts.map((p) => `${fmtHz(p.hz)} ${p.ma.toFixed(1)} milliamps`).join(', ')}">
						{#each [0, 25, 50] as v (v)}
							<line x1={WX0} y1={wy(v)} x2={WX1} y2={wy(v)} class="grid" />
							<text x={WX0 - 5} y={wy(v) + 4} text-anchor="end" class="tick">{v}</text>
						{/each}
						{#each FREQS as hz (hz)}
							<line x1={wx(hz)} y1={WY0} x2={wx(hz)} y2={WY0 + 4} class="axis" />
						{/each}
						{#each [100, 1000, 10000] as hz (hz)}
							<text x={wx(hz)} y={WY0 + 16} text-anchor="middle" class="tick">{fmtHz(hz).replace(' ', '')}</text>
						{/each}
						<line x1={WX0} y1={WY0} x2={WX1} y2={WY0} class="axis" />
						<text x={(WX0 + WX1) / 2} y={WY0 + 32} text-anchor="middle" class="axt">frequency</text>
						<text x="12" y={(WY0 + WY1) / 2} text-anchor="middle" class="axt" transform="rotate(-90 12 {(WY0 + WY1) / 2})">current (mA)</text>
						{#if sweepPts.length > 1}
							<path d={sweepPts.map((p, i) => `${i ? 'L' : 'M'}${wx(p.hz)} ${wy(p.ma)}`).join(' ')} class="swline" />
						{/if}
						{#each sweepPts as p (p.i)}
							<circle cx={wx(p.hz)} cy={wy(p.ma)} r={p.i === fIdx ? 5.5 : 4} class={['swdot', p.i === fIdx && 'now']} />
						{/each}
					</svg>
					<p class="mono small meter">Now: {current.toFixed(1)} mA <Abbr t="rms" /> at {fmtHz(f)}</p>
				{/if}
			</figure>
		</div>
	{/if}

	<div class="answer">
		<span class="small"><b>Inside the box is a…</b></span>
		<div class="seg" role="group" aria-label="Your answer">
			{#each ['R', 'L', 'C'] as k (k)}
				<button class={{ on: pick === k }} aria-pressed={pick === k} disabled={result === 'right'} onclick={() => choose(k as Kind)}>{NAME[k as Kind]}</button>
			{/each}
		</div>
		{#if result !== 'right'}
			<button class="btn small primary" disabled={!pick} onclick={check}>Check</button>
		{:else if idx < boxes.length - 1}
			<button class="btn small primary" onclick={next}>Next box →</button>
		{:else}
			<button class="btn small" onclick={newSet}>New set of boxes</button>
		{/if}
	</div>
	<div aria-live="polite">
		{#if result === 'right'}<p class="fb good small">✓ <AbbrText text={praise} /></p>{/if}
		{#if result === 'wrong'}<p class="fb bad small">✗ <AbbrText text={hint} /></p>{/if}
	</div>
	<p class="tiny muted">The generator gives 5 V through 100 Ω of its own. Parts: 470 Ω resistor, 50 mH coil, 1 µF capacitor (ideal, so the phase shifts are exactly 90°).</p>
</div>

<style>
	.head {
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}
	.head p {
		margin: 0 0 0.25rem;
	}
	.boxpic {
		width: 96px;
		flex: none;
	}
	.lead {
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.blk {
		fill: var(--ink);
	}
	.q {
		font: 800 30px var(--font-sans);
		fill: var(--surface);
	}
	.clues {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.banner {
		background: var(--info-soft);
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.2rem;
		align-items: end;
		margin: 0.6rem 0;
	}
	.freq {
		display: flex;
		flex-direction: column;
		min-width: 13rem;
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
	.seg button:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}
	figure {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	.cap {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
		margin-bottom: 0.2rem;
	}
	svg {
		width: 100%;
		display: block;
	}
	.ac {
		display: grid;
		grid-template-columns: 1.45fr 1fr;
		gap: 0.75rem;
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
	.dcline {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.screen {
		fill: var(--night);
	}
	.sgrid {
		stroke: #ffffff;
		stroke-opacity: 0.12;
	}
	.sgrid.mid {
		stroke-opacity: 0.3;
	}
	.vtrace {
		fill: none;
		stroke: color-mix(in srgb, var(--series) 70%, white);
		stroke-width: 2.5;
	}
	.itrace {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2.5;
		stroke-dasharray: 8 5;
	}
	.stl {
		font: 800 13px var(--font-sans);
	}
	.stl.v,
	.mk.v {
		fill: color-mix(in srgb, var(--series) 70%, white);
	}
	.stl.i,
	.mk.i {
		fill: var(--series-2);
	}
	.stt {
		font: 600 10px var(--font-sans);
		fill: var(--night-ink);
		opacity: 0.75;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
		margin: 0.3rem 0 0;
	}
	.sw {
		display: inline-block;
		width: 18px;
		border-top: 3px solid var(--series);
		margin-left: 0.3rem;
	}
	.sw.i {
		border-top: 3px dashed var(--series-2);
	}
	.phase {
		margin: 0.3rem 0 0;
		font-weight: 700;
	}
	.swline {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
	}
	.swdot {
		fill: var(--series);
	}
	.swdot.now {
		fill: var(--surface);
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.meter {
		margin: 0.3rem 0 0;
		font-weight: 700;
	}
	.off {
		margin: 0.4rem 0 0;
		padding: 0.6rem 0.7rem;
		border: 1.5px dashed var(--line-strong);
		border-radius: var(--radius-sm);
		color: var(--muted);
	}
	.answer {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 0.75rem;
		align-items: center;
		margin-top: 0.75rem;
	}
	.fb {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0;
	}
	.fb.good {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	@media (max-width: 640px) {
		.ac {
			grid-template-columns: 1fr;
		}
	}
</style>
