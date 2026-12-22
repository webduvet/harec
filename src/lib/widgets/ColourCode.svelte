<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { si } from '#lib/quiz/format';

	const w = useWidget();
	// fixed first resistor so server and browser render the same; random after that
	let rng: Rng = makeRng(12);
	const GOAL = 5;

	const COLOURS = [
		{ name: 'black', hex: '#1b1b1b' },
		{ name: 'brown', hex: '#7a4a21' },
		{ name: 'red', hex: '#d22f27' },
		{ name: 'orange', hex: '#f07f1d' },
		{ name: 'yellow', hex: '#f4d01d' },
		{ name: 'green', hex: '#2f9e44' },
		{ name: 'blue', hex: '#2563c9' },
		{ name: 'violet', hex: '#7b3fb6' },
		{ name: 'grey', hex: '#8a8a8a' },
		{ name: 'white', hex: '#f4f4f4' }
	];
	const TOLERANCE = [
		{ name: 'gold', hex: '#d4af37', pct: 5 },
		{ name: 'silver', hex: '#c0c0c0', pct: 10 },
		{ name: 'brown', hex: '#7a4a21', pct: 1 }
	];
	const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];

	function deal() {
		const two = rng.pick(E12);
		const mult = rng.int(0, 5);
		const value = two * 10 ** mult;
		const tol = rng.pick(TOLERANCE);
		const swapped = (two % 10) * 10 + Math.floor(two / 10);
		const wrong = new Set<number>([value * 10, value / 10, swapped * 10 ** mult, two * 10 ** (mult + 2), value * 100]);
		wrong.delete(value);
		const options = rng.shuffle([value, ...rng.sample([...wrong].filter((v) => v >= 1), 3)]);
		return { two, mult, value, tol, options };
	}

	let r = $state(deal());
	let fresh = false;
	let picked = $state<number | null>(null);
	let streak = $state(0);
	let best = $state(0);
	let chart = $state(false);

	const bands = $derived([COLOURS[Math.floor(r.two / 10)], COLOURS[r.two % 10], COLOURS[r.mult]]);

	function pick(v: number) {
		if (picked !== null) return;
		picked = v;
		if (v === r.value) {
			streak++;
			best = Math.max(best, streak);
			if (streak >= GOAL) w.complete();
		} else streak = 0;
	}
	function next() {
		if (!fresh) {
			rng = makeRng(randomSeed());
			fresh = true;
		}
		r = deal();
		picked = null;
	}
	const fmt = (v: number) => si(v, 'Ω', 3);
</script>

<div class="cc">
	<svg viewBox="0 0 420 110" role="img" aria-label="Resistor with bands {bands.map((b) => b.name).join(', ')} and {r.tol.name}">
		<line x1="10" y1="55" x2="410" y2="55" stroke="#9a9a9a" stroke-width="5" stroke-linecap="round" />
		<path d="M110 30 q0 -12 22 -12 h156 q22 0 22 12 v50 q0 12 -22 12 h-156 q-22 0 -22 -12 z" fill="#e9d3a8" stroke="#8a6d43" stroke-width="2" />
		{#each bands as b, i (i)}
			<rect x={140 + i * 30} y="19" width="16" height="72" fill={b.hex} stroke="#00000022" />
		{/each}
		<rect x="270" y="19" width="16" height="72" fill={r.tol.hex} stroke="#00000022" />
	</svg>

	<div class="spread small muted"><span>What is the value of this resistor?</span><span>streak {streak} · best {best}</span></div>
	<div class="opts">
		{#each r.options as o (o)}
			<button
				class={['btn', 'opt', 'mono', picked !== null && o === r.value && 'right', picked === o && o !== r.value && 'wrong']}
				disabled={picked !== null}
				onclick={() => pick(o)}>{fmt(o)}</button
			>
		{/each}
	</div>

	{#if picked !== null}
		<p class="why">
			<b>{picked === r.value ? 'Correct!' : 'Not quite.'}</b>
			{bands[0].name} ({Math.floor(r.two / 10)}) {bands[1].name} ({r.two % 10}), then {bands[2].name} = × {10 ** r.mult}: {r.two} × {10 ** r.mult} =
			<b>{fmt(r.value)}</b>. The last band, {r.tol.name}, means ±{r.tol.pct} %.
		</p>
		<button class="btn small primary" onclick={next}>Next resistor →</button>
	{/if}

	<button class="btn small ghost chart-toggle" onclick={() => (chart = !chart)} aria-expanded={chart}>
		{chart ? 'Hide' : 'Show'} the colour chart
	</button>
	{#if chart}
		<div class="chart">
			{#each COLOURS as c, i (c.name)}
				<span class="sw"><span class="chip-c" style:background={c.hex}></span><b class="mono">{i}</b> {c.name}</span>
			{/each}
		</div>
		<p class="small muted">
			Trick: after black (0) and brown (1), digits 2–7 run through the rainbow: red, orange, yellow, green, blue, violet. Then grey (8)
			and white (9). Start reading at the end where the three value bands are bunched together: the tolerance band sits apart from them.
		</p>
	{/if}
</div>

<style>
	svg {
		width: 100%;
		max-width: 460px;
		display: block;
		margin: 0 auto 0.5rem;
	}
	.opts {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.5rem;
		margin-top: 0.4rem;
	}
	.opt:disabled {
		opacity: 1;
	}
	.opt.right {
		background: var(--ok-soft);
		border-color: var(--ok);
	}
	.opt.wrong {
		background: var(--bad-soft);
		border-color: var(--bad);
	}
	.why {
		margin: 0.75rem 0 0.5rem;
	}
	.chart-toggle {
		margin-top: 0.75rem;
	}
	.chart {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 0.35rem 0.75rem;
		margin-top: 0.5rem;
		font-size: 0.88rem;
	}
	.sw {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}
	.chip-c {
		width: 18px;
		height: 18px;
		border-radius: 4px;
		border: 1px solid var(--line-strong);
		flex: none;
	}
	@media (max-width: 560px) {
		.opts {
			grid-template-columns: repeat(2, 1fr);
		}
		.chart {
			grid-template-columns: repeat(2, 1fr);
		}
	}
</style>
