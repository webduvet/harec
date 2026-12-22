<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import {
		DEVICES,
		SPOTS,
		PLOT,
		OUR_HOUSE,
		THEIR_HOUSE,
		NEAR_M,
		DIPOLE_HALF,
		GAIN,
		BEAM_HALF,
		headingAngle,
		radiusFor,
		siteReadings,
		type Antenna,
		type SpotId,
		type Heading,
		type DeviceId
	} from '#lib/waves/emc-models';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();
	const narrow = useNarrow();
	/** phones show the plan at about half size, so the text is drawn bigger there */
	const FONT = $derived(narrow.on ? 20 : 11);
	/** rough width of a label in this drawing's units */
	const textW = (t: string) => t.length * FONT * 0.56;
	const ANTENNAS: { id: Antenna; label: string }[] = [
		{ id: 'dipole', label: 'Half-wave dipole' },
		{ id: 'loop', label: 'Small magnetic loop' },
		{ id: 'yagi', label: '3-element Yagi beam' }
	];
	const POWERS = [10, 25, 100, 400];
	const CONTOURS = [10, 5, 2];

	let ant = $state<Antenna>('dipole');
	let spot = $state<SpotId>('B');
	let power = $state(100);
	let heading = $state<Heading>('away');

	const readings = $derived(siteReadings(ant, spot, power, heading));
	const upset = $derived(readings.filter((r) => !r.ok));
	const allFine = $derived(upset.length === 0);

	// ── drawing: 15 px per metre ──
	const K = 15;
	const px = (m: number) => m * K;
	const S = $derived(SPOTS[spot]);
	const sx = $derived(px(S.x));
	const sy = $derived(px(S.y));
	const dir = (a: number, r: number) => [Math.cos(a) * r, Math.sin(a) * r] as const;
	const head = $derived(headingAngle(spot, heading));

	/** outline at distance r (px) around the antenna: a stadium round the dipole wire, a circle otherwise */
	function around(r: number): string {
		if (ant === 'dipole') {
			const y1 = sy - px(DIPOLE_HALF);
			const y2 = sy + px(DIPOLE_HALF);
			return `M${sx - r} ${y1} L${sx - r} ${y2} A${r} ${r} 0 0 0 ${sx + r} ${y2} L${sx + r} ${y1} A${r} ${r} 0 0 0 ${sx - r} ${y1} Z`;
		}
		return `M${sx - r} ${sy} A${r} ${r} 0 1 0 ${sx + r} ${sy} A${r} ${r} 0 1 0 ${sx - r} ${sy} Z`;
	}
	function keyhole(rf: number, rb: number): string {
		const [ax, ay] = dir(head - BEAM_HALF, rf);
		const [bx, by] = dir(head + BEAM_HALF, rf);
		const [cx, cy] = dir(head + BEAM_HALF, rb);
		const [dx, dy] = dir(head - BEAM_HALF, rb);
		return `M${sx + ax} ${sy + ay} A${rf} ${rf} 0 0 1 ${sx + bx} ${sy + by} L${sx + cx} ${sy + cy} A${rb} ${rb} 0 1 1 ${sx + dx} ${sy + dy} Z`;
	}
	const nearPath = $derived(around(px(NEAR_M)));
	/** the near-field label, kept inside the plot */
	const nearLabel = $derived.by(() => {
		const half = textW('near field') / 2;
		const clampX = (x: number) => Math.max(half + 4, Math.min(px(PLOT.w) - half - 4, x));
		if (ant === 'yagi') {
			const [x, y] = dir(head + Math.PI, px(NEAR_M) * 0.55);
			return { x: clampX(sx + x), y: Math.max(FONT + 2, sy + y + FONT / 3), anchor: 'middle' };
		}
		const x = sx > 450 ? sx - 12 - half : sx + 12 + half;
		return { x: clampX(x), y: Math.max(FONT + 2, sy - 34), anchor: 'middle' };
	});
	/** keep contour labels clear of the houses, the devices and the plot edge */
	const HOUSE_LABEL = { x: px(3), y: px(8.6) };
	const AVOID = $derived.by(() => {
		const k = narrow.on ? 1.45 : 1;
		return [
			...(Object.keys(DEVICES) as DeviceId[]).map((id) => ({ x: px(DEVICES[id].x), y: px(DEVICES[id].y), r: 48 * k })),
			...Object.values(SPOTS).map((p) => ({ x: px(p.x), y: px(p.y), r: 34 * k })),
			{ ...HOUSE_LABEL, r: 40 * k },
			{ x: px(10), y: px(25), r: 40 * k },
			// the device labels: a row of small circles along each one
			...(Object.keys(DEVICES) as DeviceId[]).flatMap((id) => {
				const lp = LABEL_POS[id];
				const width = textW(deviceLabel(id));
				const x0 = lp.anchor === 'middle' ? -width / 2 : 0;
				const bx = px(DEVICES[id].x) + lp.dx + x0;
				const by = px(DEVICES[id].y) + lp.dy - FONT / 3;
				return Array.from({ length: Math.ceil(width / 18) + 1 }, (_, i) => ({ x: bx + i * 18, y: by, r: 20 * k }));
			})
		];
	});
	const inHouse = (x: number, y: number) =>
		[OUR_HOUSE, THEIR_HOUSE].some((h) => x > px(h.x) - 24 && x < px(h.x + h.w) + 24 && y > px(h.y) - 8 && y < px(h.y + h.h) + 8);
	function place(cands: [number, number][]): { lx: number; ly: number } | null {
		for (const houses of [false, true])
			for (const [x, y] of cands) {
				const m = narrow.on ? 40 : 26;
				if (x < m || x > px(PLOT.w) - m || y < FONT + 3 || y > px(PLOT.h) - 8) continue;
				if (!houses && inHouse(x, y)) continue;
				if (AVOID.some((a) => Math.hypot(a.x - x, a.y - y) < a.r)) continue;
				// and clear of the near-field label
				if (Math.abs(x - nearLabel.x) < textW('near field xx V/m') / 2 && Math.abs(y - nearLabel.y) < FONT * 1.4) continue;
				return { lx: x, ly: y };
			}
		return null;
	}
	/** points round a circle of radius r centred at (cx, cy), every 10° */
	const ring = (cx: number, cy: number, r: number) =>
		Array.from({ length: 36 }, (_, i): [number, number] => [cx + Math.cos((i * Math.PI) / 18) * r, cy + Math.sin((i * Math.PI) / 18) * r]);
	const contours = $derived(
		CONTOURS.map((e) => {
			if (ant === 'yagi') {
				const rf = px(radiusFor(power, GAIN.yagiFront, e));
				const rb = px(radiusFor(power, GAIN.yagiBack, e));
				if (rf <= px(NEAR_M)) return null;
				const cands: [number, number][] = [0, -0.35, 0.35].map((da) => {
					const [x, y] = dir(head + da, rf);
					return [sx + x, sy + y];
				});
				if (rb > px(NEAR_M) + 6) {
					const [x, y] = dir(head + Math.PI, rb);
					cands.push([sx + x, sy + y]);
				}
				return { e, d: keyhole(rf, rb), ...place(cands) };
			}
			const r = px(radiusFor(power, ant === 'dipole' ? GAIN.dipole : GAIN.loop, e));
			if (r <= px(NEAR_M)) return null;
			const h = ant === 'dipole' ? px(DIPOLE_HALF) : 0;
			const cands: [number, number][] = [
				[sx + r, sy],
				[sx - r, sy],
				[sx + r, sy - h],
				[sx - r, sy - h],
				[sx + r, sy + h],
				[sx - r, sy + h],
				...ring(sx, sy - h, r).filter(([, y]) => y <= sy - h),
				...ring(sx, sy + h, r).filter(([, y]) => y >= sy + h)
			];
			return { e, d: around(r), ...place(cands) };
		}).filter((c): c is NonNullable<typeof c> => c !== null && c.lx !== undefined)
	);

	const yagiParts = $derived.by(() => {
		const along = (m: number) => dir(head, px(m));
		const across = (m: number) => dir(head + Math.PI / 2, px(m));
		return [-1.8, 0, 1.6].map((pos, i) => {
			const [bx, by] = along(pos);
			const half = [3.8, 3.5, 3.2][i];
			const [ax, ay] = across(half);
			return { x1: sx + bx - ax, y1: sy + by - ay, x2: sx + bx + ax, y2: sy + by + ay };
		});
	});
	const beamTip = $derived.by(() => {
		const [x, y] = dir(head, px(4.6));
		return { x: sx + x, y: sy + y };
	});

	const STATUS_TEXT = (id: DeviceId) => {
		const r = readings.find((x) => x.id === id)!;
		return r.near ? 'near field!' : r.ok ? 'fine' : 'glitching';
	};
	const LABEL_POS: Record<DeviceId, { dx: number; dy: number; anchor: string }> = {
		pc: { dx: 0, dy: 26, anchor: 'middle' },
		pir: { dx: 14, dy: 22, anchor: 'start' },
		hifi: { dx: 0, dy: 30, anchor: 'middle' },
		tv: { dx: 26, dy: 4, anchor: 'start' }
	};
	const SHORT: Record<DeviceId, string> = { pc: 'your PC', pir: 'old PIR light', hifi: 'hi-fi', tv: 'new TV' };
	const TINY: Record<DeviceId, string> = { pc: 'PC', pir: 'PIR', hifi: 'hi-fi', tv: 'TV' };
	/** the label drawn by a device: name and state on a wide screen; on a phone a short name and ✓ or ✗ (the table has the rest) */
	function deviceLabel(id: DeviceId): string {
		return narrow.on ? `${TINY[id]} ${readings.find((x) => x.id === id)!.ok ? '✓' : '✗'}` : `${SHORT[id]}: ${STATUS_TEXT(id)}`;
	}

	const MISSIONS = [
		{ id: 'dipole', text: 'Run 100 W on the dipole without upsetting anyone.', test: () => ant === 'dipole' && power === 100 && allFine },
		{ id: 'beam', text: 'Run 400 W on the beam and still get no complaints.', test: () => ant === 'yagi' && power === 400 && allFine },
		{
			id: 'loop',
			text: 'Put the small loop beside the shack at only 10 W. Does your PC survive?',
			test: () => ant === 'loop' && spot === 'A' && power === 10
		}
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const status = $derived.by(() => {
		const near = upset.filter((r) => r.near);
		if (near.length) {
			const others = upset.filter((r) => !r.near).map((r) => SHORT[r.id]);
			return {
				kind: 'bad',
				text: `${near.map((r) => DEVICES[r.id].name).join(' and ')} ${near.length > 1 ? 'are' : 'is'} inside the antenna’s near field, where the fields are strongest and hardest to predict.${ant === 'loop' ? ' A small loop’s near field is much bigger than the loop itself.' : ''}${power <= 10 ? ' Even 10 W is too much this close.' : ''}${others.length ? ` Further out, the ${others.join(' and the ')} ${others.length > 1 ? 'are' : 'is'} glitching too.` : ''}`
			};
		}
		if (upset.length) {
			const r = upset.reduce((a, b) => (b.field / DEVICES[b.id].copes > a.field / DEVICES[a.id].copes ? b : a));
			const beam = ant === 'yagi' && heading === 'neighbours' ? ' Your beam is pointing straight at them.' : '';
			const others = upset.filter((x) => x.id !== r.id).map((x) => SHORT[x.id]);
			return {
				kind: 'bad',
				text: `Trouble: the ${SHORT[r.id]} gets ${r.field.toFixed(1)} V/m but copes with only ${DEVICES[r.id].copes} V/m.${others.length ? ` The ${others.join(' and the ')} ${others.length > 1 ? 'are' : 'is'} glitching too.` : ''}${beam}`
			};
		}
		return { kind: 'good', text: `All quiet: every device gets less field than it can cope with at ${power} W.` };
	});
	const aria = $derived(
		`Plan of your garden and next door. ${ANTENNAS.find((a) => a.id === ant)!.label} at the ${S.name}, ${power} W. ` +
			readings.map((r) => `${DEVICES[r.id].name}: ${r.near ? 'in the near field' : `${r.field.toFixed(1)} V/m`}, ${r.ok ? 'fine' : 'glitching'}`).join('; ')
	);
</script>

<div class="sp">
	<div class="controls">
		<div class="grp" role="group" aria-label="Antenna">
			<span class="small"><b>Antenna</b></span>
			<div class="row" style="--gap: 0.35rem">
				{#each ANTENNAS as a (a.id)}
					<button class={['btn', 'small', ant === a.id && 'primary']} aria-pressed={ant === a.id} onclick={() => (ant = a.id)}>{a.label}</button>
				{/each}
			</div>
		</div>
		<div class="grp" role="group" aria-label="Where it goes">
			<span class="small"><b>Where</b></span>
			<div class="row" style="--gap: 0.35rem">
				{#each Object.entries(SPOTS) as [id, s] (id)}
					<button class={['btn', 'small', spot === id && 'primary']} aria-pressed={spot === id} onclick={() => (spot = id as SpotId)}>{id}: {s.name}</button>
				{/each}
			</div>
		</div>
		<div class="grp" role="group" aria-label="Power">
			<span class="small"><b>Power</b></span>
			<div class="row" style="--gap: 0.35rem">
				{#each POWERS as p (p)}
					<button class={['btn', 'small', power === p && 'primary']} aria-pressed={power === p} onclick={() => (power = p)}>{p} W</button>
				{/each}
			</div>
		</div>
		{#if ant === 'yagi'}
			<div class="grp" role="group" aria-label="Beam heading">
				<span class="small"><b>Beam points</b></span>
				<div class="row" style="--gap: 0.35rem">
					<button class={['btn', 'small', heading === 'neighbours' && 'primary']} aria-pressed={heading === 'neighbours'} onclick={() => (heading = 'neighbours')}
						>at next door</button
					>
					<button class={['btn', 'small', heading === 'away' && 'primary']} aria-pressed={heading === 'away'} onclick={() => (heading = 'away')}>away from the houses</button>
				</div>
			</div>
		{/if}
	</div>

	<svg viewBox="0 0 600 404" role="img" aria-label={aria}>
		<defs>
			<pattern id="sp-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
				<line x1="0" y1="0" x2="0" y2="8" class="hatch" />
			</pattern>
			<clipPath id="sp-clip"><rect x="0" y="0" width={px(PLOT.w)} height={px(PLOT.h)} /></clipPath>
		</defs>
		<rect x="0" y="0" width={px(PLOT.w)} height={px(PLOT.fence)} class="garden" />
		<rect x="0" y={px(PLOT.fence)} width={px(PLOT.w)} height={px(PLOT.h - PLOT.fence)} class="garden next" />
		<line x1="0" y1={px(PLOT.fence)} x2={px(PLOT.w)} y2={px(PLOT.fence)} class="fence" />
		<text x={px(PLOT.w) - 6} y={px(PLOT.fence) - 5} class="tag" text-anchor="end">your garden</text>
		<text x={px(PLOT.w) - 6} y={px(PLOT.fence) + FONT + 3} class="tag" text-anchor="end">next door’s garden</text>

		<rect x={px(OUR_HOUSE.x)} y={px(OUR_HOUSE.y)} width={px(OUR_HOUSE.w)} height={px(OUR_HOUSE.h)} class="house" />
		<line x1={px(6)} y1="0" x2={px(6)} y2={px(OUR_HOUSE.h)} class="wall" />
		{#if narrow.on}
			<text x={HOUSE_LABEL.x} y={HOUSE_LABEL.y - 10} class="tag" text-anchor="middle"><tspan>your</tspan><tspan x={HOUSE_LABEL.x} dy="21">house</tspan></text>
		{:else}
			<text x={HOUSE_LABEL.x} y={HOUSE_LABEL.y} class="tag" text-anchor="middle">your house</text>
		{/if}
		<text x={px(8.5)} y={px(1.3)} class="tag" text-anchor="middle">shack</text>
		<rect x={px(THEIR_HOUSE.x)} y={px(THEIR_HOUSE.y)} width={px(THEIR_HOUSE.w)} height={px(THEIR_HOUSE.h)} class="house" />
		<text x={px(10)} y={px(25.2)} class="tag" text-anchor="middle">next door</text>

		<g clip-path="url(#sp-clip)">
			{#each contours as c (c.e)}
				<path d={c.d} class="contour" />
			{/each}
			<path d={nearPath} class="near" />
		</g>

		{#each Object.entries(SPOTS) as [id, s] (id)}
			{#if id !== spot}
				<circle cx={px(s.x)} cy={px(s.y)} r={narrow.on ? 14 : 9} class="spot" />
				<text x={px(s.x)} y={px(s.y) + (narrow.on ? 6 : 4)} class="spot-t" text-anchor="middle">{id}</text>
			{/if}
		{/each}

		<!-- the antenna -->
		{#if ant === 'dipole'}
			<line x1={sx} y1={sy - px(DIPOLE_HALF)} x2={sx} y2={sy + px(DIPOLE_HALF)} class="ant" />
			<circle cx={sx} cy={sy} r="3.5" class="feed" />
		{:else if ant === 'loop'}
			<circle cx={sx} cy={sy} r={px(0.5)} class="ant" fill="none" />
		{:else}
			{#each yagiParts as p, i (i)}<line x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} class="ant" />{/each}
			<line x1={yagiParts[0].x1 / 2 + yagiParts[0].x2 / 2} y1={yagiParts[0].y1 / 2 + yagiParts[0].y2 / 2} x2={beamTip.x} y2={beamTip.y} class="boom" marker-end="url(#sp-arrow)" />
		{/if}
		<defs>
			<marker id="sp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="arrow" /></marker>
		</defs>

		<g clip-path="url(#sp-clip)">
			{#each contours as c (c.e)}
				<text x={c.lx} y={(c.ly ?? 0) + FONT / 3} class="c-lbl" text-anchor="middle">{c.e} V/m</text>
			{/each}
		</g>
		<text x={nearLabel.x} y={nearLabel.y} text-anchor={nearLabel.anchor} class="near-t">near field</text>

		<!-- devices -->
		{#each readings as r (r.id)}
			{const d = $derived(DEVICES[r.id])}
			{const lp = $derived(LABEL_POS[r.id])}
			<g class={['dev', !r.ok && 'bad']}>
				{#if r.id === 'pc'}
					<rect x={px(d.x) - 9} y={px(d.y) - 7} width="18" height="12" rx="2" />
					<line x1={px(d.x)} y1={px(d.y) + 5} x2={px(d.x)} y2={px(d.y) + 9} />
				{:else if r.id === 'pir'}
					<path d="M{px(d.x) - 8} {px(d.y)} A8 8 0 0 1 {px(d.x) + 8} {px(d.y)} Z" />
				{:else if r.id === 'hifi'}
					<rect x={px(d.x) - 7} y={px(d.y) - 5} width="14" height="10" rx="2" />
					<rect x={px(d.x) - 42} y={px(d.y) - 8} width="9" height="14" rx="1.5" />
					<rect x={px(d.x) + 33} y={px(d.y) - 8} width="9" height="14" rx="1.5" />
					<path d="M{px(d.x) - 7} {px(d.y)} C{px(d.x) - 20} {px(d.y) + 12} {px(d.x) - 28} {px(d.y) - 10} {px(d.x) - 33} {px(d.y)}" class="lead" />
					<path d="M{px(d.x) + 7} {px(d.y)} C{px(d.x) + 20} {px(d.y) + 12} {px(d.x) + 28} {px(d.y) - 10} {px(d.x) + 33} {px(d.y)}" class="lead" />
				{:else}
					<rect x={px(d.x) - 14} y={px(d.y) - 8} width="28" height="16" rx="2" />
				{/if}
				{#if !r.ok}
					<path d="M{px(d.x) - 10} {px(d.y) - 14} l5 -6 l4 5 l5 -6 l4 5 l4 -5" class="zap" />
				{/if}
				{#if narrow.on}
					<text x={px(d.x) + lp.dx} y={px(d.y) + lp.dy} text-anchor={lp.anchor} class="d-lbl">{TINY[r.id]} <tspan class="st">{r.ok ? '✓' : '✗'}</tspan></text>
				{:else}
					<text x={px(d.x) + lp.dx} y={px(d.y) + lp.dy} text-anchor={lp.anchor} class="d-lbl">{SHORT[r.id]}: <tspan class="st">{STATUS_TEXT(r.id)}</tspan></text>
				{/if}
			</g>
		{/each}

		<line x1={px(PLOT.w) - 6 - px(10)} y1={px(PLOT.h) + 8} x2={px(PLOT.w) - 6} y2={px(PLOT.h) + 8} class="scale" />
		<text x={px(PLOT.w) - 6 - px(5)} y={px(PLOT.h) + 4} class="tick" text-anchor="middle">10 m</text>
	</svg>

	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>

	<table class="small readings">
		<thead><tr><th>Device</th><th>Distance</th><th>Field there</th><th>Copes with</th><th>Status</th></tr></thead>
		<tbody>
			{#each readings as r (r.id)}
				<tr class={{ bad: !r.ok }}>
					<td><AbbrText text={DEVICES[r.id].name} /></td>
					<td class="mono">{r.dist.toFixed(1)} m</td>
					<td class="mono">{r.near ? 'very strong' : `${r.field.toFixed(1)} V/m`}</td>
					<td class="mono">{DEVICES[r.id].copes} V/m</td>
					<td><b>{r.near ? 'in the near field' : r.ok ? 'fine' : 'glitching'}</b></td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="tiny muted">
		20 m band. Outside the near field this plan estimates field strength as √(30 × P × G) ÷ d, where G is the antenna’s gain in that direction
		(dipole 1.64, treated as the same all round; small loop 1; Yagi 6 in its beam, 0.4 behind it). That rule is only really accurate from about one
		wavelength (21 m) out, so closer in treat it as a rough guide. The near field (shaded) is about a quarter of a wavelength, 5 m here. What each
		device copes with is a made-up game value.
	</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.controls {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem 1rem;
	}
	.grp {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.grp .row {
		flex-wrap: wrap;
	}
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0.75rem auto 0;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}
	.garden {
		fill: color-mix(in srgb, var(--series-3) 10%, var(--surface));
	}
	.garden.next {
		fill: color-mix(in srgb, var(--series-3) 5%, var(--surface-2));
	}
	.fence {
		stroke: var(--ink-2);
		stroke-width: 2;
		stroke-dasharray: 2 3;
	}
	.house {
		fill: var(--surface-3);
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.wall {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tag {
		font: 600 11px var(--font-sans);
		fill: var(--muted);
	}
	.near {
		fill: url(#sp-hatch);
		stroke: var(--series-2);
		stroke-width: 1.5;
		stroke-dasharray: 5 3;
	}
	.hatch {
		stroke: var(--series-2);
		stroke-opacity: 0.45;
		stroke-width: 2;
	}
	.near-t {
		font: 700 11px var(--font-sans);
		fill: var(--series-2);
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.contour {
		fill: color-mix(in srgb, var(--series) 6%, transparent);
		stroke: var(--series);
		stroke-width: 1.5;
	}
	.c-lbl {
		font: 700 10.5px var(--font-mono);
		fill: var(--series);
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.spot {
		fill: var(--surface);
		stroke: var(--muted);
		stroke-dasharray: 3 2;
	}
	.spot-t {
		font: 700 10px var(--font-sans);
		fill: var(--muted);
	}
	.ant {
		stroke: var(--ink);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.feed {
		fill: var(--accent);
	}
	.boom {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.arrow {
		fill: var(--ink);
	}
	.dev rect,
	.dev path:not(.zap):not(.lead) {
		fill: var(--surface);
		stroke: var(--ok);
		stroke-width: 2;
	}
	.dev line {
		stroke: var(--ok);
		stroke-width: 2;
	}
	.dev .lead {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.2;
	}
	.dev.bad rect,
	.dev.bad path:not(.zap):not(.lead),
	.dev.bad line {
		stroke: var(--bad);
		fill: var(--bad-soft);
	}
	.zap {
		fill: none;
		stroke: var(--bad);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.d-lbl {
		font: 600 11px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.dev .st {
		fill: var(--ok);
		font-weight: 800;
	}
	.dev.bad .st {
		fill: var(--bad);
	}
	.scale {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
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
	.readings {
		width: 100%;
		border-collapse: collapse;
	}
	.readings th,
	.readings td {
		text-align: left;
		padding: 0.2rem 0.4rem;
		border-bottom: 1px solid var(--line);
	}
	.readings tr.bad td:last-child {
		color: var(--bad);
	}
	.readings tr:not(.bad) td:last-child {
		color: var(--ok);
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
		/* the plan is shown at about half size on a phone */
		.tag,
		.near-t,
		.c-lbl,
		.d-lbl {
			font-size: 20px;
		}
		.spot-t,
		.tick {
			font-size: 18px;
		}
		.readings th:nth-child(2),
		.readings td:nth-child(2) {
			display: none;
		}
	}
</style>
