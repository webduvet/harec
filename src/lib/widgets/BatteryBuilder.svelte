<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const CELLS = [
		{ id: 'aa', name: 'AA alkaline', v: 1.5, ah: 2.5, color: '#c9a227' },
		{ id: 'nimh', name: 'AA NiMH', v: 1.2, ah: 2.0, color: '#3d8f5a' },
		{ id: 'li', name: 'Li-ion 18650', v: 3.7, ah: 3.0, color: '#2f6fb0' }
	];
	let cellId = $state('li');
	let S = $state(1);
	let P = $state(1);

	const cell = $derived(CELLS.find((c) => c.id === cellId)!);
	const V = $derived(+(cell.v * S).toFixed(2));
	const Ah = $derived(+(cell.ah * P).toFixed(2));
	const ok = $derived(V >= 11 && V <= 13 && Ah >= 6);

	$effect(() => {
		if (ok) w.complete();
	});

	/** ten in series, so that 1.2 V NiMH cells can reach 12 V too */
	const MAX_S = 10;
	const MAX_P = 8;
	const clamp = (n: number, max: number) => Math.max(1, Math.min(max, n));
	/** what is still wrong with the pack */
	const hints = $derived(
		[
			V < 11 ? 'Voltage too low: put more cells in series.' : '',
			V > 13 ? 'Voltage too high for a 12 V radio: take cells out of series.' : '',
			Ah < 6 ? 'Capacity below 6 Ah: add parallel strings.' : ''
		].filter(Boolean)
	);
</script>

<div class="bb">
	<div class="row">
		{#each CELLS as c (c.id)}
			<button class={['btn small', { primary: c.id === cellId }]} onclick={() => (cellId = c.id)}><span><AbbrText text={c.name} interactive={false} /> · {c.v} V · {c.ah} Ah</span></button>
		{/each}
	</div>
	<p class="tiny muted sizes">AA and 18650 are standard cell sizes: an 18650 is 18 mm across and 65 mm long.</p>

	<div class="builder">
		<div class="ctrl">
			<span class="small"><b>In series</b> (S)</span>
			<div class="stepper">
				<button class="btn small" disabled={S <= 1} onclick={() => (S = clamp(S - 1, MAX_S))} aria-label="Fewer in series">−</button>
				<span class="mono">{S}</span>
				<button class="btn small" disabled={S >= MAX_S} onclick={() => (S = clamp(S + 1, MAX_S))} aria-label="More in series">+</button>
			</div>
			<span class="small"><b>Parallel strings</b> (P)</span>
			<div class="stepper">
				<button class="btn small" disabled={P <= 1} onclick={() => (P = clamp(P - 1, MAX_P))} aria-label="Fewer parallel">−</button>
				<span class="mono">{P}</span>
				<button class="btn small" disabled={P >= MAX_P} onclick={() => (P = clamp(P + 1, MAX_P))} aria-label="More parallel">+</button>
			</div>
		</div>

		<svg viewBox="0 0 {60 + S * 44} {30 + P * 34}" style:width="{(60 + S * 44) * 1.8}px" class="pack" role="img" aria-label="{S} in series by {P} in parallel">
			{#each Array.from({ length: P }, (_, p) => p) as p (p)}
				<line x1="20" x2={40 + S * 44} y1={22 + p * 34} y2={22 + p * 34} class="wire" />
				{#each Array.from({ length: S }, (_, s) => s) as s (s)}
					<rect x={30 + s * 44} y={12 + p * 34} width="36" height="20" rx="4" fill={cell.color} />
					<rect x={66 + s * 44} y={17 + p * 34} width="4" height="10" rx="1" fill={cell.color} />
					<text x={48 + s * 44} y={26 + p * 34} class="ct" text-anchor="middle">{cell.v}</text>
				{/each}
			{/each}
			<line x1="20" x2="20" y1="22" y2={22 + (P - 1) * 34} class="wire" />
			<line x1={40 + S * 44} x2={40 + S * 44} y1="22" y2={22 + (P - 1) * 34} class="wire" />
		</svg>
	</div>

	<div class="result">
		<div><span class="k">Voltage</span><span class="v mono">{V} V</span><span class="tiny muted">{S} × {cell.v} V (series adds)</span></div>
		<div><span class="k">Capacity</span><span class="v mono">{Ah} Ah</span><span class="tiny muted">{P} × {cell.ah} Ah (parallel adds)</span></div>
	</div>
	<p class={['small', 'msg', { okmsg: ok }]} aria-live="polite">
		{#if ok}
			Nice build! A small radio drawing 2 A could run from it for about {(Ah / 2).toFixed(1)} hours.
		{:else}
			{hints.join(' ')}
		{/if}
	</p>
</div>

<style>
	.builder {
		display: flex;
		gap: 1.25rem;
		align-items: center;
		margin: 1rem 0;
		flex-wrap: wrap;
	}
	.ctrl {
		display: grid;
		grid-template-columns: auto auto;
		gap: 0.5rem 0.75rem;
		align-items: center;
	}
	.stepper {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.stepper .mono {
		font-weight: 800;
		font-size: 1.1rem;
		min-width: 1.2rem;
		text-align: center;
	}
	.pack {
		max-width: 100%;
		height: auto;
	}
	.wire {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.ct {
		font: 700 10px var(--font-mono);
		fill: #fff;
	}
	.result {
		display: flex;
		gap: 2rem;
		flex-wrap: wrap;
	}
	.result > div {
		display: flex;
		flex-direction: column;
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
	.msg {
		margin: 0.75rem 0 0;
	}
	.okmsg {
		color: var(--ok);
		font-weight: 600;
	}
	.sizes {
		margin: 0.5rem 0 0;
	}
</style>
