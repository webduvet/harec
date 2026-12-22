<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed } from '#lib/quiz/rng';
	import { besselJ } from '#lib/waves/modulation-math';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const GOAL = 6;

	type Kind = 'am' | 'usb' | 'lsb' | 'fm' | 'cw' | 'rtty' | 'ft8' | 'psk31';
	const BUTTONS: { id: Kind; name: string }[] = [
		{ id: 'am', name: 'AM' },
		{ id: 'usb', name: 'SSB (USB)' },
		{ id: 'lsb', name: 'SSB (LSB)' },
		{ id: 'fm', name: 'FM' },
		{ id: 'cw', name: 'CW' },
		{ id: 'rtty', name: 'RTTY' },
		{ id: 'ft8', name: 'FT8' },
		{ id: 'psk31', name: 'PSK31' }
	];
	const NAME = Object.fromEntries(BUTTONS.map((b) => [b.id, b.name])) as Record<Kind, string>;
	/** frequency span shown for each signal, Hz relative to the dial */
	const SPAN: Record<Kind, [number, number]> = {
		usb: [-4000, 4000],
		lsb: [-4000, 4000],
		am: [-6000, 6000],
		fm: [-15000, 15000],
		cw: [-500, 500],
		rtty: [-500, 500],
		psk31: [-500, 500],
		ft8: [-250, 3250]
	};
	const RIGHT: Record<Kind, string> = {
		usb: 'Upper sideband voice: about 2.7 kHz of flickering speech, all of it above the dial, and no carrier line. J3E.',
		lsb: 'Lower sideband voice: the same flickering speech, but all of it below the dial. No carrier line. J3E.',
		am: 'AM: a steady carrier line in the middle with two mirror-image sidebands, about 6 kHz in all. A3E.',
		fm: 'FM: a comb of evenly spaced lines whose heights keep changing, the carrier among them, more than 10 kHz across. F3E.',
		cw: 'CW: one narrow line switching on and off. A1A, 50–200 Hz wide.',
		rtty: 'RTTY: two tones 170 Hz apart, flicking between them. F1B (J2B when made as audio), 300–500 Hz wide.',
		ft8: 'FT8: lots of little 50 Hz blocks that all start and stop together, every 15 seconds on the air (sped up here). J2B, sent as audio through USB.',
		psk31: 'PSK31: one thin, steady double track; the phase flips spread it only a little. About 100 Hz or less. G1B (J2B as audio).'
	};
	const LOOKS: Record<Kind, string> = {
		am: 'AM would show a strong, steady carrier line in the middle, with mirror-image sidebands on both sides.',
		usb: 'USB voice would be a flickering band about 2.7 kHz wide, all above the dial, with no carrier line.',
		lsb: 'LSB voice would be a flickering band about 2.7 kHz wide, all below the dial, with no carrier line.',
		fm: 'FM would be a wide comb of evenly spaced lines, more than 10 kHz across.',
		cw: 'CW would be one single narrow line that keeps switching on and off.',
		rtty: 'RTTY would be two separate tones, 170 Hz apart.',
		ft8: 'FT8 would be many small blocks that all start and stop at the same moment.',
		psk31: 'PSK31 would be one thin, steady double line, about 100 Hz wide or less.'
	};
	const HINT: Record<Kind, [number, number, string]> = {
		usb: [300, 3000, '≈ 2.7 kHz'],
		lsb: [-3000, -300, '≈ 2.7 kHz'],
		am: [-3000, 3000, '≈ 6 kHz'],
		fm: [-6000, 6000, '≈ 11 kHz or more'],
		cw: [-40, 40, '≈ 80 Hz'],
		rtty: [-150, 150, '≈ 300 Hz: two tones 170 Hz apart'],
		ft8: [1120, 1170, 'one ≈ 50 Hz'],
		psk31: [-50, 50, '100 Hz or less']
	};
	const FIRST: Kind[] = ['usb', 'cw', 'am', 'ft8', 'lsb', 'rtty', 'fm', 'psk31'];

	let order = $state<Kind[]>(FIRST);
	let idx = $state(0);
	let missed = $state(false);
	let correct = $state(false);
	let firstTry = $state(0);
	let feedback = $state<{ kind: 'good' | 'bad'; text: string } | null>(null);
	let hint = $state(false);
	let roundOver = $state(false);

	const kind = $derived(order[idx]);
	const span = $derived(SPAN[kind]);

	function guess(g: Kind) {
		if (correct || roundOver) return;
		if (g === kind) {
			correct = true;
			if (!missed) firstTry++;
			feedback = { kind: 'good', text: `✓ ${RIGHT[kind]}` };
		} else {
			missed = true;
			feedback = { kind: 'bad', text: `Not ${NAME[g]}. ${LOOKS[g]} Look again.` };
		}
	}
	function next() {
		if (idx === order.length - 1) {
			roundOver = true;
			if (firstTry >= GOAL) w.complete();
			return;
		}
		idx++;
		missed = false;
		correct = false;
		feedback = null;
		hint = false;
	}
	function newRound() {
		order = makeRng(randomSeed()).shuffle(FIRST);
		idx = 0;
		missed = false;
		correct = false;
		firstTry = 0;
		feedback = null;
		hint = false;
		roundOver = false;
	}

	// ── the screen ─────────────────────────────────────────────────────────
	const W = 600;
	const SPH = 64; // spectrum strip
	const WFH = 190; // waterfall
	const H = SPH + 2 + WFH;
	const hash = (a: number, b: number) => {
		const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
		return s - Math.floor(s);
	};

	/** strength of each pixel column at time step r for signal k */
	function row(k: Kind, r: number): Float32Array {
		const [lo, hi] = SPAN[k];
		const pxHz = W / (hi - lo);
		const xOf = (hz: number) => (hz - lo) * pxHz;
		const out = new Float32Array(W);
		for (let x = 0; x < W; x++) out[x] = 0.07 + 0.12 * hash(x, r);
		/** a spectral line; `minPx` keeps a narrow line (a carrier on a wide span) visible on screen */
		const line = (hz: number, sigmaHz: number, v: number, minPx = 0.8) => {
			const c = xOf(hz);
			const s = Math.max(minPx, sigmaHz * pxHz);
			for (let x = Math.max(0, Math.floor(c - 3 * s)); x <= Math.min(W - 1, Math.ceil(c + 3 * s)); x++) out[x] += v * Math.exp(-0.5 * ((x - c) / s) ** 2);
		};
		/** speech energy at audio frequency a (Hz) during step r */
		const speech = (a: number, talk: number, seed: number) => {
			if (a < 280 || a > 3000) return 0;
			const edge = Math.min(1, (a - 280) / 80, (3000 - a) / 80);
			const formant = 0.35 * Math.exp(-(((a - (700 + 500 * Math.sin(r * 0.31 + seed))) / 180) ** 2)) + 0.25 * Math.exp(-(((a - (1700 + 400 * Math.sin(r * 0.23 + seed * 2))) / 260) ** 2));
			return talk * edge * (0.55 - 0.3 * ((a - 300) / 2700) + formant) * (0.55 + 0.45 * hash(Math.round(a / 40), r + seed));
		};
		if (k === 'usb' || k === 'lsb') {
			const talking = hash(k === 'usb' ? 5 : 6, Math.floor(r / 28)) > 0.22;
			const syllable = hash(k === 'usb' ? 21 : 22, Math.floor(r / 4)) > 0.3 ? 1 : 0.12;
			const talk = talking ? syllable * (0.55 + 0.5 * hash(7, Math.floor(r / 2))) : 0;
			for (let x = 0; x < W; x++) {
				const hz = lo + x / pxHz;
				const a = k === 'usb' ? hz : -hz;
				out[x] += 1.1 * speech(a, talk, 3);
			}
		} else if (k === 'am') {
			line(0, 15, 1.1, 1.5); // the carrier: at least ~3.5 px wide on screen
			const talk = 0.45 + 0.35 * Math.max(0, Math.sin(r * 0.37)) + 0.2 * hash(9, Math.floor(r / 3));
			for (let x = 0; x < W; x++) {
				const hz = lo + x / pxHz;
				out[x] += 0.75 * speech(Math.abs(hz), talk, 5); // the same audio on both sides: a mirror image
			}
		} else if (k === 'fm') {
			const beta = 1 + 1.2 * (0.5 + 0.5 * Math.sin(r * 0.17 + 0.6 * Math.sin(r * 0.53)));
			for (let n = -6; n <= 6; n++) line(n * 2000, 80, 1.05 * Math.abs(besselJ(n, beta)), 1.5);
			for (let x = 0; x < W; x++) {
				const hz = Math.abs(lo + x / pxHz);
				if (hz < (beta + 1) * 2000) out[x] += 0.06 * hash(x, r + 3);
			}
		} else if (k === 'cw') {
			const KEY = '111010111010001110111010100000001010111000111010000000';
			if (KEY[Math.floor(r / 2) % KEY.length] === '1') line(0, 11, 1);
		} else if (k === 'rtty') {
			const m = hash(11, r);
			line(85, 13, 0.35 + 0.65 * m);
			line(-85, 13, 0.35 + 0.65 * (1 - m));
		} else if (k === 'psk31') {
			line(-15.6, 5.5, 0.75);
			line(15.6, 5.5, 0.75);
			line(0, 16, 0.18 * hash(13, r));
		} else {
			const cycle = Math.floor(r / 44);
			if (r % 44 < 38) {
				const STARTS = [420, 760, 1130, 1480, 1830, 2210, 2560, 2900];
				STARTS.forEach((base, s) => {
					if (hash(s + 1, cycle) < 0.18) return; // not everyone transmits every slot
					const tone = Math.floor(hash(s + 20, Math.floor(r / 2)) * 8);
					line(base + 3 + tone * 6.25, 4, 0.55 + 0.4 * hash(s, cycle));
				});
			}
		}
		return out;
	}

	const STOPS = [
		[11, 16, 32],
		[31, 59, 115],
		[47, 111, 179],
		[240, 160, 32],
		[255, 243, 196]
	];
	function paint(img: ImageData, y: number, strip: Float32Array) {
		for (let x = 0; x < W; x++) {
			const t = Math.max(0, Math.min(1, strip[x])) * (STOPS.length - 1);
			const i = Math.min(STOPS.length - 2, Math.floor(t));
			const f = t - i;
			const o = (y * W + x) * 4;
			for (let c = 0; c < 3; c++) img.data[o + c] = Math.round(STOPS[i][c] + (STOPS[i + 1][c] - STOPS[i][c]) * f);
			img.data[o + 3] = 255;
		}
	}
	function drawSpectrum(g: CanvasRenderingContext2D, recent: Float32Array[]) {
		g.fillStyle = '#0b1020';
		g.fillRect(0, 0, W, SPH);
		const avg = new Float32Array(W);
		for (const rw of recent) for (let x = 0; x < W; x++) avg[x] += rw[x] / recent.length;
		g.beginPath();
		for (let x = 0; x < W; x++) {
			const y = SPH - 4 - Math.min(1.15, avg[x]) * (SPH - 12);
			if (x) g.lineTo(x, y);
			else g.moveTo(x, y);
		}
		g.strokeStyle = '#7fd3ff';
		g.lineWidth = 1.5;
		g.stroke();
		g.lineTo(W, SPH);
		g.lineTo(0, SPH);
		g.closePath();
		g.fillStyle = 'rgba(127, 211, 255, 0.15)';
		g.fill();
		g.fillStyle = '#2b3345';
		g.fillRect(0, SPH, W, 2);
	}

	let canvas: HTMLCanvasElement | undefined = $state();
	$effect(() => {
		if (!canvas) return;
		const k = kind;
		const g = canvas.getContext('2d')!;
		let r = 200; // start part-way in, so the first frame already has history
		const all = g.createImageData(W, WFH);
		for (let y = 0; y < WFH; y++) paint(all, y, row(k, r - y)); // newest at the top
		g.putImageData(all, 0, SPH + 2);
		const recent = Array.from({ length: 6 }, (_, i) => row(k, r - i));
		drawSpectrum(g, recent);
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const one = g.createImageData(W, 1);
		const id = setInterval(() => {
			g.drawImage(canvas!, 0, SPH + 2, W, WFH - 1, 0, SPH + 3, W, WFH - 1); // slide down one line
			const strip = row(k, ++r);
			paint(one, 0, strip);
			g.putImageData(one, 0, SPH + 2);
			recent.pop();
			recent.unshift(strip);
			drawSpectrum(g, recent);
		}, 90);
		return () => clearInterval(id);
	});

	const pct = (hz: number) => ((hz - span[0]) / (span[1] - span[0])) * 100;
	const ticks = $derived.by(() => {
		const width = span[1] - span[0];
		const step = width >= 20000 ? 5000 : width >= 10000 ? 2000 : width >= 3000 ? (kind === 'ft8' ? 500 : 1000) : 250;
		const out: number[] = [];
		for (let f = Math.ceil(span[0] / step) * step; f <= span[1]; f += step) out.push(f);
		return out;
	});
	const kHzAxis = $derived(span[1] - span[0] >= 3000 && kind !== 'ft8');
	const tickText = (f: number) => (f === 0 ? '0' : `${f > 0 ? '+' : '−'}${kHzAxis ? Math.abs(f) / 1000 : Math.abs(f)}`);
	const spanText = $derived.by(() => {
		const width = span[1] - span[0];
		return width >= 1000 ? `${+(width / 1000).toFixed(1)} kHz` : `${width} Hz`;
	});
