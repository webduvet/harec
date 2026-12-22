<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { si } from '#lib/quiz/format';

	const w = useWidget();
	const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
	const VALUES = [...[100, 1000, 10000].flatMap((d) => E12.map((x) => +(x * d).toPrecision(3))), 100000];
	const POT = 10000;
	const TARGET = 5;

	let mode = $state<'fixed' | 'pot'>('fixed');
	let vin = $state(12);
	let r1Idx = $state(VALUES.indexOf(1000));
	let r2Idx = $state(VALUES.indexOf(1000));
	let pos = $state(30); // pot wiper, % from the bottom

	const R1 = $derived(mode === 'fixed' ? VALUES[r1Idx] : (POT * (100 - pos)) / 100);
	const R2 = $derived(mode === 'fixed' ? VALUES[r2Idx] : (POT * pos) / 100);
	const vout = $derived(R1 + R2 > 0 ? (vin * R2) / (R1 + R2) : 0);
	const I = $derived(vin / (R1 + R2));

	const onTarget = $derived(Math.abs(vout - TARGET) <= 0.1);
	$effect(() => {
		if (mode === 'fixed' && vin === 12 && onTarget) w.complete();
	});

	// drawing: battery on the left, divider on the right, output to a meter
	const X = 230;
	const TOP = 30;
	const BOT = 250;
	const TAP = $derived(mode === 'fixed' ? 140 : BOT - 30 - ((BOT - TOP - 60) * pos) / 100);
	const fmt = (v: number, u: string) => si(v, u, 3);
	const loud = $derived(Math.min(1, vout / vin));
</script>

