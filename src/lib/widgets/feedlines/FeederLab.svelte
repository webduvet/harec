<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import {
		CABLES,
		ledgerEnd,
		ledgerStart,
		ledgerTrip,
		lineLossDb,
		meterReadings,
		swrAtInput,
		totalLossDb,
		type CableId,
		type HfBand,
		type Ledger
	} from '#lib/waves/feedlines-line';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();
	const narrow = useNarrow();
	const P = 100;
	const CABLE_IDS: CableId[] = ['ideal', 'rg58', 'rg213', 'window'];
	const SWRS = [1, 1.5, 2, 3, 6, 10];

	let cableId = $state<CableId>('rg58');
	let band = $state<HfBand>(28);
	let len = $state(30);
	let swr = $state(1);
	let ledger = $state<Ledger>(ledgerStart(P));

	const cable = $derived(CABLES[cableId]);
	const matched = $derived(lineLossDb(cable.loss[band], len));
	const total = $derived(totalLossDb(matched, swr));
	const extra = $derived(total - matched);
	const atTx = $derived(swrAtInput(matched, swr));
	const meter = $derived(meterReadings(P, matched, swr));
	const done = $derived(ledger.bouncing < 0.05);

	// any change of settings starts a fresh burst
	function set(fn: () => void) {
		fn();
		ledger = ledgerStart(P);
	}
	function trip() {
		ledger = ledgerTrip(ledger, matched, swr);
		check();
	}
	function skip() {
		ledger = ledgerEnd(P, matched, swr);
		check();
	}

	// ── missions ──
	const MISSIONS = [
		{ id: 'lost', text: 'Reflected power isn’t lost: on the ideal line with an SWR of 3, send trips until at least 99 % has reached the antenna.' },
		{ id: 'half', text: 'Half gone: on 28 MHz with a perfect match (SWR 1), find a real cable and length that turns half the power into heat.' },
		{ id: 'same', text: 'Same mismatch, different feeder: 14 MHz, 100 m, SWR 6. Get at least 80 W to the antenna with a real cable.' },
		{ id: 'fool', text: 'Fooled by the feeder: make the SWR at the antenna 6 or more while the meter at the transmitter shows less than 2.' }
	];
	let achieved = $state<Record<string, boolean>>({});
	/** the first mission's settings, but skipped to the end: say why it didn't tick */
	const skipNoted = $derived(!Number.isFinite(ledger.trips) && cableId === 'ideal' && swr === 3 && !achieved.lost);
	function check() {
		// trip by trip only: "Skip to the end" shows the answer but doesn't count
		if (cableId === 'ideal' && swr === 3 && Number.isFinite(ledger.trips) && ledger.antenna >= 99) achieved.lost = true;
		if (cableId !== 'ideal' && band === 28 && swr === 1 && matched >= 2.7 && matched <= 3.3) achieved.half = true;
		if (cableId !== 'ideal' && band === 14 && len === 100 && swr === 6 && P * 10 ** (-total / 10) >= 80) achieved.same = true;
		if (swr >= 6 && atTx < 2) achieved.fool = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	}
	$effect(() => {
		// settings-only missions tick as soon as the settings are right
		void [cableId, band, len, swr];
		check();
	});

	// ── drawing: a narrower scene on phones, so the labels stay readable ──
	const G = $derived(
		narrow.on
			? { W: 360, box: { x: 2, y: 28, w: 84, h: 64 }, FX0: 94, FX1: 296, ant: 326, arm: 30, bar: 300, minSeg: 16 }
			: { W: 600, box: { x: 10, y: 38, w: 76, h: 44 }, FX0: 92, FX1: 498, ant: 540, arm: 34, bar: 580, minSeg: 9 }
	);
	const FX0 = $derived(G.FX0);
	const FX1 = $derived(G.FX1);
	const windows = $derived(Array.from({ length: Math.floor((FX1 - FX0 - 10) / 23) }, (_, i) => FX0 + 10 + i * 23));
	const BX = $derived(G.bar / 100);
	const pct = (v: number) => (v / P) * 100;
	const segs = $derived([
		{ k: 'ant', label: 'reached the antenna', v: ledger.antenna },
		{ k: 'heat', label: 'heat in the feeder', v: ledger.heat },
		{ k: 'bounce', label: 'still on the line', v: ledger.bouncing }
	]);
	const segX = $derived.by(() => {
		let x = 0;
		return segs.map((s) => {
			const out = { ...s, x, wpx: pct(s.v) };
			x += pct(s.v);
			return out;
		});
	});
	const W = (v: number) => (v >= 10 ? Math.round(v).toString() : v >= 0.05 ? v.toFixed(1) : '0');
	const db = (v: number) => (v < 0.05 ? v.toFixed(2) : v.toFixed(1));
