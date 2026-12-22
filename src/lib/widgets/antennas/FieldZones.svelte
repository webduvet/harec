<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { fieldLevels, lambdaOf, zoneAt, ZONE_NAMES } from '#lib/antennas/antennas-model';

	const w = useWidget();

	const BANDS = [
		{ id: '160', name: '160 m', f: 1.85 },
		{ id: '40', name: '40 m', f: 7.1 },
		{ id: '20', name: '20 m', f: 14.2 },
		{ id: '10', name: '10 m', f: 28.5 },
		{ id: '2', name: '2 m', f: 145 }
	];

	let bandId = $state('40');
	let d = $state(5);
	let pin = $state<number | null>(null);

	const band = $derived(BANDS.find((b) => b.id === bandId)!);
	const lambda = $derived(lambdaOf(band.f));
	const span = $derived(2.5 * lambda);
	const zone = $derived(zoneAt(d, lambda));
	const lv = $derived(fieldLevels(d, lambda));

	function setBand(id: string) {
		bandId = id;
		pin = null;
		const s = 2.5 * lambdaOf(BANDS.find((b) => b.id === id)!.f);
		d = Math.min(Math.max(d, s / 250), s);
	}

	/** tidy number of metres */
	const m = (v: number) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : v.toFixed(2));

	// drawing
	// a narrower drawing on phones keeps the labels readable
	let cw = $state(0);
	const narrow = $derived(cw > 0 && cw < 560);
	const VW = $derived(narrow ? 400 : 640);
	const X0 = 46;
	const X1 = $derived(VW - 20);
	const X = (v: number) => X0 + ((X1 - X0) * v) / span;
	const AY = 112;
	const tickStep = $derived.by(() => {
		const raw = span / 6;
		const p = 10 ** Math.floor(Math.log10(raw));
		for (const k of [1, 2, 5, 10]) if (k * p >= raw) return k * p;
		return 10 * p;
	});
	const ticks = $derived(Array.from({ length: Math.floor(span / tickStep) + 1 }, (_, i) => i * tickStep));
	const fineStep = $derived(tickStep / 10);
	const fmtTick = (v: number) => (tickStep < 1 ? v.toFixed(1) : String(Math.round(v)));
	const fmtStep = (v: number) => (v >= 1 ? String(Math.round(v)) : v >= 0.1 ? v.toFixed(1) : v.toFixed(2));
	const dipoleHalf = $derived(((X1 - X0) * (lambda / 4)) / span);
	const house = $derived({ x1: X(3), x2: Math.min(X(13), X1) });
	const houseWide = $derived(house.x2 - house.x1 > 60);

	/** the "you" label sits beside the marker, on whichever side has no boundary line or pin in the way */
	const youText = $derived(`you · ${m(d)} m`);
	const youLabel = $derived.by(() => {
		const x = X(d);
		const wpx = youText.length * 6.6 + 4;
		const obstacles = [lambda / 4, lambda / 2, lambda].map(X);
		if (pin !== null) obstacles.push(X(pin));
		const free = (a: number, b: number) => a >= 4 && b <= VW - 4 && obstacles.every((o) => o < a - 3 || o > b + 3);
		const right = { x: x + 12, anchor: 'start' as const, a: x + 10, b: x + 12 + wpx };
		const left = { x: x - 12, anchor: 'end' as const, a: x - 12 - wpx, b: x - 10 };
		if (free(right.a, right.b)) return right;
		if (free(left.a, left.b)) return left;
		return right.b <= VW - 4 ? right : left;
	});

	// meters: log scale, 1 at d = λ/2π where both fields are equal
	// five decades, so each of the track's five gridded segments is exactly ten times
	const LOG_LO = -3.5;
	const LOG_HI = 1.5;
	const bar = (v: number) => Math.max(0, Math.min(1, (Math.log10(v) - LOG_LO) / (LOG_HI - LOG_LO))) * 100;
	const ratio = $derived(lv.parked / lv.travelling);
	const ratioText = $derived(
		ratio >= 1.05
			? `Here the parked field is ${ratio.toFixed(1)} × the travelling wave.`
			: ratio <= 0.95
				? `Here the parked field is ${(1 / ratio).toFixed(ratio < 0.1 ? 0 : 1)} times weaker than the travelling wave.`
				: 'Here the two are about equally strong.'
	);
	const compare = $derived.by(() => {
		if (pin === null || Math.abs(d - pin) < span / 400) return null;
		const a = fieldLevels(pin, lambda);
		return { from: pin, to: d, dist: d / pin, trav: lv.travelling / a.travelling, park: lv.parked / a.parked };
	});
	const times = (v: number) => (v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(2) : v.toFixed(v < 0.1 ? 3 : 2));

	const MISSIONS = [
		{ id: 'escape40', text: 'On 40 m, walk until you are certainly out of the reactive near field.' },
		{ id: 'far2m', text: 'On 2 m, stand where the far field begins.' },
		{ id: 'double', text: 'In the far field, pin a spot, then walk to twice that distance. What happens to the travelling wave?' },
		{ id: 'street160', text: 'On 160 m, walk 50 m away from the antenna. Are you in the far field yet?' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		const tests: Record<string, boolean> = {
			escape40: bandId === '40' && d >= lambda / 2,
			far2m: bandId === '2' && Math.abs(d - lambda) <= 0.1 * lambda,
			double: pin !== null && pin >= lambda * 0.98 && Math.abs(d - 2 * pin) <= 0.05 * 2 * pin,
			street160: bandId === '160' && d >= 49.5
		};
		// count only where you stop walking, so sweeping the slider past a spot does not tick it off
		const settle = setTimeout(() => {
			for (const k of Object.keys(tests)) if (tests[k] && !achieved[k]) achieved[k] = true;
			if (MISSIONS.every((x) => achieved[x.id])) w.complete();
		}, 450);
		return () => clearTimeout(settle);
	});
	/** the doubling mission needs a pin in the far field that can still be doubled before the walk ends */
	const pinHint = $derived.by(() => {
		if (pin === null || achieved.double) return '';
		if (pin < lambda * 0.98) return `That pin is not in the far field yet. For the doubling mission, pin a spot beyond λ (about ${m(lambda)} m).`;
		if (2 * pin > span) return `Too far to double: the walk ends at ${m(span)} m. Pin a spot between ${m(lambda)} m and ${m(span / 2)} m instead.`;
		return '';
	});
	const latest = $derived(
		bandId === '160' && d >= 49.5 && d < lambda
			? `Not even close: on 160 m the far field starts about ${Math.round(lambda)} m away. Your whole street is in the near field.`
			: compare && pin !== null && pin >= lambda * 0.98 && Math.abs(compare.dist - 2) < 0.1
				? 'Twice as far, half the travelling wave. The parked field fell to a quarter: it fades much faster.'
				: ''
	);
