<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { plotPath } from '#lib/waves/wave';
	import { cwBandwidthHz, cwMaxWpm, cwSpectrumDb, ditMs, keyedEnvelope } from '#lib/waves/modulation-math';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();

	const RISES = [0.5, 1, 2, 3, 4, 5, 6, 8, 10, 15, 20];
	const SPEEDS = [10, 15, 20, 25, 30, 40];
	let ri = $state(2); // 2 ms
	let wpm = $state(20);

	const rise = $derived(RISES[ri]);
	const dit = $derived(ditMs(wpm));
	const bw = $derived(cwBandwidthHz(rise));
	const bwText = $derived(bw >= 1000 ? `${+(bw / 1000).toFixed(1)} kHz` : `${Math.round(bw / 10) * 10} Hz`);
	const mushy = $derived(dit < 4 * rise);
	const clicks = $derived(bw > 200);
	const NEIGHBOUR = 300; // Hz away
	const neighbourHears = $derived(cwSpectrumDb(NEIGHBOUR, rise) > -40);

	// panel 1: one dit and the space after it
	const EX0 = 56;
	const EX1 = 540;
	const EB = 128;
	const ET = 34;
	const span = $derived(2 * dit);
	const XE = (ms: number) => EX0 + (ms / span) * (EX1 - EX0);
	const YE = (a: number) => EB - a * (EB - ET);
	const envPath = $derived(plotPath((ms) => keyedEnvelope(ms, dit, rise), 0, span, XE, YE, 600));
	const edge = $derived(Math.min(rise, dit / 2));
	const msTicks = $derived.by(() => {
		const step = span > 200 ? 50 : span > 100 ? 20 : 10;
		return Array.from({ length: Math.floor(span / step) + 1 }, (_, i) => i * step);
	});

	// panel 2: spectrum ±1500 Hz, 0 … −80 dB
	const SX0 = 56;
	const SX1 = 540;
	const SB = 170;
	const ST = 24;
	const XS = (hz: number) => SX0 + ((hz + 1500) / 3000) * (SX1 - SX0);
	const YS = (db: number) => ST + (-db / 80) * (SB - ST);
	const specPath = $derived(plotPath((hz) => cwSpectrumDb(hz, rise), -1500, 1500, XS, YS, 600));
	/** filled areas where the signal is still strong (above −30 dB) outside the ±100 Hz limit: key clicks */
	const clickPaths = $derived.by(() => {
		if (!clicks) return [];
		const edgeHz = Math.min(1500, bw / 2);
		return [1, -1].map((s) => {
			const a = 100 * s;
			const b = edgeHz * s;
			const top = plotPath((hz) => cwSpectrumDb(hz, rise), a, b, XS, YS, 120);
			return `${top}L${XS(b)} ${YS(-30)}L${XS(a)} ${YS(-30)}Z`;
		});
	});

	const MISSIONS = [
		{ id: 'hard', text: 'Hard keying: choose 1 ms or less and make the station 300 Hz away hear your clicks.', test: () => rise <= 1 && neighbourHears },
		{ id: 'clean', text: 'Clean signal: at 20 WPM or faster, stay inside the 200 Hz limit without mushy dits.', test: () => wpm >= 20 && !clicks && !mushy },
		{ id: 'soft', text: 'Too gentle: at 40 WPM, pick edges so slow that the dits turn to mush.', test: () => wpm === 40 && mushy }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const ms of MISSIONS) if (!achieved[ms.id] && ms.test()) achieved[ms.id] = true;
		if (MISSIONS.every((ms) => achieved[ms.id])) w.complete();
	});

	const status = $derived.by(() => {
		if (clicks && neighbourHears)
			return { kind: 'bad', text: `Key clicks! ${rise} ms edges make the signal about ${bwText} wide: someone listening 300 Hz away hears a click every time you press or release the key.` };
		if (clicks) return { kind: 'bad', text: `About ${bwText} wide: more than the 200 Hz the band plan allows in the CW segments. Soften the edges.` };
		if (mushy)
			return { kind: 'warn', text: `Nice and narrow (about ${bwText}), but at ${wpm} WPM a dit lasts only ${Math.round(dit)} ms, and ${rise} ms edges eat most of it: dits and dahs blur together.` };
		return { kind: 'good', text: `Clean: about ${bwText} wide, inside the 200 Hz limit, and the dits stay crisp at ${wpm} WPM.` };
	});

	// ── listen: "dit dit dah, dit dit dah" at 650 Hz with these edges (only on a click) ──
	let ctx: AudioContext | undefined;
	$effect(() => () => void ctx?.close()); // Reset remounts the widget: don't leave the old sound system open
	function listen() {
		ctx ??= new AudioContext();
		const u = dit / 1000;
		const r = rise / 1000;
		const pattern: [number, number][] = []; // [start, length] in dit units
		let t = 0;
		for (let rep = 0; rep < 2; rep++) {
			for (const len of [1, 1, 3]) {
				pattern.push([t, len]);
				t += len + 1;
			}
			t += 3;
		}
		const osc = ctx.createOscillator();
		const g = ctx.createGain();
		osc.frequency.value = 650;
		g.gain.value = 0;
		const t0 = ctx.currentTime + 0.05;
		const curve = (up: boolean, n = 32) => Float32Array.from({ length: n }, (_, i) => 0.2 * (0.5 - 0.5 * Math.cos((Math.PI * (up ? i : n - 1 - i)) / (n - 1))));
		for (const [start, len] of pattern) {
			const a = t0 + start * u;
			const on = len * u;
			const e = Math.min(r, on * 0.49);
			g.gain.setValueCurveAtTime(curve(true), a, e);
			g.gain.setValueCurveAtTime(curve(false), a + on - e, e);
		}
		osc.connect(g).connect(ctx.destination);
		osc.start(t0);
		osc.stop(t0 + t * u + 0.1);
	}
