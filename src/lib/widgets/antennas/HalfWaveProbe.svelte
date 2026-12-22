<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { halfWaveAt } from '#lib/antennas/antennas-model';
	import { plotPath } from '#lib/waves/wave';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();

	let p = $state(0.12);
	let playing = $state(false);
	/** phase of the slosh, radians; π/2 = electrons crowded at the right-hand end */
	let phase = $state(Math.PI / 2);

	const L = 70;
	let cw = $state(0);
	const narrow = $derived(cw > 0 && cw < 560);
	const R = $derived(narrow ? 350 : 530);
	const WY = 214;
	const Y0 = 182;
	const AMP = 118;
	const X = (u: number) => L + (R - L) * u;
	const Y = (v: number) => Y0 - v * AMP;

	const here = $derived(halfWaveAt(p));
	const iPath = $derived(plotPath((u) => halfWaveAt(u).current, 0, 1, X, Y, 160));
	const vPath = $derived(plotPath((u) => halfWaveAt(u).voltage, 0, 1, X, Y, 160));

	const DOTS = 40;
	/** how far the middle electrons swing: big enough that the bunching at the ends is easy to see (about ±20 % density) */
	const swing = $derived(0.065 * (R - L));
	const dots = $derived(
		Array.from({ length: DOTS }, (_, i) => {
			const u = (i + 0.5) / DOTS;
			const kx = Math.PI * (u - 0.5);
			return X(u) + swing * Math.cos(kx) * Math.sin(phase);
		})
	);
	/** charge at the right-hand end: +1 = crowded with electrons (negative), −1 = short of them (positive) */
	const crowd = $derived(Math.sin(phase));
	/** electrons crowd the right end when sin(phase) > 0: that end is negative */
	const rightSign = $derived(Math.sin(phase) > 0.15 ? '−' : Math.sin(phase) < -0.15 ? '+' : '');
	const leftSign = $derived(rightSign === '−' ? '+' : rightSign === '+' ? '−' : '');

	$effect(() => {
		if (!playing) return;
		let last = performance.now();
		let raf = requestAnimationFrame(function tick(now) {
			phase = (phase + ((now - last) / 1000) * Math.PI * 0.8) % (2 * Math.PI);
			last = now;
			raf = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(raf);
	});

	const ohms = (z: number) => (z >= 1000 ? `${(Math.round(z / 100) * 100).toLocaleString('en-GB').replace(',', ' ')}` : z >= 100 ? `${Math.round(z / 10) * 10}` : `${Math.round(z)}`);
	const fit = $derived(
		here.impedance < 100
			? { kind: 'ok', text: 'Low impedance: suits 50 Ω or 75 Ω coax (this is the centre-fed dipole).' }
			: here.impedance > 1000
				? { kind: 'bad', text: 'Thousands of ohms: needs a high-ratio transformer, like an end-fed half-wave.' }
				: { kind: 'mid', text: 'In between: you would need a matching device.' }
	);

	const MISSIONS = [
		{ id: 'burn', text: 'Where would touching the wire give the worst RF burn? Put the probe there.' },
		{ id: 'coax', text: 'Find the best feed point for 50 Ω coax.' },
		{ id: 'equal', text: 'Find a spot where the voltage and the current are equally strong. What impedance would you see there?' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		const t: Record<string, boolean> = {
			burn: p <= 0.03 || p >= 0.97,
			coax: here.impedance < 80,
			equal: Math.abs(here.voltage - here.current) < 0.03
		};
		// count only where the probe comes to rest, so dragging past a spot does not tick it off
		const settle = setTimeout(() => {
			for (const k of Object.keys(t)) if (t[k] && !achieved[k]) achieved[k] = true;
			if (MISSIONS.every((m) => achieved[m.id])) w.complete();
		}, 450);
		return () => clearTimeout(settle);
	});
</script>

<div class="hw" bind:clientWidth={cw}>
	<svg
		viewBox="0 0 {narrow ? 420 : 600} 262"
		role="img"
		aria-label="A half-wave wire with its current, highest in the middle, and its voltage, highest at the two ends. Probe at {Math.round(p * 100)} percent along: voltage {Math.round(here.voltage * 100)} percent, current {Math.round(here.current * 100)} percent, impedance about {ohms(here.impedance)} ohms."
	>
		<line x1={L} y1={Y0} x2={R} y2={Y0} class="zero" />
		<text x={L - 8} y={Y0 + 4} text-anchor="end" class="tick">0</text>
		<text x={L - 8} y={Y(1) + 4} text-anchor="end" class="tick">max</text>
		<line x1={L} y1={Y(1)} x2={R} y2={Y(1)} class="grid" />
		<path d={iPath} class="cur" />
		<path d={vPath} class="volt" />
		<text x={X(0.5)} y={Y(1) - 10} text-anchor="middle" class="lab cur-t">Current (I)</text>
		<text x={X(0.02) + 8} y={Y(1) - 10} class="lab volt-t">Voltage (V)</text>
		<text x={X(0.98) - 8} y={Y(1) - 10} text-anchor="end" class="lab volt-t">Voltage (V)</text>

		<!-- the wire with its electrons -->
		<line x1={L} y1={WY} x2={R} y2={WY} class="wire" />
		<rect x={L - 22} y={WY - 5} width="18" height="10" rx="4" class="ins" />
		<rect x={R + 4} y={WY - 5} width="18" height="10" rx="4" class="ins" />
		<!-- a glow at each end shows the charge piling up: blue where electrons crowd (−), red where they are missing (+) -->
		<ellipse cx={X(0.1)} cy={WY} rx={0.1 * (R - L)} ry="13" class={['glow', crowd > 0 ? 'pos' : 'neg']} style="opacity: {0.5 * Math.abs(crowd)}" />
		<ellipse cx={X(0.9)} cy={WY} rx={0.1 * (R - L)} ry="13" class={['glow', crowd > 0 ? 'neg' : 'pos']} style="opacity: {0.5 * Math.abs(crowd)}" />
		{#each dots as x, i (i)}<circle cx={x} cy={WY} r="2.8" class="e" />{/each}
		<text x={L - 13} y={WY + 28} text-anchor="middle" class="sign">{leftSign}</text>
		<text x={R + 13} y={WY + 28} text-anchor="middle" class="sign">{rightSign}</text>
		<text x={X(0.5)} y={WY + 30} text-anchor="middle" class="tick">← half a wavelength (λ/2) →</text>

		<!-- probe -->
		<line x1={X(p)} y1={Y(1) - 4} x2={X(p)} y2={WY} class="probe" />
		<circle cx={X(p)} cy={Y(here.current)} r="5" class="pi" />
		<circle cx={X(p)} cy={Y(here.voltage)} r="5" class="pv" />
		<circle cx={X(p)} cy={WY} r="6" class="pd" />
	</svg>

	<div class="controls">
		<label class="pos">
			<span class="small">Probe position along the wire: <b class="mono">{Math.round(p * 100)} %</b></span>
			<input type="range" min="0" max="1" step="0.005" bind:value={p} aria-label="Feed point position along the wire" />
		</label>
		<button class="btn small" onclick={() => (playing = !playing)} aria-pressed={playing}>{playing ? '❚❚ Pause' : '▶ Watch the electrons'}</button>
	</div>

	<div class="read" aria-live="polite">
		<div><span class="k">Voltage here</span><span class="v mono volt-c">{Math.round(here.voltage * 100)} %</span><span class="tiny muted">of its maximum</span></div>
		<div><span class="k">Current here</span><span class="v mono cur-c">{Math.round(here.current * 100)} %</span><span class="tiny muted">of its maximum</span></div>
		<div><span class="k">Feed impedance here</span><span class="v mono">≈ {ohms(here.impedance)} Ω</span><span class="tiny muted">high where voltage is high and current low</span></div>
	</div>
	<p class={['small', 'fit', fit.kind]}>{fit.text}</p>
	<p class="tiny muted">
		Typical values for a resonant half-wave far from the ground. Voltage and current are each shown as a share of their own peak, so dividing one
		percentage by the other does not give ohms. The dots are electrons: press “Watch” to see them slosh. The end they crowd into turns negative
		(blue glow); the other end, short of electrons, turns positive (red glow).
	</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
	{#if achieved.equal}
		<p class="small aha">
			A quarter of the way along, voltage and current are both about 72 % of their peaks, and the impedance is about 140 Ω. Move the feed point and
			the impedance changes: that is why where you feed an antenna matters.
		</p>
	{/if}
</div>

<style>
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0 auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.zero,
	.grid {
		stroke: var(--line-strong);
		stroke-width: 1.2;
	}
	.grid {
		stroke-dasharray: 3 5;
	}
	.tick {
		font: 600 12px var(--font-mono);
		fill: var(--muted);
	}
	.cur {
		fill: none;
		stroke: var(--series);
		stroke-width: 3;
	}
	.volt {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 3;
		stroke-dasharray: 9 5;
	}
	.lab {
		font: 800 14px var(--font-sans);
	}
	.cur-t,
	.cur-c {
		fill: var(--series);
		color: var(--series);
	}
	.volt-t,
	.volt-c {
		fill: var(--series-2);
		color: var(--series-2);
	}
	.wire {
		stroke: var(--ink-2);
		stroke-width: 6;
		stroke-linecap: round;
		opacity: 0.35;
	}
	.ins {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.e {
		fill: var(--ink);
	}
	.glow.neg {
		fill: var(--series);
	}
	.glow.pos {
		fill: var(--bad);
	}
	.sign {
		font: 800 22px var(--font-mono);
		fill: var(--ink);
	}
	.probe {
		stroke: var(--accent);
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}
	.pi {
		fill: var(--series);
		stroke: var(--surface);
		stroke-width: 2;
	}
	.pv {
		fill: var(--series-2);
		stroke: var(--surface);
		stroke-width: 2;
	}
	.pd {
		fill: var(--accent);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.controls {
		display: flex;
		gap: 1rem;
		align-items: end;
		margin-top: 0.5rem;
		flex-wrap: wrap;
	}
	.pos {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-width: 220px;
	}
	.read {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.75rem;
		margin-top: 0.6rem;
	}
	.read > div {
		display: flex;
		flex-direction: column;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.45rem 0.65rem;
	}
	.k {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--muted);
		font-weight: 700;
	}
	.v {
		font-size: 1.25rem;
		font-weight: 800;
	}
	.fit {
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0.3rem;
	}
	.fit.ok {
		background: var(--ok-soft);
	}
	.fit.bad {
		background: var(--bad-soft);
	}
	.fit.mid {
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
	.aha {
		background: var(--ok-soft);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0;
	}
	@media (max-width: 640px) {
		.read {
			grid-template-columns: 1fr;
			gap: 0.4rem;
		}
	}
</style>
