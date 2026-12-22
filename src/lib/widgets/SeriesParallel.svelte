<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { R as res, drawNetwork, req, type Net } from '#lib/circuits/network';
	import { si } from '#lib/quiz/format';

	const w = useWidget();
	const V = 12;
	const VALUES = [10, 15, 22, 33, 47, 68, 100, 150, 220, 330, 470, 680, 1000];
	const TARGETS = [25, 300];

	let mode = $state<'s' | 'p'>('s');
	let n = $state(2);
	let vIdx = $state(VALUES.indexOf(100));

	const R = $derived(VALUES[vIdx]);
	const single = $derived((V * V) / R);
	const net: Net = $derived.by(() => {
		const parts = Array.from({ length: n }, (_, i) => {
			const leaf = res(`R${i + 1}`, R);
			const each = mode === 's' ? (V * V) / (n * n * R) : (V * V) / R;
			return { ...leaf, glow: each / single };
		});
		return parts.length === 1 ? parts[0] : { kind: mode, parts };
	});
	const Req = $derived(req(net));
	const I = $derived(V / Req);
	const each = $derived(mode === 's' ? { i: I, v: V / n } : { i: V / R, v: V });
	const svg = $derived(drawNetwork(net, { battery: V, label: `${n} resistors of ${R} ohms in ${mode === 's' ? 'series' : 'parallel'}` }));

	let hit = $state<number[]>([]);
	$effect(() => {
		if (R !== 100) return;
		for (const t of TARGETS) if (Math.abs(Req - t) < 0.01 && !hit.includes(t)) hit = [...hit, t];
		if (TARGETS.every((t) => hit.includes(t))) w.complete();
	});
	const fmt = (v: number, u: string) => si(v, u, 3);
	/** a target total reached with the wrong part: say why it does not tick */
	const wrongPart = $derived(R !== 100 && TARGETS.some((t) => Math.abs(Req - t) < 0.01));
</script>

<div class="sp">
	<div class="controls">
		<div class="seg" role="group" aria-label="Connection">
			<button class={{ on: mode === 's' }} onclick={() => (mode = 's')}>Series</button>
			<button class={{ on: mode === 'p' }} onclick={() => (mode = 'p')}>Parallel</button>
		</div>
		<div class="stepper">
			<span class="small"><b>Resistors</b></span>
			<button class="btn small" onclick={() => (n = Math.max(1, n - 1))} aria-label="Remove a resistor">−</button>
			<span class="mono num">{n}</span>
			<button class="btn small" onclick={() => (n = Math.min(6, n + 1))} aria-label="Add a resistor">+</button>
		</div>
		<label class="val">
			Each resistor <span class="mono">{fmt(R, 'Ω')}</span>
			<input type="range" min="0" max={VALUES.length - 1} bind:value={vIdx} />
		</label>
	</div>

	<div class="drawing">{@html svg}</div>

	<div class="readout">
		<div><span class="k">Total resistance</span><span class="v mono">{fmt(Req, 'Ω')}</span></div>
		<div><span class="k">Battery current</span><span class="v mono">{fmt(I, 'A')}</span></div>
		<div><span class="k">Each resistor</span><span class="mono small">{fmt(each.v, 'V')} · {fmt(each.i, 'A')} · {fmt(each.v * each.i, 'W')}</span></div>
	</div>
	<p class="small note">
		{#if n === 1}
			One resistor on its own. Now add more and watch the total.
		{:else if mode === 's'}
			In series the current has to push through all {n} in turn: the total is <b>{n} × bigger</b>, the current is {n} × smaller, and each resistor
			gets only 1/{n} of the voltage. The orange glow (heat) fades fast: each one makes 1/{n * n} of the heat it would make alone.
		{:else}
			In parallel every resistor gets the full {V} V and its own current. More paths means <b>{n} × less</b> total resistance, so the battery
			has to deliver {n} × the current. Each one glows as brightly as it would alone.
		{/if}
	</p>
	<p class="small nudge" aria-live="polite">
		{wrongPart ? `That is ${fmt(Req, 'Ω')}, but the challenge wants it built from 100 Ω resistors. Move the slider back to 100 Ω.` : ''}
	</p>
	<p class="tiny muted">
		Targets with 100 Ω resistors:
		{#each TARGETS as t (t)}<span class={['chip', hit.includes(t) && 'ok']}>{hit.includes(t) ? '✓' : '○'} {t} Ω</span>{/each}
	</p>
</div>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.5rem;
		align-items: center;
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
		padding: 0.35rem 0.9rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.stepper {
		display: flex;
		align-items: center;
		gap: 0.45rem;
	}
	.num {
		font-weight: 800;
		font-size: 1.1rem;
		min-width: 1rem;
		text-align: center;
	}
	.val {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		flex: 1;
		min-width: 180px;
	}
	.val .mono {
		color: var(--accent-ink);
		font-weight: 700;
	}
	.drawing {
		margin: 0.9rem 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
		display: flex;
		justify-content: center;
		min-height: 140px;
		align-items: center;
	}
	.readout {
		display: flex;
		gap: 1.75rem;
		flex-wrap: wrap;
	}
	.readout > div {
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
	.note {
		margin: 0.6rem 0 0.25rem;
	}
	.nudge {
		margin: 0;
		color: var(--bad);
		font-weight: 600;
	}
	.nudge:not(:empty) {
		margin-bottom: 0.35rem;
	}
	.chip {
		margin-left: 0.3rem;
	}
</style>
