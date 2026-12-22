<script lang="ts">
	import { untrack } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Chain from './Chain.svelte';

	const w = useWidget();

	let bufferIn = $state(true);
	let battery = $state(false);
	let hard = $state(false);
	let listen = $state(false);

	let down = $state(false);
	let playing = $state(false);
	let counts = $state({ total: 0, bypass: 0, battery: 0, hard: 0, cleanAfter: 0 });
	let hardDone = $state(false);
	const achieved = $derived({
		send: counts.total >= 4,
		bypass: counts.bypass >= 2,
		battery: counts.battery >= 2,
		clean: hardDone && counts.cleanAfter >= 2
	});
	$effect(() => {
		if (achieved.send && achieved.bypass && achieved.battery && achieved.clean) w.complete();
	});

	/** how far (Hz) the note starts below the dial at each key-down, before it slides back */
	const chirpStart = $derived((bufferIn ? 0 : -180) + (battery ? -120 : 0));
	const volts = $derived(!battery ? '13.8 V' : down ? '11.6 V' : '12.4 V');

	// ── what the waterfall needs to know, outside Svelte's reactivity (it is read 25 times a second) ──
	let keyAt = 0;
	let keyChirp = 0;
	let edgePending = false;
	let lastChirp = $state(-1e9);
	let lastClick = $state(-1e9);
	let now = $state(0);
	const showChirp = $derived(now - lastChirp < 3000);
	const showClick = $derived(now - lastClick < 3000);

	function press() {
		if (down) return;
		down = true;
		keyAt = performance.now();
		keyChirp = chirpStart;
		if (hard) edgePending = true;
		if (keyChirp) lastChirp = keyAt;
		if (hard) lastClick = keyAt;
		counts.total++;
		if (!bufferIn) counts.bypass++;
		if (battery && bufferIn) counts.battery++;
		if (hard) {
			counts.hard++;
			if (counts.hard >= 2) hardDone = true;
		} else if (hardDone && bufferIn && !battery) counts.cleanAfter++;
		tone(true);
	}
	function release() {
		if (!down) return;
		down = false;
		if (hard) {
			edgePending = true;
			lastClick = performance.now();
		}
		tone(false);
	}
	/** pending test-pattern steps, cancelled if the widget is reset part-way */
	let timers: ReturnType<typeof setTimeout>[] = [];
	$effect(() => () => timers.forEach(clearTimeout));
	function pattern() {
		if (playing) return;
		playing = true;
		const steps = [240, 80, 80, 80, 240, 80, 80]; // on, off, on, off… in ms
		let t = 0;
		timers = steps.map((ms, i) => {
			const id = setTimeout(() => (i % 2 === 0 ? press() : release()), t);
			t += ms;
			return id;
		});
		timers.push(
			setTimeout(() => {
				release();
				playing = false;
			}, t)
		);
	}
	function onKey(e: KeyboardEvent, isDown: boolean) {
		if (e.key !== ' ' && e.key !== 'Enter') return;
		e.preventDefault();
		if (e.repeat) return;
		if (isDown) press();
		else release();
	}

	// ── sidetone (only after the student switches sound on) ──
	let ac: AudioContext | null = null;
	let osc: OscillatorNode | null = null;
	let amp: GainNode | null = null;
	function toggleListen() {
		listen = !listen;
		if (listen && !ac) {
			ac = new AudioContext();
			osc = ac.createOscillator();
			amp = ac.createGain();
			amp.gain.value = 0;
			osc.frequency.value = 600;
			osc.connect(amp).connect(ac.destination);
			osc.start();
		}
		// switching sound off in the middle of a note must silence it: the key-up will no longer reach the tone
		if (!listen && ac && amp) {
			amp.gain.cancelScheduledValues(ac.currentTime);
			amp.gain.setValueAtTime(0, ac.currentTime);
		}
	}
	function tone(on: boolean) {
		if (!listen || !ac || !osc || !amp) return;
		const t = ac.currentTime;
		const edge = hard ? 0.0005 : 0.005;
		amp.gain.cancelScheduledValues(t);
		amp.gain.setValueAtTime(amp.gain.value, t);
		amp.gain.linearRampToValueAtTime(on ? 0.15 : 0, t + edge);
		if (on) {
			osc.frequency.cancelScheduledValues(t);
			osc.frequency.setValueAtTime(600 + keyChirp, t);
			osc.frequency.setTargetAtTime(600, t, TAU / 1000);
		}
	}
	$effect(() => () => {
		ac?.close();
	});

	// ── waterfall ──
	const W = 600;
	const H = 240;
	const ROW = 3; // pixels per 40 ms line
	const SPAN = 1000; // ± Hz shown
	const xOf = (hz: number) => ((hz + SPAN) / (2 * SPAN)) * W;
	const hash = (a: number, b: number) => {
		const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
		return s - Math.floor(s);
	};
	const STOPS = [
		[11, 16, 32],
		[31, 59, 115],
		[47, 111, 179],
		[240, 160, 32],
		[255, 243, 196]
	];
	let canvas: HTMLCanvasElement | undefined = $state();
	let tick = 0;
	let prevDown = false;
	let prevCentre = 0;
	/** how fast (ms) a chirped note slides back to the dial */
	const TAU = 160;

	function row(t: number): Float32Array {
		const out = new Float32Array(W);
		tick++;
		for (let x = 0; x < W; x++) out[x] = 0.05 + 0.08 * hash(x, tick);
		let centre = 0;
		if (down) {
			const tau = t - keyAt;
			centre = keyChirp * Math.exp(-tau / TAU);
			// join this row's note to the last one, so a chirp draws a continuous hook
			const a = xOf(prevDown ? prevCentre : centre);
			const b = xOf(centre);
			const lo = Math.min(a, b);
			const hi = Math.max(a, b);
			for (let i = Math.floor(lo) - 6; i <= Math.ceil(hi) + 6; i++) {
				if (i < 0 || i >= W) continue;
				const d = i < lo ? lo - i : i > hi ? i - hi : 0;
				out[i] += 1.05 * Math.exp(-(d * d) / 5);
			}
			prevCentre = centre;
		}
		prevDown = down;
		if (edgePending) {
			edgePending = false;
			for (let x = 0; x < W; x++) {
				const hz = Math.abs((x / W) * 2 * SPAN - SPAN - centre);
				out[x] += 0.85 / (1 + hz / 140) + 0.1 * hash(x, tick + 7);
			}
		}
		return out;
	}
	function paint(img: ImageData, strip: Float32Array) {
		for (let y = 0; y < ROW; y++)
			for (let x = 0; x < W; x++) {
				const t = Math.max(0, Math.min(1, strip[x])) * (STOPS.length - 1);
				const i = Math.min(STOPS.length - 2, Math.floor(t));
				const fr = t - i;
				const o = (y * W + x) * 4;
				for (let c = 0; c < 3; c++) img.data[o + c] = Math.round(STOPS[i][c] + (STOPS[i + 1][c] - STOPS[i][c]) * fr);
				img.data[o + 3] = 255;
			}
	}

	$effect(() => {
		if (!canvas) return;
		const ctx = canvas.getContext('2d')!;
		const all = ctx.createImageData(W, H);
		// untracked: the key state must not restart (and wipe) the waterfall
		untrack(() => {
			for (let y = 0; y < H; y += ROW) {
				const strip = row(0);
				const part = ctx.createImageData(W, ROW);
				paint(part, strip);
				all.data.set(part.data, y * W * 4);
			}
		});
		ctx.putImageData(all, 0, 0);
		const one = ctx.createImageData(W, ROW);
		let visible = true;
		const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
		io.observe(canvas);
		const id = setInterval(() => {
			if (!visible && !down) return;
			const t = performance.now();
			now = t;
			ctx.drawImage(canvas!, 0, 0, W, H - ROW, 0, ROW, W, H - ROW);
			paint(one, row(t));
			ctx.putImageData(one, 0, 0);
		}, 40);
		return () => {
			clearInterval(id);
			io.disconnect();
		};
	});

	const explain = $derived.by(() => {
		const parts: string[] = [];
		if (!bufferIn)
			parts.push('Without the buffer, the power amplifier loads the oscillator every time you key it: the oscillator is pulled off frequency, then slides back. That is chirp.');
		if (battery) parts.push('The tired battery’s voltage sags each time you key, and the oscillator’s frequency shifts with it: chirp again.');
		if (hard) parts.push('With hard 0.5 ms edges, every switch on and every switch off sprays energy across ±1 kHz: key clicks.');
		if (!parts.length)
			return 'Clean: the oscillator runs steadily all the time, the buffer shields it from the keying, the supply holds 13.8 V and the edges are shaped over 5 ms. One narrow line: no hooks, no splashes.';
		return parts.join(' ');
	});

	const LABEL: Record<string, string> = {
		mo: 'Master oscillator',
		buffer: 'Buffer / driver',
		pa: 'Power amplifier',
		key: 'Morse key',
		supply: 'Supply'
	};
	const main = $derived(bufferIn ? ['mo', 'buffer', 'pa'] : ['mo', 'pa']);
	const sides = $derived([
		{ id: 'supply', attach: 'mo', pos: 'above' as const, dir: 'in' as const },
		{ id: 'key', attach: bufferIn ? 'buffer' : 'pa', pos: 'below' as const, dir: 'in' as const }
	]);
	const keyedStage = $derived(bufferIn ? 'buffer' : 'pa');
	function lit(a: string) {
		if (a === 'mo>buffer' || a === 'mo>pa') return true; // the oscillator never stops
		if (!down) return false;
		if (a === 'key') return true;
		const from = a.split('>')[0];
		return main.indexOf(from) >= main.indexOf(keyedStage);
	}