</script>

<div class="fz" bind:clientWidth={cw}>
	<div class="row top" style="--gap: .6rem">
		<div class="seg" role="group" aria-label="Band">
			{#each BANDS as b (b.id)}
				<button class={{ on: b.id === bandId }} aria-pressed={b.id === bandId} onclick={() => setBand(b.id)}>{b.name}</button>
			{/each}
		</div>
		<span class="small muted">Half-wave dipole for {band.f} MHz · λ = {m(lambda)} m</span>
	</div>

	<svg
		class={{ narrow }}
		viewBox="0 0 {VW} 250"
		role="img"
		aria-label="Seen from above: a half-wave dipole for the {band.name} band, wavelength {m(lambda)} metres. You stand {m(d)} metres away, in the {ZONE_NAMES[zone].toLowerCase()}."
	>
		<defs>
			<linearGradient id="fz-edge" x1="0" x2="1" y1="0" y2="0">
				<stop offset="0" stop-color="var(--bad-soft)" />
				<stop offset="1" stop-color="var(--info-soft)" />
			</linearGradient>
		</defs>
		<rect x={X(0)} y="24" width={X(lambda / 4) - X(0)} height="180" fill="var(--bad-soft)" />
		<rect x={X(lambda / 4)} y="24" width={X(lambda / 2) - X(lambda / 4)} height="180" fill="url(#fz-edge)" />
		<rect x={X(lambda / 2)} y="24" width={X(lambda) - X(lambda / 2)} height="180" fill="var(--info-soft)" />
		<rect x={X(lambda)} y="24" width={X1 - X(lambda)} height="180" fill="var(--ok-soft)" />
		<text x={X(lambda / 4) - (narrow ? 8 : 2)} y="40" class="zl" text-anchor="middle">Reactive</text>
		<text x={X(lambda / 4) - (narrow ? 8 : 2)} y="56" class="zl" text-anchor="middle">near field</text>
		<text x={X((3 * lambda) / 4)} y="40" class="zl" text-anchor="middle">Radiating</text>
		<text x={X((3 * lambda) / 4)} y="56" class="zl" text-anchor="middle">near field</text>
		<text x={X(1.75 * lambda)} y="40" class="zl" text-anchor="middle">Far field →</text>
		<text x={X(1.75 * lambda)} y="56" class="zs" text-anchor="middle">a free, travelling wave</text>

		<!-- house, to scale -->
		{#if house.x1 < X1}
			<g class="house">
				<rect x={house.x1} y="154" width={house.x2 - house.x1} height="40" />
				<line x1={house.x1} y1="174" x2={house.x2} y2="174" />
			</g>
			{#if houseWide}
				<text x={(house.x1 + house.x2) / 2} y="189" class="zs" text-anchor="middle">house, 10 m</text>
			{:else}
				<text x={house.x2 + 5} y="178" class="zs halo">← house, 10 m</text>
			{/if}
		{/if}

		<!-- boundaries -->
		<line x1={X(lambda / 4)} y1="62" x2={X(lambda / 4)} y2="204" class="bd faint" />
		<line x1={X(lambda / 2)} y1="62" x2={X(lambda / 2)} y2="204" class="bd faint" />
		<!-- on phones the λ line starts lower, so the zone names above it have room -->
		<line x1={X(lambda)} y1={narrow ? 62 : 20} x2={X(lambda)} y2="204" class="bd" />
		<text x={X(lambda / 4)} y="17" class="zs" text-anchor="middle">λ/4</text>
		<text x={X(lambda / 2)} y="17" class="zs" text-anchor="middle">λ/2</text>
		<text x={X(lambda)} y="17" class="zs b" text-anchor="middle">λ ≈ {m(lambda)} m</text>

		<!-- the dipole, to scale, and the broadside line you walk along -->
		<line x1={X0} y1={AY} x2={X1} y2={AY} class="walk" />
		<line x1={X0} y1={AY - dipoleHalf} x2={X0} y2={AY + dipoleHalf} class="wire" />
		<circle cx={X0} cy={AY} r="3.5" class="feed" />
		<text transform="translate({X0 - 9} {AY}) rotate(-90)" text-anchor="middle" class="zs">dipole</text>

		{#if pin !== null}
			<g class="pin">
				<line x1={X(pin)} y1={AY - 20} x2={X(pin)} y2={AY + 20} />
				<circle cx={X(pin)} cy={AY - 24} r="5" />
				<text x={X(pin)} y={AY + 34} text-anchor="middle" class="zs halo">pin {m(pin)} m</text>
			</g>
		{/if}
		<g class="you">
			<line x1={X(d)} y1={AY - 22} x2={X(d)} y2={AY + 14} />
			<circle cx={X(d)} cy={AY - 28} r="7" />
			<text x={youLabel.x} y={AY - 24} text-anchor={youLabel.anchor} class="zt">{youText}</text>
		</g>

		<!-- axis in metres -->
		<line x1={X0} y1="214" x2={X1} y2="214" class="axis" />
		{#each ticks as t (t)}
			<line x1={X(t)} y1="214" x2={X(t)} y2="220" class="axis" />
			<text x={X(t)} y="234" text-anchor="middle" class="tick">{fmtTick(t)}</text>
		{/each}
		<text x={X1} y="248" text-anchor="end" class="tick">distance from the antenna (m)</text>
	</svg>

	<div class="controls">
		<label class="dist">
			<span class="small">Walk away from the antenna: <b class="mono">{m(d)} m</b> <span class="muted">({(d / lambda).toFixed(2)} λ)</span></span>
			<input type="range" min={span / 250} max={span} step={span / 1000} bind:value={d} aria-label="Distance from the antenna in metres" />
		</label>
		<div class="row" style="--gap: .4rem">
			<button class="btn small" onclick={() => (d = Math.max(span / 250, d - fineStep))} aria-label="Step closer">− {fmtStep(fineStep)} m</button>
			<button class="btn small" onclick={() => (d = Math.min(span, d + fineStep))} aria-label="Step further away">+ {fmtStep(fineStep)} m</button>
			<button class="btn small primary" onclick={() => (pin = d)}>Pin this spot</button>
			{#if pin !== null}<button class="btn small ghost" onclick={() => (pin = null)}>Clear pin</button>{/if}
		</div>
	</div>

	<div class="panel">
		<p class={['zone', zone]} aria-live="polite">
			<b>{ZONE_NAMES[zone]}</b>
			{#if zone === 'reactive'}: energy parked around the wire, sloshing out and back every cycle.
			{:else if zone === 'reactive-edge'}: the parked field is fading. For a dipole it ends somewhere between λ/4 and λ/2.
			{:else if zone === 'radiating'}: the hand-over zone. The travelling wave is taking over.
			{:else}: a fully formed radio wave. This is what distant stations receive.{/if}
		</p>
		<div class="meter">
			<span class="mk">Travelling wave</span>
			<div class="track"><div class="fill trav" style="width: {bar(lv.travelling)}%"></div></div>
		</div>
		<div class="meter">
			<span class="mk">Parked (reactive) field</span>
			<div class="track"><div class="fill park" style="width: {bar(lv.parked)}%"></div></div>
		</div>
		<p class="tiny muted scale">Bars use a log scale: every fifth of the bar is ten times weaker. {ratioText}</p>
		{#if compare}
			<p class="small mono cmp" aria-live="polite">
				From {m(compare.from)} m to {m(compare.to)} m (× {compare.dist.toFixed(2)} the distance): travelling wave × {times(compare.trav)}, parked field × {times(compare.park)}
			</p>
		{/if}
		{#if pinHint}<p class="small hint" aria-live="polite">{pinHint}</p>{/if}
	</div>

	<ul class="missions">
		{#each MISSIONS as x (x.id)}
			<li class={{ done: achieved[x.id] }}><span aria-hidden="true">{achieved[x.id] ? '✓' : '○'}</span> {x.text}</li>
		{/each}
	</ul>
	{#if latest}<p class="small aha" aria-live="polite">{latest}</p>{/if}
</div>

<style>
	.top {
		align-items: center;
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
		font-size: 0.88rem;
		font-weight: 700;
		padding: 0.35rem 0.7rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	svg {
		width: 100%;
		max-width: 680px;
		display: block;
		margin: 0.6rem auto 0.25rem;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
	}
	.zl {
		font: 700 14px var(--font-sans);
		fill: var(--ink);
	}
	.narrow .zl {
		font-size: 12px;
	}
	.zs {
		font: 600 11.5px var(--font-sans);
		fill: var(--ink-2);
	}
	.zs.b {
		font-weight: 800;
		fill: var(--ink);
	}
	.zt {
		font: 700 13px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
	}
	.zs.halo {
		paint-order: stroke;
		stroke: var(--surface);
		stroke-width: 3px;
		stroke-linejoin: round;
	}
	.tick {
		font: 600 11.5px var(--font-mono);
		fill: var(--muted);
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.bd {
		stroke: var(--ink-2);
		stroke-width: 1.5;
		stroke-dasharray: 6 4;
	}
	.bd.faint {
		stroke: var(--muted);
		stroke-width: 1;
		stroke-dasharray: 3 4;
	}
	.walk {
		stroke: var(--muted);
		stroke-dasharray: 2 5;
	}
	.wire {
		stroke: var(--series-2);
		stroke-width: 4;
		stroke-linecap: round;
	}
	.feed {
		fill: var(--ink);
	}
	.house rect {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.house line {
		stroke: var(--ink-2);
		stroke-width: 1;
	}
	.you line {
		stroke: var(--ink);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.you circle {
		fill: var(--accent);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.pin line {
		stroke: var(--series);
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}
	.pin circle {
		fill: var(--surface);
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.controls {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0.75rem;
		align-items: end;
		margin-top: 0.4rem;
	}
	.dist {
		display: flex;
		flex-direction: column;
	}
	.panel {
		margin-top: 0.6rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.8rem;
	}
	.zone {
		margin: 0 0 0.5rem;
		padding: 0.35rem 0.6rem;
		border-radius: 6px;
	}
	.zone.reactive {
		background: var(--bad-soft);
	}
	.zone.reactive-edge,
	.zone.radiating {
		background: var(--info-soft);
	}
	.zone.far {
		background: var(--ok-soft);
	}
	.meter {
		display: grid;
		grid-template-columns: 11rem 1fr;
		gap: 0.6rem;
		align-items: center;
		margin: 0.25rem 0;
	}
	.mk {
		font-size: 0.85rem;
		font-weight: 700;
	}
	.track {
		height: 14px;
		border-radius: 7px;
		background: repeating-linear-gradient(90deg, var(--surface) 0 calc(20% - 1px), var(--line-strong) calc(20% - 1px) 20%);
		overflow: hidden;
		border: 1px solid var(--line-strong);
	}
	.fill {
		height: 100%;
		border-radius: 7px;
	}
	.fill.trav {
		background: var(--series);
	}
	.fill.park {
		background: repeating-linear-gradient(45deg, var(--series-2) 0 6px, color-mix(in srgb, var(--series-2) 60%, transparent) 6px 10px);
	}
	.scale {
		margin: 0.3rem 0 0;
	}
	.cmp {
		margin: 0.4rem 0 0;
		background: var(--surface);
		padding: 0.35rem 0.55rem;
		border-radius: 6px;
	}
	.hint {
		margin: 0.4rem 0 0;
		background: var(--info-soft);
		padding: 0.35rem 0.55rem;
		border-radius: 6px;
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
		.controls {
			grid-template-columns: 1fr;
		}
		.meter {
			grid-template-columns: 1fr;
			gap: 0.15rem;
		}
	}
</style>
