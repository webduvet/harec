<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import { layers, trace, hopOutline, rayPoints, skipDistanceKm, type Trace } from './ionosphere';

	const w = useWidget();

	const BANDS = [
		{ n: '160 m', f: 1.85 },
		{ n: '80 m', f: 3.65 },
		{ n: '40 m', f: 7.1 },
		{ n: '30 m', f: 10.12 },
		{ n: '20 m', f: 14.2 },
		{ n: '17 m', f: 18.1 },
		{ n: '15 m', f: 21.2 },
		{ n: '12 m', f: 24.9 },
		{ n: '10 m', f: 28.5 },
		{ n: '6 m', f: 50.2 },
		{ n: '2 m', f: 144.3 }
	];

	let band = $state(4);
	let elev = $state(10);
	let day = $state(true);
	let solar = $state(0.5);

	const f = $derived(BANDS[band].f);
	const cond = $derived({ day, solar });
	const ls = $derived(layers(cond));
	const MAX_KM = 10000;
	const t: Trace = $derived(trace(f, elev, cond, MAX_KM));

	// ── drawing ──────────────────────────────────────────────
	const X0 = 44,
		X1 = 706,
		Y0 = 262,
		TOP_KM = 500;
	const sx = (km: number) => X0 + (km / MAX_KM) * (X1 - X0);
	const sy = (alt: number) => Y0 - (alt / TOP_KM) * (Y0 - 18);
	const path = (pts: [number, number][]) =>
		pts
			.filter(([d]) => d <= MAX_KM * 1.02)
			.map(([d, a], i) => `${i ? 'L' : 'M'}${sx(d).toFixed(1)} ${sy(a).toFixed(1)}`)
			.join(' ');

	const LAYER_FILL: Record<string, string> = {
		D: 'var(--iono-d)',
		E: 'var(--iono-e)',
		F1: 'var(--iono-f1)',
		F2: 'var(--iono-f)',
		F: 'var(--iono-f)'
	};

	const pt = ([d, a]: [number, number]) => `${sx(d).toFixed(1)} ${sy(a).toFixed(1)}`;
	const rays = $derived.by(() => {
		if (t.outcome === 'reflected') {
			return t.hops
				.filter((h) => h.startKm < MAX_KM)
				.map((h) => {
					const o = hopOutline(h, elev);
					const d = `M${o.up.map(pt).join(' L')} Q${pt(o.apex)} ${pt(o.down[0])} L${o.down.slice(1).map(pt).join(' L')}`;
					return { d, s: h.s, land: h.landKm };
				});
		}
		const until = t.outcome === 'absorbed' ? 75 : TOP_KM;
		return [{ d: path(rayPoints(0, elev, until)), s: t.outcome === 'absorbed' ? 0 : 9, land: -1 }];
	});
	const firstLand = $derived(t.outcome === 'reflected' ? t.hops[0].landKm : null);
	// the silent ring depends on the frequency and the sky, not on the one angle drawn here
	const skipKm = $derived(t.outcome === 'reflected' ? skipDistanceKm(f, cond) : null);
	const skip = $derived(skipKm !== null && skipKm > t.groundWaveKm ? [t.groundWaveKm, Math.min(skipKm, MAX_KM)] : null);
	/** room for the label inside the shaded strip? */
	const skipWide = $derived(!!skip && sx(skip[1]) - sx(skip[0]) > 80);
	const absorbedAt = $derived(t.outcome === 'absorbed' ? rayPoints(0, elev, 75).at(-1)! : null);

	// ── missions ─────────────────────────────────────────────
	const MISSIONS = [
		{
			id: 'swallowed',
			text: 'Watch the daytime D layer swallow a 160 m signal.',
			test: () => t.outcome === 'absorbed' && f < 2
		},
		{
			id: 'ragchew',
			text: 'Evening chat: switch to night and land 80 m between 300 and 800 km away.',
			test: () => !day && f > 3 && f < 4 && t.hops.some((h) => h.landKm >= 300 && h.landKm <= 800 && h.s >= 3)
		},
		{
			id: 'dx',
			text: 'on 10 m: reach beyond 6000 km with an S-meter reading of 3 (S3) or better.',
			test: () => f > 28 && f < 30 && t.hops.some((h) => h.landKm > 6000 && h.s >= 3)
		}
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const mufText = $derived(t.mufs.map((m) => `${m.name} ${m.muf.toFixed(1)} MHz`).join(' · '));
	const ticks = [0, 2000, 4000, 6000, 8000, 10000];
</script>

<div class={['iono', { night: !day }]}>
	<div class="bands" role="radiogroup" aria-label="Band">
		{#each BANDS as b, i (b.n)}
			<button role="radio" aria-checked={band === i} class={['band', band === i && 'on']} onclick={() => (band = i)}>{b.n}</button>
		{/each}
	</div>

	<svg viewBox="0 0 720 300" role="img" aria-label="Cross-section of the ionosphere with the ray path. {t.outcome}.">
		<rect x="0" y="0" width="720" height="300" class="sky" />
		{#each ls as l (l.name)}
			<rect x={X0} width={X1 - X0} y={sy(l.to)} height={sy(l.from) - sy(l.to)} fill={LAYER_FILL[l.name]} />
			<text x={X1 - 6} y={sy(l.to) + 14} class="layer-lbl" text-anchor="end">
				{l.name}{l.reflects ? ` · critical ${l.fo.toFixed(1)} MHz` : l.name === 'D' ? ' · absorbs' : !day ? ' · weak at night' : ''}
			</text>
		{/each}

		{#if skip}
			<rect x={sx(skip[0])} width={sx(skip[1]) - sx(skip[0])} y={Y0 - 16} height="16" class="skipzone" />
			<text x={skipWide ? (sx(skip[0]) + sx(skip[1])) / 2 : sx(skip[0]) + 2} y={skipWide ? Y0 - 4 : Y0 - 20} class="skip-lbl" text-anchor={skipWide ? 'middle' : 'start'}
				>skip zone</text
			>
		{/if}

		<!-- ground wave -->
		<line x1={X0} x2={sx(Math.min(t.groundWaveKm, MAX_KM))} y1={Y0 - 2} y2={Y0 - 2} class="ground-wave" />

		{#each rays as r, i (i)}
			<path d={r.d} class="ray" style:opacity={0.3 + (0.7 * r.s) / 9} />
		{/each}
		{#if t.outcome === 'reflected'}
			{#each t.hops.filter((h) => h.landKm <= MAX_KM) as h (h.landKm)}
				<circle cx={sx(h.landKm)} cy={Y0} r="4.5" class="land" />
				<text x={sx(h.landKm)} y={Y0 + 16} class="s-lbl" text-anchor="middle">S{h.s}</text>
			{/each}
		{/if}
		{#if absorbedAt}
			<text x={sx(absorbedAt[0]) + 6} y={sy(absorbedAt[1]) + 4} class="burst">✕ absorbed</text>
		{/if}

		<!-- ground -->
		<line x1={X0} x2={X1} y1={Y0} y2={Y0} class="ground" />
		<text x={X0 - 4} y={Y0 + 4} class="tick" text-anchor="end">0</text>
		{#each ticks.slice(1) as k (k)}
			<line x1={sx(k)} x2={sx(k)} y1={Y0} y2={Y0 + 4} class="ground" />
			<text x={sx(k)} y={Y0 + 30} class="tick" text-anchor={k === MAX_KM ? 'end' : 'middle'}>{k / 1000}k km</text>
		{/each}
		{#each [100, 200, 300, 400] as a (a)}
			<text x={X0 - 4} y={sy(a) + 4} class="tick" text-anchor="end">{a}</text>
		{/each}
		<text x="8" y="14" class="tick">alt km</text>
		<text x={X0 + 6} y="30" class="sun">{day ? '☀ day' : '☾ night'}</text>
	</svg>

	<div class="controls">
		<label>
			Elevation (take-off) angle <span class="mono">{elev}°</span>
			<input type="range" min="1" max="80" step="1" bind:value={elev} />
		</label>
		<label>
			Solar activity <span class="mono">{solar < 0.25 ? 'minimum' : solar > 0.75 ? 'maximum' : 'moderate'}</span>
			<input type="range" min="0" max="1" step="0.05" bind:value={solar} />
		</label>
		<div class="seg" role="group" aria-label="Time of day">
			<button class={{ on: day }} onclick={() => (day = true)}>☀ Day</button>
			<button class={{ on: !day }} onclick={() => (day = false)}>☾ Night</button>
		</div>
	</div>

	<p class="tiny muted legend">“Critical” on a layer label is its critical frequency: the highest frequency it sends back when a ray is aimed straight up.</p>

	<div class="explain" aria-live="polite">
		{#if t.outcome === 'absorbed'}
			<p><b>Absorbed.</b> The daytime D layer soaks up {t.perPassDb.toFixed(0)} dB on each pass at {f} MHz. Absorption grows roughly as 1/f², so low bands suffer most. Steep angles cross the layer more quickly. After sunset the D layer vanishes.</p>
		{:else if t.outcome === 'escaped'}
			<p>
				<b>Escaped into space.</b> {f} MHz is above the maximum usable frequency (<Abbr t="MUF" />) at {elev}° ({mufText}). Try a lower band, a lower
				angle (higher <Abbr t="MUF" />), or more solar activity.
			</p>
		{:else}
			<p>
				<b>Refracted back by the {t.layer?.name} layer.</b> At {elev}° the first hop lands about <b>{Math.round(firstLand ?? 0)} km</b> away.
				{#if skip}
					No ray on {f} MHz, at any angle, comes down closer than about <b>{Math.round(skipKm ?? 0)} km</b> (the skip distance). The ground wave fades
					after about {Math.round(t.groundWaveKm)} km, so stations between the two are in the <b>skip zone</b> and hear nothing.
				{:else}
					Steeper angles land closer, right down to ground-wave range (about {Math.round(t.groundWaveKm)} km), so there is no skip zone on this
					frequency now.
				{/if}
				<Abbr t="MUF" /> at this angle: {mufText}.
			</p>
		{/if}
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}>
				<span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span>
				{#if m.id === 'dx'}Work <Abbr t="DX" />{/if}
				{m.text}
			</li>
		{/each}
	</ul>
	<p class="tiny muted">A simplified teaching model: real ionospheric prediction uses measured data and is much more complex. The trends shown here are real.</p>
</div>

<style>
	.iono {
		--iono-d: color-mix(in srgb, #c0504d 18%, transparent);
		--iono-e: color-mix(in srgb, #2f8f8a 20%, transparent);
		--iono-f1: color-mix(in srgb, #c9962b 16%, transparent);
		--iono-f: color-mix(in srgb, #c9962b 30%, transparent);
	}
	.bands {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin-bottom: 0.6rem;
	}
	.band {
		border: 1px solid var(--line-strong);
		background: var(--surface);
		font: 600 0.8rem var(--font-mono);
		padding: 0.25rem 0.55rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.band.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	svg {
		width: 100%;
		height: auto;
		display: block;
		border-radius: var(--radius-sm);
	}
	.sky {
		fill: #eaf2fb;
		transition: fill 0.4s;
	}
	.night .sky {
		fill: #121a2c;
	}
	.layer-lbl {
		font: 600 11px var(--font-sans);
		fill: var(--ink-2);
	}
	@media (prefers-color-scheme: dark) {
		.sky {
			fill: #172235;
		}
	}
	.night .layer-lbl,
	.night .tick,
	.night .sun,
	.night .s-lbl {
		fill: #c9d2e3;
	}
	.ground {
		stroke: #5a4632;
		stroke-width: 3;
	}
	.ground-wave {
		stroke: var(--series);
		stroke-width: 6;
		stroke-linecap: round;
		opacity: 0.55;
	}
	.ray {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	.land {
		fill: var(--series);
		stroke: var(--surface);
		stroke-width: 2;
	}
	.skipzone {
		fill: color-mix(in srgb, var(--bad) 14%, transparent);
	}
	.skip-lbl {
		font: 700 10px var(--font-sans);
		fill: var(--bad);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.s-lbl {
		font: 700 10px var(--font-mono);
		fill: var(--ink);
	}
	.tick {
		font: 10px var(--font-sans);
		fill: var(--muted);
	}
	.sun {
		font: 600 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.burst {
		font: 700 11px var(--font-sans);
		fill: var(--bad);
	}
	.legend {
		margin: 0.35rem 0 0;
	}
	.controls {
		display: grid;
		grid-template-columns: 1fr 1fr auto;
		gap: 1rem;
		margin-top: 0.9rem;
		align-items: end;
	}
	.controls label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.controls .mono {
		color: var(--accent-ink);
		font-weight: 700;
	}
	.seg {
		display: inline-flex;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-weight: 600;
		padding: 0.3rem 0.7rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--surface);
		color: var(--ink);
		box-shadow: var(--shadow);
	}
	.explain {
		margin-top: 0.75rem;
		background: var(--surface-2);
		padding: 0.6rem 0.85rem;
		border-radius: var(--radius-sm);
	}
	.explain p {
		margin: 0;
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
		/* the drawing shrinks to phone width: enlarge its text to match */
		.layer-lbl,
		.sun {
			font-size: 20px;
		}
		.tick,
		.s-lbl,
		.skip-lbl,
		.burst {
			font-size: 18px;
		}
	}
</style>
