<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { useNarrow } from './narrow.svelte';
	import Chain from './Chain.svelte';

	const w = useWidget();

	const CRYSTALS = [10000, 12000, 12125, 16000, 24250, 36375, 48500]; // kHz
	const FACTORS = [1, 2, 3, 4];
	let xtal = $state(10000);
	let s1 = $state(1);
	let s2 = $state(1);
	let inspect = $state<'s1' | 's2'>('s1');

	const mid = $derived(xtal * s1);
	const out = $derived(mid * s2);
	const mhz = (k: number) => (k / 1000).toFixed(3);
	const ORD = ['', '1st', '2nd', '3rd', '4th', '5th'];

	const MISSIONS = [
		{ id: 'm36', text: 'Make 36.000 MHz.', target: 36000, test: () => out === 36000 },
		{ id: 'single', text: 'Make 145.500 MHz (in the 2 m band) using just one multiplier stage.', target: 145500, test: () => out === 145500 && (s1 === 1) !== (s2 === 1) },
		{ id: 'both', text: 'Make 145.500 MHz again, this time with both stages multiplying.', target: 145500, test: () => out === 145500 && s1 !== 1 && s2 !== 1 }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
	const current = $derived(MISSIONS.find((m) => !achieved[m.id]) ?? null);
	const onTarget = $derived(current ? out === current.target : true);

	const feedback = $derived.by(() => {
		const sumWrong = xtal * (s1 + s2);
		if (!current) return `All three targets hit. Output ${mhz(out)} MHz.`;
		if (out === current.target) {
			if (current.id === 'single') return 'Right frequency, but use exactly one multiplier stage and bypass the other (×1).';
			if (current.id === 'both') return 'Right frequency, but both stages must multiply (neither on ×1).';
		}
		if (s1 > 1 && s2 > 1 && sumWrong === current.target)
			return `Careful: adding the factors (${s1} + ${s2}) would give ${mhz(sumWrong)} MHz, but stages multiply: × ${s1} × ${s2} = × ${s1 * s2}.`;
		return `Output ${mhz(out)} MHz, target ${mhz(current.target)} MHz. ${out > current.target ? 'Too high.' : 'Too low.'} Work backwards: target ÷ total factor = the crystal you need.`;
	});

	// ── stage spectrum ──
	const inF = $derived(inspect === 's1' ? xtal : mid); // kHz into the inspected stage
	const n = $derived(inspect === 's1' ? s1 : s2);
	const nar = useNarrow();
	/** a narrower viewBox on phones keeps the text readable */
	const VW = $derived(nar.on ? 330 : 480);
	const L = 50;
	const R = $derived(VW - 14);
	const T = $derived(nar.on ? 46 : 34);
	const B = 150;
	const span = $derived((inF * 5.5) / 1000); // MHz
	const X = $derived((mhzV: number) => L + (mhzV / span) * (R - L));
	const Y = $derived((db: number) => T + (Math.min(0, Math.max(-40, db)) / -40) * (B - T));
	const COMB = [0, -6, -9, -12, -14]; // the overdriven stage's harmonics, dB
	const ticks = $derived.by(() => {
		const step = [1, 2, 5, 10, 20, 25, 50, 100, 200].find((s) => span / s <= 7) ?? 200;
		return Array.from({ length: Math.floor(span / step) + 1 }, (_, i) => i * step);
	});
</script>

{#snippet node(id: string)}
	{#if id === 'osc'}
		<div class="blk anchor"><span>Oscillator</span><span class="tiny mono">{mhz(xtal)} MHz</span></div>
	{:else if id === 'pa'}
		<div class="blk anchor"><span>Power amplifier</span><span class="tiny mono">{mhz(out)} MHz</span></div>
	{:else}
		{const f = $derived(id === 's1' ? s1 : s2)}
		<button class={['blk', inspect === id && 'on']} aria-pressed={inspect === id} onclick={() => (inspect = id as 's1' | 's2')}>
			<span>{id === 's1' ? 'Stage 1' : 'Stage 2'} <b class="mono">×{f}</b></span>
			<span class="tiny">{f === 1 ? 'bypassed' : 'multiplier'}</span>
			<span class="tiny mono">out {mhz(id === 's1' ? mid : out)} MHz</span>
		</button>
	{/if}
{/snippet}

<div class="mx">
	<div class="drawer">
		<span class="small">Crystal for the oscillator</span>
		<div class="tiles" role="group" aria-label="Crystal frequency">
			{#each CRYSTALS as c (c)}
				<button class={['btn', 'small', 'mono', xtal === c && 'primary']} aria-pressed={xtal === c} onclick={() => (xtal = c)}>{mhz(c)}</button>
			{/each}
			<span class="tiny muted">MHz</span>
		</div>
	</div>
	<div class="stages">
		{#each [{ id: 's1', name: 'Stage 1' }, { id: 's2', name: 'Stage 2' }] as st (st.id)}
			<div class="seg" role="group" aria-label="{st.name} factor">
				<span class="small">{st.name}</span>
				{#each FACTORS as k (k)}
					{const on = $derived((st.id === 's1' ? s1 : s2) === k)}
					<button
						class={['btn', 'small', on && 'primary']}
						aria-pressed={on}
						onclick={() => {
							if (st.id === 's1') s1 = k;
							else s2 = k;
							inspect = st.id as 's1' | 's2';
						}}>×{k}</button
					>
				{/each}
			</div>
		{/each}
	</div>

	<Chain main={['osc', 's1', 's2', 'pa']} {node} label="FM transmitter's frequency chain: oscillator at {mhz(xtal)} megahertz, stage 1 times {s1}, stage 2 times {s2}, power amplifier at {mhz(out)} megahertz." />

	<div class="readout">
		<span class="mono calc">{mhz(xtal)} MHz × {s1} × {s2} = <b>{mhz(out)} MHz</b></span>
		{#if current}
			<span class={['chip', onTarget ? 'ok' : 'bad']}>Target {mhz(current.target)} MHz {onTarget ? '✓' : '✗'}</span>
		{/if}
	</div>
	<p class="small said" aria-live="polite">{feedback}</p>

	<div class="panel">
		<p class="small ptitle"><b>Inside {inspect === 's1' ? 'stage 1' : 'stage 2'}</b> (click a stage to look inside)</p>
		<svg
			viewBox="0 0 {VW} 200"
			class={[nar.on && 'nar']}
			role="img"
			aria-label={n === 1
				? `Stage bypassed: ${mhz(inF)} megahertz passes straight through.`
				: `The overdriven stage makes harmonics of ${mhz(inF)} megahertz; its tuned circuit keeps the ${ORD[n]} harmonic at ${mhz(inF * n)} megahertz.`}
		>
			{#each [0, -20, -40] as db (db)}
				<line x1={L} y1={Y(db)} x2={R} y2={Y(db)} class="grid" />
				<text x={L - 6} y={Y(db) + 4} class="tick" text-anchor="end">{db}</text>
			{/each}
			<text x="13" y={(T + B) / 2} class="axl" text-anchor="middle" transform="rotate(-90 13 {(T + B) / 2})">level (dB)</text>
			{#each ticks as t (t)}
				<text x={X(t)} y={B + 16} class="tick" text-anchor="middle">{t}</text>
			{/each}
			<text x={(L + R) / 2} y={B + 34} class="axl" text-anchor="middle">frequency (MHz)</text>
			{#if n === 1}
				<line x1={X(inF / 1000)} y1={Y(-40)} x2={X(inF / 1000)} y2={Y(0)} class="kept" />
				<text x={X(inF / 1000) + 8} y={Y(-4)} class="lab">bypassed: {mhz(inF)} MHz</text>
				<text x={X(inF / 1000) + 8} y={Y(-4) + 16} class="lab mut">passes straight through</text>
			{:else}
				<rect x={X((inF * n) / 1000) - 16} y={T - 6} width="32" height={B - T + 6} class="pass" />
				{#each COMB as db, i (i)}
					{const h = $derived(i + 1)}
					{const x = $derived(X((inF * h) / 1000))}
					<line x1={x} y1={Y(-40)} x2={x} y2={Y(db)} class={h === n ? 'kept' : 'raw'} />
					{#if h !== n}
						<text {x} y={Y(db) - 6} class="lab mut" text-anchor="middle">{ORD[h]}</text>
					{/if}
				{/each}
				<text x={Math.min(R, X((inF * n) / 1000) + 20)} y={T - (nar.on ? 26 : 18)} class="lab" text-anchor={n >= 4 ? 'end' : 'middle'}
					>{ORD[n]} harmonic: {mhz(inF * n)} MHz (kept)</text
				>
			{/if}
		</svg>
		{#if n > 1}
			<p class="tiny muted legend">
				Overdriven on purpose, the stage makes a whole row of harmonics (dashed grey). Its tuned circuit (shaded) keeps only the {ORD[n]} (solid blue).
			</p>
		{/if}
	</div>

	<ol class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={[achieved[m.id] && 'done', current?.id === m.id && 'now']}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ol>
</div>

<style>
	.drawer {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.tiles {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		align-items: center;
	}
	.stages {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.4rem;
		margin: 0.6rem 0 0.3rem;
	}
	.seg {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.seg > .small {
		margin-right: 0.2rem;
	}
	.blk {
		width: 100%;
		min-height: 3.4rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
		gap: 0.05rem;
		padding: 0.3rem 0.25rem;
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--ink);
		font: 600 0.8rem/1.25 var(--font-sans);
	}
	button.blk {
		cursor: pointer;
	}
	button.blk:hover {
		border-color: var(--accent);
	}
	.blk.on {
		border: 2px solid var(--accent);
		background: var(--accent-soft);
	}
	.blk.anchor {
		background: var(--surface-2);
	}
	.readout {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
		margin-top: 0.4rem;
	}
	.calc {
		font-size: 1rem;
	}
	.said {
		background: var(--surface-2);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0;
	}
	.panel {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
	}
	.ptitle {
		margin: 0;
	}
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0.2rem auto 0;
	}
	.grid {
		stroke: var(--line);
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.axl {
		font: 600 12px var(--font-sans);
		fill: var(--muted);
	}
	.raw {
		stroke: var(--muted);
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}
	.kept {
		stroke: var(--series);
		stroke-width: 3.5;
	}
	.pass {
		fill: var(--series-soft);
		stroke: var(--series);
		stroke-opacity: 0.5;
	}
	.lab {
		font: 700 12.5px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.lab.mut {
		fill: var(--muted);
		font-weight: 600;
	}
	.legend {
		margin: 0.2rem 0 0;
		text-align: center;
	}
	.missions {
		padding-left: 0;
		list-style: none;
		margin: 0.75rem 0 0.25rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.now {
		font-weight: 600;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	.nar .tick,
	.nar .axl {
		font-size: 12px;
	}
	.nar .lab {
		font-size: 13px;
	}
</style>
