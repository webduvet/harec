<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { AMP, beatEnvelope, harmonicLevels, idealPeak, imdLevels, outputPower, rfCycle } from '#lib/waves/components-amp';
	import { plotPath } from '#lib/waves/wave';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const uid = $props.id();
	let drive = $state(5);
	let twoTone = $state(false);
	let filter = $state(false);

	const pout = $derived(outputPower(drive));
	const ideal = $derived(drive * AMP.gain);
	const over = $derived(pout > AMP.rated + 1e-9);
	const harm = $derived(harmonicLevels(drive, twoTone));
	const imd = $derived(imdLevels(drive));
	const FILTER_DB = 50;

	// ── amplifier row ──
	const BX0 = 196;
	const BX1 = 410;
	const BX = (p: number) => BX0 + (Math.min(p, 160) / 160) * (BX1 - BX0);

	// ── scope ──
	const SX0 = 48;
	const SX1 = 448;
	const SY = (v: number) => 100 - (v / 160) * 74;
	const SX = (u: number) => SX0 + u * (SX1 - SX0);
	const scope = $derived.by(() => {
		if (!twoTone) {
			const c = rfCycle(drive);
			return { ideal: plotPath(c.ideal, 0, 1, SX, SY, 200), real: plotPath(c.real, 0, 1, SX, SY, 200), thin: false };
		}
		const e = beatEnvelope(drive);
		// the real RF is far too fast to draw: show it slowed down, inside its outline (the envelope)
		const rf = (u: number) => e.real(u * 2) * Math.sin(2 * Math.PI * 60 * u);
		const idealTop = plotPath((u) => e.ideal(u * 2), 0, 1, SX, SY, 200);
		const idealBot = plotPath((u) => -e.ideal(u * 2), 0, 1, SX, SY, 200);
		return { ideal: idealTop + ' ' + idealBot, real: plotPath(rf, 0, 1, SX, SY, 2400), thin: true };
	});
	const clipping = $derived(idealPeak(drive) > AMP.knee);

	// ── spectra ──
	const DB = (db: number) => 44 + (Math.min(80, Math.max(0, -db)) / 80) * 130;
	const WX = (mhz: number) => 40 + (mhz / 75) * 250;
	const CX = (mhz: number) => 40 + ((mhz - 14.1975) / 0.006) * 250;
	const ord = ['2nd', '3rd', '4th', '5th'];
	const wideBars = $derived([
		{ f: 14.2, db: 0, name: 'your signal', kind: 'sig', ghost: null as number | null },
		...harm.map((h, k) => ({ f: 14.2 * (k + 2), db: filter ? h - FILTER_DB : h, name: ord[k], kind: 'harm', ghost: filter ? h : null }))
	]);
	const closeBars = $derived(
		twoTone
			? [
					{ f: 14.198, db: imd.imd5, name: 'IMD5', kind: 'imd' },
					{ f: 14.199, db: imd.imd3, name: 'IMD3', kind: 'imd' },
					{ f: 14.2, db: 0, name: 'tone 1', kind: 'sig' },
					{ f: 14.201, db: 0, name: 'tone 2', kind: 'sig' },
					{ f: 14.202, db: imd.imd3, name: 'IMD3', kind: 'imd' },
					{ f: 14.203, db: imd.imd5, name: 'IMD5', kind: 'imd' }
				]
			: [{ f: 14.2, db: 0, name: 'your signal', kind: 'sig' }]
	);
	const dbText = (db: number) => (db < -80 ? '<−80' : `${Math.round(db)}`.replace('-', '−'));

	const worstHarm = $derived(Math.max(...harm));
	const status = $derived.by(() => {
		if (drive === 0) return { kind: 'info', text: 'No drive, no output.' };
		if (!over) {
			const harmNow = filter ? worstHarm - FILTER_DB : worstHarm;
			const clean = twoTone
				? `The IMD products sit at ${dbText(imd.imd3)} dB`
				: harmNow < -80
					? 'The harmonics are now more than 80 dB down'
					: `The harmonics ${filter ? 'after the filter ' : ''}sit at ${dbText(harmNow)} dB or lower`;
			return { kind: 'good', text: `Within the rating: ${drive} W in → ${pout.toFixed(0)} W out (×10, which is 10 dB). ${clean}, so the signal is clean.` };
		}
		const lost = `${drive} W in should give ${ideal.toFixed(0)} W, but only ${pout.toFixed(0)} W comes out: the amplifier is at its limit, so the extra drive just flattens the peaks.`;
		if (twoTone && filter)
			return {
				kind: 'bad',
				text: `${lost} The low-pass filter has removed the harmonics far above your signal, but the IMD right beside it (${dbText(imd.imd3)} dB) goes straight through: it sits inside the filter’s passband.`
			};
		if (twoTone) return { kind: 'bad', text: `${lost} Intermodulation products appear right beside your signal at ${dbText(imd.imd3)} dB, and harmonics climb far above it.` };
		return { kind: 'bad', text: `${lost} The more you overdrive, the higher the odd harmonics climb: the 3rd is at ${dbText(harm[1])} dB.${filter ? ' The filter keeps them off the air, but the amplifier is still being abused.' : ''}` };
	});

	const MISSIONS = [
		{ id: 'max', text: 'Find the most drive that keeps you within the 100 W rating.', test: () => pout <= AMP.rated && outputPower(drive + 0.5) > AMP.rated },
		{ id: 'over', text: 'Overdrive it to 15 W or more: the output stalls at its limit, the peaks flatten and the harmonics climb.', test: () => drive >= 15 },
		{ id: 'filter', text: 'Two tones, still overdriven (15 W or more): switch the low-pass filter on. What vanishes, and what stays?', test: () => twoTone && filter && drive >= 15 },
		{ id: 'clean', text: 'Now clean it up the only way that works: two tones, back within the 100 W rating.', test: () => !!achieved.filter && twoTone && drive > 0 && pout <= AMP.rated }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
</script>

<div class="od">
	<div class="controls">
		<label class="slider">
			<span class="small">Drive <b class="mono">{drive.toFixed(1)} W</b></span>
			<input type="range" min="0" max="20" step="0.5" bind:value={drive} aria-label="Drive power in watts" />
		</label>
		<div class="seg" role="group" aria-label="Test signal">
			<button class={{ on: !twoTone }} aria-pressed={!twoTone} onclick={() => (twoTone = false)}>One tone</button>
			<button class={{ on: twoTone }} aria-pressed={twoTone} onclick={() => (twoTone = true)}>Two tones</button>
		</div>
		<div class="seg" role="group" aria-label="Low-pass filter">
			<button class={{ on: !filter }} aria-pressed={!filter} onclick={() => (filter = false)}>Filter off</button>
			<button class={{ on: filter }} aria-pressed={filter} onclick={() => (filter = true)}>Low-pass filter on</button>
		</div>
	</div>

	<svg viewBox="0 0 420 104" class="amp" role="img" aria-label="Drive {drive} watts into an amplifier with gain 10, rated 100 watts. Output {pout.toFixed(0)} watts{over ? ', over the rating' : ''}.">
		<defs>
			<pattern id="{uid}-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
				<line x1="0" y1="0" x2="0" y2="6" class="hatch" />
			</pattern>
		</defs>
		<text x="6" y="40" class="lbl">drive</text>
		<text x="6" y="58" class="val">{drive.toFixed(1)} W</text>
		<line x1="66" y1="52" x2="96" y2="52" class="wire" />
		<polygon points="96,24 96,80 148,52" class="tri" />
		<text x="115" y="57" class="tri-lbl" text-anchor="middle">×10</text>
		<text x="122" y="99" class="small-lbl" text-anchor="middle">gain ×10 (10 dB)</text>
		<line x1="148" y1="52" x2={BX0} y2="52" class="wire" />
		<rect x={BX(100)} y="36" width={BX(160) - BX(100)} height="32" fill="url(#{uid}-hatch)" />
		<rect x={BX0} y="36" width={BX1 - BX0} height="32" class="bar-bg" />
		<rect x={BX0} y="40" width={BX(pout) - BX0} height="24" class={['bar', over && 'over']} />
		<line x1={BX(100)} y1="30" x2={BX(100)} y2="74" class="limit" />
		<text x={BX(100) - 4} y="24" class="red-lbl" text-anchor="end">rated 100 W</text>
		<text x={BX(100) + 6} y="24" class="red-lbl">over rating</text>
		{#each [0, 50, 100, 150] as p (p)}<text x={BX(p)} y="88" class="tick" text-anchor="middle">{p === 150 ? '150 W' : p}</text>{/each}
		{#if pout >= 60}
			<text x={BX(pout) - 5} y="57" class="bar-val in" text-anchor="end">{pout.toFixed(0)} W</text>
		{:else}
			<text x={BX(pout) + 5} y="57" class="bar-val">{pout.toFixed(0)} W</text>
		{/if}
	</svg>

	<svg viewBox="0 0 460 200" class="scope" role="img" aria-label="Output waveform. {clipping ? 'The peaks are flattened.' : 'A clean copy of the input.'}">
		{#each [-150, -100, -50, 0, 50, 100, 150] as v (v)}
			<line x1={SX0} y1={SY(v)} x2={SX1} y2={SY(v)} class={['grid', v === 0 && 'axis']} />
			{#if v % 100 === 0 || v === 0}<text x={SX0 - 5} y={SY(v) + 4} class="tick n" text-anchor="end">{v}</text>{/if}
		{/each}
		<text x={SX0} y="15" class="ttl long">{twoTone ? 'Two tones: the RF (slowed down) swells and fades' : 'One cycle of the RF output at 14.2 MHz'}</text>
		<text x={SX0} y="17" class="ttl short">{twoTone ? 'Two tones (RF slowed down)' : 'RF output, one cycle'}</text>
		<text x={SX0 - 5} y={SY(100) + 22} class="tick n short" text-anchor="end">V</text>
		<path d={scope.ideal} class="ideal" />
		<path d={scope.real} class={['real', scope.thin && 'thin']} />
		<text x={SX0} y="194" class="tick n">0</text>
		<text x={SX1} y="194" class="tick n" text-anchor="end">{twoTone ? '2 ms' : '70 ns'}</text>
		<text x={(SX0 + SX1) / 2} y="194" class="tick n" text-anchor="middle"><tspan class="long">{'volts · '}</tspan>dashed = perfect amplifier</text>
		{#if clipping}<text x={SX1} y="17" class="clip" text-anchor="end">flat-topping!</text>{/if}
	</svg>

	<div class="spectra">
		<svg viewBox="0 0 300 214" role="img" aria-label="Wide spectrum 0 to 75 megahertz: your signal at 14.2 and harmonics at {harm.map((h, k) => `${ord[k]} ${dbText(filter ? h - FILTER_DB : h)} dB`).join(', ')}.">
			<text x="40" y="12" class="ttl2">Wide view: 0–75 MHz</text>
			{#each [0, -20, -40, -60, -80] as d (d)}
				<line x1="40" y1={DB(d)} x2="290" y2={DB(d)} class="sgrid" />
				<text x="36" y={DB(d) + 4} class="tick" text-anchor="end">{d}</text>
			{/each}
			{#each wideBars as b (b.name)}
				{#if b.ghost !== null && b.ghost > -80}<rect x={WX(b.f) - 4} y={DB(b.ghost)} width="8" height={DB(-80) - DB(b.ghost)} class="ghost" />{/if}
				{#if b.db > -80}<rect x={WX(b.f) - 4} y={DB(b.db)} width="8" height={DB(-80) - DB(b.db)} class={['sbar', b.kind]} />{/if}
				<text x={WX(b.f)} y={Math.min(DB(b.ghost ?? b.db), DB(b.db)) - 14} class="blbl" text-anchor="middle">{b.name}</text>
				<text x={WX(b.f)} y={Math.min(DB(b.ghost ?? b.db), DB(b.db)) - 4} class="bdb" text-anchor="middle">{b.kind === 'sig' ? '0' : b.ghost !== null ? 'cut' : dbText(b.db)}</text>
			{/each}
			{#each [0, 14.2, 28.4, 42.6, 56.8, 71] as f (f)}<text x={WX(f)} y="190" class="tick" text-anchor="middle">{f}</text>{/each}
			<text x="290" y="208" class="tick" text-anchor="end">MHz</text>
			<text x="40" y="208" class="tick">{filter ? 'dashed = removed by the filter' : 'dB, relative to your signal'}</text>
		</svg>
		<svg viewBox="0 0 300 214" role="img" aria-label="Close-up 14.1975 to 14.2035 megahertz: {twoTone ? `two tones and intermodulation products at ${dbText(imd.imd3)} dB (third order) and ${dbText(imd.imd5)} dB (fifth order)` : 'your signal alone'}.">
			<text x="40" y="12" class="ttl2">Close-up: 14.1975–14.2035 MHz</text>
			{#each [0, -20, -40, -60, -80] as d (d)}
				<line x1="40" y1={DB(d)} x2="290" y2={DB(d)} class="sgrid" />
				<text x="36" y={DB(d) + 4} class="tick" text-anchor="end">{d}</text>
			{/each}
			{#each closeBars as b (b.f)}
				{#if b.db > -80}<rect x={CX(b.f) - 4} y={DB(b.db)} width="8" height={DB(-80) - DB(b.db)} class={['sbar', b.kind]} />{/if}
				<text x={CX(b.f)} y={DB(Math.max(b.db, -80)) - 14} class="blbl" text-anchor="middle">{b.name}</text>
				<text x={CX(b.f)} y={DB(Math.max(b.db, -80)) - 4} class="bdb" text-anchor="middle">{b.kind === 'sig' ? '0' : dbText(b.db)}</text>
			{/each}
			{#each [14.198, 14.2, 14.202] as f (f)}<text x={CX(f)} y="190" class="tick" text-anchor="middle">{f.toFixed(3)}</text>{/each}
			<text x="290" y="208" class="tick" text-anchor="end">MHz</text>
			<text x="40" y="208" class="tick">{filter ? 'the filter changes nothing here' : twoTone ? 'tones 1 kHz apart' : 'one tone: nothing to mix'}</text>
		</svg>
	</div>

	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.25rem;
		align-items: end;
	}
	.slider {
		display: flex;
		flex-direction: column;
		flex: 1 1 220px;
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
		display: block;
		margin-top: 0.6rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.amp {
		max-width: 540px;
	}
	.scope {
		max-width: 640px;
	}
	.amp,
	.scope {
		margin-left: auto;
		margin-right: auto;
	}
	.lbl {
		font: 700 13px var(--font-sans);
		fill: var(--muted);
	}
	.val,
	.bar-val {
		font: 700 14px var(--font-mono);
		fill: var(--ink);
	}
	.bar-val.in {
		fill: var(--surface);
	}
	.wire {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.tri {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.tri-lbl {
		font: 800 13px var(--font-sans);
		fill: var(--ink);
	}
	.small-lbl {
		font: 600 11px var(--font-sans);
		fill: var(--muted);
	}
	.hatch {
		stroke: var(--bad);
		stroke-width: 2;
		opacity: 0.45;
	}
	.bar-bg {
		fill: none;
		stroke: var(--line-strong);
		stroke-width: 1;
	}
	.bar {
		fill: var(--series);
	}
	.bar.over {
		fill: var(--bad);
	}
	.limit {
		stroke: var(--bad);
		stroke-width: 2;
	}
	.red-lbl {
		font: 700 11px var(--font-sans);
		fill: var(--bad);
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.scope {
		background: var(--night);
	}
	.grid {
		stroke: var(--night-2);
	}
	.grid.axis {
		stroke: var(--night-ink);
		stroke-opacity: 0.4;
	}
	.tick.n,
	.ttl {
		fill: var(--night-ink);
	}
	.ttl {
		font: 700 12px var(--font-sans);
	}
	.ideal {
		fill: none;
		stroke: var(--night-ink);
		stroke-opacity: 0.45;
		stroke-width: 1.2;
		stroke-dasharray: 4 4;
	}
	.real {
		fill: none;
		stroke: var(--glow);
		stroke-width: 2.2;
	}
	.real.thin {
		stroke-width: 1;
	}
	.clip {
		font: 800 12px var(--font-sans);
		fill: var(--glow);
	}
	.spectra {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
	}
	.ttl2 {
		font: 700 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.sgrid {
		stroke: var(--line-strong);
		stroke-width: 0.8;
		stroke-dasharray: 2 3;
	}
	.sbar.sig {
		fill: var(--series);
	}
	.sbar.harm,
	.sbar.imd {
		fill: var(--series-2);
	}
	.ghost {
		fill: none;
		stroke: var(--series-2);
		stroke-dasharray: 3 2;
		stroke-width: 1.2;
	}
	.blbl {
		font: 700 9.5px var(--font-sans);
		fill: var(--ink);
	}
	.bdb {
		font: 600 9.5px var(--font-mono);
		fill: var(--ink-2);
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0.4rem;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.status.info {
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
	.short {
		display: none;
	}
	@media (max-width: 640px) {
		.spectra {
			grid-template-columns: 1fr;
		}
		/* the amp row and the scope shrink to ~60–67 % on a phone: bigger text keeps them at ~10 px on screen */
		.long {
			display: none;
		}
		.short {
			display: inline;
		}
		.lbl,
		.val,
		.tri-lbl {
			font-size: 16px;
		}
		.small-lbl,
		.tick {
			font-size: 14px;
		}
		.red-lbl {
			font-size: 13px;
		}
		.bar-val {
			font-size: 17px;
		}
		.scope .tick,
		.ttl,
		.clip {
			font-size: 16px;
		}
		.spectra .tick,
		.ttl2,
		.blbl,
		.bdb {
			font-size: 11px;
		}
	}
</style>