</script>

<div class="fl">
	<div class="controls">
		<div class="grp">
			<span class="small"><b>Feeder</b></span>
			<div class="chips">
				{#each CABLE_IDS as id (id)}
					<button class={['btn', 'small', cableId === id ? 'primary' : 'ghost']} onclick={() => set(() => (cableId = id))}>{CABLES[id].name}</button>
				{/each}
			</div>
		</div>
		<div class="grp">
			<span class="small"><b>Band</b></span>
			<div class="chips">
				{#each [14, 28] as const as b (b)}
					<button class={['btn', 'small', band === b ? 'primary' : 'ghost']} onclick={() => set(() => (band = b))}>{b} MHz</button>
				{/each}
			</div>
		</div>
		<div class="grp">
			<span class="small"><b><Abbr t="SWR" /> at the antenna</b></span>
			<div class="chips">
				{#each SWRS as s (s)}
					<button class={['btn', 'small', swr === s ? 'primary' : 'ghost']} onclick={() => set(() => (swr = s))}>{s}</button>
				{/each}
			</div>
		</div>
		<label class="grp">
			<span class="small"><b>Length:</b> <span class="mono">{len} m</span></span>
			<input type="range" min="5" max="100" step="5" value={len} oninput={(e) => set(() => (len = +e.currentTarget.value))} aria-label="Feeder length in metres" />
		</label>
	</div>

	<svg
		viewBox="0 0 {G.W} 112"
		class={{ narrow: narrow.on }}
		role="img"
		aria-label="{len} metres of {cable.name} from a 100 watt transmitter to an antenna with SWR {swr}. {W(ledger.antenna)} watts have reached the antenna."
	>
		<rect x={G.box.x} y={G.box.y} width={G.box.w} height={G.box.h} rx="7" class="box" />
		{#if narrow.on}
			<text x={G.box.x + G.box.w / 2} y="49" text-anchor="middle" class="boxt">Trans-</text>
			<text x={G.box.x + G.box.w / 2} y="65" text-anchor="middle" class="boxt">mitter</text>
			<text x={G.box.x + G.box.w / 2} y="83" text-anchor="middle" class="boxt mono">100 W</text>
		{:else}
			<text x={G.box.x + G.box.w / 2} y="57" text-anchor="middle" class="boxt">Transmitter</text>
			<text x={G.box.x + G.box.w / 2} y="73" text-anchor="middle" class="boxt mono">100 W</text>
		{/if}
		{#if cableId === 'window'}
			<line x1={FX0 - 6} y1="54" x2={FX1} y2="54" class="wire" />
			<line x1={FX0 - 6} y1="66" x2={FX1} y2="66" class="wire" />
			{#each windows as x (x)}<rect {x} y="56" width="12" height="8" rx="2" class="win" />{/each}
		{:else if cableId === 'ideal'}
			<line x1={FX0 - 6} y1="54" x2={FX1} y2="54" class="ideal" />
			<line x1={FX0 - 6} y1="66" x2={FX1} y2="66" class="ideal" />
		{:else}
			<rect x={FX0 - 6} y={cableId === 'rg58' ? 55 : 52} width={FX1 - FX0 + 6} height={cableId === 'rg58' ? 10 : 16} rx="5" class="coax" />
		{/if}
		<!-- antenna -->
		<line x1={FX1} y1="60" x2={G.ant} y2="60" class="wire" />
		<line x1={G.ant} y1="60" x2={G.ant} y2="18" class="mast" />
		<line x1={G.ant - G.arm} y1="18" x2={G.ant + G.arm} y2="18" class="aerial" />
		<text x={G.ant} y="95" text-anchor="middle" class="boxt">Antenna</text>
		<text x={G.ant} y="110" text-anchor="middle" class="tiny-t">SWR {swr}</text>
		<!-- the burst -->
		{#if !done}
			{#if ledger.at === 'tx'}
				<path d="M{FX0 + 6} 34 H{FX0 + 66} M{FX0 + 58} 28 L{FX0 + 68} 34 L{FX0 + 58} 40" class="arrow fwd" />
				<text x={FX0 + 6} y="24" class="pk fwd">{W(ledger.bouncing)} W going up →</text>
			{:else}
				<path d="M{FX1 - 6} 34 H{FX1 - 66} M{FX1 - 58} 28 L{FX1 - 68} 34 L{FX1 - 58} 40" class="arrow back" />
				<text x={FX1 - 6} y="24" text-anchor="end" class="pk back">← {W(ledger.bouncing)} W reflected</text>
			{/if}
		{/if}
	</svg>

	<p class="small cap-line">{len} m of {cableId === 'ideal' ? 'ideal line (no loss)' : cable.name}{cableId === 'ideal' ? '' : ` · loses ${cable.loss[band]} dB per 100 m at ${band} MHz`}</p>

	<div class="row" style="--gap: 0.5rem">
		<button class="btn small primary" onclick={trip} disabled={done}>Next trip ▸</button>
		<button class="btn small" onclick={skip} disabled={done}>Skip to the end ▸▸</button>
		<button class="btn small ghost" onclick={() => (ledger = ledgerStart(P))}>Send a new burst</button>
		<span class="tiny muted">{Number.isFinite(ledger.trips) ? `Trips so far: ${ledger.trips}` : 'Skipped to the end: every trip done'}</span>
	</div>

	{#if skipNoted}
		<p class="tiny note" aria-live="polite">Skipping doesn’t tick the first mission: send a new burst and follow it with “Next trip”.</p>
	{/if}

	<div class="ledger">
		<p class="eyebrow">Where 100 W of transmitter energy ends up</p>
		<svg
			viewBox="0 0 {G.bar + 20} 56"
			class={{ narrow: narrow.on }}
			role="img"
			aria-label="{W(ledger.antenna)} watts reached the antenna, {W(ledger.heat)} watts became heat, {W(ledger.bouncing)} watts still bouncing."
		>
			<defs>
				<pattern id="fl-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
					<rect width="6" height="6" class="hatch-bg" />
					<line x1="0" y1="0" x2="0" y2="6" class="hatch-ln" />
				</pattern>
			</defs>
			<rect x="10" y="6" width={G.bar} height="30" rx="4" class="track" />
			{#each segX as s (s.k)}
				{#if s.wpx > 0.05}
					<rect x={10 + s.x * BX} y="6" width={s.wpx * BX} height="30" class={['seg', s.k]} />
					{#if s.wpx > G.minSeg}<text x={10 + (s.x + s.wpx / 2) * BX} y="26" text-anchor="middle" class={['segt', s.k]}>{W(s.v)} W</text>{/if}
				{/if}
			{/each}
			{#each [0, 25, 50, 75, 100] as t (t)}
				<text x={10 + t * BX} y="52" text-anchor={t === 0 ? 'start' : t === 100 ? 'end' : 'middle'} class="tiny-t">{t} W</text>
			{/each}
		</svg>
		<div class="keys small">
			<span><span class="key ant"></span> reached the antenna: <b class="mono">{W(ledger.antenna)} W</b></span>
			<span><span class="key heat"></span> heat in the feeder: <b class="mono">{W(ledger.heat)} W</b></span>
			<span><span class="key bounce"></span> still on the line: <b class="mono">{W(ledger.bouncing)} W</b></span>
		</div>
	</div>

	<div class="facts small">
		<div><span class="k">Feeder’s own loss (matched)</span><b class="mono">{db(matched)} dB</b></div>
		<div><span class="k">Total loss at this SWR</span><b class="mono">{db(total)} dB</b> <span class="tiny muted">(+{db(extra)} dB from the mismatch)</span></div>
		<div><span class="k"><Abbr t="SWR" /> at the antenna → at the transmitter end</span><b class="mono">{swr} → {atTx.toFixed(1)}</b></div>
		<div>
			<span class="k">Meter at the transmitter end (sending steadily)</span>
			<b class="mono">forward {W(meter.fwd)} W · reflected {W(meter.ref)} W</b>
			<span>net into the feeder: <b class="mono">{W(meter.net)} W</b></span>
			<span>
				of which the antenna gets: <b class="mono">{W(meter.antenna)} W</b>
				{#if meter.net - meter.antenna >= 0.05}<span class="tiny muted">· the rest heats the feeder</span>{/if}
			</span>
		</div>
	</div>
	{#if cableId === 'window'}
		<p class="tiny note">
			Window line is 450 Ω, so a 50 Ω transmitter would need a balanced <Abbr t="ATU" /> at the shack end (the ATU
			topic comes next). The SWR and the meter readings here are for the 450 Ω line itself, just before that ATU.
		</p>
	{/if}
	<p class="tiny muted">
		Simplified model: whatever comes back down the feeder is sent straight up again by the transmitter end. The antenna takes its share on
		every arrival; the rest bounces.
	</p>

	<ul class="missions" aria-live="polite">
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
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
	}
	svg {
		width: 100%;
		display: block;
	}
	.controls + svg {
		margin: 0.75rem 0 0.5rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.box {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.boxt {
		font: 600 10.5px var(--font-sans);
		fill: var(--ink-2);
	}
	.tiny-t {
		font: 600 10px var(--font-sans);
		fill: var(--muted);
	}
	.wire {
		stroke: #c97b3a;
		stroke-width: 2.5;
	}
	.win {
		fill: var(--surface-2);
		stroke: var(--ink-2);
		stroke-opacity: 0.4;
	}
	.ideal {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.coax {
		fill: var(--ink-2);
	}
	.mast {
		stroke: var(--muted);
		stroke-width: 3;
	}
	.aerial {
		stroke: var(--ink);
		stroke-width: 3;
	}
	.arrow {
		fill: none;
		stroke-width: 3;
	}
	.arrow.fwd {
		stroke: var(--series);
	}
	.arrow.back {
		stroke: var(--series-2);
		stroke-dasharray: 6 3;
	}
	.pk {
		font: 700 11px var(--font-mono);
	}
	.pk.fwd {
		fill: var(--series);
	}
	.pk.back {
		fill: var(--series-2);
	}
	.ledger {
		margin: 0.75rem 0 0.4rem;
	}
	.ledger .eyebrow {
		margin: 0;
	}
	.track {
		fill: var(--surface-2);
		stroke: var(--line-strong);
	}
	.seg.ant {
		fill: var(--series);
	}
	.seg.heat {
		fill: url(#fl-hatch);
	}
	.hatch-bg {
		fill: var(--series-2);
	}
	.hatch-ln {
		stroke: var(--surface);
		stroke-width: 1.5;
		stroke-opacity: 0.45;
	}
	.seg.bounce {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-dasharray: 3 2;
	}
	.segt {
		font: 700 12px var(--font-mono);
		fill: #fff;
	}
	/* phones: narrower drawings with bigger text (they are shown at about 0.8 of their size) */
	svg.narrow .boxt,
	svg.narrow .pk {
		font-size: 16px;
	}
	svg.narrow .tiny-t {
		font-size: 14px;
	}
	svg.narrow .segt {
		font-size: 15px;
	}
	.note {
		background: var(--info-soft);
		padding: 0.4rem 0.65rem;
		border-radius: var(--radius-sm);
		margin: 0.3rem 0;
	}
	.segt.bounce {
		fill: var(--ink);
	}
	.keys {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 1.2rem;
		margin-top: 0.2rem;
	}
	.key {
		display: inline-block;
		width: 14px;
		height: 10px;
		border-radius: 2px;
		vertical-align: middle;
		background: var(--series);
	}
	.key.heat {
		background: repeating-linear-gradient(45deg, var(--series-2) 0 3px, color-mix(in srgb, var(--series-2) 60%, var(--surface)) 3px 5px);
	}
	.key.bounce {
		background: var(--surface-3);
		border: 1px dashed var(--ink-2);
	}
	.facts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem 1rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.8rem;
		margin: 0.6rem 0 0.3rem;
	}
	.facts div {
		display: flex;
		flex-direction: column;
	}
	.facts .k {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
		font-weight: 700;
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
		.controls,
		.facts {
			grid-template-columns: 1fr;
		}
	}
	.cap-line {
		text-align: center;
		color: var(--ink-2);
		font-weight: 600;
		margin: -0.3rem 0 0.5rem;
	}
</style>
