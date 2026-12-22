<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { plotPath } from '#lib/waves/wave';

	const w = useWidget();
	let phase = $state(60); // B relative to A, degrees: + = B leads
	let showSum = $state(true);

	const rad = (d: number) => (d * Math.PI) / 180;
	const X0 = 40;
	const X1 = 540;
	const MID = 110;
	const AMP = 42;
	const X = (deg: number) => X0 + ((X1 - X0) * deg) / 720;
	const Y = (v: number) => MID - v * AMP;
	const a = (d: number) => Math.sin(rad(d));
	const b = $derived((d: number) => Math.sin(rad(d + phase)));
	const sumAmp = $derived(2 * Math.abs(Math.cos(rad(phase / 2))));
	const pathA = plotPath(a, 0, 720, X, Y);
	const pathB = $derived(plotPath(b, 0, 720, X, Y));
	const pathS = $derived(plotPath((d) => a(d) + b(d), 0, 720, X, Y));
	const end = (f: (d: number) => number) => Y(f(720));

	const relation = $derived.by(() => {
		const p = Math.round(phase);
		if (p === 0) return 'A and B are <b>in phase</b>: they peak at the same moment.';
		if (Math.abs(p) === 180) return 'A and B are <b>in antiphase</b> (180° out of phase): one peaks exactly when the other dips.';
		const frac = Math.abs(p) / 360;
		const nice = Math.abs(p) === 90 ? ' (a quarter of a cycle)' : Math.abs(p) === 45 ? ' (an eighth of a cycle)' : '';
		return p > 0
			? `B <b>leads</b> A by ${p}°${nice}: B reaches each peak ${(frac * 1000).toFixed(0)} µs earlier.`
			: `B <b>lags</b> A by ${-p}°${nice}: B reaches each peak ${(frac * 1000).toFixed(0)} µs later.`;
	});

	const MISSIONS = [
		{ id: 'inphase', text: 'Make the sum as big as possible.', test: () => Math.round(phase) === 0 },
		{ id: 'cancel', text: 'Make A and B cancel each other out completely.', test: () => Math.abs(Math.round(phase)) === 180 },
		{ id: 'lead90', text: 'Make B lead A by a quarter of a cycle.', test: () => Math.round(phase) === 90 },
		{ id: 'lag45', text: 'Make B lag A by 45°.', test: () => Math.round(phase) === -45 }
	];
	let achieved = $state<Record<string, boolean>>({});
	// a mission counts when the slider rests there for a moment: one sweep from end to end must not tick them all
	$effect(() => {
		void phase;
		const timer = setTimeout(() => {
			for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		}, 500);
		return () => clearTimeout(timer);
	});
	$effect(() => {
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
</script>

<div class="pm">
	<svg viewBox="0 0 600 220" role="img" aria-label="Wave A and wave B, with B shifted by {phase} degrees{showSum ? `; their sum has ${sumAmp.toFixed(2)} times the height of one wave` : ''}.">
		<line x1={X0} y1={MID} x2={X1} y2={MID} class="zero" />
		{#each [0, 180, 360, 540, 720] as d (d)}
			<line x1={X(d)} y1={MID - 4} x2={X(d)} y2={MID + 4} class="zero" />
			<text x={X(d)} y="212" text-anchor="middle" class="tick">{d}°</text>
		{/each}
		{#if showSum}
			<path d={pathS} class="sum" />
			<text x={X1 + 8} y={Math.min(196, Math.max(14, end((d) => a(d) + b(d)))) + 4} class="lbl">A+B</text>
		{/if}
		<path d={pathA} class="wa" />
		<path d={pathB} class="wb" />
		<text x={X1 + 8} y={end(a) - 8} class="lbl">A</text>
		<text x={X1 + 8} y={end(b) + 16} class="lbl">B</text>
		<!-- first peak markers -->
		<line x1={X(90)} y1={Y(1) - 10} x2={X(90)} y2={Y(1) - 2} class="mark-a" />
		<line x1={X((((90 - phase) % 360) + 360) % 360)} y1={Y(1) - 10} x2={X((((90 - phase) % 360) + 360) % 360)} y2={Y(1) - 2} class="mark-b" />
	</svg>
	<p class="tiny muted legend">
		<span class="sw a"></span> A (fixed) <span class="sw b"></span> B (you shift it) {#if showSum}<span class="sw s"></span> A + B added together{/if}
	</p>

	<div class="row controls">
		<label class="ph">
			<span class="small">Shift B by <b class="mono">{phase > 0 ? '+' : ''}{phase}°</b></span>
			<input type="range" min="-180" max="180" step="5" bind:value={phase} aria-label="Phase of B relative to A in degrees" />
			<span class="tiny muted ends"><span>B later (lags)</span><span>B earlier (leads)</span></span>
		</label>
		<label class="row tog" style="--gap: 0.4rem"><input type="checkbox" bind:checked={showSum} /> <span class="small">Show A + B</span></label>
	</div>
	<p class="small rel" aria-live="polite">
		{@html relation}
		{#if showSum}
			{#if Math.abs(Math.round(phase)) === 180}
				Added together they <b>cancel completely</b>: the sum is a flat line.
			{:else}
				Added together they reach <b>{sumAmp.toFixed(2)} ×</b> the height of one wave.
			{/if}
		{/if}
	</p>
	<p class="tiny muted">Times are for a 1 kHz signal, whose cycle lasts 1 ms = 1000 µs.</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0 auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.zero {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.wa {
		fill: none;
		stroke: var(--series);
		stroke-width: 3;
	}
	.wb {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 3;
		stroke-dasharray: 9 5;
	}
	.sum {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2;
		stroke-opacity: 0.75;
	}
	.mark-a {
		stroke: var(--series);
		stroke-width: 3;
	}
	.mark-b {
		stroke: var(--series-2);
		stroke-width: 3;
	}
	.lbl {
		font: 800 13px var(--font-sans);
		fill: var(--ink);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.5rem;
		align-items: center;
		justify-content: center;
		margin: 0.35rem 0 0.5rem;
	}
	.sw {
		display: inline-block;
		width: 20px;
		height: 0;
		border-top: 3px solid;
		margin-left: 0.4rem;
	}
	.sw.a {
		border-color: var(--series);
	}
	.sw.b {
		border-top: 3px dashed var(--series-2);
	}
	.sw.s {
		border-color: var(--ink);
		opacity: 0.75;
	}
	.controls {
		align-items: center;
		gap: 1.25rem;
	}
	.ph {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-width: 220px;
	}
	.ends {
		display: flex;
		justify-content: space-between;
	}
	.rel {
		margin: 0.5rem 0 0;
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
</style>
