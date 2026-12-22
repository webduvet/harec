<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { crystalGain, tunedGain } from '#lib/circuits/resonance-math';
	import { readNumber } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';

	const w = useWidget();
	const F0 = 7100; // kHz
	const X = 400; // ohms: the coil's reactance at 7.1 MHz
	const VOICE = 2.4; // kHz wide
	const XTAL_B = 2.7; // kHz
	const MYSTERY_B = 40; // kHz
	const HALF = Math.SQRT1_2;

	interface Scene {
		text: string;
		/** half-width of the window, kHz */
		span: number;
		grid: number;
		neighbour: number | null;
	}
	const SCENES: Scene[] = [
		{ text: 'Make the bandwidth narrower than 100 kHz.', span: 200, grid: 50, neighbour: null },
		{ text: 'A strong station on 7.140 MHz is spoiling your reception. Push it below the half-power line.', span: 200, grid: 50, neighbour: 40 },
		{ text: 'Mystery coil: the numbers are hidden. Read the bandwidth off the graph and work out Q.', span: 50, grid: 10, neighbour: null },
		{
			text: 'A neighbour only 5 kHz away! Try your best coil (lowest loss), then switch to the quartz crystal filter.',
			span: 10,
			grid: 2,
			neighbour: 5
		}
	];

	let mi = $state(0);
	let R = $state(20);
	let part = $state<'lc' | 'crystal'>('lc');
	let guess = $state('');
	let guessResult = $state<'right' | 'wrong' | 'bw' | 'unread' | null>(null);
	let triedBest = $state(false);
	let done = $state<boolean[]>([false, false, false, false]);

	const scene = $derived(SCENES[mi]);
	const Q = $derived(X / R);
	const B = $derived(F0 / Q);
	const gain = $derived.by(() => {
		if (mi === 2) return (off: number) => tunedGain(F0 + off, F0, F0 / MYSTERY_B);
		if (part === 'crystal') return (off: number) => crystalGain(off, XTAL_B);
		const q = Q;
		return (off: number) => tunedGain(F0 + off, F0, q);
	});
	/** half-power bandwidth as drawn (kHz), or null if wider than the window */
	const shownB = $derived(mi === 2 ? MYSTERY_B : part === 'crystal' ? XTAL_B : B);
	const nLevel = $derived(scene.neighbour === null ? null : gain(scene.neighbour));
	const voiceEdge = $derived(gain(VOICE / 2));

	$effect(() => {
		if (mi === 3 && part === 'lc' && R <= 1.5) triedBest = true;
	});
	$effect(() => {
		const ok = [B < 100, nLevel !== null && nLevel < HALF && part === 'lc', guessResult === 'right', part === 'crystal' && triedBest && (nLevel ?? 1) < 0.1];
		if (!done[mi] && ok[mi]) done[mi] = true;
		if (done.every(Boolean)) w.complete();
	});

	function next() {
		mi = Math.min(3, mi + 1);
		part = 'lc';
		// a fresh lossy coil for the interfering station, or a coil sharpened in mission 1 would pass mission 2 by itself
		if (mi === 1) R = 20;
		if (mi === 3) R = 8;
	}
	function checkGuess() {
		const read = readNumber(guess);
		if (read.value === null) {
			guessResult = 'unread';
			return;
		}
		const v = read.value;
		const q = F0 / MYSTERY_B;
		guessResult = Math.abs(v - q) <= q * 0.05 ? 'right' : Math.abs(v - MYSTERY_B) <= 3 ? 'bw' : 'wrong';
	}

	// ── chart ──
	const CX0 = 54;
	const CX1 = 584;
	const CY0 = 204;
	const CY1 = 30;
	const px = (off: number) => CX0 + ((CX1 - CX0) * (off + scene.span)) / (2 * scene.span);
	const py = (g: number) => CY0 - (CY0 - CY1) * g;
	const curve = $derived.by(() => {
		let d = '';
		for (let i = 0; i <= 400; i++) {
			const off = -scene.span + (2 * scene.span * i) / 400;
			d += `${i ? 'L' : 'M'}${px(off).toFixed(1)} ${py(gain(off)).toFixed(1)}`;
		}
		return d;
	});
	const area = $derived(`${curve} L${CX1} ${CY0} L${CX0} ${CY0} Z`);
	const ticks = $derived(Array.from({ length: (2 * scene.span) / scene.grid + 1 }, (_, i) => -scene.span + i * scene.grid));
	const fits = $derived(shownB < 2 * scene.span);
	const fmt = (v: number) => (v >= 100 ? Math.round(v).toString() : v >= 10 ? v.toFixed(1) : v.toFixed(2));
	const status = $derived.by(() => {
		if (mi === 0) return B < 100 ? `Bandwidth ${fmt(B)} kHz: under 100 kHz. Less loss, higher Q, narrower.` : `Bandwidth ${fmt(B)} kHz: still too wide. What makes Q go up?`;
		if (mi === 1)
			return nLevel! < HALF
				? `The 7.140 MHz station is down to ${nLevel!.toFixed(2)}: below half power. Your wanted signal still gets through at ${voiceEdge.toFixed(2)}.`
				: `The 7.140 MHz station still comes through at ${nLevel!.toFixed(2)} of full strength.`;
		if (mi === 2)
			return guessResult === 'right'
				? `Right: B = 40 kHz, so Q = 7100 ÷ 40 ≈ 178.`
				: guessResult === 'bw'
					? 'That is the bandwidth B. Now turn it into Q: Q = f ÷ B (both in kHz).'
					: guessResult === 'wrong'
						? 'Not quite. Find where the curve crosses the 0.707 line on each side: B is the gap between them. Then Q = 7100 kHz ÷ B.'
						: guessResult === 'unread'
							? guess.trim()
								? 'Not checked: I can’t read that as a number yet. Fix what is in the box (the note under it says why).'
								: 'Type your value for Q in the box first.'
							: 'Where does the curve cross the half-power line? Count the grid squares (10 kHz each).';
		if (part === 'crystal')
			return nLevel! < 0.1
				? `Crystal filter: the neighbour is down to ${nLevel!.toFixed(3)}, almost nothing, while your whole voice signal passes (${voiceEdge.toFixed(2)} at its edges).${triedBest ? '' : ' First try the best coil to see why a crystal is needed.'}`
				: '';
		return R <= 1.5
			? `Even a very good coil (Q ${Math.round(Q)}) leaves the neighbour at ${nLevel!.toFixed(2)}, well above half power. No coil is that sharp: switch to the crystal filter.`
			: `Neighbour at ${nLevel!.toFixed(2)}. Lower the coil’s loss to sharpen it… can you get it below 0.707?`;
	});
