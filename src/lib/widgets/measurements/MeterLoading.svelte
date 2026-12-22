<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { resistorShape } from '#lib/circuits/network';
	import { vCell, vResistor, meterSymbol } from '#lib/circuits/measurements-figs';
	import { voltmeterLoaded, ammeterLoaded } from '#lib/waves/measurements-meters';
	import { si } from '#lib/quiz/format';

	const w = useWidget();

	type Tab = 'volt' | 'amp';
	let tab = $state<Tab>('volt');
	const V_R = [1e3, 10e3, 100e3, 1e6];
	const V_M = [
		{ r: 200e3, name: 'Old analogue', note: '200 kΩ' },
		{ r: 1e6, name: 'Basic digital', note: '1 MΩ' },
		{ r: 10e6, name: 'Good digital', note: '10 MΩ' }
	];
	const A_R = [1, 10, 100];
	const A_M = [
		{ r: 5, name: 'Poor ammeter', note: '5 Ω' },
		{ r: 0.5, name: 'Basic', note: '0.5 Ω' },
		{ r: 0.05, name: 'Good', note: '0.05 Ω' }
	];
	let vr = $state(10e3);
	let vm = $state(200e3);
	let ar = $state(10);
	// start on values that meet none of the missions, so opening a tab never ticks one by itself
	let am = $state(0.5);

	const VS = 10;
	const AV = 1.5;
	const vl = $derived(voltmeterLoaded(VS, vr, vm));
	const al = $derived(ammeterLoaded(AV, ar, am));
	const err = $derived(tab === 'volt' ? vl.error : al.error);
	const pct = (e: number) => `${e < 0 ? '−' : ''}${Math.abs(e * 100) < 0.05 ? '0.0' : Math.abs(e * 100).toFixed(1)} %`;
	const verdict = $derived(Math.abs(err) <= 0.01 ? { word: 'spot on', cls: 'ok' } : Math.abs(err) <= 0.1 ? { word: 'noticeably low', cls: 'meh' } : { word: 'badly wrong', cls: 'bad' });
	const volts = (v: number) => `${v.toPrecision(3)} V`;
	const ohms = (r: number) => si(r, 'Ω', 3);

	const MISSIONS = [
		{ id: 'v-bad', text: 'Voltmeter: make the meter read at least 25 % too low.', test: () => tab === 'volt' && vl.error <= -0.25 },
		{ id: 'v-good', text: 'Voltmeter: read a 100 kΩ (or bigger) divider to within 1 %.', test: () => tab === 'volt' && vr >= 100e3 && Math.abs(vl.error) <= 0.01 },
		{ id: 'a-bad', text: 'Ammeter: make the meter read at least 25 % too low.', test: () => tab === 'amp' && al.error <= -0.25 },
		{ id: 'a-good', text: 'Ammeter: read a 10 Ω (or smaller) load to within 1 %.', test: () => tab === 'amp' && ar <= 10 && Math.abs(al.error) <= 0.01 }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	// arrow widths follow the currents
	const thick = (i: number, ref: number) => Math.max(1.5, Math.min(7, 7 * (i / ref)));
	const arrowHead = (x: number, y: number, dir: 'down' | 'right', size: number) =>
		dir === 'down' ? `${x - size},${y - size * 1.4} ${x + size},${y - size * 1.4} ${x},${y}` : `${x - size * 1.4},${y - size} ${x - size * 1.4},${y + size} ${x},${y}`;

	const voltStatic = vCell(50, 130) + vResistor(200, 50, 110) + vResistor(200, 150, 210);
	const ampStatic = vCell(50, 130) + vResistor(380, 100, 160);
	const ariaV = $derived(
		`Voltage divider: two ${ohms(vr)} resistors across 10 volts. A voltmeter with ${ohms(vm)} inside is connected across the lower one. Without the meter it would be 5 volts; the meter shows ${volts(vl.shown)}.`
	);
	const ariaA = $derived(
		`A ${ohms(ar)} load on a 1.5 volt cell, with an ammeter that has ${ohms(am)} inside connected in series. Without the meter the current would be ${si(al.truth, 'A')}; the meter shows ${si(al.shown, 'A')}.`
	);
</script>

<div class="ml">
	<div class="tabs" role="tablist" aria-label="Which meter">
		<button type="button" role="tab" aria-selected={tab === 'volt'} class={['tab', tab === 'volt' && 'on']} onclick={() => (tab = 'volt')}>Voltmeter (across)</button>
		<button type="button" role="tab" aria-selected={tab === 'amp'} class={['tab', tab === 'amp' && 'on']} onclick={() => (tab = 'amp')}>Ammeter (in the line)</button>
	</div>

	{#if tab === 'volt'}
		<div class="pickers">
			<div class="group">
				<span class="small"><b>Circuit resistors</b> (each)</span>
				<div class="chips" role="group" aria-label="Circuit resistor value">
					{#each V_R as r (r)}
						<button type="button" class={['chip-b', vr === r && 'on']} aria-pressed={vr === r} onclick={() => (vr = r)}>{ohms(r)}</button>
					{/each}
				</div>
			</div>
			<div class="group">
				<span class="small"><b>Meter</b> (its own resistance)</span>
				<div class="chips" role="group" aria-label="Voltmeter">
					{#each V_M as m (m.r)}
						<button type="button" class={['chip-b', vm === m.r && 'on']} aria-pressed={vm === m.r} onclick={() => (vm = m.r)}>{m.name}, <b class="mono">{m.note}</b></button>
					{/each}
				</div>
			</div>
		</div>
		<svg viewBox="0 0 460 262" role="img" aria-label={ariaV}>
			<path d="M50,108 V30 H200 V50 M200,110 V150 M200,210 V232 H50 V152" class="wire" />
			<path d="M200,130 H320 V145 M320,205 V232 H200" class="wire" />
			{@html voltStatic}
			<circle cx="200" cy="130" r="3.5" class="dot" />
			<circle cx="200" cy="232" r="3.5" class="dot" />
			<text x="70" y="134" class="lbl">10 V</text>
			<text x="215" y="76" class="lbl">R</text>
			<text x="215" y="92" class="val">{ohms(vr)}</text>
			<text x="215" y="176" class="lbl">R</text>
			<text x="215" y="192" class="val">{ohms(vr)}</text>
			<!-- inside the meter -->
			<rect x="282" y="98" width="164" height="124" rx="12" class="mbox" />
			<text x="364" y="116" text-anchor="middle" class="mtitle">inside the meter</text>
			{@html vResistor(320, 145, 205)}
			<text x="336" y="171" class="lbl meter-t">R<tspan class="sub" dy="3">m</tspan></text>
			<text x="336" y="190" class="val meter-t">{ohms(vm)}</text>
			<path d="M320,130 H410 V145 M410,175 V218 H320" class="wire thin" />
			{@html meterSymbol(410, 160, 'V', 14)}
			<!-- currents -->
			<line x1="172" y1="42" x2="172" y2="{100 - 6}" class="arrow" style="stroke-width:{thick(vl.iTotal, vl.iTotal)}" />
			<polygon points={arrowHead(172, 104, 'down', 5)} class="arrowh" />
			<text x="162" y="76" text-anchor="end" class="small-t">{si(vl.iTotal, 'A')}</text>
			<line x1="172" y1="146" x2="172" y2="198" class="arrow" style="stroke-width:{thick(vl.iTotal - vl.iMeter, vl.iTotal)}" />
			<polygon points={arrowHead(172, 206, 'down', 5)} class="arrowh" />
			<text x="162" y="176" text-anchor="end" class="small-t">{si(vl.iTotal - vl.iMeter, 'A')}</text>
			<line x1="226" y1="118" x2="262" y2="118" class="arrow stolen" style="stroke-width:{thick(vl.iMeter, vl.iTotal)}" />
			<polygon points={arrowHead(272, 118, 'right', 5)} class="arrowh stolen" />
			<text x="236" y="254" text-anchor="middle" class="small-t stolen-t">into the meter: {si(vl.iMeter, 'A')}</text>
			<line x1="248" y1="122" x2="244" y2="240" class="leader" />
		</svg>
	{:else}
		<div class="pickers">
			<div class="group">
				<span class="small"><b>Load resistor</b></span>
				<div class="chips" role="group" aria-label="Load resistor value">
					{#each A_R as r (r)}
						<button type="button" class={['chip-b', ar === r && 'on']} aria-pressed={ar === r} onclick={() => (ar = r)}>{ohms(r)}</button>
					{/each}
				</div>
			</div>
			<div class="group">
				<span class="small"><b>Meter</b> (its own resistance)</span>
				<div class="chips" role="group" aria-label="Ammeter">
					{#each A_M as m (m.r)}
						<button type="button" class={['chip-b', am === m.r && 'on']} aria-pressed={am === m.r} onclick={() => (am = m.r)}>{m.name}, <b class="mono">{m.note}</b></button>
					{/each}
				</div>
			</div>
		</div>
		<svg viewBox="0 0 460 250" role="img" aria-label={ariaA}>
			<path d="M50,108 V40 H120 M300,40 H380 V100 M380,160 V220 H50 V152" class="wire" />
			{@html ampStatic}
			<text x="70" y="134" class="lbl">1.5 V</text>
			<text x="396" y="126" class="lbl">load</text>
			<text x="396" y="142" class="val">{ohms(ar)}</text>
			<!-- inside the meter -->
			<rect x="120" y="2" width="180" height="90" rx="12" class="mbox" />
			<text x="210" y="84" text-anchor="middle" class="mtitle">inside the meter</text>
			<path d="M120,40 H140" class="wire thin" />
			{@html resistorShape(140, 40, 80, 'iec')}
			<path d="M220,40 H248 M276,40 H300" class="wire thin" />
			{@html meterSymbol(262, 40, 'A', 14)}
			<text x="180" y="27" text-anchor="middle" class="val meter-t">R<tspan class="sub" dy="3">m</tspan><tspan dy="-3">{`\u00a0=\u00a0${ohms(am)}`}</tspan></text>
			<!-- current -->
			<line x1="140" y1="200" x2="{300 - 8}" y2="200" class="arrow" style="stroke-width:{thick(al.shown, al.truth)}" />
			<polygon points={arrowHead(160, 200, 'right', 5)} class="arrowh" transform="rotate(180 150 200)" />
			<text x="220" y="190" text-anchor="middle" class="small-t">{si(al.shown, 'A')} flows (without the meter: {si(al.truth, 'A')})</text>
			<text x="210" y="112" text-anchor="middle" class="small-t stolen-t">the meter itself uses {si(al.meterDrop, 'V')} of the 1.5 V</text>
		</svg>
	{/if}

	<div class="readouts">
		<div class="card flat r">
			<span class="eyebrow">Without the meter</span>
			<b class="mono big">{tab === 'volt' ? volts(vl.truth) : si(al.truth, 'A')}</b>
			<span class="tiny muted">the true value</span>
		</div>
		<div class="card flat r">
			<span class="eyebrow">The meter shows</span>
			<b class="mono big">{tab === 'volt' ? volts(vl.shown) : si(al.shown, 'A')}</b>
			<span class="tiny muted">because the meter is part of the circuit</span>
		</div>
		<div class="card flat r">
			<span class="eyebrow">Error</span>
			<b class={['mono', 'big', verdict.cls]}>{pct(err)}</b>
			<div class="bar" aria-hidden="true"><span class={verdict.cls} style="width:{Math.min(100, (Math.abs(err) / 0.75) * 100)}%"></span></div>
			<span class={['tiny', verdict.cls]} aria-live="polite"><b>{verdict.word}</b></span>
		</div>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.tabs {
		display: flex;
		gap: 0.3rem;
		margin-bottom: 0.6rem;
		flex-wrap: wrap;
	}
	.tab {
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		border-radius: 999px;
		padding: 0.35rem 0.9rem;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	.tab.on {
		background: var(--ink);
		color: var(--surface);
		border-color: var(--ink);
	}
	.pickers {
		display: grid;
		grid-template-columns: 1fr 1.4fr;
		gap: 0.8rem;
	}
	.group {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.chip-b {
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		border-radius: 8px;
		padding: 0.25rem 0.55rem;
		cursor: pointer;
		font: inherit;
		font-size: 0.85rem;
	}
	.chip-b.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	svg {
		width: 100%;
		max-width: 560px;
		display: block;
		margin: 0.7rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.wire {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2;
		stroke-linecap: round;
	}
	.dot {
		fill: var(--ink);
	}
	.lbl {
		font: 700 13px var(--font-sans);
		fill: var(--ink);
	}
	.val {
		font: 600 12px var(--font-mono);
		fill: var(--ink-2);
	}
	.sub {
		font-size: 9px;
	}
	.meter-t {
		fill: var(--series-2);
	}
	.mbox {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.mtitle {
		font: 700 11px var(--font-sans);
		fill: var(--series-2);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.arrow {
		stroke: var(--series);
		stroke-linecap: round;
	}
	.arrowh {
		fill: var(--series);
	}
	.arrow.stolen {
		stroke: var(--series-2);
	}
	.arrowh.stolen {
		fill: var(--series-2);
	}
	.small-t {
		font: 600 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.stolen-t {
		fill: var(--series-2);
		font-weight: 800;
	}
	.leader {
		stroke: var(--series-2);
		stroke-width: 1;
		stroke-dasharray: 2 2;
	}
	.readouts {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.6rem;
		margin-top: 0.7rem;
	}
	.r {
		padding: 0.6rem 0.75rem;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.big {
		font-size: 1.25rem;
	}
	.bar {
		height: 8px;
		background: var(--surface-3);
		border-radius: 4px;
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
	}
	.bar .ok {
		background: var(--ok);
	}
	.bar .meh {
		background: var(--series-2);
	}
	.bar .bad {
		background: var(--bad);
	}
	b.ok,
	.tiny.ok {
		color: var(--ok);
	}
	b.meh,
	.tiny.meh {
		color: var(--series-2);
	}
	b.bad,
	.tiny.bad {
		color: var(--bad);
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
		.pickers,
		.readouts {
			grid-template-columns: 1fr;
		}
		/* the drawing shrinks to about two thirds on a phone: keep its words readable */
		.lbl {
			font-size: 16px;
		}
		.val {
			font-size: 15px;
		}
		.small-t {
			font-size: 14px;
		}
	}
</style>
