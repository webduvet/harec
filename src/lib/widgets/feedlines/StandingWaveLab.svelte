<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { gammaOf, iEnvelope, travelling, vEnvelope } from '#lib/waves/feedlines-line';
	import { plotPath } from '#lib/waves/wave';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();
	const narrow = useNarrow();
	const Z0 = 50;
	const VF = 100; // forward wave: 100 V peak (70.7 V rms), so 100 W in a 50 Ω line
	const CHIPS: { label: string; R: number }[] = [
		{ label: '10 Ω', R: 10 },
		{ label: '25 Ω', R: 25 },
		{ label: '50 Ω', R: 50 },
		{ label: '100 Ω', R: 100 },
		{ label: '250 Ω', R: 250 },
		{ label: 'Open', R: Infinity },
		{ label: 'Short', R: 0 }
	];
	/** load resistance: Infinity = open end, 0 = short circuit */
	let R = $state(150);
	let mode = $state<'env' | 'travel'>('env');
	let playing = $state(false);
	let wt = $state(0);

	const g = $derived(gammaOf(R, Z0));
	const isOpen = $derived(!Number.isFinite(R));
	const isShort = $derived(R === 0);
	const rText = $derived(isOpen ? 'open end' : isShort ? 'short circuit' : `R = ${R >= 10 ? Math.round(R) : R.toFixed(1)} Ω`);
	const vmax = $derived(VF * (1 + Math.abs(g)));
	const vmin = $derived(VF * (1 - Math.abs(g)));
	const ratio = $derived(vmin < 1e-6 ? Infinity : vmax / vmin);
	const reflPct = $derived(Math.round(g * g * 100));

	// log slider 5…500 Ω
	const posOf = (r: number) => (r === 0 ? 0 : !Number.isFinite(r) ? 1000 : Math.max(0, Math.min(1000, (1000 * Math.log(r / 5)) / Math.log(100))));
	function fromSlider(p: number) {
		const r = 5 * 100 ** (p / 1000);
		R = r >= 10 ? Math.round(r) : Math.round(r * 10) / 10;
	}

	// ── geometry: the drawing strip and the chart share the same x; phones get a narrower drawing with bigger text ──
	const G = $derived(
		narrow.on
			? { W: 380, XL: 44, XR: 332, box: { x: 2, w: 56 }, lineX: 66 }
			: { W: 600, XL: 96, XR: 540, box: { x: 14, w: 70 }, lineX: 318 }
	);
	const XL = $derived(G.XL);
	const XR = $derived(G.XR);
	const SPAN = 1.25; // wavelengths of line shown
	const X = $derived((d: number) => XR - ((XR - XL) * d) / SPAN);
	const ENV = { top: 92, bottom: 232 };
	const Yenv = (v: number) => ENV.bottom - (v / 200) * (ENV.bottom - ENV.top);
	const MID = (ENV.top + ENV.bottom) / 2;
	const Ytr = (v: number) => MID - (v / 200) * ((ENV.bottom - ENV.top) / 2);
	const QUARTERS = [0, 0.25, 0.5, 0.75, 1, 1.25];
	const QLABEL = ['0', '¼', '½', '¾', '1', '1¼'];

	const vPath = $derived(plotPath((d) => vEnvelope(g, d, VF), 0, SPAN, X, Yenv, 300));
	const iPath = $derived(plotPath((d) => iEnvelope(g, d, VF), 0, SPAN, X, Yenv, 300));
	const fwdPath = $derived(plotPath((d) => travelling(g, d, wt, VF).fwd, 0, SPAN, X, Ytr, 300));
	const refPath = $derived(plotPath((d) => travelling(g, d, wt, VF).ref, 0, SPAN, X, Ytr, 300));
	const totPath = $derived(plotPath((d) => travelling(g, d, wt, VF).total, 0, SPAN, X, Ytr, 300));
	const envUp = $derived(plotPath((d) => vEnvelope(g, d, VF), 0, SPAN, X, Ytr, 200));
	const envDn = $derived(plotPath((d) => -vEnvelope(g, d, VF), 0, SPAN, X, Ytr, 200));

	// animation runs only after the student presses Play
	let raf = 0;
	let last = 0;
	function frame(t: number) {
		if (last) wt = (wt + ((t - last) / 1000) * Math.PI * 1.2) % (2 * Math.PI);
		last = t;
		raf = requestAnimationFrame(frame);
	}
	function play(on: boolean) {
		playing = on;
		cancelAnimationFrame(raf);
		last = 0;
		if (on) raf = requestAnimationFrame(frame);
	}
	function setMode(m: 'env' | 'travel') {
		mode = m;
		play(m === 'travel');
	}
	onDestroy(() => {
		if (raf) cancelAnimationFrame(raf);
	});

	// ── missions ──
	let above = $state(false);
	let below = $state(false);
	let answer = $state<string | null>(null);
	const SPACING = ['¼ λ', '½ λ', '1 λ'];
	/** the spacing question needs peaks to look at */
	const mismatched = $derived(ratio > 1.05);
	/** after a wrong answer the buttons wait until the student has looked at another load */
	let locked = $state(false);
	$effect(() => {
		void R;
		untrack(() => (locked = false));
	});
	function pickGap(s: string) {
		// once solved, every button keeps answering, whatever load is selected
		if (!achieved.gap && (!mismatched || locked)) return;
		answer = s;
		locked = !achieved.gap && s !== '½ λ';
	}
	$effect(() => {
		if (ratio >= 1.95 && ratio <= 2.05) {
			if (R > Z0) above = true;
			else below = true;
		}
	});
	const MISSIONS = $derived([
		{ id: 'flat', text: 'Flatten the line: make the voltage the same everywhere.' },
		{ id: 'all', text: 'Reflect everything: make the lowest voltage drop right to 0 V.' },
		{
			id: 'two',
			text: `Make the highest voltage exactly twice the lowest, in two ways: with a load above 50 Ω (${above ? '✓' : '○'}) and with one below 50 Ω (${below ? '✓' : '○'}).`
		},
		{ id: 'gap', text: 'Answer below: how far apart are two neighbouring voltage peaks?' }
	]);
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		if (!isOpen && !isShort && R >= 49 && R <= 51) achieved.flat = true;
		if (isOpen || isShort) achieved.all = true;
		if (above && below) achieved.two = true;
		if (answer === '½ λ') achieved.gap = true;
		if (['flat', 'all', 'two', 'gap'].every((k) => achieved[k])) w.complete();
	});
	const fmtV = (v: number) => `${Math.round(v)} V`;
