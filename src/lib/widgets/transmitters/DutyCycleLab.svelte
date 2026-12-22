<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { useNarrow } from './narrow.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { MODES, MODE_ORDER, envelopeArea, averagePower, type ModeId } from '#lib/waves/transmitters-power';

	const w = useWidget();
	/** the finals can shed this much heat, continuously (watts of average RF) */
	const LIMIT = 50;

	let mode = $state<ModeId>('ssb');
	let pep = $state(100);
	let exposure = $state(false);
	/** the last 6-minute test, or null if the settings changed since */
	let test = $state<{ mode: ModeId; pep: number; avg: number } | null>(null);
	const heat = new Tween(0, { duration: 2500, easing: cubicOut });

	const m = $derived(MODES[mode]);
	const avg = $derived(averagePower(pep, m.duty));
	const r1 = (v: number) => Math.round(v * 10) / 10;
	const dutyText = (d: number) => (d === 1 ? '1' : String(d));

	function pick(id: ModeId) {
		mode = id;
		reset();
	}
	function reset() {
		test = null;
		heat.set(0, { duration: 300 });
	}
	function transmit() {
		test = { mode, pep, avg: r1(avg) };
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		heat.set(0, { duration: 0 });
		heat.set(Math.min(2.1, avg / LIMIT), { duration: reduce ? 0 : 2500 });
		for (const ms of MISSIONS) if (!achieved[ms.id] && ms.test(test)) achieved[ms.id] = true;
		if (MISSIONS.every((ms) => achieved[ms.id])) w.complete();
	}

	type Test = { mode: ModeId; pep: number; avg: number };
	const MISSIONS: { id: string; text: string; test: (t: Test) => boolean }[] = [
		{ id: 'ssb', text: 'Talk on SSB voice at the full 100 W PEP and stay cool.', test: (t) => t.mode === 'ssb' && t.pep === 100 },
		{ id: 'hot', text: 'Overheat the finals: try RTTY at 100 W.', test: (t) => t.avg > LIMIT },
		{ id: 'rtty', text: 'Find the highest PEP that keeps RTTY safe.', test: (t) => t.mode === 'rtty' && t.pep === LIMIT },
		{ id: 'forty', text: 'Find a mode that averages exactly 40 W at 100 W PEP.', test: (t) => t.pep === 100 && Math.abs(t.avg - 40) < 1e-9 }
	];
	let achieved = $state<Record<string, boolean>>({});

	const status = $derived.by(() => {
		if (!test) return { kind: 'info', text: 'Pick a mode and a PEP, then press Transmit for a 6-minute test: you keep sending in that mode, with no pauses to listen.' };
		const name = MODES[test.mode].label;
		const pct = Math.round((test.avg / LIMIT) * 100);
		let extra = '';
		if (test.mode === 'ft8') extra = ' FT8 sends in one 15-second slot and listens in the next, so it averages only 42 % of its PEP.';
		if (test.mode === 'cw' && test.pep === 100) extra = ' SSB with a speech processor also averages 40 %.';
		if (test.mode === 'ssb-proc' && test.pep === 100) extra = ' CW also averages 40 %.';
		if (test.avg > LIMIT)
			return {
				kind: 'bad',
				text: `Overheated! ${name} at ${test.pep} W PEP averages ${test.avg} W: ${pct} % of the ${LIMIT} W the finals can shed.${test.mode === 'rtty' || test.mode === 'fm' ? ' The carrier never rests, so average = PEP.' : ''}${extra}`
			};
		if (test.avg === LIMIT) return { kind: 'good', text: `Right at the limit: ${test.avg} W average is exactly what the finals can shed. Safe, but not a watt more.${extra}` };
		if (pct >= 80) return { kind: 'warn', text: `Warm but safe: ${name} at ${test.pep} W PEP averages ${test.avg} W, ${pct} % of the finals’ limit.${extra}` };
		return { kind: 'good', text: `Cool: ${name} at ${test.pep} W PEP averages only ${test.avg} W, ${pct} % of the finals’ limit.${extra}` };
	});

	const exposureText = $derived(
		mode === 'ft8'
			? `6-minute average: ${pep} W × 0.42 = ${r1(pep * 0.42)} W. FT8’s 42 % already includes its listening slots, so don’t halve it again.`
			: `6-minute average if you transmit half the time: ${pep} W × ${dutyText(m.duty)} × 0.5 = ${r1(avg * 0.5)} W`
	);

	// ── envelope plot ──
	const nar = useNarrow();
	/** a narrower viewBox on phones keeps the text readable */
	const VW = $derived(nar.on ? 380 : 600);
	const L = 46;
	const R = $derived(VW - 12);
	const T = 14;
	const B = 146;
	const X = $derived((s: number) => L + ((R - L) * s) / m.span);
	const Y = (wt: number) => B - (wt / 100) * (B - T);
	const area = $derived(envelopeArea(mode, pep, X, Y));
	const xticks = $derived(m.span === 60 ? [0, 10, 20, 30, 40, 50, 60] : [0, 0.5, 1, 1.5, 2, 2.5, 3]);
	const merged = $derived(Math.abs(avg - pep) < 1e-9);
	/** the PEP and average lines are too close for a label each: one shared label above the PEP line */
	const crowded = $derived(!merged && Y(avg) - Y(pep) < 18);

	// ── finals panel ──
	const TUBE_TOP = 34;
	const TUBE_BOT = 164;
	const tubeH = TUBE_BOT - TUBE_TOP;
	/** thermometer covers 0…200 % of the limit */
	const fillH = $derived(Math.max(0, Math.min(2.1, heat.current)) * (tubeH / 2));
	const hot = $derived(heat.current > 1.0001);
	const fillColour = $derived(heat.current > 1.0001 ? 'var(--bad)' : heat.current >= 0.8 ? 'var(--series-2)' : 'var(--ok)');
