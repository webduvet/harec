<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { parseNumber, readNumber } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import { plotPath } from '#lib/waves/wave';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();
	const narrow = useNarrow();
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));

	type Frac = 0.25 | 0.5 | 1;
	interface Task {
		f: number;
		frac: Frac;
		cable: { name: string; k: number };
	}
	const CABLES = [
		{ name: 'solid-polyethylene coax', k: 0.66 },
		{ name: 'foam-dielectric coax', k: 0.82 },
		{ name: 'window line', k: 0.9 },
		{ name: 'open-wire line', k: 0.95 }
	];
	const FREQS = [3.6, 7.1, 10.12, 14.2, 18.1, 21.2, 24.94, 28.5, 50.2, 70.2, 145];
	const FRAC_NAME: Record<Frac, string> = { 0.25: 'quarter-wave', 0.5: 'half-wave', 1: 'full-wave' };
	const FRAC_SYM: Record<Frac, string> = { 0.25: '¼ λ', 0.5: '½ λ', 1: '1 λ' };
	const NEED = 3;

	// the first task is fixed (server render and browser must agree); "New task" picks at random
	const FIRST: Task = { f: 14.2, frac: 0.5, cable: CABLES[0] };
	let task = $state<Task>(FIRST);
	const lambda = $derived(300 / task.f);
	const free = $derived(lambda * task.frac);
	const target = $derived(free * task.cable.k);
	const unit = $derived(target >= 1 ? 'm' : 'cm');
	const toUnit = (m: number) => (unit === 'm' ? m : m * 100);
	const fmtLen = (m: number) => (unit === 'm' ? `${m.toFixed(2)} m` : `${(m * 100).toFixed(1)} cm`);
	const sliderMax = $derived(free * 1.3);
	const sliderStep = $derived(unit === 'm' ? 0.01 : 0.001);

	/** a neutral starting length: a little over half the free-space length */
	const startCut = (t: Task) => Math.round((300 / t.f) * t.frac * 0.55 * 1000) / 1000;
	const show = (m: number, t: Task) => {
		const tgt = (300 / t.f) * t.frac * t.cable.k;
		return String(tgt >= 1 ? +m.toFixed(2) : +(m * 100).toFixed(1));
	};
	let cut = $state(startCut(FIRST));
	let typed = $state(show(startCut(FIRST), FIRST));
	let result = $state<{ ok: boolean; cut: number; msg: string } | null>(null);
	/** shown instead of a result when the typed length isn't a number */
	let warn = $state<string | null>(null);
	let shown = $state(false);
	let solved = $state(0);
	let counted = $state(false);

	function fromSlider(v: number) {
		cut = v;
		typed = String(+toUnit(v).toFixed(unit === 'm' ? 2 : 1));
		result = null;
		warn = null;
	}
	function fromTyped(text: string) {
		typed = text;
		const v = parseNumber(text, unit);
		if (v !== null && v > 0) cut = unit === 'm' ? v : v / 100;
		result = null;
		warn = null;
	}
	function nudge(cm: number) {
		fromSlider(Math.max(0, Math.round((cut + cm / 100) * 1000) / 1000));
	}

	function judge(c: number): { ok: boolean; msg: string } {
		const near = (a: number, b: number) => Math.abs(a / b - 1) <= 0.02;
		const k = task.cable.k;
		if (near(c, target)) return { ok: true, msg: `Spot on: ${fmtLen(c)} of this cable holds ${FRAC_SYM[task.frac]} of the slowed-down wave.` };
		if (near(c, free)) return { ok: false, msg: `That is the free-space length. Inside the cable the wave is slower, so its waves are shorter: multiply by K = ${k}.` };
		if (near(c, free / k)) return { ok: false, msg: `You divided by K. The piece of cable must be shorter than in free space, so multiply by K = ${k}.` };
		for (const fr of [0.25, 0.5, 1] as Frac[])
			if (fr !== task.frac && near(c, lambda * fr * k))
				return { ok: false, msg: `That is a ${FRAC_NAME[fr]} piece (electrically). The task asks for a ${FRAC_NAME[task.frac]}.` };
		const pct = Math.round((c / target - 1) * 100);
		if (pct > 100) return { ok: false, msg: 'Not quite: far too long, more than twice the length you need.' };
		return { ok: false, msg: `Not quite: about ${Math.abs(pct)} % too ${pct > 0 ? 'long' : 'short'}.` };
	}
	function doCut() {
		// judge what is in the box now, not an older value
		const read = readNumber(typed, unit);
		const v = read.value;
		if (v === null || !(v > 0)) {
			const unitName = unit === 'm' ? 'metres' : 'centimetres';
			result = null;
			warn = v !== null ? 'The length has to be more than zero.' : read.problem || `Type the length first, as a number in ${unitName}.`;
			return;
		}
		cut = unit === 'm' ? v : v / 100;
		warn = null;
		const j = judge(cut);
		result = { ...j, cut };
		if (j.ok && !shown && !counted) {
			counted = true;
			solved++;
			if (solved >= NEED) w.complete();
			else result.msg += ' Press “New task” for the next one.';
		}
	}
	function newTask() {
		const r = random();
		let t: Task;
		do {
			const f = r.pick(FREQS);
			const frac = r.pick<Frac>(f >= 14 ? [0.25, 0.5, 1] : [0.25, 0.5]);
			t = { f, frac, cable: r.pick(CABLES) };
		} while (t.f === task.f && t.frac === task.frac && t.cable.name === task.cable.name);
		task = t;
		cut = startCut(t);
		typed = show(cut, t);
		result = null;
		warn = null;
		shown = false;
		counted = false;
	}

	// ── drawing: two lanes on one ruler; narrower on a phone so the text stays readable ──
	const X0 = 20;
	const VBW = $derived(narrow.on ? 360 : 600);
	const X1 = $derived(VBW - 20);
	const niceStep = (span: number) => {
		const raw = span / 6;
		const p = 10 ** Math.floor(Math.log10(raw));
		return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
	};
	const X = $derived((m: number) => X0 + ((X1 - X0) * m) / sliderMax);
	const ticks = $derived.by(() => {
		const st = niceStep(toUnit(sliderMax));
		const out: number[] = [];
		for (let v = 0; v <= toUnit(sliderMax) + 1e-9; v += st) out.push(+v.toFixed(6));
		return { st, out };
	});
	/** a piece longer than the ruler is drawn up to the ruler's end */
	const offRuler = $derived(cut > sliderMax);
	const tickLabel = (v: number) => (Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : String(+v.toFixed(2)));
	const freePath = $derived(plotPath((m) => Math.sin((2 * Math.PI * m) / lambda), 0, sliderMax, X, (v) => 62 - v * 20, 300));
	const cablePath = $derived(
		plotPath((m) => Math.sin((2 * Math.PI * m) / (lambda * task.cable.k)), 0, result ? Math.min(result.cut, sliderMax) : 0, X, (v) => 140 - v * 11, 300)
	);
	const electrical = $derived(result ? result.cut / (lambda * task.cable.k) : 0);
