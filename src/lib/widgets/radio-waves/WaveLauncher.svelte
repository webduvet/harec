<script lang="ts">
	import { onMount } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { psi, sampleGrid, contour, extrema, circulation, voltageAt, currentAt } from '#lib/waves/radio-waves-field';

	const w = useWidget();

	// stage geometry: distances in wavelengths, the antenna in the middle (or near the left edge on a narrow screen)
	const H = 360;
	const XR = 1.75; // how far out the field is worked out, λ
	const PX = 320 / XR; // pixels per wavelength
	const ZR = H / 2 / PX;
	let cw = $state(0);
	const narrow = $derived(cw > 0 && cw < 560);
	const VX0 = $derived(narrow ? -0.42 : -XR);
	const W = $derived(Math.round((XR - VX0) * PX));
	const AX = $derived(-VX0 * PX); // x of the antenna on screen
	const sx = (x: number) => (x - VX0) * PX;
	const sz = (z: number) => H / 2 - z * PX;
	const ANT = 0.08; // half-length of the (short) antenna, λ: also the masked disc round it
	const LEVELS = [0.15, 0.45, 0.75, 1.3, 2.2, 3.5];
	const NX = 141;
	const NZ = 121; // odd, so the middle row is exactly z = 0 (fine enough to show lines closing right beside the wire)
	const PROBE = 1.25;
	const SPEED = 90; // degrees of AC per second while playing: one cycle every 4 s
	const STEP = 22.5; // one sixteenth of a cycle

	// time is counted in degrees of the AC since the start (keeps growing); phase = time mod 360
	let t = $state(45);
	let playing = $state(false);
	let events = $state<{ t: number; on: boolean }[]>([]);
	const acOn = $derived(events.length ? events[events.length - 1].on : true);
	const phase = $derived(((t % 360) + 360) % 360);
	const V = $derived(acOn ? voltageAt(phase) : 0);
	const I = $derived(acOn ? currentAt(phase) : 0);

	const smooth = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
	const WIDTH = 16; // degrees: how soft the edge of a switched-on or switched-off wave is
	/** 1 where the antenna was on when this bit of field left it (time t − r/c), 0 where it was off */
	function on(r: number, now: number, evs: { t: number; on: boolean }[]): number {
		const tau = now - r * 360;
		let m = 1;
		for (const e of evs) m += (e.on ? 1 : -1) * smooth((tau - e.t) / WIDTH + 0.5);
		return Math.max(0, Math.min(1, m));
	}

	// ── the field ──────────────────────────────────────────────────────
	const grid = $derived.by(() => {
		const now = t;
		const evs = events;
		return sampleGrid(
			(x, z) => {
				const r = Math.hypot(x, z);
				if (r < ANT) return NaN;
				const m = evs.length ? on(r, now, evs) : 1;
				return m ? m * psi(x, z, now) : 0;
			},
			0,
			XR,
			NX,
			-ZR,
			ZR,
			NZ
		);
	});
	const loops = $derived(
		extrema(grid, 0.35, 4)
			.filter((p) => p.x > 0.12 && p.x < XR - 0.08 && Math.abs(p.z) < ZR - 0.08)
			// a loop cut by a switched wave front is not a whole loop: no symbol there (its inner and outer sides must both
			// have left the antenna with the AC in the same state)
			.filter((p) => {
				if (!events.length) return true;
				const r = Math.hypot(p.x, p.z);
				return [r - 0.2, r, r + 0.2].every((q) => on(Math.max(0, q), t, events) > 0.97);
			})
			.map((p) => ({ ...p, turn: circulation(p.x, p.z, t) }))
	);
	/** where the field lines cross the middle line, with the way the field points there (up or down) */
	const arrows = $derived.by(() => {
		const row = (NZ - 1) / 2;
		const out: { x: number; up: boolean }[] = [];
		const dx = XR / (NX - 1);
		for (let i = 1; i < NX; i++) {
			const a = grid.v[row * NX + i - 1];
			const b = grid.v[row * NX + i];
			if (Number.isNaN(a + b)) continue;
			for (const L of [0.45, -0.45]) {
				if ((a - L) * (b - L) < 0) {
					const x = (i - 1 + (L - a) / (b - a)) * dx;
					if (x > 0.14 && Math.abs(x - PROBE) > 0.07) out.push({ x, up: b > a });
				}
			}
		}
		return out;
	});
	const probeNorm = (() => {
		let m = 0;
		for (let p = 0; p < 360; p += 5) {
			const h = 1e-4;
			m = Math.max(m, Math.abs((psi(PROBE + h, 0, p) - psi(PROBE - h, 0, p)) / (2 * h) / PROBE));
		}
		return m;
	})();
	const probe = $derived.by(() => {
		const row = (NZ - 1) / 2;
		const i = Math.round((PROBE / XR) * (NX - 1));
		const dx = XR / (NX - 1);
		return (grid.v[row * NX + i + 1] - grid.v[row * NX + i - 1]) / (2 * dx) / PROBE / probeNorm;
	});
	/**
	 * Around a zero of the voltage, the newest loop: the one nearest the wire, with the lines that are closing round it
	 * (all the lines of its colour within about half a wavelength of its centre).
	 */
	const fresh = $derived.by(() => {
		if (!acOn || Math.abs(V) >= 0.4) return null;
		const c = loops.filter((p) => Math.abs(p.z) < 0.15).sort((a, b) => a.x - b.x)[0];
		if (!c || c.x > 0.8) return null;
		const sign = Math.sign(c.v);
		const lim = c.x + 0.45;
		const segs: number[] = [];
		let top = 0;
		for (const L of LEVELS) {
			if (L >= Math.abs(c.v)) continue;
			const s = contour(grid, sign * L);
			for (let k = 0; k < s.length; k += 4) {
				if (Math.hypot(s[k], s[k + 1]) < lim && Math.hypot(s[k + 2], s[k + 3]) < lim) {
					segs.push(s[k], s[k + 1], s[k + 2], s[k + 3]);
					top = Math.max(top, s[k + 1], s[k + 3]);
				}
			}
		}
		return segs.length ? { x: c.x, sign, segs, top } : null;
	});
	const lastSwitch = $derived(events.length ? events[events.length - 1] : null);
	const front = $derived(lastSwitch ? (t - lastSwitch.t) / 360 : null);

	// ── drawing (canvas for the lines, an SVG layer on top for labels) ──
	let canvas = $state<HTMLCanvasElement>();
	let colours = $state({ pos: [37, 125, 224], neg: [244, 114, 48] });

	function readColours() {
		if (!canvas) return;
		const cs = getComputedStyle(canvas);
		const rgb = (name: string, fallback: number[]) => {
			const v = cs.getPropertyValue(name).trim();
			const m = /^#([0-9a-f]{6})$/i.exec(v);
			return m ? [0, 2, 4].map((k) => parseInt(m[1].slice(k, k + 2), 16)) : fallback;
		};
		colours = { pos: rgb('--series', [37, 125, 224]), neg: rgb('--series-2', [244, 114, 48]) };
	}

	let tint: HTMLCanvasElement | undefined;
	function draw() {
		if (!canvas) return;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
			canvas.width = W * dpr;
			canvas.height = H * dpr;
		}
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, W, H);
		const g = grid;
		const { pos, neg } = colours;

		// soft background tint: blue where ψ > 0, orange where ψ < 0
		tint ??= document.createElement('canvas');
		const tw = 2 * NX - 1;
		tint.width = tw;
		tint.height = NZ;
		const tctx = tint.getContext('2d')!;
		const img = tctx.createImageData(tw, NZ);
		for (let j = 0; j < NZ; j++) {
			for (let i = 0; i < NX; i++) {
				const v = g.v[j * NX + i];
				if (Number.isNaN(v)) continue;
				const c = v > 0 ? pos : neg;
				const a = Math.min(1, Math.abs(v) / 1.1) * 0.2 * 255;
				for (const col of [NX - 1 + i, NX - 1 - i]) {
					const o = ((NZ - 1 - j) * tw + col) * 4;
					img.data[o] = c[0];
					img.data[o + 1] = c[1];
					img.data[o + 2] = c[2];
					img.data[o + 3] = a;
				}
			}
		}
		tctx.putImageData(img, 0, 0);
		ctx.imageSmoothingEnabled = true;
		const cx = (PX * XR) / (NX - 1); // one grid step in pixels
		const cz = (PX * 2 * ZR) / (NZ - 1);
		ctx.drawImage(tint, 0, 0, tw, NZ, sx(-XR) - cx / 2, -cz / 2, tw * cx, NZ * cz);

		// field lines
		ctx.lineWidth = 1.7;
		ctx.lineCap = 'round';
		for (const sign of [1, -1]) {
			ctx.beginPath();
			for (const L of LEVELS) {
				const s = contour(g, sign * L);
				for (let k = 0; k < s.length; k += 4) {
					for (const m of [1, -1]) {
						ctx.moveTo(sx(m * s[k]), sz(s[k + 1]));
						ctx.lineTo(sx(m * s[k + 2]), sz(s[k + 3]));
					}
				}
			}
			const c = sign > 0 ? pos : neg;
			ctx.strokeStyle = `rgb(${c[0]} ${c[1]} ${c[2]})`;
			ctx.stroke();
		}

		// the newest loop, drawn bold so the moment it closes and leaves is easy to see
		const f = fresh;
		if (f) {
			ctx.beginPath();
			for (let k = 0; k < f.segs.length; k += 4) {
				for (const m of [1, -1]) {
					ctx.moveTo(sx(m * f.segs[k]), sz(f.segs[k + 1]));
					ctx.lineTo(sx(m * f.segs[k + 2]), sz(f.segs[k + 3]));
				}
			}
			const c = f.sign > 0 ? pos : neg;
			ctx.lineWidth = 3.6;
			ctx.strokeStyle = `rgb(${c[0]} ${c[1]} ${c[2]})`;
			ctx.stroke();
		}
	}

	$effect(() => {
		void grid;
		void fresh;
		void colours;
		void W;
		draw();
	});

	onMount(() => {
		readColours();
		const mq = matchMedia('(prefers-color-scheme: dark)');
		const onScheme = () => readColours();
		mq.addEventListener('change', onScheme);
		return () => {
			mq.removeEventListener('change', onScheme);
			playing = false;
		};
	});

	$effect(() => {
		if (!playing) return;
		let raf = 0;
		let last = performance.now();
		const tick = (now: number) => {
			t += (Math.min(100, now - last) / 1000) * SPEED;
			last = now;
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	// ── missions ───────────────────────────────────────────────────────
	const near = (p: number, targets: number[], tol: number) => targets.some((a) => Math.abs(((p - a + 540) % 360) - 180) <= tol);
	let spacing = $state<string | null>(null);
	const MISSIONS = [
		{
			id: 'peak',
			text: 'Pause at the moment the voltage between the ends of the wire is greatest.',
			aha: 'The electrons stand still for an instant: no current. The lines nearest the wire end on it, like a static field.',
			test: () => !playing && acOn && near(phase, [90, 270], 12)
		},
		{
			id: 'free',
			text: 'Pause at the moment a loop breaks free from the wire.',
			aha: 'Voltage zero, current greatest: the lines that were tied to the wire have closed into a loop of their own (drawn bold), and off it goes.',
			test: () => !playing && acOn && near(phase, [0, 180], 12)
		},
		{
			id: 'spacing',
			text: 'Answer the question below: how far apart are neighbouring loops that turn opposite ways?',
			aha: 'Half a wavelength: they were made half a cycle apart. On the 20 m band (14 MHz), λ ≈ 21 m, so the loops leave about 11 m apart.',
			test: () => spacing === 'half'
		},
		{
			id: 'off',
			text: 'Switch the AC off and let at least one more cycle play.',
			aha: 'No new loops near the wire, but the ones already sent keep going on their own, weaker as they spread.',
			test: () => !acOn && !!lastSwitch && t - lastSwitch.t >= 360
		}
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	function toggleAc() {
		events = [...events, { t, on: !acOn }];
	}
	const CHOICES = [
		{ id: 'quarter', text: '¼ λ' },
		{ id: 'half', text: '½ λ' },
		{ id: 'one', text: '1 λ' },
		{ id: 'two', text: '2 λ' }
	];

	const status = $derived.by(() => {
		if (!acOn) return 'AC off: the antenna is quiet, so no new loops form. The loops already sent keep racing outwards on their own.';
		const s = Math.sin((phase * Math.PI) / 180);
		const c = Math.cos((phase * Math.PI) / 180);
		if (Math.abs(s) >= 0.92) return `Voltage at its greatest (top end ${s > 0 ? '+' : '−'}), current zero: the electrons stand still for an instant. The lines nearest the wire end on it.`;
		if (Math.abs(c) >= 0.92) return 'Voltage zero, current at its greatest: the lines that were tied to the wire have closed into a loop (bold) that is breaking free.';
		return s * c > 0
			? 'The voltage is building up: new field lines grow out from the ends of the wire.'
			: 'The voltage is shrinking towards zero: the lines nearest the wire bow outwards and start to pinch off into a loop.';
	});

	// inset: one cycle of the AC
	const IX0 = 34;
	const IX1 = 240;
	const IY = 46;
	const IA = 30;
	const ix = (deg: number) => IX0 + ((IX1 - IX0) * deg) / 360;
	const curve = (f: (d: number) => number) => {
		let d = '';
		for (let k = 0; k <= 72; k++) d += `${k ? 'L' : 'M'}${ix(k * 5).toFixed(1)} ${(IY - f(k * 5) * IA).toFixed(1)}`;
		return d;
	};
	const vPath = curve(voltageAt);
	const iPath = curve(currentAt);
	const glyph = (turn: 'cw' | 'ccw', mirrored: boolean) => ((turn === 'cw') !== mirrored ? '↻' : '↺');
	const half = (x: number) => (Math.abs(x - Math.round(x)) < 0.01 ? `${Math.round(x)}λ` : `${Math.floor(x) || ''}½λ`);
</script>

<div class="wl" bind:clientWidth={cw}>
	<div class="stage" style="aspect-ratio: {W} / {H}">
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
		<svg viewBox="0 0 {W} {H}" class={{ narrow }} role="img" aria-label="Electric field lines around a short vertical antenna{acOn ? ` at phase ${Math.round(phase)} degrees` : ', with the AC switched off'}. {status}">
			<defs>
				<marker id="wl-head" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
					<path d="M0 0L10 5L0 10z" class="head" />
				</marker>
			</defs>
			<!-- the wave front after switching -->
			{#if front !== null && front > 0.02 && front < 2.2}
				<circle cx={AX} cy={H / 2} r={front * PX} class="front" />
				{#if front * PX < H / 2 - 18}
					<text x={AX} y={H / 2 - front * PX - 6} text-anchor="middle" class="frontlabel">{acOn ? 'first new wave' : 'last wave sent'}</text>
				{/if}
			{/if}
			<!-- arrowheads where lines cross the middle line -->
			{#each arrows as a, k (k)}
				<!-- on the left, keep clear of the "current" label beside the wire -->
				{const m1 = $derived(a.x * PX < 90 ? [1] : [1, -1])}
				{#each m1 as m (m)}
					<path d="M{sx(m * a.x) - 5} {H / 2 + (a.up ? 3 : -3)} L{sx(m * a.x)} {H / 2 + (a.up ? -5 : 5)} L{sx(m * a.x) + 5} {H / 2 + (a.up ? 3 : -3)}" class="chev" />
				{/each}
			{/each}
			<!-- loop centres with their direction -->
			{#each loops as p, k (k)}
				{#each [1, -1] as m (m)}
					<!-- the probe sits on the right-hand middle line: keep its spot clear -->
					{#if m < 0 || Math.abs(p.x - PROBE) > 0.12 || Math.abs(p.z) > 0.12}
						<g transform="translate({sx(m * p.x)} {sz(p.z)})">
							<circle r={narrow ? 13 : 10} class="gbg" />
							<text y={narrow ? 6.5 : 5} text-anchor="middle" class="glyph">{glyph(p.turn, m < 0)}</text>
						</g>
					{/if}
				{/each}
			{/each}
			<!-- the antenna -->
			<line x1={AX} y1={sz(ANT)} x2={AX} y2={sz(-ANT)} class="ant" />
			{#if acOn && Math.abs(V) >= 0.4}
				{#each [1, -1] as end (end)}
					{const plus = $derived(end * V > 0)}
					<g transform="translate({AX + 15} {sz(end * ANT) + (end > 0 ? -2 : 2)})">
						<circle r={6 + 4 * Math.abs(V)} class={['badge', plus ? 'plus' : 'minus']} />
						<text y="4.5" text-anchor="middle" class="sign">{plus ? '+' : '−'}</text>
					</g>
				{/each}
			{/if}
			{#if acOn && Math.abs(I) >= 0.4}
				<line x1={AX - 11} y1={H / 2 + (I > 0 ? 1 : -1) * 12 * Math.abs(I)} x2={AX - 11} y2={H / 2 - (I > 0 ? 1 : -1) * 12 * Math.abs(I)} class="cur" marker-end="url(#wl-head)" />
				<text x={AX - 8} y={H / 2 - 17} text-anchor="end" class="lab">current</text>
			{/if}
			{#if fresh && fresh.top < ZR - 0.12}
				<text x={sx(fresh.x)} y={sz(fresh.top) - 7} text-anchor="middle" class="lab strong">new loop, breaking free</text>
			{/if}
			<!-- probe -->
			<circle cx={sx(PROBE)} cy={H / 2} r="3" class="pdot" />
			{#if Math.abs(probe) > 0.06}
				<line x1={sx(PROBE)} y1={H / 2} x2={sx(PROBE)} y2={H / 2 - probe * 36} class="probe" marker-end="url(#wl-head)" />
			{/if}
			<!-- above or below the probe, on the side away from its arrow and clear of the loop symbols on the middle line -->
			<text x={sx(PROBE)} y={probe > 0 ? H / 2 + (narrow ? 32 : 25) : H / 2 - (narrow ? 22 : 17)} text-anchor="middle" class="lab strong">E here</text>
			<!-- distance scale -->
			<line x1={sx(Math.max(-1.5, VX0 + 0.05))} y1={H - 14} x2={sx(1.5)} y2={H - 14} class="axis" />
			{#each [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].filter((d) => d >= VX0) as d (d)}
				<line x1={sx(d)} y1={H - 18} x2={sx(d)} y2={H - 10} class="axis" />
				<text x={sx(d)} y={H - 20} text-anchor="middle" class="tick">{d === 0 ? '0' : half(Math.abs(d))}</text>
			{/each}
		</svg>
	</div>
	<p class="tiny muted cap">
		Simplified: electric field lines round a short antenna, seen side-on, out to 1¾ wavelengths {narrow ? 'to the right (the left side is a mirror image)' : 'each way'}. <span class="k pos"></span> lines made while the
		top end was +, <span class="k neg"></span> made while it was −. ↻ ↺ show which way each loop’s field points round it; the small arrowheads show the
		field on the middle line.
	</p>

	<div class="lower">
		<figure class="inset">
			<figcaption class="tiny muted"><AbbrText text="The AC fed to the antenna, one cycle" /></figcaption>
			<svg viewBox="0 0 300 100" role="img" aria-label={acOn ? `Phase ${Math.round(phase)} degrees: voltage ${Math.round(V * 100)} percent, current ${Math.round(I * 100)} percent of their peaks` : 'The AC is switched off'}>
				<line x1={IX0} y1={IY} x2={IX1} y2={IY} class="axis" />
				<path d={vPath} class={['vline', !acOn && 'faded']} />
				<path d={iPath} class={['iline', !acOn && 'faded']} />
				<text x={IX1 + 4} y={IY - IA * voltageAt(360) - 2} class="lab small-l">voltage</text>
				<text x={IX1 + 4} y={IY - IA * currentAt(360) + 4} class="lab small-l">current</text>
				{#each [0, 90, 180, 270, 360] as d (d)}
					<text x={ix(d)} y="94" text-anchor="middle" class="tick">{d}°</text>
				{/each}
				<line x1={ix(phase)} y1="8" x2={ix(phase)} y2="82" class="now" />
				{#if acOn}
					<circle cx={ix(phase)} cy={IY - V * IA} r="3.5" class="vdot" />
					<circle cx={ix(phase)} cy={IY - I * IA} r="3.5" class="idot" />
				{:else}
					<text x={(IX0 + IX1) / 2} y={IY - 8} text-anchor="middle" class="lab strong">AC off</text>
				{/if}
			</svg>
		</figure>
		<div class="ctrl">
			<div class="row" style="--gap: 0.4rem">
				<button class="btn small primary" onclick={() => (playing = !playing)} aria-pressed={playing}>{playing ? '⏸ Pause' : '▶ Play'}</button>
				<button class="btn small" onclick={() => (t += STEP)} disabled={playing}>+1/16 cycle</button>
				<button class="btn small" onclick={toggleAc}><span><AbbrText text={acOn ? 'Switch the AC off' : 'Switch the AC on'} interactive={false} /></span></button>
			</div>
			<p class="mono small read"><AbbrText text={acOn ? `phase ${Math.round(phase)}° · AC on` : 'AC off'} /></p>
			<p class="small status" aria-live="polite"><AbbrText text={status} /></p>
		</div>
	</div>

	<div class="q">
		<p class="small"><b>Question:</b> how far apart are two neighbouring loops that turn opposite ways (↻ and ↺)? Use the scale under the picture.</p>
		<div class="row" style="--gap: 0.4rem" role="group" aria-label="Distance between neighbouring loops">
			{#each CHOICES as c (c.id)}
				<button class={['btn', 'small', spacing === c.id && (c.id === 'half' ? 'ok' : 'wrong')]} onclick={() => (spacing = c.id)} aria-pressed={spacing === c.id}>{c.text}</button>
			{/each}
		</div>
		{#if spacing && spacing !== 'half'}
			<p class="small bad" aria-live="polite">Not quite. Pause the wave and measure from the centre of one ↻ loop to the next ↺ loop on the scale.</p>
		{:else if spacing === 'half'}
			<p class="small good" aria-live="polite">✓ Right: half a wavelength.</p>
		{/if}
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}>
				<span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span>
				<span><AbbrText text={m.text} />{#if achieved[m.id]}<span class="aha"><AbbrText text={m.aha} /></span>{/if}</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.stage {
		position: relative;
		width: 100%;
		max-width: 760px;
		margin: 0 auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		overflow: hidden;
	}
	canvas,
	.stage svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.cap {
		margin: 0.4rem 0 0.6rem;
	}
	.k {
		display: inline-block;
		width: 16px;
		height: 0;
		border-top: 3px solid;
		vertical-align: middle;
	}
	.k.pos {
		border-color: var(--series);
	}
	.k.neg {
		border-color: var(--series-2);
	}
	.head {
		fill: var(--ink);
	}
	.front {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.2;
		stroke-dasharray: 5 5;
	}
	.frontlabel {
		font: 600 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.chev {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.gbg {
		fill: var(--surface);
		fill-opacity: 0.85;
		stroke: var(--line-strong);
	}
	.glyph {
		font: 800 15px var(--font-sans);
		fill: var(--ink);
	}
	.ant {
		stroke: var(--ink);
		stroke-width: 5;
		stroke-linecap: round;
	}
	.badge {
		stroke: var(--ink);
		stroke-width: 1.2;
	}
	.badge.plus {
		fill: var(--bad-soft);
	}
	.badge.minus {
		fill: var(--info-soft);
	}
	.sign {
		font: 800 13px var(--font-sans);
		fill: var(--ink);
	}
	.cur {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.lab {
		font: 600 12px var(--font-sans);
		fill: var(--ink-2);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.lab.strong {
		fill: var(--ink);
		font-weight: 700;
	}
	.probe {
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.pdot {
		fill: var(--ink);
	}
	.axis {
		stroke: var(--muted);
		stroke-width: 1.2;
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.lower {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
		gap: 1rem;
		align-items: start;
	}
	.inset {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.4rem 0.5rem 0.2rem;
	}
	.inset svg {
		width: 100%;
		display: block;
	}
	.inset .lab {
		stroke: var(--surface-2);
	}
	.inset .tick {
		stroke: none;
	}
	.vline {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
	}
	.iline {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.faded {
		opacity: 0.3;
	}
	.now {
		stroke: var(--ink);
		stroke-width: 1.2;
		stroke-dasharray: 2 3;
	}
	.vdot {
		fill: var(--series);
	}
	.idot {
		fill: var(--series-2);
	}
	.read {
		margin: 0.4rem 0 0.2rem;
	}
	.status {
		background: var(--info-soft);
		border-radius: var(--radius-sm);
		padding: 0.45rem 0.7rem;
		margin: 0.3rem 0 0;
	}
	.q {
		margin: 0.8rem 0 0.2rem;
		padding: 0.6rem 0.8rem;
		border: 1px dashed var(--line-strong);
		border-radius: var(--radius-sm);
	}
	.q p {
		margin: 0 0 0.4rem;
	}
	.q .btn.wrong {
		background: var(--bad-soft);
		border-color: var(--bad);
	}
	.bad {
		color: var(--bad);
		margin-top: 0.4rem !important;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
		margin-top: 0.4rem !important;
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.75rem 0 0.25rem;
		display: grid;
		gap: 0.35rem;
	}
	.missions li {
		display: flex;
		gap: 0.45rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	.aha {
		display: block;
		font-weight: 400;
		font-size: 0.85rem;
		color: var(--ink-2);
	}
	/* narrow screens: the stage is shrunk, so the lettering inside it is drawn larger */
	.narrow .tick {
		font-size: 17px;
	}
	.narrow .lab,
	.narrow .frontlabel {
		font-size: 16px;
	}
	.narrow .glyph {
		font-size: 19px;
	}
	.narrow .sign {
		font-size: 16px;
	}
	@media (max-width: 640px) {
		.lower {
			grid-template-columns: 1fr;
		}
	}
</style>
