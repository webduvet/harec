<script lang="ts">
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { quantise } from '#lib/waves/dsp';
	import { plotPath } from '#lib/waves/wave';
	import { plain } from '#lib/quiz/format';

	const w = useWidget();
	const SAMPLES = 240; // dense, so every visible step is rounding, not the gap between samples
	const ERR_ZOOM = 8;
	let bits = $state(3);
	let gain = $state(0.9);
	let playing = $state(false);

	const levels = $derived(2 ** bits);
	const step = $derived(2 / (levels - 1));
	const errPct = $derived(((step / 2) * 100).toFixed(bits > 9 ? 3 : 2));
	const clipping = $derived(gain > 1.001);

	const sig = (t: number) => gain * Math.sin(2 * Math.PI * 1.5 * t + 0.4);
	const X0 = 30;
	const X1 = 580;
	const X = (t: number) => X0 + (X1 - X0) * t;
	const Y = (v: number) => 105 - v * 62; // room for an over-driven (160 %) input above and below the rails
	const analog = $derived(plotPath(sig, 0, 1, X, Y, 500));
	const pts = $derived(
		Array.from({ length: SAMPLES }, (_, i) => {
			const t = i / SAMPLES;
			return { t, v: sig(t), q: quantise(sig(t), bits) };
		})
	);
	const stairs = $derived(
		pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)} ${Y(p.q).toFixed(1)} H${X((i + 1) / SAMPLES).toFixed(1)}`).join('')
	);
	const levelLines = $derived(levels <= 32 ? Array.from({ length: levels }, (_, i) => -1 + i * step) : []);
	// error strip on one fixed scale (×8), so more bits visibly means less noise
	const EY = (e: number) => 250 - Math.max(-1.5, Math.min(1.5, e * ERR_ZOOM)) * 16;
	const errCut = $derived(pts.some((p) => Math.abs((p.q - p.v) * ERR_ZOOM) > 1.5));
	const errPath = $derived(pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t + 0.5 / SAMPLES).toFixed(1)} ${EY(p.q - p.v).toFixed(1)}`).join(''));

	async function listen() {
		if (playing) return;
		playing = true;
		try {
			const ctx = new AudioContext();
			const sr = ctx.sampleRate;
			const buf = ctx.createBuffer(1, Math.round(sr * 1.2), sr);
			const data = buf.getChannelData(0);
			for (let i = 0; i < data.length; i++) {
				const t = i / sr;
				const env = Math.min(1, t * 20, (1.2 - t) * 20);
				data[i] = 0.18 * env * quantise(gain * Math.sin(2 * Math.PI * 440 * t), bits);
			}
			const src = ctx.createBufferSource();
			src.buffer = buf;
			src.connect(ctx.destination);
			src.onended = () => {
				playing = false;
				ctx.close();
			};
			src.start();
		} catch {
			playing = false;
		}
	}

	const MISSIONS = [
		{ id: 'thousand', text: 'Find the fewest bits that give more than 1000 levels.', test: () => bits === 10 },
		{ id: 'one', text: 'Find the fewest bits that keep the rounding error under 1 % of the ADC’s maximum.', test: () => bits === 7 },
		{ id: 'clip', text: 'Turn the input up until the ADC overloads and clips.', test: () => clipping }
	];
	let achieved = $state<Record<string, boolean>>({});
	let hint = $state('');
	/** Judged when a slider is let go, so dragging from one end to the other does not tick the missions. */
	function settle() {
		let ticked = false;
		for (const m of MISSIONS)
			if (!achieved[m.id] && m.test()) {
				achieved[m.id] = true;
				ticked = true;
			}
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
		const over: string[] = [];
		if (!achieved.thousand && bits > 10) over.push('there are more than 1000 levels');
		if (!achieved.one && bits > 7) over.push('the error is under 1 %');
		// no "try fewer" straight after a success: it would read as if that setting had failed
		hint = over.length && !ticked ? `At ${bits} bits ${over.join(' and ')}, but fewer bits can manage that. Try fewer.` : '';
	}
</script>

