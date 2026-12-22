<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { parseNumber, plain, sig } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import { plotPath } from '#lib/waves/wave';
	import { amLines, amPowerShare } from '#lib/waves/modulation-math';

	const w = useWidget();
	const fmt1 = (v: number) => v.toFixed(1);

	// ── your transmitter ──
	let pct = $state(0);
	const CARRIER = 2; // divisions: the unmodulated carrier's height on the screen
	// ── the mystery transmitter: fixed first two, then random tidy readings ──
	const PAIRS: [number, number][] = [
		[3, 1],
		[3.5, 0.5],
		[2.5, 1.5],
		[4, 0],
		[3, 2],
		[3.5, 1.5],
		[4, 1],
		[4.5, 0.5],
		[4.5, 1.5],
		[5, 3]
	];
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));
	let mysteryOn = $state(false);
	let pair = $state<[number, number]>(PAIRS[0]);
	let pairIdx = 0;
	let answer = $state('');
	let verdict = $state<'right' | 'wrong' | 'shown' | null>(null);
	/** the depth in % that was last checked, and the fraction it was converted from (if it was one) */
	let checked = $state({ value: 0, fraction: null as number | null });

	// what the screen shows: your transmitter, or the mystery one
	const carrier = $derived(mysteryOn ? (pair[0] + pair[1]) / 2 : CARRIER);
	const m = $derived(mysteryOn ? (pair[0] - pair[1]) / (pair[0] + pair[1]) : pct / 100);
	const vMax = $derived(carrier * (1 + m));
	const vMin = $derived(Math.max(0, carrier * (1 - m)));
	const over = $derived(m > 1.0001);

	// ── scope drawing: 10 × 10 divisions, two audio cycles across ──
	const D = 30;
	const SX = 14;
	const SY = 12;
	const MID = SY + 5 * D;
	const SX1 = SX + 10 * D;
	const XS = (u: number) => SX + (u / 2) * 10 * D; // u in audio cycles, 0…2
	const YS = (div: number) => MID - div * D;
	const env = (u: number) => Math.max(0, carrier * (1 + m * Math.sin(2 * Math.PI * u)));
	const CYCLES = 16; // carrier cycles per audio cycle (really thousands)
	const rfPath = $derived(plotPath((u) => env(u) * Math.sin(2 * Math.PI * CYCLES * u), 0, 2, XS, YS, 1400));
	const envTop = $derived(plotPath(env, 0, 2, XS, YS, 300));
	const envBot = $derived(plotPath((u) => -env(u), 0, 2, XS, YS, 300));
	/** stretches where an over-modulated envelope is cut off at zero */
	const cuts = $derived.by(() => {
		if (!over) return [];
		const out: [number, number][] = [];
		const a = Math.asin(1 / m) / (2 * Math.PI); // sin(2πu) < −1/m between 0.5 + a and 1 − a
		for (const k of [0, 1]) out.push([k + 0.5 + a, k + 1 - a]);
		return out;
	});
	/** right-hand labels: wanted y (on their line), pushed apart so they never overlap; a leader joins label and line */
	const labels = $derived.by(() => {
		const show = m > 0 && (!mysteryOn || verdict === 'shown' || verdict === 'right');
		const items: { key: string; y: number; h: number; text: string; sub?: string; hot?: boolean }[] = [
			{ key: 'c', y: YS(carrier), h: 42, text: 'carrier level', sub: '(no audio)' }
		];
		if (show) {
			items.push({ key: 'max', y: YS(vMax), h: 24, text: `V max ${fmt1(vMax)}`, hot: true });
			items.push({ key: 'min', y: YS(vMin), h: 24, text: `V min ${fmt1(vMin)}`, hot: true });
		}
		items.sort((a, b) => a.y - b.y);
		const out = items.map((it) => ({ ...it, ly: it.y }));
		for (let i = 1; i < out.length; i++) out[i].ly = Math.max(out[i].ly, out[i - 1].ly + out[i - 1].h);
		const over = out.at(-1)!.ly + out.at(-1)!.h - (SY + 10 * D + 14);
		if (over > 0) for (const o of out) o.ly -= over;
		return out;
	});
	const gridX = Array.from({ length: 11 }, (_, i) => SX + i * D);
	const gridY = Array.from({ length: 11 }, (_, i) => SY + i * D);

	// ── spectrum (dB below the unmodulated carrier) ──
	const lines = $derived(amLines(m, 4));
	const DB_MIN = -50;
	const PX0 = 40;
	const PX1 = 420;
	const PB = 170;
	const PT = 30;
	const XP = (k: number) => PX0 + ((k + 5) / 10) * (PX1 - PX0);
	const YP = (amp: number) => {
		const db = amp > 0 ? Math.max(DB_MIN, 20 * Math.log10(amp)) : DB_MIN;
		return PB - ((db - DB_MIN) / -DB_MIN) * (PB - PT);
	};
	const dbText = (amp: number) => `${Math.round(20 * Math.log10(amp))} dB`;
	const power = $derived(amPowerShare(m));

	// ── missions ──
	let solvedMystery = $state(false);
	const MISSIONS = [
		{ id: 'half', text: 'Set the depth to exactly 50 %.', test: () => !mysteryOn && pct === 50 },
		{ id: 'full', text: 'Find full modulation, 100 %: the envelope just touches zero.', test: () => !mysteryOn && pct === 100 },
		{ id: 'over', text: 'Over-modulate (120 % or more) and spot the splatter on the spectrum.', test: () => !mysteryOn && pct >= 120 },
		{ id: 'measure', text: 'Measure a mystery transmitter’s depth from its scope trace, on your own.', test: () => solvedMystery }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const ms of MISSIONS) if (!achieved[ms.id] && ms.test()) achieved[ms.id] = true;
		if (MISSIONS.every((ms) => achieved[ms.id])) w.complete();
	});

	const status = $derived.by(() => {
		if (mysteryOn) return null;
		if (pct === 0) return { kind: 'info', text: 'No audio: a bare carrier, the same height all the time. Turn the audio up.' };
		if (over)
			return {
				kind: 'bad',
				text: `Over-modulated! The envelope tries to go below zero, so the transmitter cuts off (red). The audio comes out distorted and extra lines, splatter, appear at 2, 3 and 4 kHz from the carrier, on other people’s frequencies. V min is now stuck at 0, so the scope formula would read only 100 %: measure the swing instead, (${fmt1(vMax)} − ${fmt1(CARRIER)}) ÷ ${fmt1(CARRIER)} = ${pct} %.`
			};
		if (pct === 100) return { kind: 'good', text: 'Full modulation: the envelope swings from zero up to twice the carrier level. The strongest sidebands you can get without distortion.' };
		return { kind: 'good', text: `The envelope swings ${pct} % of the carrier level up and down. Clean: one sideband each side of the carrier.` };
	});

	function checkMystery(e: Event) {
		e.preventDefault();
		const typed = parseNumber(answer, '%');
		if (typed === null) return; // the note under the box already says why
		// no mystery signal is below 20 %, so a bare number up to 1.5 is a fraction: 0.5 means 50 %
		const fraction = typed > 0 && typed <= 1.5 && !answer.includes('%');
		const v = fraction ? sig(typed * 100, 6) : typed;
		checked = { value: v, fraction: fraction ? typed : null };
		const ok = Math.abs(v - m * 100) <= 2;
		verdict = ok ? 'right' : 'wrong';
		if (ok) solvedMystery = true;
	}
	function nextMystery() {
		pairIdx++;
		// `pair` is a state proxy, so compare the readings, not the arrays
		pair = pairIdx < 2 ? PAIRS[pairIdx] : random().pick(PAIRS.filter((p) => p[0] !== pair[0] || p[1] !== pair[1]));
		answer = '';
		verdict = null;
	}
