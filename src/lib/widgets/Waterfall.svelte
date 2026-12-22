<script lang="ts">
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';

	const w = useWidget();
	const W = 600;
	const H = 240;
	const SPANS = [200, 50, 20]; // kHz across the screen
	const LO = 7.0; // MHz: the furthest you can pan
	const HI = 7.25;

	type Kind = 'cw' | 'ssb' | 'data' | 'am';
	interface Sig {
		kind: Kind;
		f: number; // MHz: CW tone, SSB suppressed carrier (lower sideband below it), data cluster start, AM carrier
		level: number;
		seed: number;
	}
	const SIGNALS: Sig[] = [
		{ kind: 'cw', f: 7.0245, level: 0.9, seed: 1 },
		{ kind: 'cw', f: 7.0312, level: 0.6, seed: 2 },
		{ kind: 'cw', f: 7.0388, level: 0.75, seed: 3 },
		{ kind: 'data', f: 7.0745, level: 0.7, seed: 4 },
		{ kind: 'ssb', f: 7.093, level: 0.85, seed: 5 },
		{ kind: 'ssb', f: 7.128, level: 0.65, seed: 6 },
		{ kind: 'ssb', f: 7.162, level: 0.9, seed: 7 },
		{ kind: 'am', f: 7.205, level: 1, seed: 8 }
	];
	const NAMES: Record<Kind, string> = {
		cw: 'a Morse code (CW) signal: one very narrow line, switching on and off',
		ssb: 'someone talking on SSB: a band about 3 kHz wide that flickers with their voice',
		data: 'digital data signals: a cluster of narrow tones, starting and stopping together',
		am: 'a broadcast station (AM): a steady carrier line with a voice band on each side, about 9 kHz wide in all'
	};
	/** how far (kHz) either side of `f` a click still counts as hitting the signal */
	const REACH: Record<Kind, [number, number]> = { cw: [-0.4, 0.4], ssb: [-3, 0.2], data: [-0.3, 3.2], am: [-4.8, 4.8] };

	// cheap repeatable pseudo-random numbers
	const hash = (a: number, b: number) => {
		const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
		return s - Math.floor(s);
	};

	let span = $state(200);
	let centre = $state(7.12);
	let picked = $state<number | null>(null);
	const f0 = $derived(Math.max(LO, Math.min(HI - span / 1000, centre - span / 2000)));
	const pxPerKHz = $derived(W / span);
	const toX = (mhz: number) => (mhz - f0) * 1000 * pxPerKHz;

	/** strength of every pixel column for time step r, at the current zoom */
	function row(r: number): Float32Array {
		const out = new Float32Array(W);
		const k = pxPerKHz;
		const add = (x: number, v: number) => {
			const i = Math.round(x);
			if (i >= 0 && i < W) out[i] += v;
		};
		const line = (x: number, v: number) => {
			// a narrow tone: 1 px when zoomed out, a little wider (still thin) when zoomed in
			const half = Math.max(0, Math.round(k * 0.03));
			for (let d = -half - 1; d <= half + 1; d++) add(x + d, Math.abs(d) <= half ? v : v * 0.4);
		};
		for (let x = 0; x < W; x++) out[x] = 0.08 + 0.12 * hash(x, r);
		for (const s of SIGNALS) {
			const cx = toX(s.f);
			if (cx < -6 * k || cx > W + 6 * k) continue;
			if (s.kind === 'cw') {
				if (hash(s.seed, Math.floor(r / 3)) > 0.42) line(cx, s.level);
			} else if (s.kind === 'data') {
				const slot = Math.floor(r / 40);
				if (slot % 2 === 0)
					for (let t = 0; t < 7; t++) {
						if (hash(t + 3, slot) < 0.25) continue; // not every station transmits every slot
						const tone = Math.floor(hash(t + 9, r >> 2) * 8) * 0.00625; // 8-tone FSK, 6.25 Hz apart
						line(toX(s.f + (0.15 + t * 0.4) / 1000 + tone / 1000), s.level * (0.6 + 0.4 * hash(t, slot)));
					}
			} else if (s.kind === 'ssb') {
				if (hash(s.seed, Math.floor(r / 25)) <= 0.3) continue; // pause between overs
				const syll = Math.max(0, Math.sin(r * 0.33 + s.seed)) * (0.5 + 0.5 * hash(s.seed, Math.floor(r / 4)));
				const x0 = Math.floor(toX(s.f - 0.0028));
				const x1 = Math.ceil(toX(s.f - 0.0003));
				for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
					const audio = (s.f - (f0 + x / k / 1000)) * 1000; // kHz below the carrier = audio pitch
					const shape = audio < 0.3 || audio > 2.8 ? 0 : 1 - 0.55 * ((audio - 0.3) / 2.5);
					out[x] += s.level * syll * shape * (0.55 + 0.45 * hash(x, r + s.seed));
				}
			} else {
				line(cx, s.level * 1.2);
				const syll = 0.35 + 0.65 * Math.abs(Math.sin(r * 0.21));
				const reach = Math.round(4.5 * k);
				for (let d = Math.max(1, Math.round(0.1 * k)); d <= reach; d++) {
					const v = s.level * 0.5 * syll * (1 - d / (reach + 1)) * (0.6 + 0.4 * hash(d, r));
					add(cx + d, v);
					add(cx - d, v);
				}
			}
		}
		return out;
	}

	// colour map for strength 0…1+: dark → blue → amber → near-white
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

	let canvas: HTMLCanvasElement | undefined = $state();
	let r = 0;

	$effect(() => {
		if (!canvas) return;
		void f0; // re-run on zoom/pan: redraw the whole history at the new scale
		void pxPerKHz;
		const ctx = canvas.getContext('2d')!;
		const all = ctx.createImageData(W, H);
		for (let y = 0; y < H; y++) paint(all, y, row(r - y)); // newest at the top
		ctx.putImageData(all, 0, 0);
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const one = ctx.createImageData(W, 1);
		const id = setInterval(() => {
			ctx.drawImage(canvas!, 0, 0, W, H - 1, 0, 1, W, H - 1); // slide everything down one line
			paint(one, 0, row(++r));
			ctx.putImageData(one, 0, 0);
		}, 90);
		return () => clearInterval(id);
	});

	let found = $state<Partial<Record<Kind, boolean>>>({});
	let message = $state('Click on a signal to identify it. Zoom in to see its shape.');
	let hoverX = $state<number | null>(null);

	function identify(e: MouseEvent) {
		const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
		const x = ((e.clientX - rect.left) / rect.width) * W;
		const f = f0 + x / pxPerKHz / 1000;
		picked = f;
		const slack = 3 / pxPerKHz; // a few pixels either way, in kHz
		const hit = SIGNALS.find((s) => {
			const d = (f - s.f) * 1000;
			return d >= REACH[s.kind][0] - slack && d <= REACH[s.kind][1] + slack;
		});
		if (hit) {
			found[hit.kind] = true;
			message = `${f.toFixed(4)} MHz: ${NAMES[hit.kind]}.`;
		} else message = `${f.toFixed(4)} MHz: just background noise here.`;
		if ((['cw', 'ssb', 'data', 'am'] as Kind[]).every((k) => found[k])) w.complete();
	}
	function zoom(dir: 1 | -1) {
		const i = Math.max(0, Math.min(SPANS.length - 1, SPANS.indexOf(span) + dir));
		if (picked !== null) centre = picked;
		span = SPANS[i];
	}
	const ticks = $derived.by(() => {
		const step = span >= 200 ? 40 : span >= 50 ? 10 : 5; // kHz
		const first = Math.ceil((f0 * 1000) / step) * step;
		const out: number[] = [];
		for (let k = first; k <= f0 * 1000 + span + 1e-9; k += step) out.push(k / 1000);
		return out;
	});
	const edgeX = $derived(toX(7.2));
	const pickX = $derived(picked === null ? null : toX(picked));