<div class="qz">
	<div class="controls">
		<label>
			<span class="small">Resolution <b class="mono">{bits} bit{bits > 1 ? 's' : ''}</b> = <b class="mono">{plain(levels)}</b> levels</span>
			<input type="range" min="1" max="12" step="1" bind:value={bits} onchange={settle} aria-label="Bits of resolution" />
		</label>
		<label>
			<span class="small">Input level <b class="mono">{Math.round(gain * 100)} %</b> of the <AbbrText text="ADC" interactive={false} />’s range</span>
			<input type="range" min="0.3" max="1.6" step="0.01" bind:value={gain} onchange={settle} aria-label="Input level" />
		</label>
		<button class="btn small" onclick={listen} disabled={playing}>{playing ? '♪ playing…' : '♪ Listen'}</button>
	</div>

	<svg viewBox="0 0 600 278" role="img" aria-label="{bits}-bit quantisation of a wave: {levels} levels, largest rounding error {errPct} percent{clipping ? ', clipping' : ''}">
		{#each levelLines as l, i (i)}<line x1={X0} y1={Y(l)} x2={X1} y2={Y(l)} class="lvl" />{/each}
		<rect x={X0} y={Y(1) - 1} width={X1 - X0} height="2" class="rail" />
		<rect x={X0} y={Y(-1) - 1} width={X1 - X0} height="2" class="rail" />
		<text x={X0 - 4} y={Y(1) + 4} class="tick" text-anchor="end">max</text>
		<text x={X0 - 4} y={Y(-1) + 4} class="tick" text-anchor="end">min</text>
		<path d={analog} class="an" />
		<path d={stairs} class="dig" />
		<text x={X0} y="220" class="cap">{clipping ? 'error' : 'rounding error'}, magnified ×{ERR_ZOOM}{errCut ? ' (big errors are cut off)' : ''}</text>
		<line x1={X0} y1={EY(0)} x2={X1} y2={EY(0)} class="lvl" />
		<path d={errPath} class="err" />
	</svg>
	<p class="tiny muted legend">
		<span class="lg"><span class="sw a"></span> analogue input</span>
		<span class="lg"><span class="sw d"></span> <span><AbbrText text="what the ADC records" /></span></span>
		<span class="lg"><span class="sw e"></span> the difference: {clipping ? 'what was lost, mostly by clipping' : 'quantisation noise'}</span>
	</p>
	<p class={['small', 'status', clipping ? 'bad' : 'good']} aria-live="polite">
		{#if clipping}
			<b>Clipping!</b> The input is bigger than the <Abbr t="ADC" /> can measure, so the tops are chopped flat. That distorts the signal badly: many
			<Abbr t="SDR" text="SDRs" /> light an “overload” warning when this happens.
		{:else}
			{plain(levels)} levels: every sample is rounded by at most <b>{errPct} %</b> of the <Abbr t="ADC" />’s maximum. Each extra bit doubles the
			levels and roughly halves the error.
		{/if}
	</p>

	<p class="small hint" aria-live="polite">{hint}</p>
	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.controls {
		display: grid;
		grid-template-columns: 1fr 1fr auto;
		gap: 1rem;
		align-items: end;
	}
	.controls label {
		display: flex;
		flex-direction: column;
	}
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0.75rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.lvl {
		stroke: var(--line-strong);
		stroke-opacity: 0.6;
	}
	.rail {
		fill: var(--bad);
		opacity: 0.5;
	}
	.an {
		fill: none;
		stroke: var(--ink);
		stroke-opacity: 0.35;
		stroke-width: 2;
	}
	.dig {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.err {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.cap {
		font: 700 10px var(--font-sans);
		fill: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		margin: 0.3rem 0;
	}
	.lg {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		margin-left: 0.4rem;
	}
	.sw {
		display: inline-block;
		width: 18px;
	}
	.hint {
		color: var(--info);
		font-weight: 600;
		margin: 0.4rem 0 0;
	}
	.hint:empty {
		margin: 0;
	}
	.sw.a {
		border-top: 2px solid var(--ink);
		opacity: 0.4;
	}
	.sw.d {
		border-top: 3px solid var(--series);
	}
	.sw.e {
		border-top: 2px solid var(--series-2);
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
	@media (max-width: 640px) {
		.controls {
			grid-template-columns: 1fr;
		}
	}
</style>