</script>

<div class="qs">
	<ol class="steps">
		{#each SCENES as s, i (i)}
			<li class={{ cur: i === mi, done: done[i] }}>
				<span class="n" aria-hidden="true">{done[i] ? '✓' : i + 1}</span>
				<span class="small">{s.text}</span>
			</li>
		{/each}
	</ol>

	<figure>
		<svg viewBox="0 0 600 248" role="img" aria-label="Response of the {part === 'crystal' ? 'crystal filter' : 'tuned circuit'} around 7.100 megahertz.{mi === 2 ? '' : ` Half-power bandwidth ${fmt(shownB)} kilohertz.`}{nLevel !== null ? ` The neighbour comes through at ${nLevel.toFixed(2)}.` : ''}">
			{#each ticks as t (t)}
				<line x1={px(t)} y1={CY1 - 6} x2={px(t)} y2={CY0} class={['grid', t === 0 && 'zero']} />
				<text x={px(t)} y={CY0 + 15} text-anchor="middle" class="tick">{t > 0 ? '+' : ''}{t}</text>
			{/each}
			{#each [0, 0.5, 1] as v (v)}
				<line x1={CX0} y1={py(v)} x2={CX1} y2={py(v)} class="grid" />
				<text x={CX0 - 6} y={py(v) + 4} text-anchor="end" class="tick">{v}</text>
			{/each}
			<text x={(CX0 + CX1) / 2} y={CY0 + 34} text-anchor="middle" class="axt">offset from 7.100 MHz (kHz)</text>
			<text x="14" y={(CY0 + CY1) / 2} text-anchor="middle" class="axt" transform="rotate(-90 14 {(CY0 + CY1) / 2})">relative amplitude</text>
			<!-- the wanted signal -->
			<rect x={Math.min(px(-VOICE / 2), px(0) - 1.5)} y={CY1 - 6} width={Math.max(px(VOICE / 2) - px(-VOICE / 2), 3)} height={CY0 - CY1 + 6} class="voice" />
			<path d={area} class="area" />
			<path d={curve} class="curve" />
			<line x1={CX0} y1={py(HALF)} x2={CX1} y2={py(HALF)} class="half" />
			<text x={CX1} y={py(HALF) - 6} text-anchor="end" class="lbl half-l">half power (0.707)</text>
			{#if mi !== 2}
				{#if fits}
					<line x1={px(-shownB / 2)} y1={py(HALF) + 14} x2={px(shownB / 2)} y2={py(HALF) + 14} class="bw" marker-start="url(#qs-ah)" marker-end="url(#qs-ah)" />
					<text x={px(0)} y={py(HALF) + 30} text-anchor="middle" class="lbl">B = {fmt(shownB)} kHz</text>
				{:else}
					<text x={px(0)} y={py(HALF) + 30} text-anchor="middle" class="lbl">B = {fmt(shownB)} kHz: wider than this window</text>
				{/if}
			{/if}
			<text x={px(0) - 6} y={CY1 - 10} text-anchor="end" class="lbl wanted">wanted signal (7.100)</text>
			{#if scene.neighbour !== null && nLevel !== null}
				<line x1={px(scene.neighbour)} y1={CY0} x2={px(scene.neighbour)} y2={CY1 - 6} class="nb" />
				<circle cx={px(scene.neighbour)} cy={py(nLevel)} r="5" class="nbdot" />
				<text x={px(scene.neighbour) + 6} y={CY1 - 10} class="lbl nbt">neighbour: {nLevel >= 0.1 ? nLevel.toFixed(2) : nLevel.toFixed(3)}</text>
			{/if}
			<defs>
				<marker id="qs-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ah" /></marker>
			</defs>
		</svg>
	</figure>

	{#if mi === 2}
		<div class="mystery">
			<label class="row" style="--gap: 0.5rem; align-items: center">
				<span class="small"><b>Q of the mystery circuit:</b></span>
				<input
					type="text"
					inputmode="decimal"
					autocomplete="off"
					bind:value={guess}
					aria-label="Your value for Q"
					oninput={() => guessResult !== 'right' && (guessResult = null)}
					onkeydown={(e) => e.key === 'Enter' && checkGuess()}
				/>
			</label>
			<button class="btn small primary" disabled={!guess.trim() || guessResult === 'right'} onclick={checkGuess}>Check</button>
			<NumberNote text={guess} />
		</div>
	{:else}
		<div class="controls">
			{#if mi === 3}
				<div class="seg" role="group" aria-label="Filter">
					<button class={{ on: part === 'lc' }} aria-pressed={part === 'lc'} onclick={() => (part = 'lc')}>Coil + capacitor</button>
					<button class={{ on: part === 'crystal' }} aria-pressed={part === 'crystal'} onclick={() => (part = 'crystal')}>Quartz crystal filter</button>
				</div>
			{/if}
			<label class="rs">
				<span class="small">Coil’s loss resistance <b class="mono">R = {R} Ω</b></span>
				<input type="range" min="1" max="40" step="0.5" bind:value={R} disabled={part === 'crystal'} aria-label="Coil loss resistance in ohms" />
			</label>
		</div>
		{#if part === 'lc'}
			<p class="mono small calc">Q = X ÷ R = {X} Ω ÷ {R} Ω = <b>{fmt(Q)}</b></p>
			<p class="mono small calc">B = f ÷ Q = {F0} kHz ÷ {fmt(Q)} = <b>{fmt(B)} kHz</b></p>
		{:else}
			<p class="small calc">A quartz crystal filter: bandwidth {XTAL_B} kHz, with a flat top and very steep sides.</p>
		{/if}
	{/if}

	<p class="small status" aria-live="polite">{status}</p>
	{#if done[mi] && mi < 3}
		<button class="btn small primary" onclick={next}>Next mission →</button>
	{/if}
	<p class="tiny muted">The coil’s reactance at 7.1 MHz is 400 Ω; the capacitor’s losses are tiny, so the coil sets the Q. The wanted signal is a voice about {VOICE} kHz wide.</p>
</div>

<style>
	.steps {
		list-style: none;
		padding: 0;
		margin: 0 0 0.6rem;
		display: grid;
		gap: 0.3rem;
	}
	.steps li {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		opacity: 0.6;
	}
	.steps li.cur {
		opacity: 1;
	}
	.steps li.cur .small {
		font-weight: 700;
	}
	.steps li.done {
		color: var(--ok);
		opacity: 1;
	}
	.n {
		flex: none;
		width: 1.4rem;
		height: 1.4rem;
		border-radius: 50%;
		display: inline-grid;
		place-items: center;
		font-size: 0.75rem;
		font-weight: 800;
		background: var(--surface-3);
		color: var(--ink);
	}
	.cur .n {
		background: var(--accent);
		color: #fff;
	}
	.done .n {
		background: var(--ok);
		color: #fff;
	}
	figure {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	svg {
		width: 100%;
		display: block;
	}
	.grid {
		stroke: var(--line);
	}
	.grid.zero {
		stroke: var(--line-strong);
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.axt {
		font: 600 11px var(--font-sans);
		fill: var(--muted);
	}
	.voice {
		fill: var(--series);
		fill-opacity: 0.14;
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
	.half {
		stroke: var(--series-2);
		stroke-width: 1.5;
		stroke-dasharray: 6 4;
	}
	.lbl {
		font: 700 12px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.lbl.half-l {
		fill: var(--series-2);
	}
	.lbl.wanted {
		fill: var(--series);
	}
	.bw {
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.ah {
		fill: var(--ink);
	}
	.nb {
		stroke: var(--series-2);
		stroke-width: 2;
	}
	.nbdot {
		fill: var(--series-2);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.lbl.nbt {
		fill: var(--series-2);
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.2rem;
		align-items: end;
		margin: 0.7rem 0 0.3rem;
	}
	.rs {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-width: 14rem;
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
	.calc {
		margin: 0.15rem 0;
	}
	.mystery {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 0.75rem;
		align-items: center;
		margin: 0.7rem 0 0.3rem;
	}
	.mystery input {
		width: 7rem;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--info-soft);
		margin: 0.5rem 0;
	}
	@media (max-width: 640px) {
		svg .tick {
			font-size: 15px;
		}
		svg .axt,
		svg .lbl {
			font-size: 16px;
		}
	}
</style>