</script>

<div class="cc">
	<div class="task card flat">
		<p class="eyebrow">Task</p>
		<p>
			Cut an electrical <b>{FRAC_NAME[task.frac]}</b> for <b class="mono">{task.f} MHz</b> from <b>{task.cable.name}</b>
			(<span class="mono">K = {task.cable.k}</span>).
		</p>
		<div class="row" style="--gap: 0.5rem">
			<button class="btn small ghost" onclick={() => (shown = true)}>Show me</button>
			<button class="btn small" onclick={newTask}>New task</button>
			<span class="small counter">Cuts on target: <b>{solved}</b> / {NEED}</span>
		</div>
		{#if shown}
			<p class="small mono working">
				λ = 300 ÷ {task.f} = {lambda.toFixed(2)} m → {FRAC_SYM[task.frac]} = {fmtLen(free)} in free space → × {task.cable.k} = <b>{fmtLen(target)}</b> of cable
			</p>
			<p class="tiny muted">You looked at the answer, so this task won’t count. Try a new one on your own.</p>
		{/if}
	</div>

	<svg viewBox="0 0 {VBW} 196" class={{ narrow: narrow.on }} role="img" aria-label="Free-space wave with {FRAC_SYM[task.frac]} = {fmtLen(free)}. Your cable piece is {fmtLen(cut)} long.">
		<text x={X0} y="16" class="lane">In free space</text>
		<line x1={X0} y1="62" x2={X1} y2="62" class="zero" />
		<path d={freePath} class="freewave" />
		<line x1={X0} y1="88" x2={X(free)} y2="88" class="bracket" />
		<line x1={X0} y1="82" x2={X0} y2="94" class="bracket" />
		<line x1={X(free)} y1="82" x2={X(free)} y2="94" class="bracket" />
		<text x={(X0 + X(free)) / 2} y="101" text-anchor="middle" class="blbl">{FRAC_SYM[task.frac]} = {fmtLen(free)}</text>

		<text x={X0} y="118" class="lane">Your cable (K = {task.cable.k})</text>
		<rect x={X0} y="126" width={Math.max(0, X(Math.min(cut, sliderMax)) - X0)} height="28" rx="6" class={['tube', result && (result.ok ? 'ok' : 'bad')]} />
		{#if offRuler}<text x={X1} y="118" text-anchor="end" class="tick">{narrow.on ? 'off the ruler →' : 'piece runs off the ruler →'}</text>{/if}
		{#if result}
			<path d={cablePath} class="cablewave" />
			<line x1={X(target)} y1="122" x2={X(target)} y2="160" class="target" />
		{/if}
		<!-- ruler -->
		<line x1={X0} y1="172" x2={X1} y2="172" class="ruler" />
		{#each ticks.out as v (v)}
			<line x1={X(unit === 'm' ? v : v / 100)} y1="168" x2={X(unit === 'm' ? v : v / 100)} y2="176" class="ruler" />
			<text x={X(unit === 'm' ? v : v / 100)} y="189" text-anchor="middle" class="tick">{tickLabel(v)}</text>
		{/each}
		<text x={X1} y="165" text-anchor="end" class="tick">{unit}</text>
	</svg>
	{#if result}
		<p class={['small', 'status', result.ok ? 'good' : 'bad']} aria-live="polite">
			Your piece: {fmtLen(result.cut)} = <b class="mono">{electrical.toFixed(2)} λ</b> electrically {result.ok ? '✓' : '✗'}. {result.msg}
			{#if !result.ok}<span class="tiny muted"> (the dashed line marks the target)</span>{/if}
		</p>
	{:else if warn}
		<p class="small status bad" aria-live="polite">{warn}</p>
	{:else}
		<p class="tiny muted legend" aria-live="polite">Set the length, then press Cut. The cable shows its slowed-down wave once it is cut.</p>
	{/if}

	<div class="controls">
		<label class="len">
			<span class="small">Length to cut</span>
			<input type="range" min="0" max={sliderMax} step={sliderStep} value={cut} oninput={(e) => fromSlider(+e.currentTarget.value)} aria-label="Length of cable to cut, in metres" />
		</label>
		<div class="row" style="--gap: 0.35rem">
			<button class="btn small ghost" onclick={() => nudge(-1)} aria-label="One centimetre shorter">−1 cm</button>
			<input class="mono num" value={typed} oninput={(e) => fromTyped(e.currentTarget.value)} onkeydown={(e) => e.key === 'Enter' && doCut()} inputmode="decimal" autocomplete="off" aria-label="Length to cut, in {unit === 'm' ? 'metres' : 'centimetres'}" />
			<span class="mono">{unit}</span>
			<button class="btn small ghost" onclick={() => nudge(1)} aria-label="One centimetre longer">+1 cm</button>
			<button class="btn small primary" onclick={doCut}>✂ Cut</button>
		</div>
		<!-- on its own line across both columns, so a long message doesn't squeeze the slider -->
		<div class="note-line"><NumberNote text={typed} {unit} /></div>
	</div>
</div>

<style>
	.task {
		padding: 0.7rem 0.9rem;
		margin-bottom: 0.6rem;
	}
	.task p {
		margin: 0 0 0.4rem;
	}
	.counter {
		margin-left: auto;
	}
	.working {
		margin-top: 0.5rem !important;
		background: var(--info-soft);
		padding: 0.4rem 0.6rem;
		border-radius: var(--radius-sm);
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.lane {
		font: 700 11px var(--font-sans);
		fill: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.zero {
		stroke: var(--line-strong);
	}
	.freewave {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
	}
	.bracket {
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.blbl {
		font: 700 11px var(--font-mono);
		fill: var(--ink);
	}
	.tube {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.tube.ok {
		fill: var(--ok-soft);
		stroke: var(--ok);
	}
	.tube.bad {
		fill: var(--bad-soft);
		stroke: var(--bad);
	}
	.cablewave {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 6 3;
	}
	.target {
		stroke: var(--ink);
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}
	.ruler {
		stroke: var(--ink-2);
		stroke-width: 1.2;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	/* phones: a narrower drawing, shown at about 0.8 of its size, with bigger text */
	svg.narrow .lane {
		font-size: 13px;
	}
	svg.narrow .blbl {
		font-size: 14px;
	}
	svg.narrow .tick {
		font-size: 13px;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.legend {
		margin: 0.4rem 0;
	}
	.controls {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0.75rem;
		align-items: end;
	}
	.note-line {
		grid-column: 1 / -1;
		text-align: right;
		margin-top: -0.5rem;
	}
	.len {
		display: flex;
		flex-direction: column;
	}
	.num {
		width: 6.5rem;
	}
	@media (max-width: 640px) {
		.controls {
			grid-template-columns: 1fr;
		}
	}
</style>
