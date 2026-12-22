<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { DBW_TABLE, DIPOLE_DBI, effectivePower, wattsOf } from '#lib/antennas/antennas-model';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();

	const TX = [
		{ w: 10, dbw: 10 },
		{ w: 25, dbw: 14 },
		{ w: 50, dbw: 17 },
		{ w: 100, dbw: 20 }
	];
	const AMP = [0, 3, 6];
	const LOSS = [1, 2, 3];
	const ANT = [
		{ id: 'dipole', name: 'Half-wave dipole', label: '2.15 dBi', dbi: DIPOLE_DBI },
		{ id: 'yagi', name: '3-element Yagi', label: '7 dBd', dbi: 7 + DIPOLE_DBI },
		{ id: 'dish', name: 'Small dish', label: '12 dBi', dbi: 12 }
	];

	let tx = $state(20);
	let amp = $state(0);
	let loss = $state(3);
	let antId = $state('dipole');

	const ant = $derived(ANT.find((a) => a.id === antId)!);
	const p = $derived(effectivePower({ tx, amp, loss, gainDbi: ant.dbi }));
	const round2 = (v: number) => Math.round(v * 100) / 100;
	const dbTxt = (v: number) => `${round2(v)}`;
	const wTxt = (dbw: number) => {
		const isTable = DBW_TABLE.some(([d]) => Math.abs(d - dbw) < 1e-6);
		const v = wattsOf(Math.round(dbw * 100) / 100);
		const s = v >= 100 ? Math.round(v / 10) * 10 : v >= 10 ? Math.round(v) : Math.round(v * 10) / 10;
		return isTable ? `${s} W` : `≈ ${s} W`;
	};

	// chart
	// a narrower drawing on phones keeps the labels readable
	let cw = $state(0);
	const narrow = $derived(cw > 0 && cw < 560);
	const VW = $derived(narrow ? 390 : 600);
	const X0 = $derived(narrow ? 34 : 112);
	const X1 = $derived(VW - 10);
	const Y = (dbw: number) => 270 - ((dbw - 4) / 34) * 250;
	const COLS = $derived(narrow ? [66, 138, 210, 282, 354] : [150, 240, 330, 432, 530]);
	const HALF = $derived(narrow ? 25 : 34);
	const levels = $derived([tx, tx + amp, tx + amp - loss, p.eirp, p.erp]);
	const steps = $derived([
		{ from: 0, to: 1, text: amp ? `+${amp} dB` : 'no amp', loss: false },
		{ from: 1, to: 2, text: `−${loss} dB`, loss: true },
		{ from: 2, to: 3, text: `+${round2(ant.dbi)} dBi`, loss: false }
	]);
	const NAMES = $derived(narrow ? ['Radio', 'Amp', 'Feeder', 'EIRP', 'ERP'] : ['Transmitter', 'Amplifier', 'Feeder', 'EIRP', 'ERP']);

	const MISSIONS = [
		{ id: 'erp', text: 'With the Yagi, make the ERP exactly 26 dBW (400 W).', target: 26, kind: 'ERP', antenna: 'yagi' },
		{ id: 'eirp', text: 'With the dish, make the EIRP exactly 30 dBW (1 kW).', target: 30, kind: 'EIRP', antenna: 'dish' },
		{ id: 'sixty', text: 'Ireland, 60 m: with the dipole, get as close as you can to the 15 W EIRP limit (12 dBW) without going over.', target: 12, kind: 'EIRP', antenna: 'dipole' }
	];
	let achieved = $state<Record<string, boolean>>({});
	const active = $derived(MISSIONS.find((m) => !achieved[m.id]));
	$effect(() => {
		const t: Record<string, boolean> = {
			erp: antId === 'yagi' && Math.abs(p.erp - 26) < 0.01,
			eirp: antId === 'dish' && Math.abs(p.eirp - 30) < 0.01,
			sixty: antId === 'dipole' && Math.abs(p.eirp - 11.15) < 0.01
		};
		for (const k of Object.keys(t)) if (t[k] && !achieved[k]) achieved[k] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
	/** how the present station measures up: against the Yagi or dish mission if you picked that antenna, else the next one */
	const hint = $derived.by((): { text: string; over: boolean } | null => {
		const own = antId === 'dipole' ? undefined : MISSIONS.find((m) => !achieved[m.id] && m.antenna === antId);
		const aim = own ?? active;
		if (!aim) return null;
		const value = aim.kind === 'ERP' ? p.erp : p.eirp;
		const gap = round2(value - aim.target);
		if (antId !== aim.antenna) {
			const needs = aim.antenna === 'yagi' ? 'Yagi' : aim.antenna;
			return Math.abs(gap) < 0.01 ? { text: `${aim.kind} is ${aim.target} dBW, but this mission needs the ${needs}.`, over: false } : null;
		}
		if (aim.id === 'sixty')
			return gap > 0
				? { text: `EIRP ${dbTxt(p.eirp)} dBW is over the 12 dBW limit.`, over: true }
				: { text: `EIRP ${dbTxt(p.eirp)} dBW is within the limit, but you can get closer to 12 dBW.`, over: false };
		return { text: `${aim.kind} is ${dbTxt(value)} dBW: ${Math.abs(gap)} dB ${gap > 0 ? 'over' : 'short of'} the target.`, over: false };
	});
</script>

<div class="sb" bind:clientWidth={cw}>
	<div class="cards">
		<div class="card-row">
			<span class="rk">Transmitter</span>
			<div class="seg" role="group" aria-label="Transmitter power">
				{#each TX as t (t.dbw)}
					<button class={{ on: tx === t.dbw }} aria-pressed={tx === t.dbw} onclick={() => (tx = t.dbw)}>{t.w} W <span class="sub">{t.dbw} <AbbrText text="dBW" interactive={false} /></span></button>
				{/each}
			</div>
		</div>
		<div class="card-row">
			<span class="rk">Amplifier</span>
			<div class="seg" role="group" aria-label="Amplifier gain">
				{#each AMP as a (a)}
					<button class={{ on: amp === a }} aria-pressed={amp === a} onclick={() => (amp = a)}>{a ? `+${a} dB` : 'none'}</button>
				{/each}
			</div>
		</div>
		<div class="card-row">
			<span class="rk">Feeder loss</span>
			<div class="seg" role="group" aria-label="Feeder loss">
				{#each LOSS as l (l)}
					<button class={{ on: loss === l }} aria-pressed={loss === l} onclick={() => (loss = l)}>{l} dB</button>
				{/each}
			</div>
		</div>
		<div class="card-row">
			<span class="rk">Antenna</span>
			<div class="seg" role="group" aria-label="Antenna">
				{#each ANT as a (a.id)}
					<button class={{ on: antId === a.id }} aria-pressed={antId === a.id} onclick={() => (antId = a.id)}>{a.name} <span class="sub"><AbbrText text={a.label} interactive={false} /></span></button>
				{/each}
			</div>
		</div>
	</div>
	{#if antId === 'yagi'}<p class="tiny muted conv"><AbbrText text="The maker says 7 dBd. For EIRP convert to dBi: 7 + 2.15 = 9.15 dBi." /></p>{/if}

	<svg viewBox="0 0 {VW} 300" role="img" aria-label="Level diagram. Transmitter {tx} dBW, after the amplifier {tx + amp} dBW, after the feeder {tx + amp - loss} dBW. EIRP {dbTxt(p.eirp)} dBW, ERP {dbTxt(p.erp)} dBW.">
		{#each DBW_TABLE as [d, watts] (d)}
			<line x1={X0} y1={Y(d)} x2={X1} y2={Y(d)} class="guide" />
			<text x={X0 - 6} y={Y(d) + 4} text-anchor="end" class="gl">{narrow ? d : `${d} dBW · ${watts >= 1000 ? `${watts / 1000} kW` : `${watts} W`}`}</text>
		{/each}
		{#if active}
			<line x1={X0} y1={Y(active.target)} x2={X1} y2={Y(active.target)} class="target" />
			<text x={X1} y="12" text-anchor="end" class="tgt">dashed line: target {active.kind} {active.target === 12 ? '≤ ' : ''}{active.target} dBW</text>
		{/if}
		{#each steps as s (s.to)}
			<line x1={COLS[s.from] + HALF} y1={Y(levels[s.from])} x2={COLS[s.to] - HALF} y2={Y(levels[s.to])} class={['step', s.loss && 'lossy']} />
			<text x={(COLS[s.from] + COLS[s.to]) / 2} y={Math.max(Y(levels[s.from]), Y(levels[s.to])) + 18} text-anchor="middle" class={['sl', s.loss && 'lossy']}>{s.text}</text>
		{/each}
		<line x1={COLS[3] + HALF} y1={Y(p.eirp)} x2={COLS[4] - HALF} y2={Y(p.erp)} class="step lossy" />
		<text x={(COLS[3] + COLS[4]) / 2} y={Y(p.erp) + 18} text-anchor="middle" class="sl lossy">−2.15 dB</text>
		{#each levels as lv, i (i)}
			<line x1={COLS[i] - HALF} y1={Y(lv)} x2={COLS[i] + HALF} y2={Y(lv)} class={['lvl', i >= 3 && 'end']} />
			<text x={COLS[i]} y={Y(lv) - 8} text-anchor="middle" class="lv">{dbTxt(lv)}</text>
			<text x={COLS[i]} y="292" text-anchor="middle" class="nm">{NAMES[i]}</text>
		{/each}
		<text x={X0} y="12" class="gl">dBW</text>
	</svg>

	<div class="out" aria-live="polite">
		<div><span class="k"><Abbr t="EIRP" /></span><span class="v mono">{dbTxt(p.eirp)} <Abbr t="dBW" /></span><span class="small">{wTxt(p.eirp)}</span></div>
		<div><span class="k"><Abbr t="ERP" /></span><span class="v mono">{dbTxt(p.erp)} <Abbr t="dBW" /></span><span class="small">{wTxt(p.erp)}</span></div>
		<div><span class="k">Into the antenna</span><span class="v mono">{dbTxt(p.atAntenna)} <Abbr t="dBW" /></span><span class="small">{wTxt(p.atAntenna)}: the most it can radiate</span></div>
	</div>
	<div aria-live="polite">
		{#if hint}<p class={['small', hint.over ? 'warnline' : 'hintline']}><AbbrText text={hint.text} /></p>{/if}
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
	{#if achieved.sixty}
		<p class="small aha">
			10 W, no amplifier and only 1 dB of feeder loss: 10 − 1 + 2.15 = 11.15 <Abbr t="dBW" />, about 13 W <Abbr t="EIRP" />. Any more power, or a
			gain antenna, and you would be over the limit, because on 60 m the antenna gain counts.
		</p>
	{/if}
</div>

<style>
	.cards {
		display: grid;
		gap: 0.4rem;
	}
	.card-row {
		display: grid;
		grid-template-columns: 7.5rem 1fr;
		gap: 0.5rem;
		align-items: center;
	}
	.rk {
		font-weight: 700;
		font-size: 0.88rem;
	}
	.seg {
		display: inline-flex;
		flex-wrap: wrap;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
		gap: 2px;
		justify-self: start;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.86rem;
		font-weight: 700;
		padding: 0.3rem 0.6rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.sub {
		font-weight: 500;
		font-size: 0.78rem;
		opacity: 0.85;
		font-family: var(--font-mono);
	}
	.conv {
		margin: 0.3rem 0 0;
	}
	svg {
		width: 100%;
		max-width: 680px;
		display: block;
		margin: 0.6rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.guide {
		stroke: var(--line);
		stroke-width: 1;
	}
	.gl {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.target {
		stroke: var(--ok);
		stroke-width: 2;
		stroke-dasharray: 8 4;
	}
	.tgt {
		font: 700 12px var(--font-sans);
		fill: var(--ok);
	}
	.lvl {
		stroke: var(--series);
		stroke-width: 4;
		stroke-linecap: round;
	}
	.lvl.end {
		stroke: var(--ink);
	}
	.step {
		stroke: var(--series);
		stroke-width: 2;
	}
	.step.lossy {
		stroke: var(--series-2);
		stroke-dasharray: 5 3;
	}
	.sl {
		font: 700 12px var(--font-mono);
		fill: var(--series);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.sl.lossy {
		fill: var(--series-2);
	}
	.lv {
		font: 800 13px var(--font-mono);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.nm {
		font: 700 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.out {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.5rem;
		margin-top: 0.6rem;
	}
	.out > div {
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
		font-size: 1.2rem;
		font-weight: 800;
	}
	.warnline,
	.hintline {
		padding: 0.4rem 0.65rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0;
	}
	.warnline {
		background: var(--bad-soft);
	}
	.hintline {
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
		.card-row {
			grid-template-columns: 1fr;
			gap: 0.15rem;
		}
		.out {
			grid-template-columns: 1fr;
		}
	}
</style>
