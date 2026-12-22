<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { yagiDb, dipoleElement, fromDb, toDb, DIPOLE_DBI } from '#lib/antennas/antennas-model';
	import { azPoint } from '#lib/antennas/antennas-draw';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const P_IN = 100;
	const RAD = Math.PI / 180;

	type Ant = 'iso' | 'dipole' | 'yagi' | 'loop';
	const ANTS: Record<Ant, { name: string; dbi: number; eff: number; shape: (b: number) => number; note: string }> = {
		iso: { name: 'Isotropic', dbi: 0, eff: 1, shape: () => 1, note: 'The imaginary yardstick: no losses, no favourite direction.' },
		dipole: {
			name: 'Half-wave dipole',
			dbi: DIPOLE_DBI,
			// the yardstick of dBd: taken as lossless, so its gain reads exactly 2.15 dBi = 0 dBd
			eff: 1,
			shape: (b) => dipoleElement(Math.cos((b - 90) * RAD)) ** 2,
			note: 'Wire running east–west: strongest north and south, almost nothing off the ends. Good copper wastes almost nothing.'
		},
		yagi: { name: '3-element Yagi', dbi: 9, eff: 0.98, shape: (b) => fromDb(yagiDb(b)), note: 'Beam pointing north: most of the power squeezed into the front.' },
		loop: {
			name: 'Small magnetic loop',
			dbi: 1.76,
			eff: 0.4,
			shape: (b) => Math.cos(b * RAD) ** 2,
			note: 'A loop about a metre across, used on a low HF band. It aims its power almost like a dipole (directivity 1.76 dBi against the dipole’s 2.15 dBi), but most of the power turns into heat.'
		}
	};
	const ORDER: Ant[] = ['iso', 'dipole', 'yagi', 'loop'];

	let ant = $state<Ant>('iso');
	let ref = $state<'dBi' | 'dBd'>('dBi');

	const a = $derived(ANTS[ant]);
	const gainDbi = $derived(a.dbi + toDb(a.eff));
	const gainShown = $derived(ref === 'dBi' ? gainDbi : gainDbi - DIPOLE_DBI);
	const dirShown = $derived(ref === 'dBi' ? a.dbi : a.dbi - DIPOLE_DBI);
	const radiated = $derived(P_IN * a.eff);
	const heat = $derived(P_IN - radiated);
	/** power gain (plain ratio) towards bearing b */
	const gLin = (an: Ant, b: number) => fromDb(ANTS[an].dbi) * ANTS[an].eff * ANTS[an].shape(b);
	const bestW = $derived(P_IN * fromDb(gainDbi));
	const backW = $derived(P_IN * gLin(ant, 180));

	const fmt = (v: number) => {
		// exact figures such as 2.15 are shown in full; worked-out ones get one decimal place
		const hundredths = Math.round(v * 100);
		const places = Math.abs(v * 100 - hundredths) < 1e-6 && hundredths % 10 !== 0 ? 2 : 1;
		const r = Number(v.toFixed(places));
		return `${r < 0 ? '−' : r > 0 && ref === 'dBd' ? '+' : ''}${Math.abs(r).toFixed(places)}`;
	};
	const watts = (v: number) => (v < 0.005 ? '0' : v >= 100 ? `${Math.round(v / 10) * 10}` : v >= 10 ? `${Math.round(v)}` : v >= 1 ? v.toFixed(1) : v.toFixed(2));

	// range plot: radius ∝ √(power gain) = how far a station can be and still hear you equally well
	const CX = 160;
	const CY = 160;
	const R = 130;
	const RMAX = 3;
	const COMPASS = ([[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']] as [number, string][]).map(([b, s]) => {
		const [x, y] = azPoint(CX, CY, R + 16, b);
		return { s, x, y };
	});
	const RING_LABELS = [1, 2, 3].map((k) => {
		const [x, y] = azPoint(CX, CY, (R * k) / RMAX + 3, 100);
		return { k, x, y: y + 4 };
	});
	const rangeR = (g: number) => (R * Math.sqrt(Math.max(g, 0))) / RMAX;
	const shapePath = $derived.by(() => {
		const pts: string[] = [];
		for (let b = 0; b < 360; b += 2) {
			const [x, y] = azPoint(CX, CY, rangeR(gLin(ant, b)), b);
			pts.push(`${pts.length ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`);
		}
		return pts.join('') + 'Z';
	});

	const MISSIONS = [
		{ id: 'zeroDbd', text: 'Find the antenna whose gain is 0 dBd. (Switch the readout to dBd.)' },
		{ id: 'eight', text: 'Find the antenna that sounds, to a station in front of it, like about 800 W fed into an isotropic antenna.' },
		{ id: 'loss', text: 'Find the antenna whose gain is furthest below its directivity. Where did the power go?' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		const t: Record<string, boolean> = { zeroDbd: ant === 'dipole' && ref === 'dBd', eight: ant === 'yagi', loss: ant === 'loop' };
		for (const k of Object.keys(t)) if (t[k] && !achieved[k]) achieved[k] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
</script>

<div class="gs">
	<div class="row opts" style="--gap: .5rem">
		<div class="seg" role="group" aria-label="Antenna">
			{#each ORDER as id (id)}
				<button class={{ on: ant === id }} aria-pressed={ant === id} onclick={() => (ant = id)}>{ANTS[id].name}</button>
			{/each}
		</div>
		<div class="seg" role="group" aria-label="Gain compared with">
			<button class={{ on: ref === 'dBi' }} aria-pressed={ref === 'dBi'} onclick={() => (ref = 'dBi')}><AbbrText text="dBi" interactive={false} /></button>
			<button class={{ on: ref === 'dBd' }} aria-pressed={ref === 'dBd'} onclick={() => (ref = 'dBd')}><AbbrText text="dBd" interactive={false} /></button>
		</div>
	</div>

	<div class="grid">
		<figure>
			<figcaption>How far away a station still hears you equally well (seen from above, free space)</figcaption>
			<svg viewBox="0 0 320 320" role="img" aria-label="{a.name}, fed 100 watts. In its best direction it reaches {Math.sqrt(fromDb(gainDbi)).toFixed(1)} times as far as an isotropic antenna fed the same power.">
				{#each [1, 2, 3] as k (k)}
					<circle cx={CX} cy={CY} r={(R * k) / RMAX} class={['ring', k === 1 && 'iso']} />
				{/each}
				<path d={shapePath} class="shape" />
				<circle cx={CX} cy={CY} r={R / RMAX} class="isoline" />
				{#each RING_LABELS as l (l.k)}<text x={l.x} y={l.y} class="rl">×{l.k}</text>{/each}
				<text x={CX + R / RMAX * 0.72 + 4} y={CY + R / RMAX * 0.72 + 14} class="isot">isotropic, 100 W</text>
				{#each COMPASS as c (c.s)}<text x={c.x} y={c.y + 5} text-anchor="middle" class="compass">{c.s}</text>{/each}
				<circle cx={CX} cy={CY} r="3.5" class="ant" />
			</svg>
			<p class="tiny muted">Dashed circle: an isotropic antenna fed the same 100 W. To reach twice as far you need four times the power, so ×2 here means 6 dB of gain.</p>
		</figure>

		<div class="side" aria-live="polite">
			<p class="small note"><AbbrText text={a.note} /></p>
			<div class="nums">
				<div><span class="k">Directivity</span><span class="v mono">{fmt(dirShown)} <Abbr t={ref} /></span><span class="tiny muted">how tightly it aims</span></div>
				<div><span class="k">Efficiency</span><span class="v mono">{Math.round(a.eff * 100)} %</span><span class="tiny muted">share radiated</span></div>
				<div><span class="k">Gain</span><span class="v mono">{fmt(gainShown)} <Abbr t={ref} /></span><span class="tiny muted">directivity minus losses</span></div>
			</div>
			<div class="budget">
				<p class="small"><b>Where the 100 W goes</b></p>
				<div class="bar" role="img" aria-label="{watts(radiated)} watts radiated, {watts(heat)} watts lost as heat">
					<div class="rad" style="width: {radiated}%"></div>
					<div class="heat" style="width: {heat}%"></div>
				</div>
				<div class="legend tiny">
					<span><span class="sw rad"></span> radiated: {watts(radiated)} W</span>
					<span><span class="sw heat"></span> heat: {watts(heat)} W</span>
				</div>
			</div>
			<p class="small">
				In its best direction a distant station hears you as if an isotropic antenna were fed <b class="mono">≈ {watts(bestW)} W</b>.
				{#if ant === 'yagi'}Behind the beam: <b class="mono">≈ {watts(backW)} W</b>.{/if}
			</p>
			<p class="tiny muted">Total radiated is never more than the {P_IN} W fed in. Gain only moves power from some directions into others.</p>
		</div>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
	{#if ant === 'loop'}
		<p class="small aha">
			Directivity {fmt(dirShown)} {ref}, but gain only {fmt(gainShown)} {ref}: {watts(heat)} of the 100 W warm up the loop instead of leaving as radio
			waves.
		</p>
	{/if}
</div>

<style>
	.opts {
		flex-wrap: wrap;
	}
	.seg {
		display: inline-flex;
		flex-wrap: wrap;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
		gap: 2px;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.86rem;
		font-weight: 700;
		padding: 0.35rem 0.65rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		margin-top: 0.6rem;
		align-items: start;
	}
	figure {
		margin: 0;
	}
	figcaption {
		font-weight: 700;
		font-size: 0.9rem;
		margin-bottom: 0.3rem;
	}
	svg {
		width: 100%;
		max-width: 360px;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.ring {
		fill: none;
		stroke: var(--line);
	}
	.shape {
		fill: var(--series-soft);
		fill-opacity: 0.85;
		stroke: var(--series);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	.isoline {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.rl {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.isot {
		font: 700 11.5px var(--font-sans);
		fill: var(--series-2);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.compass {
		font: 800 13px var(--font-sans);
		fill: var(--ink-2);
	}
	.ant {
		fill: var(--ink);
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.side p {
		margin: 0;
	}
	.note {
		background: var(--info-soft);
		padding: 0.45rem 0.65rem;
		border-radius: var(--radius-sm);
	}
	.nums {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.5rem;
	}
	.nums > div {
		display: flex;
		flex-direction: column;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.4rem 0.55rem;
	}
	.k {
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--muted);
		font-weight: 700;
	}
	.v {
		font-size: 1.1rem;
		font-weight: 800;
	}
	.bar {
		display: flex;
		height: 18px;
		border-radius: 6px;
		overflow: hidden;
		border: 1px solid var(--line-strong);
		margin-top: 0.25rem;
	}
	.rad {
		background: var(--series);
	}
	.heat {
		background: repeating-linear-gradient(45deg, var(--series-2) 0 6px, color-mix(in srgb, var(--series-2) 55%, transparent) 6px 10px);
	}
	.legend {
		display: flex;
		gap: 1rem;
		margin-top: 0.25rem;
	}
	.sw {
		display: inline-block;
		width: 12px;
		height: 12px;
		border-radius: 3px;
		vertical-align: -2px;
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
		.grid {
			grid-template-columns: 1fr;
		}
		.nums {
			grid-template-columns: 1fr 1fr 1fr;
		}
	}
</style>
