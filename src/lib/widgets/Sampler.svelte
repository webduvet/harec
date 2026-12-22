<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { aliasOf } from '#lib/waves/dsp';
	import { plotPath } from '#lib/waves/wave';

	const w = useWidget();
	let f = $state(3);
	let fs = $state(20);
	let filter = $state(false);

	const nyquist = $derived(fs / 2);
	const tooHigh = $derived(f > nyquist);
	const blocked = $derived(filter && tooHigh);
	const edge = $derived(Math.abs(f - nyquist) < 1e-9);
	// whenever f is a whole multiple of half the sample rate, every sample lands on a zero crossing
	const zeroed = $derived(!blocked && (2 * f) % fs === 0);
	const alias = $derived(aliasOf(f, fs));

	const X0 = 20;
	const X1 = 580;
	const X = (t: number) => X0 + (X1 - X0) * t;
	const Y = (v: number) => 95 - v * 68;
	const sig = (t: number) => (blocked ? 0 : Math.sin(2 * Math.PI * f * t));
	// the slowest sine that passes through every sample: what the samples "say"
	const recon = $derived.by(() => {
		if (blocked || zeroed) return (_t: number) => 0; // all the samples are zero: the flat line is what they say
		const r = ((f % fs) + fs) % fs;
		return r <= fs / 2 ? (t: number) => Math.sin(2 * Math.PI * r * t) : (t: number) => -Math.sin(2 * Math.PI * (fs - r) * t);
	});
	const truePath = $derived(plotPath((t) => Math.sin(2 * Math.PI * f * t), 0, 1, X, Y, 1200));
	const reconPath = $derived(plotPath(recon, 0, 1, X, Y, 800));
	const samples = $derived(Array.from({ length: Math.floor(fs) + 1 }, (_, n) => n / fs).filter((t) => t <= 1));

	const status = $derived.by(() => {
		if (blocked) return { kind: 'info', text: `The anti-aliasing filter removed the ${f} Hz signal before sampling, because it is above ${nyquist} Hz. No false tone gets through.` };
		if (edge) return { kind: 'warn', text: `Exactly 2 samples per cycle: this is the minimum sampling rate (2 × ${f} = ${fs}). It is right on the limit: here every sample lands on a zero crossing and misses the wave completely, which is why real systems sample a little faster.` };
		if (zeroed)
			return { kind: 'bad', text: `Aliasing! ${f} Hz is above half the sample rate (${nyquist} Hz), and here every sample lands on a zero crossing: the samples show nothing at all, as if there were no signal.` };
		if (tooHigh) return { kind: 'bad', text: `Aliasing! ${f} Hz is above half the sample rate (${nyquist} Hz). The samples fit a ${alias} Hz wave instead: a false signal that was never there.` };
		return { kind: 'good', text: `Captured: ${(fs / f).toFixed(fs / f < 2.1 ? 2 : 1)} samples per cycle, more than 2. The samples can only fit the original ${f} Hz wave.` };
	});

	const MISSIONS = [
		{ id: 'tight', text: 'Set the signal to 8 Hz, then find its minimum sampling rate: exactly 2 samples per cycle.', test: () => f === 8 && fs === 16 && !filter },
		{ id: 'alias', text: 'Create an alias: make a 9 Hz signal look like a 1 Hz one.', test: () => f === 9 && !filter && alias === 1 && tooHigh && !zeroed },
		{ id: 'filter', text: 'While something is aliasing, switch on the anti-aliasing filter.', test: () => filter && tooHigh }
	];
	let achieved = $state<Record<string, boolean>>({});
	/** Judged when a control is let go, so sweeping a slider past the answer does not tick a mission. */
	function settle() {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	}
</script>

<div class="sm">
	<div class="controls">
		<label>
			<span class="small">Signal <b class="mono">{f} Hz</b></span>
			<input type="range" min="1" max="20" step="1" bind:value={f} onchange={settle} aria-label="Signal frequency in hertz" />
		</label>
		<label>
			<span class="small">Sample rate <b class="mono">{fs} samples/s</b></span>
			<input type="range" min="2" max="60" step="1" bind:value={fs} onchange={settle} aria-label="Samples per second" />
			<span class="tiny muted">captures signals up to {nyquist} Hz (half the rate)</span>
		</label>
		<label class="row tog" style="--gap: 0.4rem"><input type="checkbox" bind:checked={filter} onchange={settle} /> <span class="small">Anti-aliasing filter</span></label>
	</div>

	<svg viewBox="0 0 600 200" role="img" aria-label="{f} hertz signal sampled {fs} times per second. {status.text}">
		<line x1={X0} y1="95" x2={X1} y2="95" class="zero" />
		<path d={truePath} class={['true', blocked && 'gone']} />
		<path d={reconPath} class={['recon', tooHigh && !blocked && 'fake']} />
		{#each samples as t, i (i)}
			<line x1={X(t)} y1="95" x2={X(t)} y2={Y(sig(t))} class="stem" />
			<circle cx={X(t)} cy={Y(sig(t))} r="4.5" class="dot" />
		{/each}
		<text x={X0} y="194" class="tick">0 s</text>
		<text x={X1} y="194" class="tick" text-anchor="end">1 s</text>
	</svg>
	<p class="tiny muted legend">
		<span class="lg"><span class="sw t"></span> the real signal</span> <span class="lg"><span class="dotk"></span> samples</span>
		{#if tooHigh && !blocked}<span class="lg"><span class="sw f"></span> the false (alias) wave the samples describe</span>{:else}<span class="lg"><span class="sw r"></span> the wave the samples describe</span>{/if}
	</p>
	<p class={['small', 'status', status.kind]} aria-live="polite">{status.text}</p>
	<p class="small mono calc">Minimum sample rate for {f} Hz = 2 × {f} = {2 * f} samples per second</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.controls {
		display: grid;
		grid-template-columns: 1fr 1.4fr auto;
		gap: 1rem;
		align-items: end;
	}
	.controls label:not(.tog) {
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
	.zero {
		stroke: var(--line-strong);
	}
	.true {
		fill: none;
		stroke: var(--ink);
		stroke-opacity: 0.35;
		stroke-width: 1.5;
	}
	.true.gone {
		stroke-dasharray: 3 5;
	}
	.recon {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.recon.fake {
		stroke: var(--series-2);
		stroke-dasharray: 8 4;
	}
	.stem {
		stroke: var(--ink-2);
		stroke-width: 1;
	}
	.dot {
		fill: var(--ink);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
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
	}
	.sw {
		display: inline-block;
		width: 18px;
		border-top: 3px solid var(--series);
		margin-left: 0.4rem;
	}
	.sw.f {
		border-top: 3px dashed var(--series-2);
	}
	.sw.t {
		border-top: 2px solid var(--ink);
		opacity: 0.4;
	}
	.dotk {
		display: inline-block;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--ink);
		margin-left: 0.4rem;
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
	.status.warn,
	.status.info {
		background: var(--info-soft);
	}
	.calc {
		margin: 0.2rem 0;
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