</script>

<div class="kc">
	<div class="controls">
		<label>
			<span class="small">Rise and fall time <b class="mono">{rise} ms</b></span>
			<input type="range" min="0" max={RISES.length - 1} step="1" bind:value={ri} aria-label="Rise and fall time {rise} milliseconds" />
			<span class="tiny muted mono scale"><span>0.5 ms</span><span>20 ms</span></span>
		</label>
		<div>
			<span class="small">Speed</span>
			<div class="row speeds" style="--gap: 0.25rem" role="group" aria-label="Sending speed in words per minute">
				{#each SPEEDS as s (s)}
					<button class={['btn', 'small', wpm === s && 'primary']} aria-pressed={wpm === s} onclick={() => (wpm = s)}>{s}</button>
				{/each}
			</div>
			<span class="tiny muted">words per minute (<Abbr t="WPM" />)</span>
		</div>
		<button class="btn small listen" onclick={listen}>▶ Listen</button>
	</div>

	<figure>
		<figcaption class="cap">One dit at {wpm} <Abbr t="WPM" /> ({Math.round(dit)} ms), then the space after it · time in ms</figcaption>
		<svg viewBox="0 0 560 150" role="img" aria-label="Keying envelope: {rise} millisecond edges on a {Math.round(dit)} millisecond dit{mushy ? ', too soft: it barely reaches full power' : ''}">
			<line x1={EX0} y1={EB} x2={EX1} y2={EB} class="axis" />
			<line x1={EX0} y1={YE(1)} x2={EX1} y2={YE(1)} class="full" />
			<text x={EX0 - 6} y={YE(1) + 4} class="tick" text-anchor="end">100 %</text>
			<text x={EX0 - 6} y={EB + 4} class="tick" text-anchor="end">0</text>
			<rect x={XE(0)} y={ET} width={XE(edge) - XE(0)} height={EB - ET} class="edgezone" />
			<rect x={XE(dit - edge)} y={ET} width={XE(dit) - XE(dit - edge)} height={EB - ET} class="edgezone" />
			<path d={envPath} class="env" />
			<text x={XE(edge / 2)} y={ET - 6} class="lab" text-anchor={XE(edge) - XE(0) < 60 ? 'start' : 'middle'}>rise {rise} ms</text>
			<text x={XE(dit - edge / 2)} y={ET - 6} class="lab" text-anchor={XE(edge) - XE(0) < 60 ? 'end' : 'middle'}>fall {rise} ms</text>
			<text x={XE(dit * 1.5)} y={YE(0.5)} class="sub" text-anchor="middle">space</text>
			{#if mushy}<text x={XE(dit / 2)} y={YE(0.12)} class="warn" text-anchor="middle">edges eat the dit</text>{/if}
			{#each msTicks as t (t)}
				<text x={XE(t)} y={EB + 16} class="tick" text-anchor={t === msTicks.at(-1) ? 'end' : 'middle'}>{t}</text>
			{/each}
		</svg>
	</figure>

	<figure>
		<figcaption class="cap">Spectrum of the keyed carrier (simplified model) · offset from the carrier in Hz</figcaption>
		<svg viewBox="0 0 560 194" role="img" aria-label="Spectrum about {bwText} wide{clicks ? ', spreading outside the 200 hertz limit: key clicks' : ', inside the 200 hertz limit'}">
			<rect x={XS(-100)} y={ST} width={XS(100) - XS(-100)} height={SB - ST} class="limit" />
			{#each [0, -20, -40, -60, -80] as db (db)}
				<line x1={SX0} y1={YS(db)} x2={SX1} y2={YS(db)} class="grid" />
				<text x={SX0 - 6} y={YS(db) + 4} class={['tick', db === -80 && 'minor']} text-anchor="end">{db}</text>
			{/each}
			<line x1={SX0} y1={YS(-30)} x2={SX1} y2={YS(-30)} class="edgeline" />
			<text x={SX1} y={YS(-30) + 15} class="sub halo edgelab" text-anchor="end">−30 dB: edge of the signal</text>
			{#each clickPaths as d (d)}<path {d} class="clickfill" />{/each}
			<path d={specPath} class="spec" />
			<line x1={XS(NEIGHBOUR)} y1={ST} x2={XS(NEIGHBOUR)} y2={SB} class={['nb', neighbourHears && 'loud']} />
			<text x={XS(NEIGHBOUR) + 5} y={ST + 20} class={['lab', 'halo', neighbourHears && 'bad']}>listener here:</text>
			<text x={XS(NEIGHBOUR) + 5} y={ST + 39} class={['lab', 'halo', neighbourHears && 'bad']}>{neighbourHears ? 'hears clicks!' : 'all quiet'}</text>
			<text x={XS(0)} y={ST - 8} class="lab ok" text-anchor="middle">IARU limit: 200 Hz</text>
			{#if clicks}
				<text x={XS(-Math.min(1400, Math.max(260, bw / 2 + 120)))} y={YS(-22)} class="lab bad halo" text-anchor="middle">key clicks</text>
			{/if}
			{#each [-1500, -1000, -500, 0, 500, 1000, 1500] as hz (hz)}
				<text x={XS(hz)} y={SB + 16} class="tick" text-anchor={hz === 1500 ? 'end' : hz === -1500 ? 'start' : 'middle'}>{hz === 0 ? '0' : `${hz > 0 ? '+' : '−'}${Math.abs(hz) >= 1000 ? `${Math.abs(hz) / 1000}k` : Math.abs(hz)}`}</text>
			{/each}
			<text x="4" y="12" class="tick">dB</text>
		</svg>
		<p class="tiny muted">Up the side: <Abbr t="dB" /> below the peak (−20 dB is 100 times less power). Dashed line: −30 dB, where we measure the edge of the signal. Green: the 200 Hz a <Abbr t="CW" /> signal may use.</p>
	</figure>

	<p class="small mono readout">
		rise/fall {rise} ms · bandwidth ≈ {bwText} · <AbbrText text={cwMaxWpm(rise) > 60 ? 'fine at any speed you can send' : `comfortable up to ≈ ${Math.round(cwMaxWpm(rise))} WPM`} />
	</p>
	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>

	<ul class="missions">
		{#each MISSIONS as ms (ms.id)}
			<li class={{ done: achieved[ms.id] }}><span aria-hidden="true">{achieved[ms.id] ? '✓' : '○'}</span> <AbbrText text={ms.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.controls {
		display: grid;
		grid-template-columns: 1.2fr 1.4fr auto;
		gap: 1rem;
		align-items: end;
	}
	.controls label {
		display: flex;
		flex-direction: column;
	}
	.scale {
		display: flex;
		justify-content: space-between;
	}
	.speeds {
		flex-wrap: wrap;
		margin: 0.15rem 0;
	}
	figure {
		margin: 0.6rem 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	figure p {
		margin: 0.25rem 0 0;
	}
	.cap {
		font-size: 0.7rem;
		font-weight: 700;
		color: var(--muted);
	}
	svg {
		width: 100%;
		display: block;
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.grid {
		stroke: var(--line);
	}
	.full {
		stroke: var(--muted);
		stroke-dasharray: 4 4;
	}
	.edgezone {
		fill: var(--series-2);
		fill-opacity: 0.18;
	}
	.env {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.tick {
		font: 600 12px var(--font-mono);
		fill: var(--muted);
	}
	.lab {
		font: 700 13px var(--font-sans);
		fill: var(--ink);
	}
	.lab.ok {
		fill: var(--ok);
	}
	.lab.bad,
	.warn {
		fill: var(--bad);
	}
	.warn {
		font: 700 13px var(--font-sans);
	}
	.sub {
		font: 600 12px var(--font-sans);
		fill: var(--muted);
	}
	.limit {
		fill: var(--ok-soft);
		stroke: var(--ok);
		stroke-width: 1;
	}
	.edgeline {
		stroke: var(--muted);
		stroke-dasharray: 6 4;
	}
	.clickfill {
		fill: var(--bad);
		fill-opacity: 0.3;
		stroke: none;
	}
	.spec {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.2;
	}
	.nb {
		stroke: var(--muted);
		stroke-width: 1.5;
		stroke-dasharray: 3 3;
	}
	.nb.loud {
		stroke: var(--bad);
		stroke-width: 2;
	}
	.readout {
		margin: 0.4rem 0;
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
	.status.warn {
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
		.controls {
			grid-template-columns: 1fr;
		}
		/* the pictures shrink to about half size on a phone: keep their words readable */
		.tick,
		.sub {
			font-size: 17px;
		}
		.tick.minor,
		.edgelab {
			display: none;
		}
		.lab,
		.warn {
			font-size: 19px;
		}
		.listen {
			justify-self: start;
		}
	}
	.halo {
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
</style>
