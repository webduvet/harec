<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { plotPath } from '#lib/waves/wave';
	import { signalWidth, reaches, NEIGHBOURS, VIEW_HALF, FAIR, RISES, type WideMode } from '#lib/waves/emc-models';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();
	/** phones show the drawings at about half size: bigger text, more room between rows, fewer tick labels */
	const narrow = useNarrow();
	const MODES: { id: WideMode; label: string }[] = [
		{ id: 'ssb', label: 'SSB voice' },
		{ id: 'cw', label: 'CW (Morse)' },
		{ id: 'fsk', label: 'FSK data' }
	];

	let mode = $state<WideMode>('cw');
	let rise = $state(2);
	let shaped = $state(false);
	let over = $state<Record<WideMode, boolean>>({ ssb: false, cw: false, fsk: false });

	const overdriven = $derived(over[mode]);
	const width = $derived(signalWidth({ mode, rise, shaped, overdriven }));
	const half = $derived(VIEW_HALF[mode]);
	const nbrs = $derived(NEIGHBOURS[mode].map((n) => ({ ...n, hit: reaches(width, n) })));
	const hits = $derived(nbrs.filter((n) => n.hit).length);

	function widthText(hz: number, m: WideMode): string {
		if (m === 'ssb') return hz > 7000 ? 'over 7 kHz' : 'about 2.7 kHz';
		if (m === 'fsk' && hz > 3000) return 'over 3 kHz';
		if (m === 'cw' && hz > 2000) return 'over 2 kHz';
		return hz >= 1000 ? `about ${+(hz / 1000).toFixed(1)} kHz` : `about ${hz} Hz`;
	}
	const wText = $derived(widthText(width, mode));
	const LIMIT_LABEL: Record<WideMode, string> = { ssb: 'fair share 2.7 kHz', cw: 'CW guideline 200 Hz', fsk: 'normal FSK 300 Hz' };
	/** how each neighbour is named in the middle of a sentence */
	const SAY: Record<string, string> = {
		'SSB chat below': 'the SSB chat below',
		'SSB net above': 'the SSB net above',
		'CW below': 'the CW station below',
		'CW above': 'the CW station above',
		'Data chat below': 'the data chat below',
		'Data chat above': 'the data chat above'
	};
	const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

	// ── panel 1: what you send ──
	const A = $derived(narrow.on ? { x0: 88, x1: 590, base: 108, top: 48, h: 148, head: 20 } : { x0: 40, x1: 590, base: 92, top: 24, h: 120, head: 16 });
	const AX = (t: number, span: number) => A.x0 + (t / span) * (A.x1 - A.x0);
	const AY = (v: number) => A.base - v * (A.base - A.top);
	const edge = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
	const sendPath = $derived.by(() => {
		if (mode === 'cw') {
			const r = overdriven ? rise / 3 : rise;
			const env = (ms: number) => {
				if (ms < 20 || ms > 112) return 0;
				if (r === 0) return 1;
				return Math.min(edge((ms - 20) / r), edge((112 - ms) / r));
			};
			return plotPath(env, 0, 130, (t) => AX(t, 130), AY, 900);
		}
		if (mode === 'ssb') {
			const voice = (ms: number) => {
				const syl = Math.max(0, Math.sin((ms / 600) * Math.PI * 5)) ** 1.5;
				const v = syl * (0.55 + 0.45 * Math.sin(ms * 0.9) * Math.sin(ms * 0.23));
				const g = overdriven ? v * 2.2 : v * 0.85;
				return Math.min(0.9, g);
			};
			return plotPath(voice, 0, 600, (t) => AX(t, 600), AY, 900);
		}
		// fsk: tone (mark = high, space = low) against time, 22 ms symbols
		const bits = [1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1];
		const tone = (ms: number) => {
			const i = Math.floor(ms / 22);
			const b = bits[Math.min(bits.length - 1, i)];
			if (!shaped) return b ? 0.8 : 0.2;
			const prev = bits[Math.max(0, i - 1)];
			const into = (ms - i * 22) / 6;
			const from = prev ? 0.8 : 0.2;
			const to = b ? 0.8 : 0.2;
			return from + (to - from) * edge(into);
		};
		return plotPath(tone, 0, 264, (t) => AX(t, 264), AY, 900);
	});

	// ── panel 2: spectrum strip ──
	const SX = (hz: number) => ((hz + half) / (2 * half)) * 600;
	/** rows of the spectrum strip: neighbour names, “hears you!” (phones only), your width, then the plot from ST down to SB */
	const L = $derived(
		narrow.on ? { name: 22, hear: 46, wt: 74, ST: 96, SB: 204, h: 234, fair: 228 } : { name: 16, hear: 16, wt: 37, ST: 52, SB: 136, h: 158, fair: 150 }
	);
	const SB = $derived(L.SB);
	const ST = $derived(L.ST);
	const SY = (v: number) => SB - v * (SB - ST);
	/** your signal's strength across the band (0–1): a core plus skirts out to the full width */
	function mine(hz: number): number {
		const a = Math.abs(hz);
		const fair = FAIR[mode];
		const core = mode === 'ssb' ? (a <= fair / 2 ? 0.9 : 0) : mode === 'fsk' ? Math.max(Math.exp(-(((a - 85) / 45) ** 2)), Math.exp(-(((a + 85) / 45) ** 2))) * 0.9 : 0.95 * Math.exp(-((a / 45) ** 2));
		const reach = width / 2;
		const skirtStart = mode === 'ssb' ? fair / 2 : mode === 'fsk' ? 150 : 40;
		let skirt = 0;
		if (a > skirtStart * 0.6 && a <= reach) skirt = 0.42 * (1 - (a - skirtStart) / Math.max(1, reach - skirtStart)) + 0.06;
		if (reach <= skirtStart) skirt = 0;
		return Math.max(core, Math.min(0.48, skirt));
	}
	const minePath = $derived.by(() => {
		const d = plotPath(mine, -half, half, SX, SY, 600);
		return `${d}L600 ${SB}L0 ${SB}Z`;
	});
	function theirs(n: { at: number; width: number }, hz: number): number {
		const a = Math.abs(hz - n.at);
		if (mode === 'ssb') return a <= n.width / 2 ? 0.6 : 0;
		if (mode === 'fsk') return 0.6 * Math.max(Math.exp(-(((hz - n.at - 85) / 45) ** 2)), Math.exp(-(((hz - n.at + 85) / 45) ** 2)));
		return 0.62 * Math.exp(-((a / 30) ** 2));
	}
	const nbrPaths = $derived(nbrs.map((n) => `${plotPath((hz) => theirs(n, hz), -half, half, SX, SY, 600)}L600 ${SB}L0 ${SB}Z`));
	const ticks = $derived.by(() => {
		const step = mode === 'ssb' ? 2000 : 500;
		const out: number[] = [];
		for (let t = -half; t <= half + 1; t += step) out.push(t);
		return out;
	});
	const tickText = (t: number) => (mode === 'ssb' ? `${t / 1000}` : `${t}`);
	/** on a phone, label only the ends, the middle and one tick either side */
	const NARROW_TICKS: Record<WideMode, number[]> = { ssb: [-6000, -2000, 0, 2000, 6000], cw: [-1500, -500, 0, 500, 1500], fsk: [-2000, -1000, 0, 1000, 2000] };
	const tickLabels = $derived(narrow.on ? ticks.filter((t) => NARROW_TICKS[mode].includes(t)) : ticks);
	const unit = $derived(mode === 'ssb' ? 'kHz from the middle of your signal' : 'Hz from the middle of your signal');

	// ── panel 3: live waterfall ──
	const WW = 600;
	const WH = 150;
	const hash = (a: number, b: number) => {
		const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
		return s - Math.floor(s);
	};
	const keyDown = (seed: number, r: number) => hash(seed, Math.floor(r / 4)) > 0.38;
	function row(r: number): Float32Array {
		const out = new Float32Array(WW);
		const add = (hz: number, v: number, spread = 1) => {
			const x = Math.round(SX(hz));
			for (let d = -spread; d <= spread; d++) if (x + d >= 0 && x + d < WW) out[x + d] += d === 0 ? v : v * 0.45;
		};
		const band = (lo: number, hi: number, v: (hz: number) => number) => {
			const x0 = Math.max(0, Math.floor(SX(lo)));
			const x1 = Math.min(WW - 1, Math.ceil(SX(hi)));
			for (let x = x0; x <= x1; x++) {
				const hz = (x / WW) * 2 * half - half;
				out[x] += v(hz);
			}
		};
		for (let x = 0; x < WW; x++) out[x] = 0.07 + 0.11 * hash(x, r);
		// neighbours
		nbrs.forEach((n, i) => {
			if (mode === 'cw') {
				if (keyDown(11 + i, r)) add(n.at, 0.75);
			} else if (mode === 'fsk') {
				const mark = hash(21 + i, Math.floor(r / 2)) > 0.5;
				add(n.at + (mark ? 85 : -85), 0.7);
			} else {
				const syl = Math.max(0, Math.sin(r * 0.31 + i * 2)) * (0.5 + 0.5 * hash(i + 5, Math.floor(r / 4)));
				band(n.at - n.width / 2, n.at + n.width / 2, (hz) => 0.55 * syl * (0.5 + 0.5 * hash(Math.round(hz / 40), r + i)));
			}
		});
		// you
		const reach = width / 2;
		if (mode === 'cw') {
			const now = keyDown(3, r);
			const before = keyDown(3, r - 1);
			if (now) add(0, 0.95);
			if (now !== before && reach > 100)
				band(-reach, reach, (hz) => 0.55 * (1 - Math.abs(hz) / reach) + 0.1);
		} else if (mode === 'fsk') {
			const sym = Math.floor(r / 2);
			const mark = hash(31, sym) > 0.5;
			add(mark ? 85 : -85, 0.95);
			const changed = mark !== hash(31, sym - 1) > 0.5 && r % 2 === 0;
			if (reach > 150) {
				band(-reach, reach, (hz) => (changed ? 0.5 * (1 - Math.abs(hz) / reach) + 0.12 : 0.07 * (1 - Math.abs(hz) / reach)));
			}
		} else {
			const syl = Math.max(0, Math.sin(r * 0.37)) * (0.55 + 0.45 * hash(7, Math.floor(r / 3)));
			band(-1350, 1350, (hz) => 0.8 * syl * (0.5 + 0.5 * hash(Math.round(hz / 40), r)));
			if (reach > 1400) band(-reach, reach, (hz) => (Math.abs(hz) > 1350 ? 0.5 * syl * syl * (1 - (Math.abs(hz) - 1350) / (reach - 1350)) * (0.6 + 0.4 * hash(Math.round(hz / 60), r + 3)) : 0));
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
		for (let x = 0; x < WW; x++) {
			const t = Math.max(0, Math.min(1, strip[x])) * (STOPS.length - 1);
			const i = Math.min(STOPS.length - 2, Math.floor(t));
			const f = t - i;
			const o = (y * WW + x) * 4;
			for (let c = 0; c < 3; c++) img.data[o + c] = Math.round(STOPS[i][c] + (STOPS[i + 1][c] - STOPS[i][c]) * f);
			img.data[o + 3] = 255;
		}
	}
	let canvas: HTMLCanvasElement | undefined = $state();
	let r = 0;
	$effect(() => {
		if (!canvas) return;
		void width; // repaint the history whenever the settings change
		void mode;
		const ctx = canvas.getContext('2d')!;
		const all = ctx.createImageData(WW, WH);
		for (let y = 0; y < WH; y++) paint(all, y, row(r - y));
		ctx.putImageData(all, 0, 0);
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const one = ctx.createImageData(WW, 1);
		const id = setInterval(() => {
			ctx.drawImage(canvas!, 0, 0, WW, WH - 1, 0, 1, WW, WH - 1);
			paint(one, 0, row(++r));
			ctx.putImageData(one, 0, 0);
		}, 80);
		return () => clearInterval(id);
	});

	// ── missions ──
	let achieved = $state<Record<string, boolean>>({});
	const MISSIONS = [
		{ id: 'clicks', text: 'Key clicks: send CW with edges so sharp that both neighbours hear you.', test: () => mode === 'cw' && hits === 2 },
		{ id: 'cw', text: 'Clean CW: shape your keying to fit inside the 200 Hz guideline.', test: () => mode === 'cw' && width <= 200 && !overdriven },
		{ id: 'ssb', text: 'Splatter: turn the SSB mic gain far too high. How wide is it now?', test: () => mode === 'ssb' && overdriven },
		{ id: 'fsk', text: 'Clean data: bring the FSK signal back to about 300 Hz.', test: () => mode === 'fsk' && shaped && !overdriven }
	];
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const status = $derived.by(() => {
		const who = nbrs.filter((n) => n.hit).map((n) => SAY[n.name] ?? n.name);
		const heard = who.length ? ` ${cap(who.join(' and '))} ${who.length > 1 ? 'hear' : 'hears'} you on their frequency.` : ' Your neighbours hear nothing of you.';
		if (mode === 'cw') {
			const base = `Your CW is ${wText} wide.`;
			if (overdriven) {
				const edges = rise === 0 ? 'On top of switching instantly, the overdriven amplifier' : `The overdriven amplifier squares off your ${rise} ms keying edges and`;
				return { kind: 'bad', text: `${base} ${edges} spreads the signal out.${heard}` };
			}
			if (width <= 200) return { kind: 'good', text: `${base} Inside the 200 Hz guideline: smooth ${rise} ms edges, no clicks.${heard}` };
			return { kind: 'bad', text: `${base} That’s wider than the 200 Hz guideline: ${rise === 0 ? 'switching instantly' : `${rise} ms edges`} make${rise === 0 ? 's' : ''} a click at every key press and release.${heard}` };
		}
		if (mode === 'ssb') {
			if (overdriven)
				return {
					kind: 'bad',
					text: `Splatter: your voice is ${wText} wide instead of 2.7 kHz.${heard} To them it sounds like a loud, distorted, pulsing echo they can’t understand.`
				};
			return { kind: 'good', text: `A clean voice signal, ${wText} wide: a fair share of the band.${heard}` };
		}
		if (overdriven)
			return { kind: 'bad', text: shaped ? `Overdriven: even well-shaped data spreads to ${wText}.${heard}` : `Overdriven and not shaped at all: the signal is ${wText} wide.${heard}` };
		if (!shaped) return { kind: 'bad', text: `Every sudden jump between the two tones sprays clicks: the signal is ${wText} wide.${heard}` };
		return { kind: 'good', text: `Smooth changes between the tones: ${wText} wide, as it should be.${heard}` };
	});
	const aria = $derived(`Your ${MODES.find((m) => m.id === mode)!.label} signal is ${wText} wide. ${nbrs.map((n) => `${n.name}: ${n.hit ? 'hears you' : 'clear'}`).join('; ')}.`);
</script>

<div class="ck">
	<div class="row" style="--gap: 0.4rem" role="group" aria-label="Mode">
		{#each MODES as m (m.id)}
			<button class={['btn', 'small', mode === m.id && 'primary']} aria-pressed={mode === m.id} onclick={() => (mode = m.id)}><span><AbbrText text={m.label} interactive={false} /></span></button>
		{/each}
	</div>
	<div class="controls">
		{#if mode === 'cw'}
			<div class="grp" role="group" aria-label="Rise and fall time">
				<span class="small"><b>Rise and fall time</b></span>
				<div class="row" style="--gap: 0.3rem">
					{#each RISES as t (t)}
						<button class={['btn', 'small', rise === t && 'primary']} aria-pressed={rise === t} onclick={() => (rise = t)}>{t === 0 ? 'instant' : `${t} ms`}</button>
					{/each}
				</div>
			</div>
		{:else if mode === 'fsk'}
			<div class="grp">
				<span class="small"><b>Pulse shaping</b></span>
				<div class="row" style="--gap: 0.3rem">
					<button class={['btn', 'small', shaped && 'primary']} aria-pressed={shaped} onclick={() => (shaped = true)}>on</button>
					<button class={['btn', 'small', !shaped && 'primary']} aria-pressed={!shaped} onclick={() => (shaped = false)}>off</button>
				</div>
			</div>
		{/if}
		<div class="grp">
			<span class="small"><b>{mode === 'ssb' ? 'Mic gain' : 'Amplifier drive'}</b></span>
			<div class="row" style="--gap: 0.3rem">
				<button class={['btn', 'small', !overdriven && 'primary']} aria-pressed={!overdriven} onclick={() => (over[mode] = false)}>sensible</button>
				<button class={['btn', 'small', overdriven && 'primary']} aria-pressed={overdriven} onclick={() => (over[mode] = true)}
					>{mode === 'ssb' ? 'far too high' : 'overdriven'}</button
				>
			</div>
		</div>
	</div>

	<h4 class="small">What you send</h4>
	<svg viewBox="0 0 600 {A.h}" role="img" aria-label="What you send: {mode === 'cw' ? `one key press with ${rise} ms edges` : mode === 'ssb' ? 'a burst of speech' : 'data jumping between two tones'}">
		<line x1={A.x0} y1={A.base} x2={A.x1} y2={A.base} class="axis" />
		{#if mode === 'ssb'}
			<line x1={A.x0} y1={AY(0.9)} x2={A.x1} y2={AY(0.9)} class="limit" />
			<text x={A.x1} y={AY(0.9) - 4} class="lim-t" text-anchor="end">amplifier’s limit</text>
		{/if}
		<path d={sendPath} class={['send', overdriven && 'hot']} />
		{#if mode === 'cw'}
			{#if rise > 0 && !overdriven}
				<path d="M{AX(20, 130)} {A.base + 12} v4 H{AX(20 + rise, 130)} v-4" class="bracket" />
				<text x={AX(20 + rise, 130) + 4} y={A.base + 20 + (narrow.on ? 6 : 0)} class="br-t">rise time {rise} ms</text>
				<path d="M{AX(112 - rise, 130)} {A.base + 12} v4 H{AX(112, 130)} v-4" class="bracket" />
				<text x={AX(112 - rise, 130) - 4} y={A.base + 20 + (narrow.on ? 6 : 0)} class="br-t" text-anchor="end">fall time {rise} ms</text>
			{:else if overdriven}
				<text x={AX(66, 130)} y={AY(1) - 8} class="hot-t" text-anchor="middle">{narrow.on ? 'overdrive sharpens corners' : 'overdrive sharpens the corners'}</text>
			{:else}
				<text x={AX(66, 130)} y={AY(1) - 8} class="hot-t" text-anchor="middle">{narrow.on ? 'instant: sharp corners' : 'switched instantly: sharp corners'}</text>
			{/if}
			<text x="6" y={A.head} class="ax-t">carrier strength</text>
			<text x={A.x1} y={A.head} class="ax-t" text-anchor="end">0–130 ms</text>
		{:else if mode === 'ssb'}
			{#if overdriven}<text x={AX(300, 600)} y={narrow.on ? AY(0.9) - 10 : A.head} class="hot-t" text-anchor="middle">{narrow.on ? 'peaks squashed flat' : 'peaks squashed flat against the limit'}</text>{/if}
			<text x="6" y={A.head} class="ax-t">voice strength</text>
			<text x={A.x1} y={A.base + 20 + (narrow.on ? 6 : 0)} class="ax-t" text-anchor="end">0–600 ms</text>
		{:else}
			<text x="6" y={AY(0.8) + (narrow.on ? 7 : 4)} class="ax-t">tone A</text>
			<text x="6" y={AY(0.2) + (narrow.on ? 7 : 4)} class="ax-t">tone B</text>
			<text x={A.x1} y={A.base + 20 + (narrow.on ? 6 : 0)} class="ax-t" text-anchor="end">{shaped ? 'smooth changes' : 'sudden jumps'} · 0–264 ms</text>
		{/if}
	</svg>

	<h4 class="small">Your signal and the neighbours</h4>
	<div class="stack">
		<svg viewBox="0 0 600 {L.h}" role="img" aria-label={aria}>
			<rect x={SX(-FAIR[mode] / 2)} y={ST - 6} width={SX(FAIR[mode] / 2) - SX(-FAIR[mode] / 2)} height={SB - ST + 6} class="fair" />
			<text x={SX(0)} y={L.fair} class="fair-t" text-anchor="middle">{LIMIT_LABEL[mode]}</text>
			{#each nbrPaths as d, i (i)}<path {d} class="nbr" />{/each}
			<path d={minePath} class={['mine', width > FAIR[mode] * 1.01 && 'wide']} />
			<line x1="0" y1={SB} x2="600" y2={SB} class="axis" />
			{#each nbrs as n (n.name)}
				{#if narrow.on}
					<text x={SX(n.at)} y={L.name} class={['n-t', n.hit && 'hit']} text-anchor="middle">{n.name.replace('Data chat', 'Data')}</text>
					{#if n.hit}<text x={SX(n.at)} y={L.hear} class="n-t hit" text-anchor="middle">hears you!</text>{/if}
				{:else}
					<text x={SX(n.at)} y={L.name} class={['n-t', n.hit && 'hit']} text-anchor="middle">{n.name}{n.hit ? ': hears you!' : ''}</text>
				{/if}
			{/each}
			<!-- how wide you are: the label sits above the bracket, in its own row -->
			<path d="M{Math.max(2, SX(-width / 2))} {ST - 4} v-6 H{Math.min(598, SX(width / 2))} v6" class={['bracket', width > FAIR[mode] * 1.01 && 'bad']} />
			<text x={SX(0)} y={L.wt} class={['w-t', width > FAIR[mode] * 1.01 && 'bad']} text-anchor="middle">{wText} wide</text>
			{#each ticks as t (t)}
				<line x1={SX(t)} y1={SB} x2={SX(t)} y2={SB + 3} class="axis" />
			{/each}
		</svg>
		<canvas bind:this={canvas} width={WW} height={WH} aria-label="Waterfall: time runs downwards, frequency across. {aria}"></canvas>
		<div class="ticks mono">
			{#each tickLabels as t (t)}<span style:left="{(SX(t) / 600) * 100}%">{tickText(t)}</span>{/each}
		</div>
		<p class="tiny muted unit">{unit}. The waterfall scrolls down: each new line is the newest moment.</p>
	</div>

	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>
	<p class="tiny muted">Widths are rounded teaching values built from typical figures; “overdriven” is shown as about four times wider.</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.4rem;
		margin-top: 0.6rem;
	}
	.grp {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.grp .row {
		flex-wrap: wrap;
	}
	h4 {
		margin: 0.8rem 0 0.2rem;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.axis {
		stroke: var(--line-strong);
	}
	.ax-t {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.limit {
		stroke: var(--bad);
		stroke-dasharray: 6 4;
	}
	.lim-t,
	.hot-t {
		font: 700 10.5px var(--font-sans);
		fill: var(--bad);
	}
	.send {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
	}
	.send.hot {
		stroke: var(--bad);
	}
	.bracket {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.3;
	}
	.bracket.bad {
		stroke: var(--bad);
	}
	.br-t {
		font: 600 10px var(--font-sans);
		fill: var(--ink-2);
	}
	.stack {
		position: relative;
	}
	.fair {
		fill: var(--ok-soft);
	}
	.fair-t {
		font: 700 10px var(--font-sans);
		fill: var(--ok);
	}
	.nbr {
		fill: color-mix(in srgb, var(--series-3) 35%, transparent);
		stroke: var(--series-3);
		stroke-width: 1.5;
	}
	.mine {
		fill: color-mix(in srgb, var(--series) 30%, transparent);
		stroke: var(--series);
		stroke-width: 2;
	}
	.mine.wide {
		fill: color-mix(in srgb, var(--series-2) 28%, transparent);
		stroke: var(--series-2);
		stroke-dasharray: 5 3;
	}
	.n-t {
		font: 700 10.5px var(--font-sans);
		fill: var(--series-3);
	}
	.n-t.hit {
		fill: var(--bad);
	}
	.w-t {
		font: 800 11px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.w-t.bad {
		fill: var(--bad);
	}
	canvas {
		width: 100%;
		height: auto;
		display: block;
		margin-top: 2px;
		border-radius: var(--radius-sm);
		background: #0b1020;
	}
	.ticks {
		position: relative;
		height: 1.1rem;
		font-size: 0.7rem;
		color: var(--muted);
	}
	.ticks span {
		position: absolute;
		transform: translateX(-50%);
		white-space: nowrap;
	}
	.ticks span:first-child {
		transform: none;
	}
	.ticks span:last-child {
		transform: translateX(-100%);
	}
	.unit {
		margin: 0;
	}
	@media (max-width: 640px) {
		.ax-t,
		.br-t {
			font-size: 20px;
		}
		.lim-t,
		.hot-t,
		.fair-t {
			font-size: 21px;
		}
		.n-t,
		.w-t {
			font-size: 22px;
		}
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0.2rem;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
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
</style>
