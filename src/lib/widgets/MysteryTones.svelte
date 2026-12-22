<script lang="ts">
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { spectrum } from '#lib/waves/dsp';
	import { plotPath } from '#lib/waves/wave';

	const w = useWidget();
	const GOAL = 3;
	const N = 128; // samples in one second, so FFT bin k is exactly k Hz
	const FMAX = 20;

	type Tone = { f: number; a: number };
	// first puzzle fixed (server and browser must agree); later ones random
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));
	function deal(r: Rng): Tone[] {
		const n = r.int(2, 3);
		const fs = r.sample(
			Array.from({ length: FMAX - 1 }, (_, i) => i + 2),
			n
		);
		return fs.map((f) => ({ f, a: r.pick([0.6, 1, 1.5, 2]) }));
	}

	let tones = $state<Tone[]>([
		{ f: 3, a: 2 },
		{ f: 11, a: 1 }
	]);
	let fftOn = $state(false);
	let usedFft = $state(false); // this mystery: did they ever look?
	let picked = $state<number[]>([]);
	let result = $state<'right' | 'wrong' | null>(null);
	let solved = $state(0);
	let blind = $state(0);

	const samples = $derived(Array.from({ length: N }, (_, n) => tones.reduce((s, t) => s + t.a * Math.sin(2 * Math.PI * t.f * (n / N) + t.f), 0)));
	const spec = $derived(spectrum(samples).slice(0, FMAX + 2));
	const total = $derived(tones.reduce((s, t) => s + t.a, 0));

	const X0 = 20;
	const X1 = 580;
	const tPath = $derived(
		plotPath((u) => tones.reduce((s, t) => s + t.a * Math.sin(2 * Math.PI * t.f * u + t.f), 0), 0, 1, (u) => X0 + (X1 - X0) * u, (v) => 80 - (v / total) * 62, 800)
	);
	const BX = (f: number) => 32 + f * 26.5;

	function toggle(f: number) {
		if (result === 'right') return;
		picked = picked.includes(f) ? picked.filter((x) => x !== f) : [...picked, f];
		result = null;
	}
	function check() {
		const want = tones.map((t) => t.f).sort((a, b) => a - b);
		const got = [...picked].sort((a, b) => a - b);
		result = want.length === got.length && want.every((f, i) => f === got[i]) ? 'right' : 'wrong';
		if (result === 'right') {
			solved++;
			if (!usedFft) blind++;
			if (solved >= GOAL) w.complete();
		}
	}
	function next() {
		tones = deal(random());
		picked = [];
		result = null;
		fftOn = false;
		usedFft = false;
	}
	function toggleFft() {
		fftOn = !fftOn;
		if (fftOn) usedFft = true;
	}
	/** what a wrong Check got right, too much and too little */
	const score = $derived.by(() => {
		const hits = picked.filter((f) => tones.some((t) => t.f === f)).length;
		return { hits, extra: picked.length - hits, missing: tones.length - hits };
	});
	const count = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;
</script>

