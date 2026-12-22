<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { IE_BANDS, ieBand, powerLimit, SPOT_60, mhz, type Situation, type Limit } from '#lib/content/data/bandplans';

	const w = useWidget();
	let bandName = $state('20 m');
	/** which part of a split band: index into band.power, or 'spot' for the 60 m spot frequencies */
	let part = $state<number | 'spot'>(0);
	let sit = $state<Situation>('home');

	const band = $derived(ieBand(bandName));
	const SITS: { k: Situation; label: string; sub: string }[] = [
		{ k: 'home', label: 'At home', sub: 'fixed station' },
		{ k: 'M', label: 'Land mobile /M', sub: 'in a road vehicle' },
		{ k: 'MM', label: 'Maritime mobile /MM', sub: 'on a boat' }
	];
	const parts = $derived.by(() => {
		if (band.name === '60 m') return [{ k: 0 as number | 'spot', text: `the ${mhz(band.lo)}–${mhz(band.hi)} MHz range` }, { k: 'spot' as number | 'spot', text: 'a ComReg spot frequency' }];
		if (band.power.length > 1) return band.power.map((r, i) => ({ k: i as number | 'spot', text: `${mhz(r.lo)}–${mhz(r.hi)} MHz` }));
		return [];
	});

	type Result = { kind: 'limit'; l: Limit } | { kind: 'no'; text: string } | { kind: 'unknown'; text: string };
	const result: Result = $derived.by(() => {
		if (part === 'spot') {
			if (sit === 'MM') return { kind: 'no', text: 'You may not operate from a boat on 60 m at all.' };
			if (sit === 'M') return { kind: 'unknown', text: 'The 200 W spot-frequency limit is given for a station at home. The exam doesn’t ask about spot frequencies from a car, so that case isn’t covered here.' };
			return { kind: 'limit', l: SPOT_60 };
		}
		const row = band.power[part] ?? band.power[0];
		const l = powerLimit(band, row, sit);
		return l ? { kind: 'limit', l } : { kind: 'no', text: `You may not operate from a boat on ${band.name} at all.` };
	});

	/** dBW rounded to a whole number: mark it ≈ when the rounding is visible (15 W is 11.8 dBW, shown as 12) */
	const approx = (l: Limit) => Math.abs(10 * Math.log10(l.w) - l.dbw) > 0.05;

	// ── missions: checked after every choice ──
	/** the three ways to end up at 10 W: the top of 160 m at home, the same in a car, and any band on a boat */
	let tens = $state<string[]>([]);
	let got = $state<Record<string, boolean>>({});
	const MISSIONS = [
		{ id: 'ten', text: 'Find a 10 W limit in three different ways: at home, in a car and on a boat.' },
		{ id: 'tf', text: 'Find the only 25 W land-mobile limit.' },
		{ id: 'nomm', text: 'Find a band where maritime mobile is not allowed at all.' },
		{ id: 'eirp', text: 'Find a limit that is measured as EIRP, not at the transmitter.' },
		{ id: 'spot', text: 'Find where you may use 200 W.' }
	];
	function check() {
		// `result` is derived, so reading it here gives the value for the choice just made
		if (result.kind === 'limit' && result.l.w === 10 && !tens.includes(sit)) tens = [...tens, sit];
		if (tens.length >= 3) got.ten = true;
		if (result.kind === 'limit' && result.l.w === 25) got.tf = true;
		if (result.kind === 'no' && sit === 'MM') got.nomm = true;
		if (result.kind === 'limit' && result.l.eirp) got.eirp = true;
		if (result.kind === 'limit' && result.l.w === 200) got.spot = true;
		if (MISSIONS.every((m) => got[m.id])) w.complete();
	}
	function chooseBand(name: string) {
		bandName = name;
		part = 0;
		check();
	}
	function choosePart(k: number | 'spot') {
		part = k;
		check();
	}
	function chooseSit(k: Situation) {
		sit = k;
		check();
	}

	// ── log bar: 1 W to 1 kW, on a narrower viewBox on a phone so the labels keep a readable size ──
	let wrapW = $state(640);
	const VW = $derived(wrapW < 560 ? 400 : 640);
	const X = (watts: number) => 30 + (Math.log10(watts) / 3) * (VW - 60);
	const MINOR = [2, 3, 4, 5, 6, 7, 8, 9].flatMap((m) => [m, m * 10, m * 100]);
	const barW = $derived(result.kind === 'limit' ? result.l.w : 0);
</script>