</script>

<div class="wf">
	<div class="row bar" style="--gap: 0.5rem">
		<span class="small">Showing <b class="mono">{span} kHz</b> of spectrum around the 40 m band</span>
		<button class="btn small" onclick={() => zoom(1)} disabled={span === SPANS.at(-1)}>＋ Zoom in{picked !== null ? ' on the cursor' : ''}</button>
		<button class="btn small ghost" onclick={() => zoom(-1)} disabled={span === SPANS[0]}>－ Zoom out</button>
	</div>
	<div class="screen">
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div
			class="hit"
			onclick={identify}
			onpointermove={(e) => {
				const b = e.currentTarget.getBoundingClientRect();
				hoverX = ((e.clientX - b.left) / b.width) * 100;
			}}
			onpointerleave={() => (hoverX = null)}
		>
			<canvas bind:this={canvas} width={W} height={H} aria-label="Waterfall display around the 40 m band, {f0.toFixed(3)} to {(f0 + span / 1000).toFixed(3)} MHz"></canvas>
			{#if hoverX !== null}<span class="cursor" style:left="{hoverX}%"></span>{/if}
			{#if pickX !== null && pickX >= 0 && pickX <= W}<span class="pick" style:left="{(pickX / W) * 100}%"></span>{/if}
			{#if edgeX > 0 && edgeX < W}
				<div class="band-edge" style:left="{(edgeX / W) * 100}%"><span>end of 40 m amateur band →</span></div>
			{/if}
		</div>
		<div class="axis mono">
			{#each ticks as t (t)}<span style:left="{(toX(t) / W) * 100}%">{t.toFixed(span >= 200 ? 2 : 3)}</span>{/each}
		</div>
	</div>
	<p class="tiny muted">
		Frequency (MHz) runs across. Each new line appears at the top and slides down, so the picture shows the last 20 seconds or so. Brighter =
		stronger.
	</p>
	<p class="small said" aria-live="polite"><AbbrText text={message} /></p>
	<ul class="missions">
		<li class={{ done: found.cw }}>{found.cw ? '✓' : '○'} <AbbrText text="Find a Morse code (CW) signal." /></li>
		<li class={{ done: found.ssb }}>{found.ssb ? '✓' : '○'} <AbbrText text="Find someone talking (SSB voice)." /></li>
		<li class={{ done: found.data }}>{found.data ? '✓' : '○'} Find the digital data signals.</li>
		<li class={{ done: found.am }}>{found.am ? '✓' : '○'} Find the broadcast station.</li>
	</ul>
</div>

<style>
	.bar {
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 0.5rem;
	}
	.bar .small {
		margin-right: auto;
	}
	.screen {
		position: relative;
		padding-bottom: 1.4rem;
	}
	.hit {
		position: relative;
		cursor: crosshair;
		border-radius: var(--radius-sm);
		overflow: hidden;
		line-height: 0;
	}
	canvas {
		width: 100%;
		height: auto;
		background: #0b1020;
		display: block;
	}
	.cursor,
	.pick {
		position: absolute;
		top: 0;
		bottom: 0;
		width: 0;
		pointer-events: none;
	}
	.cursor {
		border-left: 1px dashed rgba(255, 255, 255, 0.6);
	}
	.pick {
		border-left: 2px solid #ff5a5a;
	}
	.axis {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 1.3rem;
		font-size: 0.7rem;
		color: var(--muted);
	}
	.axis span {
		position: absolute;
		transform: translateX(-50%);
		white-space: nowrap;
	}
	.band-edge {
		position: absolute;
		top: 0;
		bottom: 0;
		border-left: 2px dashed rgba(255, 255, 255, 0.55);
		pointer-events: none;
	}
	.band-edge span {
		position: absolute;
		top: 4px;
		right: 6px;
		white-space: nowrap;
		font-size: 0.68rem;
		line-height: 1.2;
		color: #fff;
		background: rgba(0, 0, 0, 0.5);
		padding: 1px 5px;
		border-radius: 4px;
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
</style>