<div class="mt">
	<figure>
		<figcaption class="cap">Time domain: one second of the mystery signal</figcaption>
		<svg viewBox="0 0 600 160" role="img" aria-label="A messy-looking waveform made of {tones.length} hidden tones">
			<line x1={X0} y1="80" x2={X1} y2="80" class="zero" />
			<path d={tPath} class="sig" />
			<text x={X0} y="156" class="tick">0 s</text>
			<text x={X1} y="156" class="tick" text-anchor="end">1 s</text>
		</svg>
	</figure>

	<div class="row" style="--gap: 0.5rem; align-items: center">
		<button class="btn small primary" onclick={toggleFft} aria-pressed={fftOn}><span><AbbrText text={fftOn ? 'Hide the FFT' : 'Run the FFT'} interactive={false} /></span></button>
		<span class="small muted">Which frequencies are hiding in there? Pick them below{fftOn ? ', or click the bars' : ''}.</span>
	</div>

	<figure class={{ off: !fftOn }}>
		<figcaption class="cap"><AbbrText text="Frequency domain: the FFT of those samples" /></figcaption>
		<svg viewBox="0 0 600 170" role="img" aria-label={fftOn ? `Spectrum with peaks at ${tones.map((t) => `${t.f} Hz`).join(', ')}` : 'Spectrum hidden'}>
			<line x1="20" y1="140" x2="590" y2="140" class="zero" />
			{#if fftOn}
				{#each spec as m, f (f)}
					<!-- tones start at 2 Hz, like the buttons below -->
					{#if f >= 2 && f <= FMAX}
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
						<g class={['bin', picked.includes(f) && 'sel']} onclick={() => toggle(f)}>
							<rect x={BX(f) - 10} y="10" width="20" height="130" fill="transparent" />
							<rect x={BX(f) - 6} y={140 - (m / 2) * 120} width="12" height={(m / 2) * 120} rx="2" class="bar" />
						</g>
					{/if}
				{/each}
			{:else}
				<text x="300" y="80" text-anchor="middle" class="hidden-t">Press “Run the FFT” to see inside the signal</text>
			{/if}
			{#each Array.from({ length: FMAX }, (_, i) => i + 1) as f (f)}
				{#if f % 2 === 0}<text x={BX(f)} y="158" class="tick" text-anchor="middle">{f}</text>{/if}
			{/each}
			<text x="590" y="168" class="tick" text-anchor="end">Hz</text>
		</svg>
	</figure>

	<div class="chips" role="group" aria-label="Frequencies you think are in the signal">
		{#each Array.from({ length: FMAX - 1 }, (_, i) => i + 2) as f (f)}
			<button class={['fchip', 'mono', picked.includes(f) && 'on']} onclick={() => toggle(f)} aria-pressed={picked.includes(f)} aria-label="{f} hertz" disabled={result === 'right'}>{f}</button>
		{/each}
	</div>
	<div class="row" style="--gap: 0.5rem; align-items: center" aria-live="polite">
		{#if result !== 'right'}
			<button class="btn small primary" onclick={check} disabled={!picked.length}>Check</button>
		{:else}
			<button class="btn small primary" onclick={next}>Next mystery →</button>
		{/if}
		{#if result === 'right'}
			<span class="small good">✓ Right: {tones.map((t) => t.f).sort((a, b) => a - b).map((f) => `${f} Hz`).join(' + ')}<AbbrText text={usedFft ? '' : ', and without the FFT. Impressive!'} /></span>
		{:else if result === 'wrong'}
			<span class="small bad">
				Not quite: {count(score.hits, 'pick')} right{score.extra ? `, ${score.extra} wrong` : ''}{score.missing ? `, ${count(score.missing, 'tone')} still to find` : ''}.
				<AbbrText text={fftOn ? 'Each tall bar is one tone.' : 'Hard by eye, isn’t it? Try the FFT.'} />
			</span>
		{:else if !picked.length}
			<span class="small muted">Pick at least one frequency, then press Check.</span>
		{/if}
	</div>
	<p class="tiny muted">Mysteries solved: {solved}{solved <= GOAL ? `/${GOAL}` : ''}<AbbrText text={blind ? ` · ${blind} without the FFT` : ''} /></p>
</div>

<style>
	figure {
		margin: 0 0 0.6rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	figure.off {
		opacity: 0.7;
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
	.sig {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
	}
	.bin {
		cursor: pointer;
	}
	.bar {
		fill: var(--series);
	}
	.bin.sel .bar {
		fill: var(--accent);
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.hidden-t {
		font: 600 13px var(--font-sans);
		fill: var(--muted);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0.6rem 0;
	}
	.fchip {
		min-width: 2.3rem;
		padding: 0.25rem 0.4rem;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		border-radius: 6px;
		cursor: pointer;
		font-size: 0.85rem;
		color: var(--ink);
	}
	.fchip:disabled {
		cursor: default;
	}
	.fchip.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
		font-weight: 700;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
	}
</style>
