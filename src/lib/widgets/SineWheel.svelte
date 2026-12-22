<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { plotPath } from '#lib/waves/wave';

	const w = useWidget();
	const PEAK = 10;
	const CX = 110;
	const CY = 120;
	const R = 80;
	const X0 = 240;
	const X1 = 580;
	const X = (deg: number) => X0 + ((X1 - X0) * deg) / 360;
	const Y = (v: number) => CY - v * R;
	const rad = (d: number) => (d * Math.PI) / 180;

	let angle = $state(0);
	let playing = $state(false);

	const v = $derived(PEAK * Math.sin(rad(angle)));
	/** signed reading; no sign on zero, so the wheel never shows “−0.0 V” */
	const reading = $derived(Math.abs(v) < 0.05 ? '0.0' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`);
	const px = $derived(CX + R * Math.cos(rad(angle)));
	const py = $derived(CY - R * Math.sin(rad(angle)));
	const trace = $derived(angle > 0.5 ? plotPath((d) => Math.sin(rad(d)), 0, angle, X, Y, Math.max(8, Math.round(angle))) : '');
	const ghost = plotPath((d) => Math.sin(rad(d)), 0, 360, X, Y);
	const arc = $derived.by(() => {
		const a = Math.min(angle, 359.9);
		const r = 22;
		return `M${CX + r} ${CY} A${r} ${r} 0 ${a > 180 ? 1 : 0} 0 ${CX + r * Math.cos(rad(a))} ${CY - r * Math.sin(rad(a))}`;
	});

	$effect(() => {
		if (!playing) return;
		let last = performance.now();
		let raf = requestAnimationFrame(function tick(now) {
			angle = (angle + ((now - last) / 1000) * 90) % 360; // one turn every 4 seconds
			last = now;
			raf = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(raf);
	});

	// the peak tests are as wide as the angles whose reading rounds to 10.0 V, so “+10.0 V” always counts
	const MISSIONS = [
		{ id: 'peak', text: 'Stop the wheel at the positive peak (+10 V).', test: (a: number) => Math.abs(a - 90) <= 5.5 },
		{ id: 'trough', text: 'Stop it at the negative peak (−10 V).', test: (a: number) => Math.abs(a - 270) <= 5.5 },
		{ id: 'zero', text: 'Stop it where the voltage is zero and about to go negative.', test: (a: number) => Math.abs(a - 180) <= 2 },
		{ id: 'half', text: 'Find the first moment the voltage reaches +5 V, half the peak.', test: (a: number) => Math.abs(a - 30) <= 1.5 }
	];
	let achieved = $state<Record<string, boolean>>({});
	/** says why a stop that looks right does not count */
	let note = $state('');
	/** the wheel starts at zero: no comment on that before the student has moved it */
	let moved = $state(false);
	// “stopped” means paused and resting there for half a second: dragging the slider past a point is not stopping
	$effect(() => {
		if (playing) return;
		const a = angle;
		const hinting = moved;
		note = '';
		const timer = setTimeout(() => {
			for (const m of MISSIONS) if (!achieved[m.id] && m.test(a)) achieved[m.id] = true;
			if (!hinting) return;
			if (!achieved.half && Math.abs(a - 150) <= 2) note = 'That is +5 V too, but on the way back down. Find the first time the voltage gets there.';
			else if (!achieved.zero && (a <= 2 || a >= 358)) note = 'That is zero, but the voltage is about to go positive. Look half a cycle later.';
		}, 500);
		return () => clearTimeout(timer);
	});
	$effect(() => {
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const direction = $derived(Math.abs(v) < 0.05 ? 'zero' : v > 0 ? 'fwd' : 'back');
</script>

<div class="wheel">
	<svg viewBox="0 0 600 250" role="img" aria-label="A point turning on a wheel at {Math.round(angle)} degrees; its height traces a sine wave. Voltage now {reading} volts.">
		<!-- wheel -->
		<circle cx={CX} cy={CY} r={R} class="rim" />
		<line x1={CX - R - 10} y1={CY} x2={X1 + 6} y2={CY} class="axis" />
		<path d={arc} class="arc" />
		<!-- below the wheel: inside it the label would sit under the turning arm -->
		<text x={CX} y={Y(-1) + 26} class="small-t" text-anchor="middle">angle {Math.round(angle)}°</text>
		<line x1={CX} y1={CY} x2={px} y2={py} class="arm" />
		<line x1={px} y1={py} x2={px} y2={CY} class="drop" />
		<!-- wave -->
		<line x1={X0} y1={Y(1) - 8} x2={X0} y2={Y(-1) + 8} class="axis" />
		<text x={X0 - 6} y={Y(1) + 4} class="small-t" text-anchor="end">+10 V</text>
		<text x={X0 - 6} y={Y(-1) + 4} class="small-t" text-anchor="end">−10 V</text>
		{#each [0, 90, 180, 270, 360] as d (d)}
			<line x1={X(d)} y1={CY - 4} x2={X(d)} y2={CY + 4} class="axis" />
			<text x={X(d)} y={Y(-1) + 26} class="small-t" text-anchor="middle">{d}°</text>
		{/each}
		<path d={ghost} class="ghost" />
		{#if trace}<path d={trace} class="trace" />{/if}
		<line x1={px} y1={py} x2={X(angle)} y2={py} class="link" />
		<circle cx={px} cy={py} r="7" class="dot" />
		<circle cx={X(angle)} cy={py} r="6" class="dot" />
	</svg>

	<div class="row controls">
		<button class="btn small primary" onclick={() => {
			playing = !playing;
			moved = true;
		}} aria-pressed={playing}>{playing ? '❚❚ Pause' : '▶ Turn the wheel'}</button>
		<label class="ang">
			<span class="small">Angle</span>
			<input
				type="range"
				min="0"
				max="360"
				step="0.5"
				bind:value={angle}
				oninput={() => {
					playing = false;
					moved = true;
				}}
				aria-label="Angle in degrees"
			/>
		</label>
		<div class="read">
			<span class="k">Voltage now</span>
			<span class="v mono">{reading} V</span>
		</div>
	</div>
	<p class="small dir">
		{#if direction === 'zero'}
			Right now there is <b>no voltage</b>, so no current flows at this instant.
		{:else if direction === 'fwd'}
			Positive: current flows <b>one way</b> round the circuit →
		{:else}
			Negative: current flows <b>the other way</b> ←
		{/if}
	</p>

	<p class="small note" aria-live="polite">{note}</p>
	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	{#if achieved.half}
		<p class="small aha">
			Only <b>30°</b>, a third of the way to the peak, and the voltage is already at half. A sine changes fastest as it crosses zero and slows
			down near the peaks, like a swing.
		</p>
	{/if}
</div>

<style>
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0 auto;
	}
	.rim {
		fill: var(--surface-2);
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.arc {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2;
	}
	.arm {
		stroke: var(--ink);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.drop {
		stroke: var(--series);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.link {
		stroke: var(--muted);
		stroke-dasharray: 4 4;
	}
	.ghost {
		fill: none;
		stroke: var(--line-strong);
		stroke-width: 1.5;
		stroke-dasharray: 3 5;
	}
	.trace {
		fill: none;
		stroke: var(--series);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.dot {
		fill: var(--series);
		stroke: var(--surface);
		stroke-width: 2;
	}
	.small-t {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.controls {
		margin-top: 0.5rem;
		align-items: center;
		gap: 1.25rem;
	}
	.ang {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-width: 200px;
	}
	.read {
		display: flex;
		flex-direction: column;
		min-width: 7rem;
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
	.dir {
		margin: 0.4rem 0 0;
	}
	.note {
		margin: 0.4rem 0 0;
		color: var(--bad);
		font-weight: 600;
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
	.aha {
		background: var(--ok-soft);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0;
	}
</style>
