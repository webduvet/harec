<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { additive, recipe, sampleFn, shapeMatch, SHAPES, type ShapeName } from '#lib/waves/dsp';
	import { plotPath } from '#lib/waves/wave';

	const w = useWidget();
	const N = 7;
	const GOALS: Partial<Record<ShapeName, number>> = { square: 0.96, sawtooth: 0.93 };
	const TARGETS: { id: ShapeName; name: string }[] = [
		{ id: 'square', name: 'Square' },
		{ id: 'sawtooth', name: 'Sawtooth' },
		{ id: 'triangle', name: 'Triangle' }
	];
	const barH = (a: number) => Math.min(1, Math.abs(a)) * 130;
	const ordinal = (n: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

	let amps = $state<number[]>([1, 0, 0, 0, 0, 0, 0]);
	let target = $state<ShapeName>('square');
	let shown = $state<Partial<Record<ShapeName, boolean>>>({});
	let built = $state<Partial<Record<ShapeName, boolean>>>({});

	const fn = $derived(additive(amps));
	const match = $derived(shapeMatch(sampleFn(fn), sampleFn(SHAPES[target])));
	const pct = $derived(Math.round(Math.max(0, match) * 1000) / 10);
	// judged on the figure the student can see, so "96.0 %" always counts for a 96 % goal
	const reached = (shape: ShapeName) => !!GOALS[shape] && pct >= Math.round(GOALS[shape]! * 100);

	// time view: two periods; the target is scaled to the best fit so only the shape matters
	const X0 = 20;
	const X1 = 580;
	const X = (u: number) => X0 + ((X1 - X0) * u) / 2;
	const peak = $derived(Math.max(1, ...sampleFn(fn, 200).map(Math.abs)));
	const Y = $derived((v: number) => 95 - (v / peak) * 70);
	const fit = $derived.by(() => {
		const a = sampleFn(fn);
		const b = sampleFn(SHAPES[target]);
		const ab = a.reduce((s, x, i) => s + x * b[i], 0);
		const aa = a.reduce((s, x) => s + x * x, 0);
		const bb = b.reduce((s, x) => s + x * x, 0);
		if (!bb) return 1;
		// upside down: a best fit would flip the target too and hide the mistake, so only match its size
		return ab > 0 ? ab / bb : Math.sqrt(aa / bb) || 1;
	});
	const targetPath = $derived(plotPath((u) => fit * SHAPES[target](u), 0, 2, X, Y, 800));
	const builtPath = $derived(plotPath(fn, 0, 2, X, Y, 600));

	$effect(() => {
		if (reached(target) && !shown[target] && !built[target]) built[target] = true;
		if (Object.keys(GOALS).every((k) => built[k as ShapeName])) w.complete();
	});

	function showRecipe() {
		amps = recipe(target, N).map((a) => Math.round(a * 100) / 100);
		shown[target] = true;
	}
	function clear() {
		amps = [1, 0, 0, 0, 0, 0, 0];
	}
</script>

<div class="wb">
	<div class="row top">
		<div class="seg" role="group" aria-label="Target shape">
			{#each TARGETS as t (t.id)}
				<button class={{ on: target === t.id }} onclick={() => (target = t.id)}>{t.name}</button>
			{/each}
		</div>
		<div class="score" aria-live="polite">
			<span class="k">Shape match</span>
			<span class={['v', 'mono', reached(target) && 'ok']}>{pct.toFixed(1)} %</span>
			{#if match < -0.5}<span class="small flip">your wave is upside down</span>{/if}
			{#if GOALS[target]}<span class="tiny muted">goal {Math.round(GOALS[target]! * 100)} %</span>{/if}
		</div>
	</div>

	<div class="views">
		<figure>
			<figcaption class="cap">Time domain: what an oscilloscope shows</figcaption>
			<svg viewBox="0 0 600 190" role="img" aria-label="Your wave compared with a {target} wave, {pct} percent match">
				<line x1={X0} y1="95" x2={X1} y2="95" class="zero" />
				<path d={targetPath} class="target" />
				<path d={builtPath} class="built" />
			</svg>
			<p class="tiny muted legend"><span class="sw t"></span> target {target} <span class="sw b"></span> your wave (sum of the sliders)</p>
		</figure>
		<figure>
			<figcaption class="cap">Frequency domain: what a spectrum display shows</figcaption>
			<svg viewBox="0 0 300 190" role="img" aria-label="Spectrum: {amps.map((a, i) => `${ordinal(i + 1)} ${Math.abs(a).toFixed(2)}`).join(', ')}">
				<line x1="20" y1="160" x2="290" y2="160" class="zero" />
				{#each amps as a, i (i)}
					<rect x={28 + i * 37} y={160 - barH(a)} width="22" height={barH(a)} rx="3" class={['bar', a < 0 && 'neg']} />
					<text x={39 + i * 37} y="178" text-anchor="middle" class="tick">{i + 1}f</text>
				{/each}
			</svg>
			<p class="tiny muted">Bar height = how much of each harmonic. Pale, dashed bars are flipped upside-down (negative).</p>
		</figure>
	</div>

	<div class="sliders">
		{#each amps as _, i (i)}
			<label>
				<span class="small"><b>{ordinal(i + 1)}</b>{i === 0 ? ' (fundamental)' : ''} <span class="mono">{amps[i] > 0 ? '+' : ''}{amps[i].toFixed(2)}</span></span>
				<input type="range" min="-1" max="1" step="0.01" bind:value={amps[i]} aria-label="{ordinal(i + 1)} harmonic amount" />
			</label>
		{/each}
	</div>
	<div class="row" style="--gap: 0.5rem">
		<button class="btn small" onclick={clear}>Just the fundamental</button>
		<button class="btn small ghost" onclick={showRecipe}>Show me the recipe</button>
	</div>
	<details class="hints small">
		<summary>Hints</summary>
		<p><b>Square:</b> only the <i>odd</i> harmonics (1st, 3rd, 5th, 7th), each smaller: 1, 1/3, 1/5, 1/7.</p>
		<p><b>Sawtooth:</b> every harmonic, sizes 1, 1/2, 1/3, 1/4…, with every <i>even</i> one flipped negative.</p>
	</details>
	<p class="tiny muted">
		Built on your own: {#each Object.keys(GOALS) as k (k)}<span class={['chip', built[k as ShapeName] && 'ok']}>{built[k as ShapeName] ? '✓' : '○'} {k}</span>{/each}
		{#if GOALS[target] && shown[target] && !built[target]}· you used the recipe for this shape, so it doesn’t count (press ↺ Reset to try it yourself){/if}
	</p>
</div>

<style>
	.top {
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
	.seg {
		display: inline-flex;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-weight: 700;
		padding: 0.35rem 0.8rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.score {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
	}
	.k {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--muted);
		font-weight: 700;
	}
	.v {
		font-size: 1.3rem;
		font-weight: 800;
	}
	.v.ok {
		color: var(--ok);
	}
	.flip {
		color: var(--bad);
		font-weight: 700;
	}
	.views {
		display: grid;
		grid-template-columns: 2fr 1fr;
		gap: 0.75rem;
		margin: 0.75rem 0;
	}
	figure {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	.cap {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
	}
	svg {
		width: 100%;
		display: block;
	}
	.zero {
		stroke: var(--line-strong);
	}
	.target {
		fill: none;
		stroke: var(--ink);
		stroke-opacity: 0.45;
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.built {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.bar {
		fill: var(--series);
	}
	.bar.neg {
		fill: var(--series-soft);
		stroke: var(--series);
		stroke-width: 1.5;
		stroke-dasharray: 3 2;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.legend {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin: 0.2rem 0 0;
	}
	.sw {
		display: inline-block;
		width: 18px;
		border-top: 3px solid var(--series);
	}
	.sw.t {
		border-top: 2px dashed var(--ink);
		opacity: 0.6;
	}
	.sliders {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
		gap: 0.5rem 1rem;
		margin-bottom: 0.6rem;
	}
	.sliders label {
		display: flex;
		flex-direction: column;
	}
	.hints {
		margin-top: 0.6rem;
	}
	.hints p {
		margin: 0.3rem 0;
	}
	.chip {
		margin-left: 0.3rem;
	}
	@media (max-width: 640px) {
		.views {
			grid-template-columns: 1fr;
		}
	}
</style>