</script>

<div class="sw">
	<div class="loads">
		<span class="small"><b>Load at the far end:</b></span>
		<div class="chips" role="group" aria-label="Load">
			{#each CHIPS as c (c.label)}
				<button class={['btn', 'small', R === c.R ? 'primary' : 'ghost']} onclick={() => (R = c.R)}>{c.label}</button>
			{/each}
		</div>
		<label class="sl">
			<span class="small">or set any resistance: <b class="mono">{rText}</b></span>
			<input type="range" min="0" max="1000" step="1" value={posOf(R)} oninput={(e) => fromSlider(+e.currentTarget.value)} aria-label="Load resistance, from 5 to 500 ohms" />
		</label>
	</div>

	<div class="seg" role="group" aria-label="What to show">
		<button class={{ on: mode === 'env' }} onclick={() => setMode('env')}>Voltage &amp; current along the line</button>
		<button class={{ on: mode === 'travel' }} onclick={() => setMode('travel')}>The two travelling waves</button>
	</div>

	<svg
		viewBox="0 0 {G.W} 272"
		class={{ narrow: narrow.on }}
		role="img"
		aria-label="A 50 ohm line ending in {rText}. Highest voltage {fmtV(vmax)}, lowest {fmtV(vmin)}, ratio {Number.isFinite(ratio) ? ratio.toFixed(1) : 'unlimited'}."
	>
		<!-- the station, drawn on the same x as the chart below -->
		<rect x={G.box.x} y="14" width={G.box.w} height="44" rx="7" class="box" />
		{#if narrow.on}
			<text x={G.box.x + G.box.w / 2} y="33" text-anchor="middle" class="boxt">Trans-</text>
			<text x={G.box.x + G.box.w / 2} y="47" text-anchor="middle" class="boxt">mitter</text>
		{:else}
			<text x={G.box.x + G.box.w / 2} y="40" text-anchor="middle" class="boxt">Transmitter</text>
		{/if}
		<line x1={G.box.x + G.box.w} y1="24" x2={XR} y2="24" class="cond" />
		<line x1={G.box.x + G.box.w} y1="48" x2={XR} y2="48" class="cond" />
		<text x={G.lineX} y="40" text-anchor={narrow.on ? 'start' : 'middle'} class="lbl">line, Z₀ = 50 Ω</text>
		{#if isShort}
			<line x1={XR} y1="24" x2={XR} y2="48" class="short" />
		{:else if !isOpen}
			<line x1={XR} y1="24" x2={XR + 14} y2="24" class="cond" />
			<line x1={XR} y1="48" x2={XR + 14} y2="48" class="cond" />
			<line x1={XR + 14} y1="24" x2={XR + 14} y2="28" class="cond" />
			<line x1={XR + 14} y1="44" x2={XR + 14} y2="48" class="cond" />
			<rect x={XR + 8} y="28" width="12" height="16" class="res" />
		{/if}
		<text x={XR - 10} y="40" text-anchor="end" class="lbl strong">{isOpen ? 'open end' : isShort ? 'shorted end' : `load: ${rText.replace('R = ', '')}`}</text>

		<!-- chart -->
		{#each QUARTERS as q, i (q)}
			<line x1={X(q)} y1={ENV.top - 6} x2={X(q)} y2={ENV.bottom} class="grid" />
			<text x={X(q)} y={ENV.bottom + 14} text-anchor="middle" class="tick">{QLABEL[i]}</text>
		{/each}
		<text x={(XL + XR) / 2} y={ENV.bottom + 30} text-anchor="middle" class="axis"
			>{narrow.on ? 'distance from the load (wavelengths) →' : 'distance from the load (wavelengths) · load on the right →'}</text
		>
		{#if mode === 'env'}
			{#each [0, 50, 100, 150, 200] as v (v)}
				<text x={XL - 6} y={Yenv(v) + 4} text-anchor="end" class="tick v">{v}</text>
				<text x={XR + 6} y={Yenv(v) + 4} class="tick i">{v / Z0}</text>
			{/each}
			<text x={narrow.on ? 2 : XL - 6} y={ENV.top - 12} text-anchor={narrow.on ? 'start' : 'end'} class="axis v">volts (peak)</text>
			<text x={G.W - 3} y={ENV.top - 12} text-anchor="end" class="axis i">amps (peak)</text>
			<!-- a fixed legend, so the labels never sit on the curves -->
			<line x1={XL + 52} y1={ENV.top - 16} x2={XL + 70} y2={ENV.top - 16} class="volt" />
			<text x={XL + 75} y={ENV.top - 12} class="lbl v">voltage</text>
			<line x1={XL + 140} y1={ENV.top - 16} x2={XL + 158} y2={ENV.top - 16} class="cur" />
			<text x={XL + 163} y={ENV.top - 12} class="lbl i">current</text>
			<line x1={XL} y1={ENV.bottom} x2={XR} y2={ENV.bottom} class="zero" />
			<path d={iPath} class="cur" />
			<path d={vPath} class="volt" />
		{:else}
			{#each [-200, -100, 0, 100, 200] as v (v)}
				<text x={XL - 6} y={Ytr(v) + 4} text-anchor="end" class="tick">{v}</text>
			{/each}
			<text x={narrow.on ? 2 : XL - 6} y={ENV.top - 12} text-anchor={narrow.on ? 'start' : 'end'} class="axis">volts</text>
			<line x1={XL} y1={MID} x2={XR} y2={MID} class="zero" />
			<path d={envUp} class="ghost" />
			<path d={envDn} class="ghost" />
			<path d={fwdPath} class="fwd" />
			<path d={refPath} class="ref" />
			<path d={totPath} class="tot" />
		{/if}
	</svg>

	{#if mode === 'travel'}
		<div class="row legend tiny" style="--gap: 0.8rem">
			<span><span class="sw-l fwd"></span> forward wave, travelling to the load →</span>
			<span><span class="sw-l ref"></span> ← reflected wave, travelling back</span>
			<span><span class="sw-l tot"></span> total: what is really on the line</span>
			<span><span class="sw-l ghost"></span> the biggest the total gets</span>
			<button class="btn small" onclick={() => play(!playing)}>{playing ? '❚❚ Pause' : '▶ Play'}</button>
		</div>
	{:else}
		<p class="tiny muted legend">
			Each line shows the <b>biggest</b> value the voltage (blue, left scale) or current (orange dashed, right scale) reaches at that spot as the
			wave goes by. The forward wave is kept at 100 W: 100 V peak (70.7 V <Abbr t="rms" />) on this 50 Ω line.
		</p>
	{/if}

	<p class="small readout mono" aria-live="polite">
		Highest voltage {fmtV(vmax)} peak · lowest {fmtV(vmin)} peak · max ÷ min = <b>{Number.isFinite(ratio) ? ratio.toFixed(1) : 'no limit (÷ 0)'}</b> · reflected at the
		load: <b>{reflPct} %</b> of the power
	</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	<div class="q">
		<span class="small">Two neighbouring voltage peaks are:</span>
		{#each SPACING as s (s)}
			<button
				class={['btn', 'small', answer === s ? (s === '½ λ' ? 'ok' : 'primary') : 'ghost']}
				disabled={!achieved.gap && (!mismatched || (locked && answer !== s))}
				onclick={() => pickGap(s)}>{s} apart</button
			>
		{/each}
		{#if !mismatched && !achieved.gap}
			<p class="tiny muted">Pick a mismatched load first: a flat line has no peaks to measure.</p>
		{:else if answer && answer !== '½ λ'}
			<!-- the hint names the envelope view: in the other view the blue line is the forward wave, with tops a whole wavelength apart -->
			<p class="tiny hint" aria-live="polite">
				Not quite. In the “Voltage &amp; current along the line” view, put your finger on one top of the blue line and count the
				quarter-wavelength gridlines to the next top.{achieved.gap ? '' : ' Then try another load and answer again.'}
			</p>
		{:else if answer}
			<p class="tiny ok-t" aria-live="polite">Yes: the pattern repeats every half wavelength. A peak and the nearest dip are a quarter wavelength apart.</p>
		{/if}
	</div>
</div>

<style>
	.loads {
		display: grid;
		gap: 0.35rem;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.sl {
		display: flex;
		flex-direction: column;
		max-width: 460px;
	}
	.seg {
		display: inline-flex;
		flex-wrap: wrap;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
		margin: 0.6rem 0 0.4rem;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-weight: 700;
		font-size: 0.85rem;
		padding: 0.35rem 0.8rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.box {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.boxt {
		font: 600 10px var(--font-sans);
		fill: var(--ink-2);
	}
	.cond {
		stroke: var(--ink-2);
		stroke-width: 2.5;
	}
	.short {
		stroke: var(--bad);
		stroke-width: 4;
	}
	.res {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 1.8;
	}
	.lbl {
		font: 600 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.lbl.strong {
		font-weight: 800;
		fill: var(--ink);
	}
	.lbl.v,
	.tick.v,
	.axis.v {
		fill: var(--series);
		font-weight: 700;
	}
	.lbl.i,
	.tick.i,
	.axis.i {
		fill: var(--series-2);
		font-weight: 700;
	}
	.grid {
		stroke: var(--line);
		stroke-dasharray: 2 3;
	}
	.zero {
		stroke: var(--line-strong);
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.axis {
		font: 600 10px var(--font-sans);
		fill: var(--muted);
	}
	.volt {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.cur {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 7 4;
	}
	.fwd {
		fill: none;
		stroke: var(--series);
		stroke-width: 1.8;
	}
	.ref {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 1.8;
		stroke-dasharray: 6 4;
	}
	.tot {
		fill: none;
		stroke: var(--ink);
		stroke-width: 3;
	}
	.ghost {
		fill: none;
		stroke: var(--muted);
		stroke-width: 1.2;
		stroke-dasharray: 2 3;
	}
	.legend {
		margin: 0.4rem 0;
		align-items: center;
	}
	.sw-l {
		display: inline-block;
		width: 18px;
		vertical-align: middle;
		border-top: 2px solid var(--series);
	}
	.sw-l.ref {
		border-top: 2px dashed var(--series-2);
	}
	.sw-l.tot {
		border-top: 3px solid var(--ink);
	}
	.sw-l.ghost {
		border-top: 2px dotted var(--muted);
	}
	.readout {
		background: var(--surface-2);
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
		margin: 0.4rem 0;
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
	.q {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
		margin-top: 0.4rem;
	}
	.q p {
		flex-basis: 100%;
		margin: 0.2rem 0 0;
	}
	.hint {
		color: var(--bad);
	}
	.ok-t {
		color: var(--ok);
	}
	/* phones: a narrower chart, shown at about 0.75 of its size, with bigger text */
	svg.narrow .tick {
		font-size: 13.5px;
	}
	svg.narrow .axis {
		font-size: 13px;
	}
	svg.narrow .lbl {
		font-size: 14px;
	}
	svg.narrow .boxt {
		font-size: 12px;
	}
</style>
