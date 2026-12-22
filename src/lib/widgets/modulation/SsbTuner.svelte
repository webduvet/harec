<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { ssbHeard, ssbOnAir, type Sideband } from '#lib/waves/modulation-math';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();

	// ── part A: slim AM down to SSB ──────────────────────────────────────
	let parts = $state({ carrier: true, lsb: true, usb: true });
	// at full modulation AM puts 4 parts of its power in the carrier and 1 in each sideband;
	// remove a part and the transmitter puts all its power into what is left
	const WEIGHT = { carrier: 4, lsb: 1, usb: 1 };
	const shares = $derived.by(() => {
		const total = (parts.carrier ? WEIGHT.carrier : 0) + (parts.lsb ? 1 : 0) + (parts.usb ? 1 : 0);
		const s = (on: boolean, wt: number) => (on && total ? wt / total : 0);
		return { carrier: s(parts.carrier, WEIGHT.carrier), lsb: s(parts.lsb, 1), usb: s(parts.usb, 1) };
	});
	const bandwidth = $derived.by(() => {
		const pts: number[] = [];
		if (parts.lsb) pts.push(-3, -0.3);
		if (parts.usb) pts.push(0.3, 3);
		if (parts.carrier) pts.push(0);
		return pts.length > 1 ? Math.max(...pts) - Math.min(...pts) : 0;
	});
	const isSsb = $derived(!parts.carrier && parts.lsb !== parts.usb);
	const what = $derived.by(() => {
		const { carrier, lsb, usb } = parts;
		if (carrier && lsb && usb) return { chip: 'A3E · AM', text: 'Ordinary AM: a carrier plus two sidebands, each a full copy of your voice.' };
		if (isSsb) return { chip: 'J3E · SSB', text: `Single sideband: just the ${lsb ? 'lower' : 'upper'} sideband, no carrier. One copy of your voice and nothing else.` };
		if (!carrier && lsb && usb) return { chip: 'no carrier', text: 'No carrier any more, but still two copies of your voice: you could remove one of them.' };
		if (carrier && (lsb || usb)) return { chip: 'carrier + one sideband', text: 'Narrower, but the carrier still swallows most of the power and carries no message.' };
		if (carrier) return { chip: 'bare carrier', text: 'Only the carrier is left: it carries no message at all.' };
		return { chip: 'nothing', text: 'Nothing left to hear! Put a sideband back.' };
	});

	const SIDEBANDS = [
		{ id: 'lsb', a: -3, b: -0.3, label: 'LSB', sub: 'mirror image' },
		{ id: 'usb', a: 0.3, b: 3, label: 'USB', sub: 'a copy too' }
	] as const;
	const MODES: Sideband[] = ['LSB', 'USB'];
	const AX0 = 30;
	const AX1 = 510;
	const AB = 150;
	const XA = (k: number) => AX0 + ((k + 4) / 8) * (AX1 - AX0);

	// ── part B: tune it in ────────────────────────────────────────────────
	interface Station {
		id: '40' | '20';
		name: string;
		carrier: number; // Hz, the station's suppressed carrier (what its dial reads)
		mode: Sideband;
		start: { dial: number; mode: Sideband };
	}
	const STATIONS: Station[] = [
		{ id: '40', name: '40 m station on 7.130 MHz', carrier: 7_130_000, mode: 'LSB', start: { dial: 7_131_300, mode: 'USB' } },
		{ id: '20', name: '20 m station on 14.250 MHz', carrier: 14_250_000, mode: 'USB', start: { dial: 14_248_850, mode: 'LSB' } }
	];
	const TONES = [500, 1000, 1500];
	let st = $state<Station>(STATIONS[0]);
	let dial = $state(STATIONS[0].start.dial);
	let mode = $state<Sideband>(STATIONS[0].start.mode);
	const RANGE = 4500; // Hz either side of the station you can tune

	function goTo(s: Station) {
		st = s;
		dial = s.start.dial;
		mode = s.start.mode;
	}
	const tune = (d: number) => (dial = Math.max(st.carrier - RANGE, Math.min(st.carrier + RANGE, dial + d)));

	const onAir = $derived(ssbOnAir(st.carrier, st.mode, TONES));
	const heard = $derived(ssbHeard(st.carrier, st.mode, TONES, dial, mode));
	const tuned = $derived(mode === st.mode && Math.abs(dial - st.carrier) <= 20);

	const mhz = (hz: number) => {
		const s = (hz / 1e6).toFixed(5);
		return `${s.slice(0, -2)} ${s.slice(-2)}`;
	};
	const status = $derived.by(() => {
		const n = heard.pitches.filter((p) => p !== null).length;
		if (n === 0)
			return {
				kind: 'bad',
				text: 'Silence: the station’s notes are outside your receiver’s slice. Move the shaded slice over the orange lines (tune, or try the other sideband).'
			};
		if (heard.inverted)
			return { kind: 'bad', text: `Upside down! You are on the wrong sideband, so high and low notes swap places and speech would be gibberish. Switch to ${st.mode}.` };
		const off = heard.offset ?? 0;
		const some = n < TONES.length ? ` Only ${n} of the 3 notes ${n === 1 ? 'gets' : 'get'} through.` : '';
		if (off > 20) return { kind: 'warn', text: `Every note comes out ${off} Hz too high: a voice would sound squeaky, like a duck.${some}` };
		if (off < -20) return { kind: 'warn', text: `Every note comes out ${-off} Hz too low: a voice would sound deep and growly.${some}` };
		const close = off === 0 ? 'just as they were sent' : `only ${Math.abs(off)} Hz ${off > 0 ? 'high' : 'low'}, close enough for a voice to sound natural`;
		return { kind: 'good', text: `Spot on! You hear ${heard.pitches.join(', ')} Hz: ${close}.` };
	});

	// RF view: the station's carrier ± 5 kHz
	const BX0 = 20;
	const BX1 = 500;
	const BB = 132;
	const XB = (hz: number) => BX0 + ((hz - (st.carrier - 5000)) / 10000) * (BX1 - BX0);
	const passband = $derived(mode === 'USB' ? [dial + 300, dial + 2700] : [dial - 2700, dial - 300]);
	// the part of the receiver's slice that fits on the ±5 kHz plot (it can run off the edge when tuned far out)
	const passX = $derived([Math.max(BX0, XB(passband[0])), Math.min(BX1, XB(passband[1]))]);
	const rfTicks = $derived(Array.from({ length: 11 }, (_, i) => st.carrier - 5000 + i * 1000));
	// audio view: 0…3 000 Hz
	const CX0 = 20;
	const CX1 = 500;
	const XC = (hz: number) => CX0 + (hz / 3000) * (CX1 - CX0);

	// ── missions ──
	const MISSIONS = [
		{ id: 'ssb', text: 'Make SSB: slim the AM signal down until the designator reads J3E.', test: () => isSsb },
		{ id: 'forty', text: 'Tune in the 40 m station on 7.130 MHz so the chime sounds right.', test: () => st.id === '40' && tuned },
		{ id: 'twenty', text: 'Go to 20 m and tune in the station on 14.250 MHz.', test: () => st.id === '20' && tuned }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const ms of MISSIONS) if (!achieved[ms.id] && ms.test()) achieved[ms.id] = true;
		if (MISSIONS.every((ms) => achieved[ms.id])) w.complete();
	});

	// ── listen (only ever started by a click) ──
	let ctx: AudioContext | undefined;
	$effect(() => () => void ctx?.close()); // Reset remounts the widget: don't leave the old sound system open
	function listen() {
		ctx ??= new AudioContext();
		const t0 = ctx.currentTime + 0.05;
		heard.pitches.forEach((p, i) => {
			if (p === null || !ctx) return;
			const osc = ctx.createOscillator();
			const g = ctx.createGain();
			osc.frequency.value = p;
			const a = t0 + i * 0.4;
			g.gain.setValueAtTime(0, a);
			g.gain.linearRampToValueAtTime(0.18, a + 0.02);
			g.gain.setValueAtTime(0.18, a + 0.3);
			g.gain.linearRampToValueAtTime(0, a + 0.34);
			osc.connect(g).connect(ctx.destination);
			osc.start(a);
			osc.stop(a + 0.36);
		});
	}