</script>

<div class="dc">
	<p class="spec small">
		<b>Your transceiver:</b> up to <b>100 W <Abbr t="PEP" /></b>. Its finals can shed the heat of <b>{LIMIT} W average</b>, continuously. The test: 6 minutes
		of sending in the chosen mode (talking, keying or data, as that mode does), never pausing to listen.
	</p>

	<div class="modes" role="group" aria-label="Mode">
		{#each MODE_ORDER as id (id)}
			<button class={['btn', 'small', mode === id && 'primary']} aria-pressed={mode === id} onclick={() => pick(id)}><span><AbbrText text={MODES[id].label} interactive={false} /></span></button>
		{/each}
	</div>
	<div class="controls">
		<label>
			<span class="small"><AbbrText text="PEP" interactive={false} /> setting <b class="mono">{pep} W</b></span>
			<input type="range" min="10" max="100" step="5" bind:value={pep} oninput={reset} aria-label="PEP setting in watts" />
		</label>
		<button class="btn primary" onclick={transmit}>Transmit for 6 minutes</button>
	</div>

	<div class="stage">
		<div class="screen">
			<svg
				viewBox="0 0 {VW} 190"
				class={[nar.on && 'nar']}
				role="img"
				aria-label="Envelope of {m.label} at {pep} watts PEP over {m.span} seconds. Average {r1(avg)} watts. The finals' limit is {LIMIT} watts average."
			>
				{#each [0, 25, 50, 75, 100] as wt (wt)}
					<line x1={L} y1={Y(wt)} x2={R} y2={Y(wt)} class="grid" />
					<text x={L - 6} y={Y(wt) + 3.5} class="tick" text-anchor="end">{wt}</text>
				{/each}
				{#each xticks as s (s)}
					<text x={X(s)} y={B + 15} class="tick" text-anchor="middle">{s}</text>
				{/each}
				<text x={(L + R) / 2} y="184" class="axl" text-anchor="middle">time (s){m.span === 60 ? ': zoomed out to a whole minute' : ''}</text>
				<text x="12" y={(T + B) / 2} class="axl" text-anchor="middle" transform="rotate(-90 12 {(T + B) / 2})">power (W)</text>
				<path d={area} class="area" />
				<line x1={L} y1={Y(LIMIT)} x2={R} y2={Y(LIMIT)} class="limit" />
				<line x1={L} y1={Y(pep)} x2={R} y2={Y(pep)} class="pep" />
				{#if merged}
					<line x1={L} y1={Y(avg)} x2={R} y2={Y(avg)} class="avg" />
					<text x={R - 4} y={Y(pep) - 5} class="lab both" text-anchor="end">average = PEP = {pep} W</text>
				{:else}
					<line x1={L} y1={Y(avg)} x2={R} y2={Y(avg)} class="avg" />
					{#if crowded}
						<text x={R - 4} y={Y(pep) - 5} class="lab pl" text-anchor="end"
							>PEP {pep} W<tspan class="sep">&nbsp;·&nbsp;</tspan><tspan class="al2">average {r1(avg)} W</tspan></text
						>
					{:else}
						<text x={R - 4} y={Y(pep) - 5} class="lab pl" text-anchor="end">PEP {pep} W</text>
						<text x={R - 4} y={Y(avg) - 5} class="lab al" text-anchor="end">average {r1(avg)} W</text>
					{/if}
				{/if}
				<!-- above the dotted line when the average line runs just below it -->
				<text x={L + 5} y={avg >= LIMIT - 12 && avg < LIMIT ? Y(LIMIT) - 5 : Y(LIMIT) + 14} class="lab lim">limit: {LIMIT} W average</text>
			</svg>
		</div>

		<div class="finals">
			<svg viewBox="0 0 170 190" role="img" aria-label="Heat in the finals: {test ? Math.round((test.avg / LIMIT) * 100) + ' percent of the limit' : 'cold, not tested yet'}">
				<text x="85" y="14" class="ftitle" text-anchor="middle">heat in the finals</text>
				<!-- heatsink with fins, transistor bolted on -->
				{#each [0, 1, 2, 3, 4, 5] as i (i)}
					<rect x="14" y={64 + i * 14} width="56" height="7" rx="1.5" class="fin" />
				{/each}
				<rect x="64" y="60" width="10" height="84" class="sinkbase" />
				<rect x="28" y="84" width="34" height="40" rx="3" class={['tr', hot && 'trhot']} />
				<circle cx="45" cy="93" r="3.4" class="bolt" />
				{#each [36, 45, 54] as x (x)}
					<line x1={x} y1="124" x2={x} y2="146" class="leg" />
				{/each}
				<text x="45" y="162" class="flab" text-anchor="middle">final transistor</text>
				{#if hot}
					<g class="smoke" aria-hidden="true">
						<circle cx="40" cy="74" r="7" />
						<circle cx="50" cy="60" r="9" />
						<circle cx="42" cy="44" r="11" />
					</g>
				{/if}
				<!-- thermometer: 0 at the bottom, limit halfway, twice the limit at the top -->
				<rect x="112" y={TUBE_TOP} width="16" height={tubeH} rx="8" class="tube" />
				<rect x="115" y={TUBE_BOT - fillH} width="10" height={fillH} rx="5" style:fill={fillColour} />
				<circle cx="120" cy={TUBE_BOT + 9} r="11" style:fill={test ? fillColour : 'var(--surface-3)'} />
				<line x1="104" y1={TUBE_TOP + tubeH / 2} x2="136" y2={TUBE_TOP + tubeH / 2} class="mark" />
				<text x="139" y={TUBE_TOP + tubeH / 2 + 4} class="tlab lm">limit</text>
				<text x="139" y={TUBE_TOP + 10} class="tlab">too</text>
				<text x="139" y={TUBE_TOP + 22} class="tlab">hot</text>
				<text x="139" y={TUBE_BOT - 2} class="tlab">cool</text>
			</svg>
		</div>
	</div>

	<p class="mono small calc">Average = <Abbr t="PEP" /> × duty factor = {pep} W × {dutyText(m.duty)} = <b>{r1(avg)} W</b></p>
	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>

	<label class="tog small"><input type="checkbox" bind:checked={exposure} /> <span>Also count listening time, as for an <AbbrText text="RF" interactive={false} /> exposure check</span></label>
	{#if exposure}<p class="small calc"><AbbrText text={exposureText} /></p>{/if}

	<ul class="missions">
		{#each MISSIONS as ms (ms.id)}
			<li class={[achieved[ms.id] && 'done']}><span aria-hidden="true">{achieved[ms.id] ? '✓' : '○'}</span> <AbbrText text={ms.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.spec {
		margin: 0 0 0.6rem;
		background: var(--surface-2);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
	}
	.modes {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.controls {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 1rem;
		align-items: end;
		margin-top: 0.6rem;
	}
	.controls label {
		display: flex;
		flex-direction: column;
	}
	.stage {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 170px;
		gap: 0.6rem;
		margin-top: 0.75rem;
		align-items: stretch;
	}
	.screen {
		background: var(--night);
		border-radius: var(--radius-sm);
		padding: 0.3rem;
	}
	.screen svg {
		width: 100%;
		display: block;
	}
	.grid {
		stroke: var(--night-ink);
		stroke-opacity: 0.12;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--night-ink);
		fill-opacity: 0.7;
	}
	.axl {
		font: 600 11px var(--font-sans);
		fill: var(--night-ink);
		fill-opacity: 0.75;
	}
	.area {
		fill: var(--series);
		fill-opacity: 0.35;
		stroke: var(--series);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.pep {
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.avg {
		stroke: var(--series-3);
		stroke-width: 2.5;
	}
	.limit {
		stroke: var(--bad);
		stroke-width: 2;
		stroke-dasharray: 2 4;
	}
	.lab {
		font: 700 12px var(--font-sans);
		paint-order: stroke;
		stroke: var(--night);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.lab.pl {
		fill: var(--series-2);
	}
	.lab.al,
	.lab.both,
	.al2 {
		fill: var(--series-3);
	}
	.sep {
		fill: var(--night-ink);
	}
	.lab.lim {
		fill: var(--bad);
	}
	.finals {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		display: flex;
		align-items: center;
	}
	.finals svg {
		width: 100%;
		display: block;
	}
	.ftitle {
		font: 700 11.5px var(--font-sans);
		fill: var(--ink);
	}
	.fin {
		fill: var(--surface-3);
		stroke: var(--line-strong);
	}
	.sinkbase {
		fill: var(--line-strong);
	}
	.tr {
		fill: var(--ink-2);
		transition: fill 0.6s;
	}
	.tr.trhot {
		fill: var(--bad);
	}
	.bolt {
		fill: var(--surface-3);
	}
	.leg {
		stroke: var(--ink-2);
		stroke-width: 3;
	}
	.flab,
	.tlab {
		font: 600 10px var(--font-sans);
		fill: var(--muted);
	}
	.tlab.lm {
		fill: var(--bad);
		font-weight: 700;
	}
	.tube {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.mark {
		stroke: var(--bad);
		stroke-width: 2;
		stroke-dasharray: 2 3;
	}
	.smoke circle {
		fill: var(--muted);
		fill-opacity: 0.45;
		animation: puff 2.4s ease-out infinite;
		transform-box: fill-box;
		transform-origin: center;
	}
	.smoke circle:nth-child(2) {
		animation-delay: 0.8s;
	}
	.smoke circle:nth-child(3) {
		animation-delay: 1.6s;
	}
	@keyframes puff {
		0% {
			transform: translateY(14px) scale(0.5);
			opacity: 0;
		}
		30% {
			opacity: 1;
		}
		100% {
			transform: translateY(-12px) scale(1.2);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.smoke circle {
			animation: none;
		}
	}
	.calc {
		margin: 0.5rem 0 0.2rem;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.4rem 0;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.status.warn {
		background: var(--accent-soft);
	}
	.status.info {
		background: var(--info-soft);
	}
	.tog {
		display: flex;
		gap: 0.4rem;
		align-items: flex-start;
		margin-top: 0.4rem;
		font-weight: 600;
	}
	.tog input {
		margin-top: 0.2rem;
		flex: none;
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
	.nar .tick {
		font-size: 13px;
	}
	.nar .axl {
		font-size: 13px;
	}
	.nar .lab {
		font-size: 14px;
	}
	@media (max-width: 640px) {
		.stage,
		.controls {
			grid-template-columns: 1fr;
		}
		.finals {
			max-width: 220px;
			margin: 0 auto;
			width: 100%;
		}
	}
</style>