</script>

{#snippet node(id: string)}
	<div class={['blk', id === 'supply' && battery && 'sag', id === 'key' && down && 'pressed']}>
		<span>{LABEL[id]}</span>
		{#if id === 'supply'}<b class="mono volts">{volts}</b>{/if}
		{#if id === 'mo'}<span class="tiny note">runs all the time</span>{/if}
		{#if id === 'pa' && !bufferIn}<span class="tiny bad">now loads the oscillator</span>{/if}
		{#if id === 'key'}<span class="tiny note">{down ? 'down' : 'up'}</span>{/if}
	</div>
{/snippet}

<div class="cwb">
	<Chain {main} {sides} {node} {lit} label="CW transmitter: master oscillator, {bufferIn ? 'buffer/driver, ' : ''}power amplifier, antenna. The Morse key switches the {bufferIn ? 'buffer/driver' : 'power amplifier'}." />

	<div class="switches">
		<div class="sw" role="group" aria-label="Buffer">
			<span class="small">Buffer</span>
			<button class={['btn', 'small', bufferIn && 'primary']} aria-pressed={bufferIn} onclick={() => (bufferIn = true)}>in</button>
			<button class={['btn', 'small', !bufferIn && 'primary']} aria-pressed={!bufferIn} onclick={() => (bufferIn = false)}>bypassed</button>
		</div>
		<div class="sw" role="group" aria-label="Supply">
			<span class="small">Supply</span>
			<button class={['btn', 'small', !battery && 'primary']} aria-pressed={!battery} onclick={() => (battery = false)}>regulated</button>
			<button class={['btn', 'small', battery && 'primary']} aria-pressed={battery} onclick={() => (battery = true)}>tired battery</button>
		</div>
		<div class="sw" role="group" aria-label="Keying edges">
			<span class="small">Edges</span>
			<button class={['btn', 'small', !hard && 'primary']} aria-pressed={!hard} onclick={() => (hard = false)}>shaped 5 ms</button>
			<button class={['btn', 'small', hard && 'primary']} aria-pressed={hard} onclick={() => (hard = true)}>hard 0.5 ms</button>
		</div>
	</div>

	<div class="keyrow">
		<button
			class={['key', down && 'is-down']}
			disabled={playing}
			onpointerdown={(e) => {
				(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
				press();
			}}
			onpointerup={release}
			onpointercancel={release}
			onkeydown={(e) => onKey(e, true)}
			onkeyup={(e) => onKey(e, false)}
			onblur={release}
			oncontextmenu={(e) => e.preventDefault()}>KEY<span class="tiny">press and hold</span></button
		>
		<button class="btn" onclick={pattern} disabled={playing}>Send a test pattern</button>
		<button class={['btn', 'small', 'ghost']} aria-pressed={listen} onclick={toggleListen}>{listen ? '🔊 Sound on' : '🔈 Sound off'}</button>
	</div>

	<div class="screen">
		<div class="wf">
			<div class="cv" role="img" aria-label="Waterfall around 7.030 MHz, plus and minus 1 kilohertz. {explain}">
				<canvas bind:this={canvas} width={W} height={H} aria-hidden="true"></canvas>
			</div>
			<span class="zero" style:left="50%"></span>
			<span class="tl tiny">time ↓ (newest at the top)</span>
			{#if showChirp}<span class="ann chirp tiny">chirp: the note starts low and slides up each time the key goes down</span>{/if}
			{#if showClick}<span class="ann click tiny">key clicks: a splash across ±1 kHz at every edge</span>{/if}
		</div>
		<div class="axis mono">
			{#each [-1000, -500, 0, 500, 1000] as hz (hz)}
				<span style:left="{(xOf(hz) / W) * 100}%">{hz === 0 ? '0' : hz > 0 ? `+${hz === 1000 ? '1 k' : hz}` : hz === -1000 ? '−1 k' : `−${-hz}`}</span>
			{/each}
		</div>
		<p class="tiny muted axt">offset from 7.030 MHz (Hz)</p>
	</div>

	<p class="small said" aria-live="polite">{explain}</p>

	<ul class="missions">
		<li class={[achieved.send && 'done']}>{achieved.send ? '✓' : '○'} Send a few dots and dashes (4 key presses).</li>
		<li class={[achieved.bypass && 'done']}>{achieved.bypass ? '✓' : '○'} Make it chirp by bypassing the buffer (key it twice).</li>
		<li class={[achieved.battery && 'done']}>{achieved.battery ? '✓' : '○'} Make it chirp with a tired battery, buffer in (key it twice).</li>
		<li class={[achieved.clean && 'done']}>
			{achieved.clean ? '✓' : '○'} Make key clicks with hard edges (twice), then send twice cleanly: buffer in, regulated supply, shaped edges.
		</li>
	</ul>
</div>

<style>
	.blk {
		width: 100%;
		min-height: 3.1rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
		gap: 0.1rem;
		padding: 0.35rem 0.3rem;
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		font-size: 0.8rem;
		font-weight: 600;
		line-height: 1.2;
	}
	.blk.sag .volts {
		color: var(--bad);
	}
	.blk.pressed {
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.note {
		color: var(--muted);
		font-weight: 500;
	}
	.bad {
		color: var(--bad);
		font-weight: 600;
	}
	.switches {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.2rem;
		margin: 0.5rem 0;
	}
	.sw {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		flex-wrap: wrap;
	}
	.sw > .small {
		min-width: 3.6rem;
		color: var(--ink-2);
	}
	.keyrow {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
		margin: 0.6rem 0;
	}
	.key {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 7.5rem;
		height: 4rem;
		border-radius: 50% / 40%;
		border: 2px solid var(--ink-2);
		background: var(--surface-3);
		color: var(--ink);
		font: 800 1.1rem var(--font-sans);
		letter-spacing: 0.08em;
		cursor: pointer;
		user-select: none;
		touch-action: none;
		box-shadow: 0 4px 0 var(--line-strong);
		transition: transform 0.05s;
	}
	.key .tiny {
		font-weight: 500;
		letter-spacing: 0;
		color: var(--muted);
	}
	.key.is-down {
		transform: translateY(3px);
		box-shadow: 0 1px 0 var(--line-strong);
		background: var(--accent-soft);
		border-color: var(--accent);
	}
	.key:disabled {
		opacity: 0.6;
	}
	.screen {
		position: relative;
	}
	.wf {
		position: relative;
		border-radius: var(--radius-sm);
		overflow: hidden;
		line-height: 0;
		background: var(--night);
	}
	.cv {
		display: block;
	}
	canvas {
		width: 100%;
		height: auto;
		display: block;
	}
	.zero {
		position: absolute;
		top: 0;
		bottom: 0;
		border-left: 1px dashed color-mix(in srgb, var(--night-ink) 35%, transparent);
	}
	.tl,
	.ann {
		position: absolute;
		line-height: 1.25;
		color: var(--night-ink);
		background: color-mix(in srgb, var(--night) 75%, transparent);
		padding: 2px 6px;
		border-radius: 4px;
	}
	.tl {
		left: 6px;
		bottom: 6px;
	}
	.ann.chirp {
		left: 6px;
		top: 6px;
		max-width: 30%;
		border-left: 3px solid var(--series-2);
	}
	.ann.click {
		right: 6px;
		top: 6px;
		max-width: 30%;
		border-left: 3px solid var(--glow);
	}
	.axis {
		position: relative;
		height: 1.2rem;
		font-size: 0.7rem;
		color: var(--muted);
	}
	.axis span {
		position: absolute;
		transform: translateX(-50%);
		white-space: nowrap;
	}
	.axis span:first-child {
		transform: none;
	}
	.axis span:last-child {
		transform: translateX(-100%);
	}
	.axt {
		text-align: center;
		margin: 0;
	}
	.said {
		background: var(--surface-2);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.5rem 0 0.25rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		canvas {
			height: 200px;
		}
		.ann.chirp,
		.ann.click {
			max-width: 48%;
			font-size: 0.68rem;
		}
	}
</style>