<div class="pl" bind:clientWidth={wrapW}>
	<div class="bands" role="group" aria-label="Band">
		{#each IE_BANDS as b (b.name)}
			<button class={['bb', bandName === b.name && 'on']} aria-pressed={bandName === b.name} onclick={() => chooseBand(b.name)}>{b.name}</button>
		{/each}
	</div>
	{#if parts.length}
		<div class="row parts" style="--gap: 0.3rem" role="group" aria-label="Part of the band">
			<span class="small muted">Which part?</span>
			{#each parts as p (p.k)}
				<button class={['btn', 'small', part === p.k && 'primary']} aria-pressed={part === p.k} onclick={() => choosePart(p.k)}>{p.text}</button>
			{/each}
		</div>
	{/if}
	<div class="sits" role="group" aria-label="Where you are operating">
		{#each SITS as s (s.k)}
			<button class={['sit', sit === s.k && 'on']} aria-pressed={sit === s.k} onclick={() => chooseSit(s.k)}><b>{s.label}</b><span>{s.sub}</span></button>
		{/each}
	</div>

	<div class={['out', result.kind === 'no' && 'dim', result.kind === 'unknown' && 'neutral']} aria-live="polite">
		{#if result.kind === 'limit'}
			<p class="big">
				<span class="mono">{result.l.w} W <AbbrText text={result.l.eirp ? 'EIRP' : 'PEP'} /></span>
				<span class="eq mono">{approx(result.l) ? '≈' : '='} {result.l.dbw} <AbbrText text="dBW" /></span>
			</p>
			<p class="small where">
				<AbbrText text={result.l.eirp ? 'Measured as radiated from the antenna (EIRP).' : 'Measured at the transmitter output (or at the amplifier, if you use one).'} />
			</p>
			<p class="small rule"><AbbrText text={result.l.rule} /></p>
		{:else}
			<p class={['big', result.kind === 'no' && 'no']}>{result.kind === 'no' ? 'Not allowed' : 'Not covered here'}</p>
			<p class="small rule"><AbbrText text={result.text} /></p>
		{/if}
	</div>

	<svg
		viewBox="0 0 {VW} 104"
		role="img"
		aria-label={result.kind === 'limit' ? `Power bar filled to ${result.l.w} watts, which is ${result.l.dbw} dBW.` : 'Power bar empty: no limit applies.'}
	>
		<text x="30" y="12" class="lab">watts</text>
		{#each MINOR as m (m)}<line x1={X(m)} y1="36" x2={X(m)} y2="42" class="mt" />{/each}
		{#each [1, 10, 100, 1000] as v (v)}
			<line x1={X(v)} y1="30" x2={X(v)} y2="74" class="mj" />
			<text x={X(v)} y="26" text-anchor={v === 1000 ? 'end' : v === 1 ? 'start' : 'middle'} class="wl">{v === 1000 ? '1000 W' : `${v} W`}</text>
			<text x={X(v)} y="90" text-anchor={v === 1000 ? 'end' : v === 1 ? 'start' : 'middle'} class="dl">{Math.round(Math.log10(v) * 10)} dBW</text>
		{/each}
		<rect x="30" y="44" width={VW - 60} height="22" rx="3" class="track" />
		{#if barW}
			<rect x="30" y="44" width={X(barW) - 30} height="22" rx="3" class="fill" />
			<line x1={X(barW)} y1="40" x2={X(barW)} y2="70" class="end" />
			<text x={X(barW) + (X(barW) > VW - 120 ? -6 : 6)} y="60" text-anchor={X(barW) > VW - 120 ? 'end' : 'start'} class={['bl', X(barW) > VW - 120 && 'inside']}>{barW} W</text>
		{/if}
		<text x="30" y="102" class="lab">every +10 dB is ×10 watts</text>
	</svg>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: got[m.id] }}>
				<span aria-hidden="true">{got[m.id] ? '✓' : '○'}</span>
				<AbbrText text={m.text} />{#if m.id === 'ten' && !got.ten}<span class="muted">{` (${tens.length}/3)`}</span>{/if}
			</li>
		{/each}
	</ul>
</div>

<style>
	.bands {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.bb {
		font: 600 0.85rem var(--font-mono);
		padding: 0.28rem 0.55rem;
		border-radius: 8px;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.bb.on {
		background: var(--series);
		border-color: var(--series);
		color: #fff;
	}
	.parts {
		margin-top: 0.5rem;
	}
	.sits {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.4rem;
		margin-top: 0.6rem;
	}
	.sit {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0.4rem 0.5rem;
		border-radius: var(--radius-sm);
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
		font: inherit;
		font-size: 0.88rem;
	}
	.sit span {
		font-size: 0.78rem;
		color: var(--muted);
	}
	.sit.on {
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.out {
		margin-top: 0.7rem;
		padding: 0.6rem 0.9rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		border-left: 5px solid var(--series);
	}
	.out.dim {
		border-left-color: var(--bad);
	}
	.out.neutral {
		border-left-color: var(--line-strong);
	}
	.out p {
		margin: 0;
	}
	.big {
		font-size: 1.5rem;
		font-weight: 800;
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.8rem;
		align-items: baseline;
	}
	.big .eq {
		font-size: 1.05rem;
		font-weight: 600;
		color: var(--ink-2);
	}
	.big.no {
		color: var(--bad);
	}
	.where {
		color: var(--ink-2);
	}
	.rule {
		margin-top: 0.2rem !important;
	}
	svg {
		width: 100%;
		display: block;
		margin-top: 0.5rem;
	}
	.lab {
		font: 600 10px var(--font-sans);
		fill: var(--muted);
	}
	.mt {
		stroke: var(--line-strong);
	}
	.mj {
		stroke: var(--line-strong);
		stroke-dasharray: 2 2;
	}
	.wl,
	.dl {
		font: 700 10.5px var(--font-mono);
		fill: var(--ink-2);
	}
	.track {
		fill: var(--surface-2);
		stroke: var(--line-strong);
	}
	.fill {
		fill: var(--series);
		fill-opacity: 0.85;
	}
	.end {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.bl {
		font: 700 11.5px var(--font-mono);
		fill: var(--ink);
	}
	.bl.inside {
		fill: #fff;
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
		.sits {
			grid-template-columns: 1fr;
		}
	}
</style>