</script>

<div class="am">
	<div class="row tabs" style="--gap: 0.4rem" role="group" aria-label="Which transmitter to look at">
		<button class={['btn', 'small', !mysteryOn && 'primary']} aria-pressed={!mysteryOn} onclick={() => (mysteryOn = false)}>Your transmitter</button>
		<button class={['btn', 'small', mysteryOn && 'primary']} aria-pressed={mysteryOn} onclick={() => (mysteryOn = true)}>Measure a mystery signal</button>
	</div>

	{#if !mysteryOn}
		<label class="slider">
			<span class="small">Audio level (modulation depth) <b class="mono">m = {pct} %</b></span>
			<input type="range" min="0" max="150" step="5" bind:value={pct} aria-label="Modulation depth: {pct} percent" />
		</label>
	{:else}
		<form class="mystery" onsubmit={checkMystery}>
			<p class="small">
				Read V max and V min off the screen (count the divisions; the small ticks on the centre line are 0.2 div apart), then work out the
				modulation depth.
			</p>
			<div class="row" style="--gap: 0.4rem; align-items: center">
				<label class="small" for="am-m"><b>m =</b></label>
				<input
					id="am-m"
					class="mono"
					bind:value={answer}
					oninput={() => verdict === 'wrong' && (verdict = null)}
					inputmode="text"
					autocomplete="off"
					aria-label="Modulation depth in percent"
					disabled={verdict === 'right' || verdict === 'shown'}
				/>
				<span class="mono">%</span>
				{#if verdict === 'right' || verdict === 'shown'}
					<button type="button" class="btn small primary" onclick={nextMystery}>New mystery →</button>
				{:else}
					<button class="btn small primary" disabled={!answer.trim()}>Check</button>
					<button type="button" class="btn small ghost" onclick={() => (verdict = 'shown')}>Show me</button>
				{/if}
				{#if !verdict}<NumberNote text={answer} unit="%" />{/if}
			</div>
			{#if verdict}
				<p class={['small', 'status', verdict === 'right' ? 'good' : verdict === 'wrong' ? 'bad' : 'info']} aria-live="polite">
					{#if verdict === 'wrong'}
						Not quite: {checked.fraction === null ? `${plain(checked.value, 4)} %` : `${plain(checked.fraction)} (read as a fraction: ${plain(checked.value, 4)} %)`} is too
						{checked.value > m * 100 ? 'high' : 'low'}. Count the divisions for V max and V min again, then use m = (V max − V min) ÷ (V max + V min).
					{:else}
						{verdict === 'right' ? '✓ Right! ' : ''}{verdict === 'right' && checked.fraction !== null ? `(${plain(checked.fraction)} as a fraction is ${plain(checked.value, 4)} %.) ` : ''}V max = {fmt1(pair[0])} div, V min = {fmt1(pair[1])} div. m = ({fmt1(pair[0])} − {fmt1(pair[1])}) ÷ ({fmt1(pair[0])} + {fmt1(pair[1])}) =
						{fmt1(pair[0] - pair[1])} ÷ {fmt1(pair[0] + pair[1])} = {Math.round(m * 100)} %.
					{/if}
				</p>
			{/if}
		</form>
	{/if}

	<div class="panels">
		<figure>
			<figcaption class="cap">Oscilloscope · 1 div = 1 V</figcaption>
			<svg
				viewBox="0 0 470 330"
				role="img"
				aria-label={mysteryOn && verdict !== 'shown' && verdict !== 'right'
					? 'Oscilloscope showing a mystery AM signal and a dashed carrier level line'
					: `Oscilloscope: AM signal, envelope from ${fmt1(vMin)} to ${fmt1(vMax)} divisions around a carrier level of ${fmt1(carrier)}${over ? ', cut off at zero' : ''}`}
			>
				<rect x={SX - 6} y={SY - 6} width={10 * D + 12} height={10 * D + 12} rx="8" class="screen" />
				{#each gridX as x, i (x)}<line x1={x} y1={SY} x2={x} y2={SY + 10 * D} class={['grid', i === 5 && 'centre']} />{/each}
				{#each gridY as y, i (y)}<line x1={SX} y1={y} x2={SX1} y2={y} class={['grid', i === 5 && 'centre']} />{/each}
				{#each Array.from({ length: 51 }, (_, i) => i) as j (j)}
					<line x1={SX + 5 * D - 3} y1={SY + j * (D / 5)} x2={SX + 5 * D + 3} y2={SY + j * (D / 5)} class="fine" />
				{/each}
				{#each cuts as [a, b] (a)}
					<rect x={XS(a)} y={SY} width={XS(b) - XS(a)} height={10 * D} class="cut" />
				{/each}
				<path d={rfPath} class="rf" />
				{#if m > 0}
					<path d={envTop} class="env" />
					<path d={envBot} class="env" />
				{/if}
				<line x1={SX} y1={YS(carrier)} x2={SX1} y2={YS(carrier)} class="clevel" />
				<line x1={SX} y1={YS(-carrier)} x2={SX1} y2={YS(-carrier)} class="clevel" />
				{#each labels as l (l.key)}
					{#if l.key !== 'c'}<line x1={SX} y1={l.y} x2={SX1} y2={l.y} class="vline" />{/if}
					<path d="M{SX1 + 6} {l.y}L{SX1 + 12} {l.ly}" class="leader" />
					<text x={SX1 + 14} y={l.ly + 6} class={['lab', l.hot && 'hot']}>{l.text}</text>
					{#if l.sub}<text x={SX1 + 14} y={l.ly + 25} class="lab sub">{l.sub}</text>{/if}
				{/each}
				{#if over}
					<text x={XS(0.75)} y={MID - 10} class="cutlab" text-anchor="middle">cut off:</text>
					<text x={XS(0.75)} y={MID + 24} class="cutlab" text-anchor="middle">distortion</text>
				{/if}
			</svg>
			<p class="tiny muted">The carrier is drawn far slower than real: a radio carrier makes thousands of cycles for every cycle of the audio.</p>
		</figure>

		{#if mysteryOn && verdict !== 'right' && verdict !== 'shown'}
			<div class="side">
				<figure class="veiled">
					<figcaption class="cap">Spectrum and power split</figcaption>
					<p class="small muted">Hidden until you answer: the sideband heights would give the depth away. Measure it on the scope.</p>
				</figure>
			</div>
		{:else}
			<div class="side">
				<figure>
					<figcaption class="cap">Spectrum: 1 kHz tone</figcaption>
					<svg viewBox="0 0 440 214" role="img" aria-label="Spectrum: carrier at 0, sidebands at plus and minus 1 kilohertz{over ? ', and splatter lines further out' : ''}">
						{#each [0, -10, -20, -30, -40, -50] as db (db)}
							<line x1={PX0} y1={PB - ((db - DB_MIN) / -DB_MIN) * (PB - PT)} x2={PX1} y2={PB - ((db - DB_MIN) / -DB_MIN) * (PB - PT)} class="pgrid" />
							<text x={PX0 - 5} y={PB - ((db - DB_MIN) / -DB_MIN) * (PB - PT) + 4} class="ptick" text-anchor="end">{db}</text>
						{/each}
						{#each [-4, -3, -2, -1, 0, 1, 2, 3, 4] as k (k)}
							<text x={XP(k)} y={PB + 16} class="ptick" text-anchor="middle">{k > 0 ? `+${k}` : k}</text>
						{/each}
						<line x1={XP(0)} y1={PB} x2={XP(0)} y2={YP(lines.carrier)} class="pc" />
						<text x={XP(0)} y={YP(lines.carrier) - 6} class="plab" text-anchor="middle">carrier</text>
						{#each [1, 2, 3, 4] as k (k)}
							{const a = $derived(lines.sidebands[k - 1])}
							{#if a > 0.0035}
								<line x1={XP(-k)} y1={PB} x2={XP(-k)} y2={YP(a)} class={k === 1 ? 'ps' : 'pbad'} />
								<line x1={XP(k)} y1={PB} x2={XP(k)} y2={YP(a)} class={k === 1 ? 'ps' : 'pbad'} />
								{#if k === 1}
									<text x={XP(1) + 7} y={YP(a) + 18} class="plab">{dbText(a)}</text>
								{/if}
							{/if}
						{/each}
						{#if over}
							<text x={XP(3)} y={YP(lines.sidebands[1]) - 8} class="plab bad" text-anchor="middle">splatter</text>
							<text x={XP(-3)} y={YP(lines.sidebands[1]) - 8} class="plab bad" text-anchor="middle">splatter</text>
						{/if}
						{#if m > 0 && !over}
							<text x={XP(-1)} y={YP(lines.sidebands[0]) - 6} class="plab" text-anchor="middle">LSB</text>
							<text x={XP(1)} y={YP(lines.sidebands[0]) - 6} class="plab" text-anchor="middle">USB</text>
						{/if}
						<text x={(PX0 + PX1) / 2} y="208" class="ptick" text-anchor="middle">offset from the carrier (kHz)</text>
						<text x="4" y="16" class="ptick">dB</text>
					</svg>
					<p class="tiny muted">Strength in <Abbr t="dB" /> below the carrier: −20 dB is 100 times less power, −40 dB 10 000 times less.</p>
				</figure>
				<div class="power" aria-label="Power split: carrier {Math.round(power.carrier * 100)} percent, sidebands {Math.round(power.sidebands * 100)} percent">
					<p class="cap">Where the transmitter’s power goes</p>
					<div class="bar">
						<span class="seg c" style:width="{power.carrier * 100}%">{power.carrier > 0.2 ? `carrier ${Math.round(power.carrier * 100)} %` : ''}</span>
						<span class="seg s" style:width="{power.sidebands * 100}%">{power.sidebands > 0.17 ? `${Math.round(power.sidebands * 100)} %` : ''}</span>
					</div>
					<p class="tiny muted">
						Blue: the carrier, which carries no message. Orange: the sidebands{power.sidebands > 0 && power.sidebands <= 0.17 ? ` (${Math.round(power.sidebands * 100)} %)` : ''}, where
						your voice is.
					</p>
				</div>
			</div>
		{/if}
	</div>

	{#if !mysteryOn}
		<p class="small mono readout">
			m = {pct} % · V max {fmt1(vMax)} div · V min {fmt1(vMin)} div · carrier {fmt1(carrier)} div
		</p>
	{/if}
	{#if status}<p class={['small', 'status', status.kind]} aria-live="polite">{status.text}</p>{/if}

	<ul class="missions">
		{#each MISSIONS as ms (ms.id)}
			<li class={{ done: achieved[ms.id] }}><span aria-hidden="true">{achieved[ms.id] ? '✓' : '○'}</span> {ms.text}</li>
		{/each}
	</ul>
</div>

<style>
	.tabs {
		flex-wrap: wrap;
		margin-bottom: 0.6rem;
	}
	.slider {
		display: flex;
		flex-direction: column;
		max-width: 26rem;
	}
	.mystery p {
		margin: 0 0 0.4rem;
	}
	.mystery input {
		width: 5rem;
	}
	.panels {
		display: grid;
		grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
		gap: 0.9rem;
		margin-top: 0.7rem;
		align-items: start;
	}
	figure {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.veiled {
		border: 1.5px dashed var(--line-strong);
		background: var(--surface);
		min-height: 6rem;
	}
	.cap {
		font-size: 0.7rem;
		font-weight: 700;
		color: var(--muted);
		margin: 0 0 0.3rem;
	}
	figure p {
		margin: 0.3rem 0 0;
	}
	svg {
		width: 100%;
		display: block;
	}
	.screen {
		fill: var(--night);
	}
	.grid {
		stroke: #ffffff;
		stroke-opacity: 0.13;
	}
	.grid.centre,
	.fine {
		stroke: #ffffff;
		stroke-opacity: 0.35;
	}
	.cut {
		fill: #ff5a46;
		fill-opacity: 0.22;
	}
	.rf {
		fill: none;
		stroke: var(--glow);
		stroke-width: 1.4;
	}
	.env {
		fill: none;
		stroke: #7fd3ff;
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.clevel {
		stroke: #ffffff;
		stroke-opacity: 0.8;
		stroke-width: 1.4;
		stroke-dasharray: 9 5;
	}
	.leader {
		stroke: var(--muted);
		fill: none;
	}
	.vline {
		stroke: #7fd3ff;
		stroke-width: 1.2;
		stroke-dasharray: 2 3;
	}
	.lab {
		font: 700 19px var(--font-sans);
		fill: var(--ink);
	}
	.lab.sub {
		font-size: 15px;
		font-weight: 500;
		fill: var(--muted);
	}
	.lab.hot {
		font-family: var(--font-mono);
		fill: var(--info);
	}
	.cutlab {
		font: 700 18px var(--font-sans);
		fill: #ff8a7a;
		paint-order: stroke;
		stroke: var(--night);
		stroke-width: 5px;
		stroke-linejoin: round;
	}
	.pgrid {
		stroke: var(--line);
	}
	.ptick {
		font: 600 13px var(--font-mono);
		fill: var(--muted);
	}
	.pc {
		stroke: var(--series);
		stroke-width: 6;
	}
	.ps {
		stroke: var(--series-2);
		stroke-width: 6;
	}
	.pbad {
		stroke: var(--bad);
		stroke-width: 4;
	}
	.plab {
		font: 700 15px var(--font-sans);
		fill: var(--ink);
	}
	.plab.bad {
		fill: var(--bad);
	}
	.power .bar {
		display: flex;
		height: 1.6rem;
		border-radius: 6px;
		overflow: hidden;
		border: 1px solid var(--line-strong);
		background: var(--surface);
	}
	.seg {
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.75rem;
		font-weight: 700;
		color: #fff;
		white-space: nowrap;
		overflow: hidden;
		transition: width 0.2s;
	}
	.seg.c {
		background: var(--series);
	}
	.seg.s {
		background: var(--series-2);
	}
	.power p {
		margin: 0.3rem 0 0;
	}
	.readout {
		margin: 0.6rem 0 0.2rem;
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
	@media (max-width: 760px) {
		.panels {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 520px) {
		.ptick {
			font-size: 16px;
		}
		.plab {
			font-size: 18px;
		}
	}
</style>