<div class="vd">
	<div class="seg" role="group" aria-label="Divider type">
		<button class={{ on: mode === 'fixed' }} onclick={() => (mode = 'fixed')}>Two resistors</button>
		<button class={{ on: mode === 'pot' }} onclick={() => (mode = 'pot')}>Potentiometer (volume knob)</button>
	</div>

	<div class="stage">
		<svg viewBox="0 0 460 280" role="img" aria-label="Voltage divider: {vin} V in, {vout.toFixed(2)} V out">
			<!-- battery -->
			<line x1="60" y1={TOP} x2="60" y2="125" class="w" />
			<line x1="60" y1="155" x2="60" y2={BOT} class="w" />
			<line x1="44" y1="125" x2="76" y2="125" class="w thick" />
			<line x1="52" y1="133" x2="68" y2="133" class="w fat" />
			<line x1="44" y1="141" x2="76" y2="141" class="w thick" />
			<line x1="52" y1="149" x2="68" y2="149" class="w fat" />
			<text x="30" y="142" class="lbl" text-anchor="end">{vin} V</text>
			<line x1="60" y1={TOP} x2={X} y2={TOP} class="w" />
			<line x1="60" y1={BOT} x2={X} y2={BOT} class="w" />

			{#if mode === 'fixed'}
				<line x1={X} y1={TOP} x2={X} y2="55" class="w" />
				<rect x={X - 9} y="55" width="18" height="60" class="body" />
				<line x1={X} y1="115" x2={X} y2="165" class="w" />
				<rect x={X - 9} y="165" width="18" height="60" class="body" />
				<line x1={X} y1="225" x2={X} y2={BOT} class="w" />
				<text x={X - 18} y="80" class="lbl" text-anchor="end">R1</text>
				<text x={X - 18} y="96" class="val" text-anchor="end">{fmt(R1, 'Ω')}</text>
				<text x={X - 18} y="190" class="lbl" text-anchor="end">R2</text>
				<text x={X - 18} y="206" class="val" text-anchor="end">{fmt(R2, 'Ω')}</text>
				<circle cx={X} cy={TAP} r="4" class="dot" />
			{:else}
				<line x1={X} y1={TOP} x2={X} y2={TOP + 30} class="w" />
				<rect x={X - 10} y={TOP + 30} width="20" height={BOT - TOP - 60} class="body" />
				<line x1={X} y1={BOT - 30} x2={X} y2={BOT} class="w" />
				<polygon points="{X + 12},{TAP} {X + 24},{TAP - 6} {X + 24},{TAP + 6}" class="arrow" />
				<text x={X - 18} y={TOP + 50} class="val" text-anchor="end">{fmt(R1, 'Ω')} above</text>
				<text x={X - 18} y={BOT - 38} class="val" text-anchor="end">{fmt(R2, 'Ω')} below</text>
				<text x={X - 18} y={(TOP + BOT) / 2 + 4} class="lbl" text-anchor="end">10 kΩ pot</text>
			{/if}

			<!-- output -->
			<line x1={mode === 'fixed' ? X : X + 24} y1={TAP} x2="360" y2={TAP} class="w" />
			<line x1="360" y1={TAP} x2="360" y2="118" class="w" />
			<line x1="360" y1="162" x2="360" y2={BOT} class="w" />
			<line x1={X} y1={BOT} x2="360" y2={BOT} class="w" />
			<circle cx="360" cy="140" r="22" class="meter" />
			<text x="360" y="146" class="lbl" text-anchor="middle">V</text>
			<text x="392" y="136" class="big">{vout.toFixed(2)}</text>
			<text x="392" y="154" class="val">volts out</text>

			<!-- speaker, louder with more output -->
			<g transform="translate(395 190)" opacity={mode === 'pot' ? 1 : 0}>
				<path d="M0 10 h10 l14 -12 v44 l-14 -12 h-10 z" class="spk" />
				{#each [0, 1, 2] as k (k)}
					<path d="M{32 + k * 9} {0 - k * 5} q{8 + k * 3} 20 0 {40 + k * 10}" class="wave" opacity={loud > (k + 0.5) / 3.5 ? 0.9 : 0.12} />
				{/each}
			</g>
		</svg>
	</div>

	<div class="controls">
		<label>Input voltage <span class="mono">{vin} V</span><input type="range" min="1" max="24" step="1" bind:value={vin} /></label>
		{#if mode === 'fixed'}
			<label>R1 (top) <span class="mono">{fmt(R1, 'Ω')}</span><input type="range" min="0" max={VALUES.length - 1} bind:value={r1Idx} /></label>
			<label>R2 (bottom) <span class="mono">{fmt(R2, 'Ω')}</span><input type="range" min="0" max={VALUES.length - 1} bind:value={r2Idx} /></label>
		{:else}
			<label>Turn the knob <span class="mono">{pos} %</span><input type="range" min="0" max="100" bind:value={pos} /></label>
		{/if}
	</div>
	<p class="calc mono small">
		V<sub>out</sub> = {vin} V × {fmt(R2, 'Ω')} ÷ ({fmt(R1, 'Ω')} + {fmt(R2, 'Ω')}) = <b>{vout.toFixed(2)} V</b> · current through the divider: {fmt(I, 'A')}
	</p>
	<p class={['small', 'aim', { hit: mode === 'fixed' && vin === 12 && onTarget }]} aria-live="polite">
		{#if mode === 'pot'}
			The challenge is for “Two resistors”: the knob here is for playing with.
		{:else if vin !== 12}
			The challenge uses a 12 V input: set the first slider to 12 V.
		{:else if onTarget}
			✓ On target: {vout.toFixed(2)} V out of 12 V.
		{:else}
			Aim for 5.0 V: {vout.toFixed(2)} V is too {vout > TARGET ? 'high' : 'low'}.
		{/if}
	</p>
	{#if mode === 'fixed'}
		<p class="tiny muted">Challenge tip: you need R2 to get 5/12 of the voltage, so R1 must be about 1.4 × R2.</p>
	{/if}
</div>

<style>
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
	.stage {
		margin: 0.75rem 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	svg {
		width: 100%;
		max-width: 520px;
		display: block;
		margin: 0 auto;
	}
	.w {
		stroke: var(--ink);
		stroke-width: 2;
		fill: none;
	}
	.thick {
		stroke-width: 2.5;
	}
	.fat {
		stroke-width: 5;
	}
	.body {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.arrow {
		fill: var(--accent);
	}
	.dot {
		fill: var(--ink);
	}
	.meter {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.lbl {
		font: 700 13px var(--font-sans);
		fill: var(--ink);
	}
	.val {
		font: 600 11px var(--font-mono);
		fill: var(--ink-2);
	}
	.big {
		font: 800 20px var(--font-mono);
		fill: var(--accent-ink);
	}
	.spk {
		fill: var(--ink-2);
	}
	.wave {
		fill: none;
		stroke: var(--accent);
		stroke-width: 3;
		stroke-linecap: round;
		transition: opacity 0.15s;
	}
	.controls {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
		gap: 1rem;
	}
	.controls label {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.controls .mono {
		color: var(--accent-ink);
		font-weight: 700;
	}
	.calc {
		margin: 0.6rem 0 0.25rem;
	}
	.aim {
		margin: 0.25rem 0;
		font-weight: 600;
	}
	.aim.hit {
		color: var(--ok);
		font-weight: 800;
	}
</style>
