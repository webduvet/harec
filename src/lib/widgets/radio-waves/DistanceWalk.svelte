<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { plotPath } from '#lib/waves/wave';
	import { parseNumber, si } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';

	const w = useWidget();
	// readings at 1 km (far field): E = 100 mV/m, H = E ÷ 377, S = E × H
	const E0 = 0.1;
	const H0 = E0 / 377;
	const S0 = E0 * H0;

	let d = $state(1);
	const tenth = $derived(Math.round(d * 10));
	const ePct = $derived(100 / d);
	const sPct = $derived(100 / (d * d));

	// narrow screens get a squarer drawing with bigger lettering
	let cw = $state(700);
	const narrow = $derived(cw < 560);
	const VW = $derived(narrow ? 340 : 640);
	const XL = $derived(narrow ? 60 : 62);
	const XR = $derived(VW - (narrow ? 24 : 38));
	const CT = $derived(narrow ? 96 : 44); // top of the chart
	const CH = $derived(narrow ? 170 : 150);
	const GY = $derived(CT + CH + 118); // ground line of the walk
	const VH = $derived(GY + (narrow ? 23 : 18));
	const X = $derived((km: number) => XL + ((km - 1) / 9) * (XR - XL));
	const Y = $derived((pct: number) => CT + ((100 - pct) / 100) * CH);
	const eCurve = $derived(plotPath((k) => 100 / k, 1, 10, X, Y, 200));
	const sCurve = $derived(plotPath((k) => 100 / (k * k), 1, 10, X, Y, 200));
	// value tags beside the dots, pushed apart when the dots are close, and kept above the axis
	const tags = $derived.by(() => {
		let e = Y(ePct) + 4;
		let s = Math.max(Y(sPct) + 4, e + (narrow ? 19 : 16));
		if (s > Y(0) - 4) {
			s = Y(0) - 4;
			e = Math.min(e, s - (narrow ? 19 : 16));
		}
		return { e, s };
	});
	const fmtPct = (p: number) => (p >= 10 ? p.toFixed(0) : p.toFixed(1)).replace(/\.0$/, '');

	let predE = $state('');
	let predS = $state('');
	let predicted = $state<null | 'right' | 'wrong'>(null);
	/** why the last check did not count, or what to look at again */
	let feedback = $state('');
	function checkPrediction(event: SubmitEvent) {
		event.preventDefault();
		predicted = null;
		feedback = '';
		if (!predE.trim() || !predS.trim()) return void (feedback = 'Type both percentages first, one for E and one for S.');
		const e = parseNumber(predE, '%');
		const s = parseNumber(predS, '%');
		if (e === null || s === null) return void (feedback = 'Not checked yet: see the note under the box.');
		predicted = Math.abs(e - 20) <= 0.5 && Math.abs(s - 4) <= 0.5 ? 'right' : 'wrong';
		if (predicted === 'right') return;
		if (Math.abs(e - 0.2) < 0.001 || Math.abs(s - 0.04) < 0.001) feedback = 'Give percentages: for one fifth type 20, not 0.2.';
		else if (Math.abs(e - 20) > 0.5) feedback = '5 km is 5 times as far as 1 km. Field strength goes as 1/d: 100 % ÷ 5.';
		else if (Math.abs(s - 20) <= 0.5 || Math.abs(s - 10) <= 0.5) feedback = 'E is right. Power density goes as 1/d²: divide by 5 × 5, not by 5.';
		else feedback = 'E is right. Power density goes as 1/d²: 100 % ÷ (5 × 5).';
	}
	/** a new entry has not been checked yet: the old verdict no longer applies */
	function edited() {
		predicted = null;
		feedback = '';
	}

	const MISSIONS = [
		{ id: 'half', text: 'Walk to where the field strength E has dropped to half.', aha: 'Twice as far: E is 50 %, but look at the power density: only 25 %!', test: () => tenth === 20 },
		{ id: 'ninth', text: 'Find where the power density is one ninth (11 %) of its 1 km value.', aha: 'Three times as far: 3 × 3 = 9. And E? One third.', test: () => tenth === 30 },
		{ id: 'predict', text: 'Predict, then check: at 5 km, what % of the 1 km readings will E and S be? Then walk there.', aha: 'E: 100 ÷ 5 = 20 %. S: 100 ÷ (5 × 5) = 4 %.', test: () => predicted === 'right' && tenth === 50 },
		{ id: 'ten', text: 'Walk all the way to 10 km.', aha: 'Ten times as far: E has fallen 10 times, S has fallen 100 times.', test: () => tenth === 100 }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const nudge = (k: number) => (d = Math.round(Math.max(1, Math.min(10, d + k)) * 10) / 10);
	const tagLeft = $derived(X(d) > XR - (narrow ? 110 : 120));
</script>

<div class="dw" bind:clientWidth={cw}>
	<svg
		viewBox="0 0 {VW} {VH}"
		class={{ narrow }}
		role="img"
		aria-label="You are {d.toFixed(1)} kilometres from the antenna. Field strength is {fmtPct(ePct)} percent and power density {fmtPct(sPct)} percent of their values at 1 kilometre."
	>
		<!-- legend: top right on wide screens, above the chart on narrow ones -->
		<g transform={narrow ? 'translate(14 22)' : `translate(${XR - 250} ${CT + 10})`}>
			<line x1="0" y1="0" x2="26" y2="0" class="curve e" />
			<text x="34" y="5" class="lkey">E and H: fall as 1/d</text>
			<line x1="0" y1={narrow ? 26 : 18} x2="26" y2={narrow ? 26 : 18} class="curve s" />
			<text x="34" y={narrow ? 31 : 23} class="lkey">power density S: falls as 1/d²</text>
		</g>
		<text x={narrow ? 14 : 12} y={CT - 16} class="atitle">% of the reading at 1 km</text>
		<!-- chart -->
		{#each [0, 25, 50, 75, 100] as p (p)}
			<line x1={X(1)} y1={Y(p)} x2={X(10)} y2={Y(p)} class="grid" />
			<text x={X(1) - 8} y={Y(p) + 4} text-anchor="end" class="tick">{p} %</text>
		{/each}
		{#each [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as k (k)}
			<line x1={X(k)} y1={Y(0)} x2={X(k)} y2={Y(0) + 5} class="axis" />
			<text x={X(k)} y={Y(0) + (narrow ? 20 : 17)} text-anchor="middle" class="tick">{k}</text>
		{/each}
		<line x1={X(1)} y1={Y(0)} x2={X(10)} y2={Y(0)} class="axis" />
		<text x={X(10)} y={Y(0) + (narrow ? 40 : 34)} text-anchor="end" class="atitle">distance from the antenna (km)</text>
		<path d={eCurve} class="curve e" />
		<path d={sCurve} class="curve s" />
		<!-- where you are -->
		<line x1={X(d)} y1={Y(100)} x2={X(d)} y2={Y(0)} class="you" />
		<circle cx={X(d)} cy={Y(sPct)} r="5" class="dot s" />
		<circle cx={X(d)} cy={Y(ePct)} r="5" class="dot e" />
		<text x={X(d) + (tagLeft ? -10 : 10)} y={tags.e} text-anchor={tagLeft ? 'end' : 'start'} class="vtag e">E {fmtPct(ePct)} %</text>
		<text x={X(d) + (tagLeft ? -10 : 10)} y={tags.s} text-anchor={tagLeft ? 'end' : 'start'} class="vtag s">S {fmtPct(sPct)} %</text>

		<!-- the walk -->
		<line x1="10" y1={GY} x2={VW - 10} y2={GY} class="ground" />
		<g transform="translate(22 {GY})">
			<line x1="0" y1="0" x2="0" y2="-62" class="mast" />
			<path d="M-9 -62 L9 -62 M-6 -54 L6 -54" class="mast" />
			<path d="M7 -66 a10 10 0 0 1 0 12 M11 -70 a16 16 0 0 1 0 20" class="waves" />
			<text x="-12" y={narrow ? 16 : 14} class="tick">antenna (0 km)</text>
		</g>
		<text x={(22 + X(1)) / 2 + 2} y={GY - 6} text-anchor="middle" class="tick" aria-hidden="true">≈</text>
		<g transform="translate({X(d)} {GY})">
			<circle cx="0" cy="-48" r="6" class="walker" />
			<path d="M0 -42 V-20 M0 -20 L-7 0 M0 -20 L7 0 M0 -36 L10 -28" class="walker-l" />
			<rect x="9" y="-33" width="11" height="8" rx="1.5" class="meter" />
			<text x={tagLeft ? 8 : X(d) < XL + 30 ? -4 : 0} y="-62" text-anchor={tagLeft ? 'end' : X(d) < XL + 30 ? 'start' : 'middle'} class="dtag">{d.toFixed(1)} km</text>
		</g>
	</svg>

	<div class="meters" aria-live="polite">
		<div class="m">
			<span class="mk">E · electric field</span>
			<span class="mv mono">{si(E0 / d, 'V/m')}</span>
			<span class="mp e" style="width: {ePct}%"></span>
			<span class="tiny muted">{fmtPct(ePct)} % of the 1 km value</span>
		</div>
		<div class="m">
			<span class="mk">H · magnetic field</span>
			<span class="mv mono">{si(H0 / d, 'A/m')}</span>
			<span class="mp e" style="width: {ePct}%"></span>
			<span class="tiny muted">{fmtPct(ePct)} %</span>
		</div>
		<div class="m">
			<span class="mk">S · power density</span>
			<span class="mv mono">{si(S0 / (d * d), 'W/m²')}</span>
			<span class="mp s" style="width: {sPct}%"></span>
			<span class="tiny muted">{fmtPct(sPct)} %</span>
		</div>
	</div>

	<!-- wide: buttons either side of the slider; narrow: the slider gets a full row, the buttons go underneath -->
	<div class="walk">
		<button class="btn small" onclick={() => nudge(-1)} disabled={d <= 1} aria-label="Walk 1 km closer">− 1 km</button>
		<button class="btn small" onclick={() => nudge(-0.1)} disabled={d <= 1} aria-label="Step 0.1 km closer">− 0.1 km</button>
		<input type="range" min="1" max="10" step="0.1" bind:value={d} aria-label="Your distance from the antenna in km" />
		<button class="btn small" onclick={() => nudge(0.1)} disabled={d >= 10} aria-label="Step 0.1 km further">+ 0.1 km</button>
		<button class="btn small" onclick={() => nudge(1)} disabled={d >= 10} aria-label="Walk 1 km further">+ 1 km</button>
	</div>

	<div class="predict">
		<p class="small"><b>Predict:</b> at <b>5 km</b>, what percentage of the 1 km readings will you measure?</p>
		<form class="row" style="--gap: 0.6rem; align-items: flex-start" onsubmit={checkPrediction}>
			<div class="field">
				<label class="small">E <input type="text" inputmode="text" autocomplete="off" bind:value={predE} oninput={edited} aria-label="Predicted field strength at 5 km, in percent" /> %</label>
				<NumberNote text={predE} unit="%" />
			</div>
			<div class="field">
				<label class="small">S <input type="text" inputmode="text" autocomplete="off" bind:value={predS} oninput={edited} aria-label="Predicted power density at 5 km, in percent" /> %</label>
				<NumberNote text={predS} unit="%" />
			</div>
			<button class="btn small primary" type="submit">Check</button>
		</form>
		<div aria-live="polite">
			{#if predicted === 'right'}
				<p class="small good">✓ Right! {tenth === 50 ? 'And there you are: see the meters.' : achieved.predict ? '' : 'Now walk to 5.0 km and see.'}</p>
			{:else if predicted === 'wrong'}
				<p class="small bad">Not quite. {feedback}</p>
			{:else if feedback}
				<p class="small bad">{feedback}</p>
			{/if}
		</div>
	</div>
	<p class="tiny muted">These rules hold in the far field: about one wavelength or more from the antenna.</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}>
				<span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span>
				<span>{m.text}{#if achieved[m.id]}<span class="aha">{m.aha}</span>{/if}</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	svg {
		width: 100%;
		max-width: 720px;
		display: block;
		margin: 0 auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.grid {
		stroke: var(--line);
	}
	.axis {
		stroke: var(--muted);
		stroke-width: 1.2;
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.atitle {
		font: 600 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.curve {
		fill: none;
		stroke-width: 2.5;
	}
	.curve.e {
		stroke: var(--series);
	}
	.curve.s {
		stroke: var(--series-2);
		stroke-dasharray: 8 5;
	}
	.lkey {
		font: 600 12px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
	}
	.you {
		stroke: var(--ink);
		stroke-width: 1.2;
		stroke-dasharray: 3 3;
	}
	.dot {
		stroke: var(--surface);
		stroke-width: 2;
	}
	.dot.e {
		fill: var(--series);
	}
	.dot.s {
		fill: var(--series-2);
	}
	.vtag {
		font: 700 12px var(--font-sans);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
	}
	.vtag.e {
		fill: var(--series);
	}
	.vtag.s {
		fill: var(--series-2);
	}
	.ground {
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.mast {
		stroke: var(--ink);
		stroke-width: 3;
		fill: none;
	}
	.waves {
		stroke: var(--ink-2);
		stroke-width: 1.5;
		fill: none;
	}
	.walker {
		fill: var(--ink);
	}
	.walker-l {
		stroke: var(--ink);
		stroke-width: 3;
		stroke-linecap: round;
		fill: none;
	}
	.meter {
		fill: var(--accent);
	}
	.dtag {
		font: 700 12px var(--font-mono);
		fill: var(--ink);
	}
	.narrow .tick {
		font-size: 14px;
	}
	.narrow .atitle,
	.narrow .lkey,
	.narrow .vtag,
	.narrow .dtag {
		font-size: 15px;
	}
	.meters {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.6rem;
		margin: 0.7rem 0;
	}
	.m {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.5rem 0.7rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.mk {
		font-size: 0.8rem;
		font-weight: 700;
		color: var(--ink-2);
	}
	.mv {
		font-size: 1.15rem;
		font-weight: 700;
	}
	.mp {
		height: 6px;
		border-radius: 3px;
		min-width: 2px;
	}
	.mp.e {
		background: var(--series);
	}
	.mp.s {
		background: repeating-linear-gradient(90deg, var(--series-2) 0 8px, transparent 8px 11px);
	}
	.walk {
		display: grid;
		grid-template-columns: auto auto 1fr auto auto;
		gap: 0.5rem;
		align-items: center;
	}
	.predict {
		margin: 0.8rem 0 0.3rem;
		padding: 0.6rem 0.8rem;
		border: 1px dashed var(--line-strong);
		border-radius: var(--radius-sm);
	}
	.predict p {
		margin: 0 0 0.4rem;
	}
	.field {
		max-width: 16rem;
	}
	.predict input {
		width: 6rem;
		display: inline-block;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
		margin-top: 0.5rem !important;
	}
	.bad {
		color: var(--bad);
		margin-top: 0.5rem !important;
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.6rem 0 0.25rem;
		display: grid;
		gap: 0.35rem;
	}
	.missions li {
		display: flex;
		gap: 0.45rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	.aha {
		display: block;
		font-weight: 400;
		font-size: 0.85rem;
		color: var(--ink-2);
	}
	@media (max-width: 640px) {
		.meters {
			grid-template-columns: 1fr;
		}
		.walk {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.walk input {
			grid-row: 1;
			grid-column: 1 / -1;
		}
		.walk .btn {
			padding-left: 0.3rem;
			padding-right: 0.3rem;
		}
	}
</style>
