<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { CLASS_INFO, classOf, collectorCurrent, conductionAngle, SWING, TURN_ON, type AmpClass } from '#lib/waves/components-amp';
	import { plotPath } from '#lib/waves/wave';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	let bias = $state(0.3);
	/** fine steps for touch screens, where one slider step is only a few pixels */
	const nudge = (d: number) => (bias = Math.round(Math.max(0.3, Math.min(1.1, bias + d)) * 100) / 100);
	const angle = $derived(conductionAngle(bias));
	const cls = $derived(classOf(bias));
	const info = $derived(cls === 'off' ? null : CLASS_INFO[cls]);

	// ── plots: shared x axis 0–720° ──
	const X0 = 40;
	const X1 = 388;
	const X = (deg: number) => X0 + (deg / 720) * (X1 - X0);
	const IY0 = 14;
	const IY1 = 128;
	const IY = (v: number) => IY1 - (v / 1.4) * (IY1 - IY0);
	const OY0 = 14;
	const OY1 = 108;
	const OY = (mA: number) => OY1 - (mA / 100) * (OY1 - OY0);
	const vin = (deg: number) => bias + SWING * Math.sin((deg * Math.PI) / 180);
	const inPath = $derived(plotPath(vin, 0, 720, X, IY, 360));
	const shade = $derived.by(() => {
		let d = `M${X(0)},${IY(TURN_ON)}`;
		for (let k = 0; k <= 360; k++) {
			const deg = k * 2;
			d += ` L${X(deg).toFixed(1)},${IY(Math.max(vin(deg), TURN_ON)).toFixed(1)}`;
		}
		return d + ` L${X(720)},${IY(TURN_ON)} Z`;
	});
	const outPath = $derived(plotPath((deg) => collectorCurrent(vin(deg)) * 1000, 0, 720, X, OY, 360));
	const outFill = $derived(outPath + ` L${X(720)},${OY(0)} L${X(0)},${OY(0)} Z`);
	/** where to put the "conducting" label: the middle of the first conducting stretch */
	const firstOn = $derived(angle > 0 ? 90 : -1);
	/** above the first peak, or (when that peak would crowd the title) inside the shade, just above turn-on */
	const onLblInside = $derived(bias + SWING > 1.16);
	const onLblY = $derived(onLblInside ? IY(TURN_ON) - 5 : IY(bias + SWING) - 5);
	/**
	 * The turn-on label sits where the wave is far from the turn-on line: below the line at the second peak
	 * (450°) when the bias is above turn-on, above the line at the second trough (630°) when it is not.
	 */
	const turnOnLbl = $derived(bias > TURN_ON ? { x: X(450), y: IY(TURN_ON) + 14 } : { x: X(630), y: IY(TURN_ON) - 5 });

	// ── pie ──
	const pie = $derived.by(() => {
		if (angle <= 0) return '';
		if (angle >= 359.9) return 'full';
		const a = (angle * Math.PI) / 180;
		// centred on the top (the input's peak), sweeping both ways
		const p = (t: number) => [50 + 40 * Math.sin(t), 50 - 40 * Math.cos(t)];
		const [sx, sy] = p(-a / 2);
		const [ex, ey] = p(a / 2);
		return `M50,50 L${sx.toFixed(1)},${sy.toFixed(1)} A40,40 0 ${a > Math.PI ? 1 : 0} 1 ${ex.toFixed(1)},${ey.toFixed(1)} Z`;
	});

	// ── job cards ──
	type Job = 'ssb' | 'fm';
	const JOBS: Record<Job, { title: string; text: string; want: AmpClass }> = {
		ssb: { title: 'Job card: SSB transmitter', text: 'The signal’s strength carries the voice, so it must stay linear, but be as efficient as you can.', want: 'AB' },
		fm: { title: 'Job card: FM transmitter', text: 'The strength never changes, so linearity doesn’t matter. Get the most efficiency.', want: 'C' }
	};
	let jobFeedback = $state<Record<Job, { ok: boolean; text: string } | undefined>>({ ssb: undefined, fm: undefined });
	function useFor(job: Job) {
		const c = cls;
		let fb: { ok: boolean; text: string };
		if (c === JOBS[job].want) fb = { ok: true, text: job === 'ssb' ? 'Class AB: linear enough for SSB, at 50–60 %. That’s what most transceivers use.' : 'Class C: about 80 % efficient. A tuned circuit after it rebuilds a clean sine wave from the pulses.' };
		else if (c === 'off') fb = { ok: false, text: 'At this bias it never turns on: no output at all.' };
		else if (job === 'ssb')
			fb = {
				ok: false,
				text:
					c === 'A'
						? 'Linear, yes, but only 25–30 % efficient: most of the power turns into heat. Can you be more efficient and still linear?'
						: c === 'B'
							? 'One class-B device amplifies only half of every cycle. Too much distortion for SSB on its own.'
							: 'Class C chops the signal into pulses and mangles its strength, and SSB carries the voice in its strength.'
			};
		else fb = { ok: false, text: c === 'A' ? 'Linear but wasteful (25–30 %). FM doesn’t need linearity, so go for efficiency.' : `Class ${c} works, but it isn’t the most efficient choice. Bias lower still.` };
		jobFeedback[job] = fb;
		if (fb.ok) achieved[job] = true;
	}

	// ── sound (only on click) ──
	let ctx: AudioContext | null = null;
	/** Listen was pressed while there was no output: say so instead of playing silence in silence */
	let askedSilent = $state(false);
	function listen() {
		askedSilent = cls === 'off';
		if (askedSilent) return;
		ctx ??= new AudioContext();
		const sr = ctx.sampleRate;
		const n = Math.floor(sr * 1.5);
		const buf = ctx.createBuffer(1, n, sr);
		const d = buf.getChannelData(0);
		let mean = 0;
		for (let i = 0; i < n; i++) {
			d[i] = collectorCurrent(bias + SWING * Math.sin((2 * Math.PI * 330 * i) / sr));
			mean += d[i];
		}
		mean /= n;
		let peak = 0;
		for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i] - mean));
		const fade = Math.floor(sr * 0.03);
		for (let i = 0; i < n; i++) {
			const env = Math.min(1, i / fade, (n - 1 - i) / fade);
			d[i] = peak > 0 ? ((d[i] - mean) / peak) * 0.25 * env : 0;
		}
		const src = ctx.createBufferSource();
		src.buffer = buf;
		src.connect(ctx.destination);
		src.start();
	}

	const status = $derived.by(() => {
		if (cls === 'off') return { kind: 'info', text: `Bias ${bias.toFixed(2)} V: even the input’s peaks stay below the 0.65 V turn-on, so the transistor never conducts. No output at all.` };
		const i = CLASS_INFO[cls];
		return { kind: 'good', text: `Class ${cls}: conducts for ${Math.round(angle)}° of every 360° (${i.conducts}). Efficiency about ${i.efficiency}; linearity ${i.linearity}.` };
	});

	const MISSIONS = [
		{ id: 'A', text: 'Bias it for class A.', test: () => cls === 'A' },
		{ id: 'AB', text: 'Bias it for class AB.', test: () => cls === 'AB' },
		{ id: 'B', text: 'Bias it for class B (exactly half).', test: () => cls === 'B' },
		{ id: 'C', text: 'Bias it for class C.', test: () => cls === 'C' },
		{ id: 'ssb', text: 'Pick the right class for the SSB job card.', test: () => false },
		{ id: 'fm', text: 'Pick the right class for the FM job card.', test: () => false }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
</script>

<div class="cb">
	<div class="slider">
		<span class="small">Bias voltage <b class="mono">{bias.toFixed(2)} V</b> <span class="muted">(the steady voltage the signal rides on)</span></span>
		<span class="row fine" style="--gap: 0.4rem">
			<button type="button" class="btn small" onclick={() => nudge(-0.01)} aria-label="Bias down by 0.01 volts">−</button>
			<input type="range" min="0.3" max="1.1" step="0.01" bind:value={bias} aria-label="Bias voltage in volts" />
			<button type="button" class="btn small" onclick={() => nudge(0.01)} aria-label="Bias up by 0.01 volts">+</button>
		</span>
	</div>

	<div class="grid">
		<div>
			<svg viewBox="0 0 400 150" role="img" aria-label="Input at the base: a sine wave of 0.3 volts riding on a bias of {bias.toFixed(2)} volts. It is above the 0.65 volt turn-on for {Math.round(angle)} degrees of each cycle.">
				<text x={X0} y="11" class="ttl">Input at the base, volts<tspan class="long">{` (dotted: bias ${bias.toFixed(2)} V)`}</tspan></text>
				<path d={shade} class="shade" />
				<line x1={X0} y1={IY1} x2={X1} y2={IY1} class="axis" />
				<line x1={X0} y1={IY0} x2={X0} y2={IY1} class="axis" />
				{#each [0, 0.5, 1] as v (v)}<text x={X0 - 6} y={IY(v) + 4} class="tick" text-anchor="end">{v}</text>{/each}
				<line x1={X0} y1={IY(TURN_ON)} x2={X1} y2={IY(TURN_ON)} class="turnon" />
				<line x1={X0} y1={IY(bias)} x2={X1} y2={IY(bias)} class="biasline" />
				<path d={inPath} class="wave" />
				<text x={turnOnLbl.x} y={turnOnLbl.y} class="turnon-lbl" text-anchor="middle">turn-on 0.65 V</text>
				{#if firstOn >= 0 && cls !== 'A'}<text x={X(firstOn)} y={onLblY} class={['shade-lbl', !onLblInside && 'halo']} text-anchor="middle">conducting</text>{/if}
				{#each [0, 180, 360, 540, 720] as d (d)}<text x={X(d)} y="144" class="tick" text-anchor={d === 720 ? 'end' : d === 0 ? 'start' : 'middle'}>{d}°</text>{/each}
			</svg>
			<svg viewBox="0 0 400 130" role="img" aria-label="Output current: {cls === 'off' ? 'none' : `class ${cls}, current flows for ${Math.round(angle)} degrees of each cycle`}.">
				<text x={X0} y="11" class="ttl">Output (collector) current, mA</text>
				<path d={outFill} class="outfill" />
				<line x1={X0} y1={OY1} x2={X1} y2={OY1} class="axis" />
				<line x1={X0} y1={OY0} x2={X0} y2={OY1} class="axis" />
				{#each [0, 50, 100] as v (v)}<text x={X0 - 6} y={OY(v) + 4} class="tick" text-anchor="end">{v}</text>{/each}
				<path d={outPath} class="wave" />
				{#each [0, 180, 360, 540, 720] as d (d)}<text x={X(d)} y="124" class="tick" text-anchor={d === 720 ? 'end' : d === 0 ? 'start' : 'middle'}>{d}°</text>{/each}
			</svg>
		</div>

		<div class="side">
			<svg viewBox="0 0 100 112" class="pie" role="img" aria-label="Conducts for {Math.round(angle)} degrees of 360.">
				<circle cx="50" cy="50" r="40" class="pie-bg" />
				{#if pie === 'full'}<circle cx="50" cy="50" r="40" class="pie-on" />{:else if pie}<path d={pie} class="pie-on" />{/if}
				<text x="50" y="108" class="pie-lbl" text-anchor="middle">{Math.round(angle)}° of 360°</text>
			</svg>
			<p class={['chip', 'cls', cls !== 'off' && 'on']}>{cls === 'off' ? 'Off' : `Class ${cls}`}</p>
			{#if info}
				<dl class="small">
					<dt>Efficiency</dt>
					<dd>about {info.efficiency}</dd>
					<dt>Linearity</dt>
					<dd>{info.linearity}</dd>
					<dt>Used for</dt>
					<dd><AbbrText text={info.use} /></dd>
				</dl>
			{:else}
				<p class="small muted">never turns on: no output</p>
			{/if}
			<button class="btn small" onclick={listen}>♪ Listen</button>
			<span class="tiny silent" aria-live="polite">{askedSilent && cls === 'off' ? 'Nothing to hear: there is no output at this bias. Turn the bias up.' : ''}</span>
		</div>
	</div>

	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>

	<div class="jobs">
		{#each ['ssb', 'fm'] as const as j (j)}
			<div class="job">
				<p class="small"><b><AbbrText text={JOBS[j].title} /></b>: <AbbrText text={JOBS[j].text} /></p>
				<button class="btn small primary" onclick={() => useFor(j)}>Use this setting ({cls === 'off' ? 'off' : `class ${cls}`})</button>
				<div aria-live="polite">
					{#if jobFeedback[j]}<p class={['small', 'fb', jobFeedback[j]?.ok ? 'ok' : 'bad']}><AbbrText text={jobFeedback[j]?.text ?? ''} /></p>{/if}
				</div>
			</div>
		{/each}
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.slider {
		display: flex;
		flex-direction: column;
	}
	.fine {
		flex-wrap: nowrap;
		align-items: center;
	}
	.fine input {
		flex: 1;
		min-width: 0;
	}
	.fine .btn {
		min-width: 2.2rem;
		font-weight: 800;
	}
	.grid {
		display: grid;
		grid-template-columns: 1fr 240px;
		gap: 0.75rem;
		margin-top: 0.6rem;
		align-items: start;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	svg + svg {
		margin-top: 0.4rem;
	}
	.side {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
		padding: 0.5rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.pie {
		width: 110px;
		background: none;
	}
	.pie-bg {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.pie-on {
		fill: var(--series);
	}
	.pie-lbl {
		font: 700 11px var(--font-mono);
		fill: var(--ink);
	}
	.cls {
		font-weight: 800;
		margin: 0;
	}
	.cls.on {
		background: var(--series);
		color: #fff;
	}
	dl {
		margin: 0;
		width: 100%;
	}
	dd + dt {
		margin-top: 0.3rem;
	}
	dt {
		font-weight: 700;
		color: var(--muted);
	}
	dd {
		margin: 0;
	}
	.silent {
		text-align: center;
	}
	.silent:empty {
		display: none;
	}
	.ttl {
		font: 700 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1;
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.shade {
		fill: var(--series-soft);
	}
	.shade-lbl {
		font: 700 11px var(--font-sans);
		fill: var(--series);
	}
	.shade-lbl.halo {
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
		stroke-linejoin: round;
	}
	.turnon {
		stroke: var(--series-2);
		stroke-width: 1.5;
		stroke-dasharray: 6 4;
	}
	.turnon-lbl {
		font: 700 11px var(--font-sans);
		fill: var(--series-2);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
		stroke-linejoin: round;
	}
	.biasline {
		stroke: var(--ink-2);
		stroke-width: 1;
		stroke-dasharray: 2 3;
	}
	.wave {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
	}
	.outfill {
		fill: var(--series-soft);
		opacity: 0.6;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0.4rem;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.info {
		background: var(--info-soft);
	}
	.jobs {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
	}
	.job {
		padding: 0.5rem 0.75rem;
		border: 1px dashed var(--line-strong);
		border-radius: var(--radius-sm);
	}
	.job p {
		margin: 0 0 0.4rem;
	}
	.fb {
		margin: 0.4rem 0 0;
	}
	.fb.ok {
		color: var(--ok);
		font-weight: 600;
	}
	.fb.bad {
		color: var(--bad);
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
		.grid,
		.jobs {
			grid-template-columns: 1fr;
		}
		/* the plots shrink to ~70 % on a phone: bigger text keeps them at ~10 px on screen */
		.long {
			display: none;
		}
		.ttl {
			font-size: 15px;
		}
		.tick {
			font-size: 14px;
		}
		.turnon-lbl,
		.shade-lbl {
			font-size: 14px;
		}
	}
</style>