</script>

<div class="ssb">
	<h4>1 · Slim it down</h4>
	<div class="row btns" style="--gap: 0.4rem">
		<button class={['btn', 'small', !parts.carrier && 'restore']} onclick={() => (parts.carrier = !parts.carrier)} aria-pressed={!parts.carrier}>
			{parts.carrier ? '✕ Remove the carrier' : '↺ Put the carrier back'}
		</button>
		<button class={['btn', 'small', !parts.lsb && 'restore']} onclick={() => (parts.lsb = !parts.lsb)} aria-pressed={!parts.lsb}>
			{#if parts.lsb}✕ Remove the lower sideband{:else}<span>↺ Put the <AbbrText text="LSB" interactive={false} /> back</span>{/if}
		</button>
		<button class={['btn', 'small', !parts.usb && 'restore']} onclick={() => (parts.usb = !parts.usb)} aria-pressed={!parts.usb}>
			{#if parts.usb}✕ Remove the upper sideband{:else}<span>↺ Put the <AbbrText text="USB" interactive={false} /> back</span>{/if}
		</button>
	</div>
	<figure>
		<svg viewBox="0 0 540 196" role="img" aria-label="Spectrum: {what.text} Bandwidth {bandwidth.toFixed(1)} kilohertz.">
			<line x1={AX0} y1={AB} x2={AX1} y2={AB} class="axis" />
			{#each [-4, -3, -2, -1, 0, 1, 2, 3, 4] as k (k)}
				<line x1={XA(k)} y1={AB} x2={XA(k)} y2={AB + 5} class="tk" />
				<text x={XA(k)} y={AB + 19} class="tick" text-anchor="middle">{k > 0 ? `+${k}` : k}</text>
			{/each}
			<text x={(AX0 + AX1) / 2} y={AB + 38} class="tick" text-anchor="middle">offset from the carrier frequency (kHz)</text>
			{#each SIDEBANDS as sb (sb.id)}
				{const on = $derived(parts[sb.id])}
				<rect x={XA(sb.a)} y={AB - 70} width={XA(sb.b) - XA(sb.a)} height="70" class={['sb', !on && 'gone']} />
				<text x={(XA(sb.a) + XA(sb.b)) / 2} y={AB - 44} class={['lbl', !on && 'faint']} text-anchor="middle">{on ? sb.label : 'removed'}</text>
				{#if on}<text x={(XA(sb.a) + XA(sb.b)) / 2} y={AB - 26} class="sub" text-anchor="middle">{sb.sub}</text>{/if}
			{/each}
			<line x1={XA(0)} y1={AB} x2={XA(0)} y2={AB - 128} class={['car', !parts.carrier && 'gone']} />
			<text x={XA(0)} y="14" class={['lbl', !parts.carrier && 'faint']} text-anchor="middle">{parts.carrier ? 'carrier' : 'carrier removed'}</text>
		</svg>
	</figure>
	<div class="facts">
		<span class={['chip', 'des', isSsb && 'win']}><span><AbbrText text={what.chip} /></span></span>
		<span class="small">Bandwidth <b class="mono">{bandwidth ? `${bandwidth.toFixed(1)} kHz` : '—'}</b></span>
	</div>
	<div class="power" aria-label="Power split: carrier {Math.round(shares.carrier * 100)} percent, lower sideband {Math.round(shares.lsb * 100)} percent, upper sideband {Math.round(shares.usb * 100)} percent">
		<div class="bar">
			{#if shares.carrier}<span class="seg c" style:width="{shares.carrier * 100}%">carrier {Math.round(shares.carrier * 100)} %</span>{/if}
			{#if shares.lsb}<span class="seg s" style:width="{shares.lsb * 100}%"><span><AbbrText text={shares.lsb > 0.3 ? `LSB ${Math.round(shares.lsb * 100)} %` : 'LSB'} interactive={false} /></span></span>{/if}
			{#if shares.usb}<span class="seg s2" style:width="{shares.usb * 100}%"><span><AbbrText text={shares.usb > 0.3 ? `USB ${Math.round(shares.usb * 100)} %` : 'USB'} interactive={false} /></span></span>{/if}
		</div>
		<p class="tiny muted">Where the transmitter’s power goes (at full modulation). Whatever you remove, all the power goes into what is left.</p>
	</div>
	<p class="small said" aria-live="polite"><AbbrText text={what.text} /></p>

	<h4>2 · Tune it in</h4>
	<p class="small">
		A station is sending a three-note chime: <b class="mono">500</b>, <b class="mono">1 000</b> and <b class="mono">1 500 Hz</b>. Your receiver puts a
		carrier back at its dial: the pitch you hear is how far each note is from the dial.
	</p>
	<div class="row" style="--gap: 0.4rem; flex-wrap: wrap" role="group" aria-label="Which station">
		{#each STATIONS as s (s.id)}
			<button class={['btn', 'small', st.id === s.id && 'primary']} aria-pressed={st.id === s.id} onclick={() => goTo(s)}>{s.id === '20' && st.id !== '20' ? 'Go to 20 m' : s.name}</button>
		{/each}
	</div>
	<figure>
		<figcaption class="cap">What is on the air · frequency in MHz, 1 kHz per tick</figcaption>
		<svg viewBox="0 0 520 180" role="img" aria-label="Spectrum: the station's three notes, your dial at {mhz(dial)} megahertz, and your receiver's {mode} slice">
			{#if passX[1] > passX[0]}
				<rect x={passX[0]} y="34" width={passX[1] - passX[0]} height={BB - 34} class="pass" />
				{#if passX[1] - passX[0] > 90}<text x={(passX[0] + passX[1]) / 2} y="48" class="sub" text-anchor="middle">you hear this</text>{/if}
			{/if}
			<line x1={BX0} y1={BB} x2={BX1} y2={BB} class="axis" />
			{#each rfTicks as t (t)}
				<line x1={XB(t)} y1={BB} x2={XB(t)} y2={BB + 5} class="tk" />
			{/each}
			{#each [0, 5, 10] as i (i)}
				<text x={XB(rfTicks[i])} y={BB + 18} class="tick" text-anchor={i === 0 ? 'start' : i === 10 ? 'end' : 'middle'}>{mhz(rfTicks[i])}</text>
			{/each}
			<line x1={XB(st.carrier)} y1={BB} x2={XB(st.carrier)} y2="62" class="ghost" />
			{#each onAir as f, i (i)}
				<line x1={XB(f)} y1={BB} x2={XB(f)} y2={BB - 52 + i * 6} class="note" />
			{/each}
			<text x={XB(st.carrier)} y={BB + 39} class="sub" text-anchor="middle">↑ station’s dial</text>
			<line x1={XB(dial)} y1={BB + 2} x2={XB(dial)} y2="22" class="dial" />
			<text x={XB(dial)} y="16" class="lbl" text-anchor={XB(dial) > 420 ? 'end' : XB(dial) < 100 ? 'start' : 'middle'}>your dial {mhz(dial)}</text>
		</svg>
	</figure>
	<div class="controls">
		<div class="row" style="--gap: 0.3rem" role="group" aria-label="Receiver sideband">
			{#each MODES as md (md)}
				<button class={['btn', 'small', mode === md && 'primary']} aria-pressed={mode === md} onclick={() => (mode = md)}><AbbrText text={md} interactive={false} /></button>
			{/each}
		</div>
		<div class="row tunes" style="--gap: 0.25rem" role="group" aria-label="Tuning steps">
			{#each [-1000, -100, -10, 10, 100, 1000] as d (d)}
				<button class="btn small ghost mono" onclick={() => tune(d)}>{d > 0 ? '+' : '−'}{Math.abs(d) >= 1000 ? '1 kHz' : `${Math.abs(d)} Hz`}</button>
			{/each}
		</div>
		<input type="range" min={st.carrier - RANGE} max={st.carrier + RANGE} step="10" bind:value={dial} aria-label="Dial frequency {mhz(dial)} megahertz" />
		<p class="small mono dialread">Dial {mhz(dial)} MHz · <AbbrText text={mode} /></p>
	</div>
	<figure>
		<figcaption class="cap">What you hear · audio pitch in Hz</figcaption>
		<svg viewBox="0 0 520 112" role="img" aria-label="Pitches you hear: {heard.pitches.filter((p) => p !== null).join(', ') || 'none'} hertz">
			<rect x={XC(300)} y="18" width={XC(2700) - XC(300)} height="62" class="pass" />
			<line x1={CX0} y1="80" x2={CX1} y2="80" class="axis" />
			{#each [0, 500, 1000, 1500, 2000, 2500, 3000] as t (t)}
				<line x1={XC(t)} y1="80" x2={XC(t)} y2="85" class="tk" />
				<text x={XC(t)} y="98" class="tick" text-anchor="middle">{t}</text>
			{/each}
			{#each TONES as t (t)}
				<line x1={XC(t)} y1="80" x2={XC(t)} y2="30" class="sent" />
			{/each}
			<text x={XC(1000)} y="13" class="sub" text-anchor="middle">dashed: the chime as sent</text>
			{#each heard.pitches as p, i (i)}
				{#if p !== null}
					<rect x={XC(p) - 4} y="38" width="8" height="42" rx="2" class="heard" />
					<text x={XC(p)} y="33" class="mk" text-anchor="middle">{i + 1}</text>
				{/if}
			{/each}
		</svg>
	</figure>
	<div class="row" style="--gap: 0.5rem; align-items: center">
		<button class="btn small" onclick={listen} disabled={heard.pitches.every((p) => p === null)}>▶ Listen</button>
		<span class="tiny muted">Blue bars: what comes out of your loudspeaker, numbered in the order the notes were sent.</span>
	</div>
	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>

	<ul class="missions">
		{#each MISSIONS as ms (ms.id)}
			<li class={{ done: achieved[ms.id] }}><span aria-hidden="true">{achieved[ms.id] ? '✓' : '○'}</span> <AbbrText text={ms.text} /></li>
		{/each}
	</ul>
</div>

<style>
	h4 {
		margin: 0.4rem 0 0.5rem;
		font-size: 0.95rem;
	}
	h4:not(:first-child) {
		margin-top: 1.2rem;
		padding-top: 0.8rem;
		border-top: 1px solid var(--line);
	}
	.btns {
		flex-wrap: wrap;
	}
	figure {
		margin: 0.5rem 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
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
	.tk {
		stroke: var(--muted);
	}
	.tick {
		font: 600 12px var(--font-mono);
		fill: var(--muted);
	}
	.lbl {
		font: 700 14px var(--font-sans);
		fill: var(--ink);
	}
	.lbl.faint,
	.faint {
		fill: var(--muted);
		font-weight: 500;
	}
	.sub {
		font: 600 12px var(--font-sans);
		fill: var(--muted);
	}
	.sub,
	.lbl {
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.btn.restore {
		border-style: dashed;
		color: var(--ink-2);
	}
	.sb {
		fill: var(--series-2);
		fill-opacity: 0.4;
		stroke: var(--series-2);
		stroke-width: 2;
		transition: fill-opacity 0.2s;
	}
	.sb.gone,
	.car.gone {
		fill-opacity: 0;
		stroke: var(--muted);
		stroke-dasharray: 4 4;
		stroke-width: 1.5;
	}
	.car {
		stroke: var(--series);
		stroke-width: 6;
		stroke-linecap: round;
	}
	.facts {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		flex-wrap: wrap;
	}
	.des {
		font-family: var(--font-mono);
		font-weight: 700;
	}
	.des.win {
		background: var(--ok-soft);
		color: var(--ok);
		border-color: var(--ok);
	}
	.power {
		margin-top: 0.5rem;
	}
	.power .bar {
		display: flex;
		height: 1.5rem;
		border-radius: 6px;
		overflow: hidden;
		border: 1px solid var(--line-strong);
		background: var(--surface);
	}
	.seg {
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.72rem;
		font-weight: 700;
		color: #fff;
		white-space: nowrap;
		overflow: hidden;
		transition: width 0.25s;
	}
	.seg.c {
		background: var(--series);
	}
	.seg.s {
		background: var(--series-2);
	}
	.seg.s2 {
		background: color-mix(in srgb, var(--series-2) 75%, #000);
	}
	.power p {
		margin: 0.25rem 0 0;
	}
	.said {
		background: var(--surface-2);
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0;
	}
	.pass {
		fill: var(--info-soft);
		stroke: var(--info);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}
	.ghost {
		stroke: var(--muted);
		stroke-width: 1.2;
		stroke-dasharray: 2 3;
	}
	.note {
		stroke: var(--series-2);
		stroke-width: 4;
		stroke-linecap: round;
	}
	.dial {
		stroke: var(--series);
		stroke-width: 2.5;
		stroke-dasharray: 7 4;
	}
	.sent {
		stroke: var(--muted);
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}
	.heard {
		fill: var(--series);
	}
	.mk {
		font: 700 12px var(--font-mono);
		fill: var(--series);
	}
	.controls {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.4rem 0.8rem;
		align-items: center;
	}
	.controls input[type='range'] {
		grid-column: 1 / -1;
		width: 100%;
	}
	.tunes {
		flex-wrap: wrap;
	}
	.dialread {
		margin: 0;
		grid-column: 1 / -1;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0;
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
		.tick {
			font-size: 17px;
		}
		.lbl {
			font-size: 20px;
		}
		.sub {
			font-size: 17px;
		}
		.mk {
			font-size: 17px;
		}
	}
</style>
