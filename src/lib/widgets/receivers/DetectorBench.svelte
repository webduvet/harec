<script lang="ts">
	import { onDestroy } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { detect, type Detector, type Mode, type Sound } from '#lib/radio/receivers-maths';
	import { plotPath } from '#lib/waves/wave';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const MODES: { id: Mode; name: string; what: string }[] = [
		{ id: 'am', name: 'AM', what: 'strength follows the voice' },
		{ id: 'cw', name: 'CW', what: 'carrier switched on and off' },
		{ id: 'ssb', name: 'SSB', what: 'one sideband, no carrier' },
		{ id: 'fm', name: 'FM', what: 'frequency follows the voice' }
	];
	const DETS: { id: Detector; name: string }[] = [
		{ id: 'diode', name: 'Diode (envelope) detector' },
		{ id: 'product', name: 'Product detector + oscillator' },
		{ id: 'fm', name: 'Limiter + FM detector' }
	];

	let mode = $state<Mode>('am');
	let det = $state<Detector | null>(null);
	let offset = $state(400);

	const result = $derived(detect(mode, det, offset));
	/** a CW note you could copy, but not at the pitch the mission asks for: neither right nor a failure */
	const nearMiss = $derived(result.sound === 'note' && !result.ok && (result.pitch ?? 0) >= 400 && (result.pitch ?? 0) <= 1000);
	const oscKHz = $derived((455 + offset / 1000).toFixed(3));

	// ── the IF signal going in (drawn slowed down: about 40 carrier cycles across) ──
	const X0 = 14;
	const X1 = 290;
	const X = (u: number) => X0 + u * (X1 - X0);
	const Y = (v: number) => 70 - v * 50;
	const smooth = (u: number, a: number, b: number) => {
		const k = 0.015;
		const up = Math.min(1, Math.max(0, (u - a) / k));
		const dn = Math.min(1, Math.max(0, (b - u) / k));
		return Math.min(up, dn);
	};
	const keyIn = (u: number) => Math.max(smooth(u, 0.06, 0.4), smooth(u, 0.55, 0.92));
	const amEnv = (u: number) => 0.55 + 0.35 * (0.8 * Math.sin(2 * Math.PI * 3 * u) + 0.2 * Math.sin(2 * Math.PI * 7 * u + 1));
	const ssbSig = (u: number) =>
		(0.5 * Math.sin(2 * Math.PI * 42 * u) + 0.35 * Math.sin(2 * Math.PI * 45 * u + 1) + 0.25 * Math.sin(2 * Math.PI * 47.5 * u + 2)) * (0.75 + 0.25 * Math.sin(2 * Math.PI * 1.3 * u));
	const inFn: Record<Mode, (u: number) => number> = {
		am: (u) => amEnv(u) * Math.sin(2 * Math.PI * 40 * u),
		cw: (u) => 0.85 * keyIn(u) * Math.sin(2 * Math.PI * 40 * u),
		ssb: ssbSig,
		fm: (u) => 0.85 * Math.sin(2 * Math.PI * 40 * u + 4 * Math.sin(2 * Math.PI * 3 * u))
	};
	const envFn: Partial<Record<Mode, (u: number) => number>> = { am: amEnv, cw: (u) => 0.85 * keyIn(u), fm: () => 0.85 };
	const inPath = $derived(plotPath(inFn[mode], 0, 1, X, Y, 900));
	const envPath = $derived(envFn[mode] ? plotPath(envFn[mode]!, 0, 1, X, Y, 300) : '');

	// ── the audio coming out (t in seconds) ──
	const hash = (n: number) => {
		const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
		return s - Math.floor(s);
	};
	/** smooth, repeatable noise */
	const noise = (t: number, rate = 3000) => {
		const i = Math.floor(t * rate);
		const f = t * rate - i;
		return (hash(i) * (1 - f) + hash(i + 1) * f) * 2 - 1;
	};
	const F0 = 150;
	const HARM = [1, 0.7, 0.45, 0.3, 0.2];
	const voice = (t: number, shift = 0) =>
		(0.6 + 0.4 * Math.sin(2 * Math.PI * 4 * t)) * HARM.reduce((s, a, k) => s + a * Math.sin(2 * Math.PI * ((k + 1) * F0 + shift) * t + k), 0) * 0.45;
	/** CW keying: dah dit (on 0–30 ms… in the drawing; a looping pattern for sound) */
	const keyed = (t: number, draw: boolean) => {
		if (draw) return keyIn(t / 0.1);
		const p = t % 1.2;
		const on = [
			[0, 0.27],
			[0.36, 0.45],
			[0.54, 0.81],
			[0.9, 0.99]
		];
		return on.some(([a, b]) => p >= a && p < b) ? 1 : 0;
	};
	function audio(sound: Sound, pitch: number, t: number, draw: boolean): number {
		switch (sound) {
			case 'clean':
				return voice(t, mode === 'ssb' ? pitch : 0);
			case 'shifted':
				return voice(t, pitch);
			case 'whistle':
				return 0.7 * voice(t) + 0.45 * Math.sin(2 * Math.PI * pitch * t);
			case 'note':
				return 0.8 * keyed(t, draw) * Math.sin(2 * Math.PI * pitch * t);
			case 'thump':
				return 0.6 * keyed(t, draw) - 0.3;
			case 'garble':
				return mode === 'fm' ? 0.6 * Math.sin(2 * Math.PI * (300 * t + 25 * Math.sin(2 * Math.PI * 9 * t))) * (0.5 + 0.5 * noise(t, 40)) : 0.9 * (Math.abs(voice(t)) - 0.25) + 0.2 * noise(t, 900);
			case 'hiss':
				return 0.35 * noise(t);
			case 'nothing':
				return 0.05 * noise(t, 600);
			default:
				return 0;
		}
	}
	const tWin = $derived(result.sound === 'note' || result.sound === 'thump' || (mode === 'cw' && result.sound === 'silent') ? 0.1 : 0.04);
	const outPath = $derived(
		plotPath((t) => Math.max(-1, Math.min(1, audio(result.sound, result.pitch ?? 0, t, true))), 0, tWin, (t) => X0 + (t / tWin) * (X1 - X0), (v) => 70 - v * 50, 1400)
	);

	// ── listening (only after a click) ──
	let ctx: AudioContext | null = null;
	let src: AudioBufferSourceNode | null = null;
	let playing = $state(false);
	function listen() {
		ctx ??= new AudioContext();
		src?.stop();
		const rate = ctx.sampleRate;
		const n = Math.floor(rate * 2.4);
		const buf = ctx.createBuffer(1, n, rate);
		const data = buf.getChannelData(0);
		for (let i = 0; i < n; i++) {
			const t = i / rate;
			const fade = Math.min(1, t / 0.03, (n / rate - t) / 0.05);
			data[i] = 0.3 * fade * Math.max(-1, Math.min(1, audio(result.sound, result.pitch ?? 0, t, false)));
		}
		const node = ctx.createBufferSource();
		node.buffer = buf;
		node.connect(ctx.destination);
		// a clip stopped because a new one started must not switch the button back to "Listen"
		node.onended = () => {
			if (src === node) playing = false;
		};
		src = node;
		node.start();
		playing = true;
	}
	onDestroy(() => {
		src?.stop();
		void ctx?.close();
	});

	const MISSIONS: { id: Mode; text: string }[] = [
		{ id: 'am', text: 'Get clean audio from the AM signal, with no extra oscillator to keep in tune.' },
		{ id: 'cw', text: 'Turn the CW signal into a comfortable note between 600 and 800 Hz.' },
		{ id: 'ssb', text: 'Make the SSB voice sound natural.' },
		{ id: 'fm', text: 'Get clean audio from the FM signal.' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		if (result.ok && !achieved[mode]) achieved[mode] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
</script>

<div class="db">
	<div class="tabs" role="group" aria-label="Incoming signal">
		<span class="small lab">Signal at the <AbbrText text="IF" />:</span>
		{#each MODES as m (m.id)}
			<button class={['btn', 'small', mode === m.id && 'primary']} onclick={() => (mode = m.id)} aria-pressed={mode === m.id}>
				<span><AbbrText text={m.name} interactive={false} />{achieved[m.id] ? ' ✓' : ''}</span>
			</button>
		{/each}
	</div>
	<div class="tabs" role="group" aria-label="Detector">
		<span class="small lab">Detector:</span>
		{#each DETS as d (d.id)}
			<button class={['btn', 'small', det === d.id && 'primary']} onclick={() => (det = d.id)} aria-pressed={det === d.id}>{d.name}</button>
		{/each}
	</div>
	{#if det === 'product'}
		<label class="osc">
			<span class="small">Oscillator <b class="mono">{oscKHz} kHz</b> <span class="mono">({offset > 0 ? '+' : offset < 0 ? '−' : '±'}{Math.abs(offset)} Hz from the IF)</span></span>
			<input type="range" min="-1500" max="1500" step="50" bind:value={offset} aria-label="Oscillator offset from the IF, in hertz" />
			<span class="tiny muted"><AbbrText text="For CW this oscillator is called the BFO (beat frequency oscillator); for SSB, the CIO (carrier insertion oscillator)." interactive={false} /></span>
		</label>
	{/if}

	<div class="panels">
		<figure>
			<figcaption class="cap">In: <AbbrText text={MODES.find((m) => m.id === mode)?.name ?? ''} /> at the <AbbrText text="IF" /> <span class="lc">(455 kHz, {MODES.find((m) => m.id === mode)?.what})</span></figcaption>
			<svg viewBox="0 0 300 140" role="img" aria-label="Incoming {mode.toUpperCase()} signal: {MODES.find((m) => m.id === mode)?.what}">
				<line x1={X0} y1="70" x2={X1} y2="70" class="zero" />
				<path d={inPath} class="rf" />
				{#if envPath}<path d={envPath} class="env" />{/if}
				<text x={X1} y="134" class="tick" text-anchor="end">time → (carrier drawn slowed down)</text>
			</svg>
		</figure>
		<figure>
			<figcaption class="cap">Out: audio to the loudspeaker</figcaption>
			<svg viewBox="0 0 300 140" role="img" aria-label="Audio out: {result.text}">
				<line x1={X0} y1="70" x2={X1} y2="70" class="zero" />
				<path d={outPath} class={['aud', result.ok && 'ok']} />
				<text x={X0} y="134" class="tick">0</text>
				<text x={X1} y="134" class="tick" text-anchor="end">{tWin * 1000} ms</text>
				{#if result.sound === 'none'}<text x="152" y="56" class="hint" text-anchor="middle">choose a detector</text>{/if}
			</svg>
		</figure>
	</div>
	<p class="tiny muted legend"><span class="sw rf-sw"></span> <span><AbbrText text="IF signal" /></span> <span class="sw env-sw"></span> its outline (envelope) <span class="sw aud-sw"></span> audio out</p>

	<!-- clean but not the right way (AM through a product detector at zero beat) is shown as neutral, not as a failure -->
	<div class={['verdict', result.ok ? 'good' : det && result.sound !== 'clean' && !nearMiss ? 'bad' : 'info']} aria-live="polite">
		<p class="small"><b>{result.ok ? '✓ ' : ''}You hear:</b> <AbbrText text={result.text} /></p>
		<button class="btn small" onclick={listen} disabled={!det}>{playing ? '↺ Play again' : '▶ Listen'}</button>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.tabs {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem;
		margin-bottom: 0.45rem;
	}
	.lab {
		min-width: 6.5rem;
		font-weight: 600;
	}
	.osc {
		display: flex;
		flex-direction: column;
		margin: 0.3rem 0 0.5rem;
	}
	.panels {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
		margin-top: 0.4rem;
	}
	figure {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.4rem;
	}
	.cap {
		font-size: 0.72rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--muted);
	}
	.lc {
		text-transform: none;
		letter-spacing: 0;
		font-weight: 500;
	}
	svg {
		width: 100%;
		display: block;
	}
	.zero {
		stroke: var(--line-strong);
	}
	.rf {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1;
		opacity: 0.7;
	}
	.env {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 5 3;
	}
	.aud {
		fill: none;
		stroke: var(--series);
		stroke-width: 1.6;
	}
	.aud.ok {
		stroke: var(--ok);
	}
	.tick {
		font: 600 10.5px var(--font-mono);
		fill: var(--muted);
	}
	.hint {
		font: 600 13px var(--font-sans);
		fill: var(--muted);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		margin: 0.35rem 0;
	}
	.sw {
		display: inline-block;
		width: 18px;
		margin-left: 0.5rem;
	}
	.rf-sw {
		border-top: 1.5px solid var(--ink-2);
	}
	.env-sw {
		border-top: 2px dashed var(--series-2);
	}
	.aud-sw {
		border-top: 2px solid var(--series);
	}
	.verdict {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
	}
	.verdict p {
		margin: 0;
		flex: 1 1 18rem;
	}
	.verdict.good {
		background: var(--ok-soft);
	}
	.verdict.bad {
		background: var(--bad-soft);
	}
	.verdict.info {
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
		.panels {
			grid-template-columns: 1fr;
		}
		.lab {
			min-width: 0;
			width: 100%;
		}
	}
</style>