</script>

<div class="msp">
	<div class="row top" style="--gap: 0.5rem">
		<span class="small">Signal <b>{idx + 1}</b> of {order.length} · first try right: <b>{firstTry}</b></span>
		<span class="chip mono">span {spanText}</span>
	</div>
	<div class="screen">
		<div class="canvas-wrap" role="img" aria-label="Spectrum and waterfall of an unknown signal, {spanText} across, dial marked{hint ? `, hint: ${HINT[kind][2]}` : ''}">
			<canvas bind:this={canvas} width={W} height={H} aria-hidden="true"></canvas>
			<div class="dial" style:left="{pct(0)}%"><span>dial</span></div>
			{#if hint}
				{const [a, b, t] = $derived(HINT[kind])}
				<div class="hint" style:left="{pct(a)}%" style:width="{pct(b) - pct(a)}%"><span>{t}</span></div>
			{/if}
		</div>
		<div class="axis mono" aria-hidden="true">
			{#each ticks as f, i (f)}<span class={{ first: i === 0 && pct(f) < 3, last: i === ticks.length - 1 && pct(f) > 97 }} style:left="{pct(f)}%">{tickText(f)}</span>{/each}
		</div>
		<p class="tiny muted cap">Offset from the dial ({kHzAxis ? 'kHz' : 'Hz'}). Top: the spectrum right now. Below: the waterfall, newest at the top, brighter = stronger.</p>
	</div>

	{#if !roundOver}
		<div class="choices" role="group" aria-label="Which mode is it?">
			{#each BUTTONS as b (b.id)}
				<button class={['btn', 'small', correct && b.id === kind && 'ok']} onclick={() => guess(b.id)} disabled={correct && b.id !== kind} aria-pressed={correct && b.id === kind}><span><AbbrText text={b.name} interactive={false} /></span></button>
			{/each}
		</div>
		<div class="row" style="--gap: 0.5rem; align-items: center; margin-top: 0.5rem">
			{#if correct}
				<button class="btn small primary" onclick={next}>{idx === order.length - 1 ? 'Finish the round' : 'Next signal →'}</button>
			{:else}
				<button class="btn small ghost" onclick={() => (hint = !hint)} aria-pressed={hint}>{hint ? 'Hide the hint' : 'Hint: how wide?'}</button>
			{/if}
		</div>
		{#if feedback}<p class={['small', 'status', feedback.kind]} aria-live="polite"><AbbrText text={feedback.text} /></p>{/if}
	{:else}
		<p class={['small', 'status', firstTry >= GOAL ? 'good' : 'bad']} aria-live="polite">
			Round over: {firstTry} of {order.length} right first time. {firstTry >= GOAL ? 'Well spotted!' : `You need ${GOAL} for the challenge: try a new round.`}
		</p>
		<button class="btn small primary" onclick={newRound}>New round →</button>
	{/if}
</div>

<style>
	.top {
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		margin-bottom: 0.4rem;
	}
	.screen {
		position: relative;
	}
	.canvas-wrap {
		position: relative;
		line-height: 0;
		border-radius: var(--radius-sm);
		overflow: hidden;
	}
	canvas {
		width: 100%;
		height: auto;
		display: block;
		background: #0b1020;
	}
	/* the dial: a faint line through the picture, so a carrier sitting on it stays visible, with solid ticks at both ends */
	.dial {
		position: absolute;
		top: 0;
		bottom: 0;
		border-left: 1px dashed rgba(255, 181, 71, 0.4);
		pointer-events: none;
	}
	.dial::before,
	.dial::after {
		content: '';
		position: absolute;
		left: -2px;
		width: 3px;
		height: 10px;
		background: #ffb547;
	}
	.dial::before {
		top: 0;
	}
	.dial::after {
		bottom: 0;
	}
	.dial span {
		position: absolute;
		bottom: 3px;
		left: 4px;
		font: 700 0.7rem var(--font-sans);
		line-height: 1.2;
		color: #ffd28a;
		background: rgba(0, 0, 0, 0.55);
		padding: 1px 5px;
		border-radius: 4px;
	}
	.hint {
		position: absolute;
		top: 44%;
		height: 0;
		border-top: 2px solid #fff;
		pointer-events: none;
	}
	.hint::before,
	.hint::after {
		content: '';
		position: absolute;
		top: -7px;
		height: 12px;
		border-left: 2px solid #fff;
	}
	.hint::before {
		left: 0;
	}
	.hint::after {
		right: 0;
	}
	.hint span {
		position: absolute;
		left: 50%;
		top: 6px;
		transform: translateX(-50%);
		white-space: nowrap;
		font: 700 0.72rem var(--font-sans);
		line-height: 1.2;
		color: #fff;
		background: rgba(0, 0, 0, 0.65);
		padding: 2px 6px;
		border-radius: 4px;
	}
	.axis {
		position: relative;
		height: 1.3rem;
		font-size: 0.7rem;
		color: var(--muted);
	}
	.axis span {
		position: absolute;
		top: 0.15rem;
		transform: translateX(-50%);
		white-space: nowrap;
	}
	.axis span.first {
		transform: none;
	}
	.axis span.last {
		transform: translateX(-100%);
	}
	.cap {
		margin: 0.1rem 0 0.4rem;
	}
	.choices {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.35rem;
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
	@media (max-width: 520px) {
		.choices {
			grid-template-columns: repeat(2, 1fr);
		}
	}
</style>
