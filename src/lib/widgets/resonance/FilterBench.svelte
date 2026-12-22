<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { boardVerdict, ladderGain, sweep, SLOTS, SWEEP_HI, SWEEP_LO, VERDICT_NAME, isShunt, type Board, type Part, type Slot, type Verdict } from '#lib/circuits/resonance-math';
	import { LADDER, PART_NAME, ladderSvg, slotBox } from '#lib/circuits/resonance-draw';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	let { set }: { set: 'tuned' | 'shapes' } = $props();
	const w = useWidget();

	// ── shared: the response chart ─────────────────────
	const X0 = 58;
	const X1 = 584;
	const Y0 = 180;
	const Y1 = 24;
	const fx = (f: number) => X0 + ((X1 - X0) * Math.log(f / SWEEP_LO)) / Math.log(SWEEP_HI / SWEEP_LO);
	const gy = (g: number) => Y0 - (Y0 - Y1) * g;
	const FREQS = sweep(220);
	const TICKS = [0.5, 1, 2, 5, 10, 20, 50, 100];
	function responsePath(b: Board) {
		return FREQS.map((f, i) => `${i ? 'L' : 'M'}${fx(f).toFixed(1)} ${gy(Math.min(1, ladderGain(b, f))).toFixed(1)}`).join(' ');
	}

	// ── tuned set: one LC circuit, in series with the load or across it ──
	type Lc = 'seriesLC' | 'parallelLC';
	type Pos = 'S1' | 'P1';
	const ANSWER: Record<string, 'band-pass' | 'band-stop'> = {
		'seriesLC-S1': 'band-pass',
		'seriesLC-P1': 'band-stop',
		'parallelLC-S1': 'band-stop',
		'parallelLC-P1': 'band-pass'
	};
	const WHY: Record<string, string> = {
		'seriesLC-S1':
			'At 7 MHz the coil and capacitor cancel each other: the series LC is almost a plain wire, so 7 MHz goes straight on to the load. Lower down the capacitor blocks; higher up the coil blocks. Band-pass.',
		'seriesLC-P1':
			'At 7 MHz the series LC is almost a short circuit from the signal line to the return line: a shortcut home. The 7 MHz signal escapes back to the source instead of reaching the load. Every other frequency ignores the shortcut. Band-stop (a notch).',
		'parallelLC-S1':
			'At 7 MHz a parallel LC has a very high impedance, so it blocks the line. Low frequencies sneak through its coil and high ones through its capacitor. Band-stop.',
		'parallelLC-P1':
			'Away from 7 MHz the parallel LC is a low impedance across the line (low frequencies through the coil, high ones through the capacitor): a shortcut home. At 7 MHz it is a very high impedance, so only 7 MHz carries on to the load. Band-pass.'
	};
	const ROUTE: Record<string, 'to-load' | 'shortcut' | 'blocked'> = {
		'seriesLC-S1': 'to-load',
		'seriesLC-P1': 'shortcut',
		'parallelLC-S1': 'blocked',
		'parallelLC-P1': 'to-load'
	};
	let lc = $state<Lc>('seriesLC');
	let pos = $state<Pos>('S1');
	let cells = $state<Record<string, { said: string; right: boolean }>>({});
	const key = $derived(`${lc}-${pos}`);
	const cell = $derived(cells[key]);
	const tunedBoard = $derived<Board>({ [pos]: lc });
	function predict(v: 'band-pass' | 'band-stop') {
		if (cell) return;
		cells[key] = { said: v, right: v === ANSWER[key] };
	}
	const rightCount = $derived(Object.values(cells).filter((c) => c.right).length);
	const allFilled = $derived(Object.keys(ANSWER).every((k) => cells[k]));
	const allRight = $derived(allFilled && rightCount === 4);
	let rounds = $state(1);
	function tryAgain() {
		cells = {};
		rounds++;
	}

	// ── shapes set: a four-slot ladder ──
	let board = $state<Board>({});
	let selected = $state<Slot>('S1');
	const PALETTE: Part[] = ['empty', 'coil', 'cap', 'res', 'seriesLC', 'parallelLC'];
	const SLOT_NAME: Record<Slot, string> = { P0: 'first across', S1: 'first in line', P1: 'second across', S2: 'second in line' };
	const SLOT_NO: Record<Slot, number> = { P0: 1, S1: 2, P1: 3, S2: 4 };
	const SLOT_BOXES = SLOTS.map((s) => ({ s, b: slotBox(s) }));
	const shapeVerdict = $derived<Verdict>(boardVerdict(board));
	const filled = (s: Slot) => (board[s] ?? 'empty') !== 'empty';
	const clean = (v: Verdict) => v !== 'none' && v !== 'mixed';
	const MISSIONS = [
		{ id: 'lp', text: 'Build a low-pass filter.', test: () => shapeVerdict === 'low-pass' },
		{ id: 'hp', text: 'Build a high-pass filter.', test: () => shapeVerdict === 'high-pass' },
		{
			id: 'pi',
			text: 'Build a Pi (Π) filter: across, in line, across (last slot empty), that gives a clear filter shape.',
			test: () => filled('P0') && filled('S1') && filled('P1') && !filled('S2') && clean(shapeVerdict)
		},
		{
			id: 't',
			text: 'Build a T filter: in line, across, in line (first slot empty), that gives a clear filter shape.',
			test: () => !filled('P0') && filled('S1') && filled('P1') && filled('S2') && clean(shapeVerdict)
		}
	];
	let achieved = $state<Record<string, boolean>>({});

	$effect(() => {
		if (set === 'tuned') {
			if (allRight) w.complete();
			return;
		}
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const shown = $derived<Board | null>(set === 'tuned' ? (cell ? tunedBoard : null) : board);
	const verdictNow = $derived<Verdict | null>(set === 'tuned' ? (cell ? ANSWER[key] : null) : shapeVerdict);
	const schematic = $derived(
		set === 'tuned'
			? ladderSvg(tunedBoard, { compact: true, route: cell ? ROUTE[key] : null, maxWidth: 520 })
			: ladderSvg(board, { bench: true, selected, tags: true })
	);
	const VB_H = LADDER.H + 14;
	const respPath = $derived(shown ? responsePath(shown) : '');
	/** a resistor wastes signal at every frequency: the best this board manages, in % of the no-filter signal */
	const hasRes = $derived(set === 'shapes' && SLOTS.some((s) => board[s] === 'res'));
	const bestPct = $derived(hasRes ? Math.round(100 * Math.max(...FREQS.map((f) => Math.min(1, ladderGain(board, f))))) : 100);
	const pct = (v: number, of: number) => `${((100 * v) / of).toFixed(2)}%`;
</script>

<div class="fb">
	{#if set === 'tuned'}
		<div class="controls">
			<div class="grp">
				<span class="small">Tuned circuit</span>
				<div class="seg" role="group" aria-label="Which tuned circuit">
					<button class={{ on: lc === 'seriesLC' }} aria-pressed={lc === 'seriesLC'} onclick={() => (lc = 'seriesLC')}><AbbrText text="Series LC" interactive={false} /></button>
					<button class={{ on: lc === 'parallelLC' }} aria-pressed={lc === 'parallelLC'} onclick={() => (lc = 'parallelLC')}><AbbrText text="Parallel LC" interactive={false} /></button>
				</div>
			</div>
			<div class="grp">
				<span class="small">Where it goes</span>
				<div class="seg" role="group" aria-label="Where the tuned circuit is connected">
					<button class={{ on: pos === 'S1' }} aria-pressed={pos === 'S1'} onclick={() => (pos = 'S1')}>In series with the load</button>
					<button class={{ on: pos === 'P1' }} aria-pressed={pos === 'P1'} onclick={() => (pos = 'P1')}>Across the load</button>
				</div>
			</div>
		</div>
	{/if}

	<figure class="board">
		<div class="schem">
			{@html schematic}
			{#if set === 'shapes'}
				{#each SLOT_BOXES as { s, b } (s)}
					<button
						class={['slot', selected === s && 'sel']}
						style="left: {pct(b.x - 4, LADDER.W)}; top: {pct(b.y - 4, VB_H)}; width: {pct(b.w + 8, LADDER.W)}; height: {pct(b.h + 8, VB_H)}"
						aria-label="Slot {SLOT_NO[s]}: {SLOT_NAME[s]}, {isShunt(s) ? 'across the line' : 'in the line'}, holds {PART_NAME[board[s] ?? 'empty']}"
						aria-pressed={selected === s}
						onclick={() => (selected = s)}
					></button>
				{/each}
			{/if}
		</div>
		{#if set === 'shapes'}
			<div class="palette" role="group" aria-label="Part for the selected slot">
				<span class="small"><b>Put in the selected slot ({SLOT_NAME[selected]}):</b></span>
				<div class="row" style="--gap: 0.35rem; flex-wrap: wrap">
					{#each PALETTE as p (p)}
						<button
							class={['btn', 'small', (board[selected] ?? 'empty') === p && 'primary']}
							onclick={() => (board[selected] = p)}
							aria-pressed={(board[selected] ?? 'empty') === p}><span><AbbrText text={p === 'empty' ? (isShunt(selected) ? 'nothing' : 'plain wire') : PART_NAME[p]} interactive={false} /></span></button
						>
					{/each}
					<button class="btn small ghost" onclick={() => (board = {})}>Clear board</button>
				</div>
			</div>
		{/if}
	</figure>

	{#if set === 'tuned' && !cell}
		<div class="predict">
			<p class="small">
				<b>Predict first:</b> the {lc === 'seriesLC' ? 'series' : 'parallel'} <Abbr t="LC" /> is tuned to 7 MHz and connected {pos === 'S1' ? 'in series with the load' : 'across the load'}.
				What will the load get?
			</p>
			<div class="row" style="--gap: 0.5rem">
				<button class="btn small primary" onclick={() => predict('band-pass')}>Band-pass: mainly 7 MHz gets through</button>
				<button class="btn small primary" onclick={() => predict('band-stop')}>Band-stop: everything except 7 MHz</button>
			</div>
		</div>
	{/if}

	<figure class="chart">
		<figcaption class="cap">
			Signal reaching the load
			{#if verdictNow}<span class={['chip', verdictNow === 'none' || verdictNow === 'mixed' ? '' : 'accent']}>{VERDICT_NAME[verdictNow]}</span>{/if}
		</figcaption>
		<svg viewBox="0 0 600 226" role="img" aria-label={shown ? `Frequency response: ${VERDICT_NAME[verdictNow ?? 'none']}.` : 'Frequency response hidden until you predict.'}>
			{#each [0, 0.5, 1] as v (v)}
				<line x1={X0} y1={gy(v)} x2={X1} y2={gy(v)} class="grid" />
				<text x={X0 - 6} y={gy(v) + 4} text-anchor="end" class="tick">{v * 100}</text>
			{/each}
			{#each TICKS as t (t)}
				<line x1={fx(t * 1e6)} y1={Y0} x2={fx(t * 1e6)} y2={Y0 + 5} class="axis" />
				<text x={fx(t * 1e6)} y={Y0 + 18} text-anchor="middle" class="tick">{t}</text>
			{/each}
			<line x1={X0} y1={Y0} x2={X1} y2={Y0} class="axis" />
			<line x1={X0} y1={Y0} x2={X0} y2={Y1 - 8} class="axis" />
			<text x={(X0 + X1) / 2} y={Y0 + 38} text-anchor="middle" class="axt">frequency (MHz)</text>
			<text x="14" y={(Y0 + Y1) / 2} text-anchor="middle" class="axt" transform="rotate(-90 14 {(Y0 + Y1) / 2})">% of the signal</text>
			{#if shown}
				<path d={`${respPath} L${X1} ${Y0} L${X0} ${Y0} Z`} class="area" />
			{/if}
			<line x1={fx(7e6)} y1={Y0} x2={fx(7e6)} y2={Y1 - 8} class="tune" />
			{#if shown}
				<path d={respPath} class="curve" />
			{/if}
			<text x={fx(7e6) + 5} y={Y0 - 6} class="tune-t">7 MHz: LC circuits tuned here</text>
			{#if !shown}
				<text x={(X0 + X1) / 2} y={(Y0 + Y1) / 2} text-anchor="middle" class="hidden-t">Make your prediction to see the result</text>
			{/if}
		</svg>
	</figure>
	{#if hasRes && bestPct < 90}
		<p class="small note" aria-live="polite">
			Even at its best only about {bestPct} % of the signal reaches the load: the resistor turns some of it into heat at every frequency. That is
			one reason radio filters are built from coils and capacitors.
		</p>
	{/if}

	{#if set === 'tuned'}
		{#if cell}
			<p class={['small', 'fbk', cell.right ? 'good' : 'bad']} aria-live="polite">
				{cell.right ? '✓ Right.' : `✗ You said ${cell.said}.`}
				<AbbrText text={WHY[key]} />
			</p>
		{/if}
		<table class="tbl">
			<thead><tr><th></th><th>In series with the load</th><th>Across the load</th></tr></thead>
			<tbody>
				{#each ['seriesLC', 'parallelLC'] as r (r)}
					<tr>
						<th><AbbrText text={r === 'seriesLC' ? 'Series LC' : 'Parallel LC'} /></th>
						{#each [`${r}-S1`, `${r}-P1`] as k, ci (k)}
							<td class={[cells[k] && (cells[k].right ? 'filled' : 'revealed'), lc === r && pos === (ci ? 'P1' : 'S1') && 'here']}>
								{#if cells[k]}{ANSWER[k] === 'band-pass' ? 'Band-pass' : 'Band-stop'} <span class="tiny">{cells[k].right ? '✓' : '(revealed)'}</span>{:else}?{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
		{#if allRight}
			<p class="small fbk good" aria-live="polite">✓ All four predicted right{rounds > 1 ? ` (round ${rounds})` : ''}. In the path: series <Abbr t="LC" /> accepts, parallel <Abbr t="LC" /> rejects. Across the path: swapped.</p>
		{:else if allFilled}
			<div class="again" aria-live="polite">
				<p class="small">
					You got {rightCount} of 4 right. To finish, clear the table and predict all four again, every one right in a single go.
				</p>
				<button class="btn small primary" onclick={tryAgain}>Clear the table and try again</button>
			</div>
		{/if}
		<p class="tiny muted">Cells filled: {Object.keys(cells).length}/4 · predicted right: {rightCount}. Both <Abbr t="LC" /> circuits are tuned to 7 MHz; source and load are 50 Ω.</p>
	{:else}
		<ul class="missions">
			{#each MISSIONS as m (m.id)}
				<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
			{/each}
		</ul>
		<p class="tiny muted">
			Parts: coil 1.2 µH and capacitor 470 pF (each about 50 Ω at 7 MHz), resistor 50 Ω; the series and parallel <Abbr t="LC" /> circuits are tuned to 7 MHz. Source and
			load are 50 Ω. Tap a slot on the drawing, then pick a part.
		</p>
	{/if}
</div>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.2rem;
		margin-bottom: 0.6rem;
	}
	.grp {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.seg {
		display: inline-flex;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
		flex-wrap: wrap;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.88rem;
		font-weight: 700;
		padding: 0.3rem 0.7rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	figure {
		margin: 0 0 0.6rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	.schem {
		position: relative;
	}
	.slot {
		position: absolute;
		background: transparent;
		border: 0;
		border-radius: 10px;
		cursor: pointer;
	}
	.slot:hover {
		background: color-mix(in srgb, var(--accent) 10%, transparent);
	}
	.slot:focus-visible {
		outline: 3px solid var(--accent);
	}
	.palette {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		margin-top: 0.4rem;
	}
	.predict {
		background: var(--accent-soft);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.75rem;
		margin-bottom: 0.6rem;
	}
	.predict p {
		margin: 0 0 0.45rem;
	}
	/* the two long answers must wrap on a phone, not stick out of the box */
	.predict .btn {
		white-space: normal;
	}
	.cap {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
	}
	.cap .chip {
		text-transform: none;
		letter-spacing: 0;
		font-size: 0.8rem;
	}
	svg {
		width: 100%;
		display: block;
	}
	.grid {
		stroke: var(--line);
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.axt {
		font: 600 11px var(--font-sans);
		fill: var(--muted);
	}
	.tune {
		stroke: var(--muted);
		stroke-dasharray: 2 4;
	}
	.tune-t {
		font: 600 10px var(--font-sans);
		fill: var(--muted);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.area {
		fill: var(--series-soft);
		fill-opacity: 0.6;
	}
	.curve {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.hidden-t {
		font: 600 13px var(--font-sans);
		fill: var(--muted);
	}
	.note {
		margin: 0 0 0.6rem;
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
		background: var(--info-soft);
	}
	.again {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--accent-soft);
		margin: 0 0 0.6rem;
	}
	.again p {
		margin: 0;
		flex: 1;
		min-width: 14rem;
	}
	.fbk {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0 0 0.6rem;
	}
	.fbk.good {
		background: var(--ok-soft);
	}
	.fbk.bad {
		background: var(--bad-soft);
	}
	.tbl {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.9rem;
	}
	.tbl th,
	.tbl td {
		border: 1px solid var(--line);
		padding: 0.35rem 0.5rem;
		text-align: center;
	}
	.tbl th:first-child {
		text-align: left;
	}
	.tbl td.filled {
		background: var(--ok-soft);
		font-weight: 700;
	}
	.tbl td.revealed {
		background: var(--surface-2);
		font-weight: 700;
	}
	.tbl td.here {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.5rem 0 0.4rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		svg .tick {
			font-size: 15px;
		}
		svg .axt,
		svg .hidden-t {
			font-size: 16px;
		}
		svg .tune-t {
			font-size: 14px;
		}
	}
</style>
