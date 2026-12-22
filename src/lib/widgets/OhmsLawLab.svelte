<script lang="ts">
	import { onMount } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { si } from '#lib/quiz/format';

	/**
	 * Without `power`: a pure V–I–R lab (used in the Ohm's law topic).
	 * With `power`: adds the power readout, the resistor's power rating, heat and smoke (used once power has been taught).
	 */
	let { power = false }: { power?: boolean } = $props();

	const w = useWidget();

	const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
	const RVALUES = [...[1, 10, 100, 1000].flatMap((d) => E12.map((v) => +(v * d).toPrecision(3))), 10000];
	const RATINGS = [0.25, 1, 5, 25];
	const SOLVES = ['V', 'I', 'R'] as const;

	let volts = $state(9);
	let rIdx = $state(RVALUES.indexOf(470));
	let rating = $state(0.25);
	let burnt = $state(false);
	let solve = $state<'V' | 'I' | 'R'>('I');

	const R = $derived(RVALUES[rIdx]);
	const I = $derived(burnt ? 0 : volts / R);
	const P = $derived(burnt ? 0 : volts * I);
	/** 0 = cold … 1 = at its rating */
	const heat = $derived(power && !burnt ? P / rating : 0);

	// ── challenges ───────────────────────────────────────────
	const TARGET_MA = 25;
	let hits = $state<number[]>([]);
	$effect(() => {
		if (power) {
			// compare in milliamps with a little slack, so 4.8 V / 100 Ω (= 47.999… mA in floating point) counts as 48 mA
			if (!burnt && rating === 0.25 && P <= rating * 1.02 && Math.abs(I * 1000 - 50) <= 2 + 1e-6) w.complete();
			return;
		}
		const mA = I * 1000;
		if (Math.abs(mA - TARGET_MA) <= 1 + 1e-6 && !hits.includes(R)) hits = [...hits, R];
		if (hits.length >= 2) w.complete();
	});
	$effect(() => {
		if (power && !burnt && P > rating * 1.02) burnt = true;
	});

	// ── feedback ─────────────────────────────────────────────
	/** set after "Fit a new resistor" had to turn the battery down, so the button never seems to do nothing */
	let refitNote = $state('');
	function fitNew() {
		// with the old settings a new resistor would burn at once
		const tooHot = (volts * volts) / R > rating * 1.02;
		refitNote = tooHot
			? `New resistor fitted. The battery was turned down to 0 V: at ${volts.toFixed(1)} V this one would have burnt out at once. Raise it gently.`
			: '';
		if (tooHot) volts = 0;
		burnt = false;
	}
	const onTarget = $derived(!burnt && Math.abs(I * 1000 - TARGET_MA) <= 1 + 1e-6);
	const status = $derived.by(() => {
		if (burnt) return '';
		if (power) {
			if (Math.abs(I * 1000 - 50) > 2 + 1e-6) return '';
			if (rating !== 0.25) return `That is about 50 mA, but the challenge is for the 0.25 W resistor. Choose that power rating.`;
			return `✓ ${fmt(I, 'A')} and no smoke: ${fmt(P, 'W')} in a ${rating} W resistor.${heat > 0.8 ? ' It is close to its limit, though: in a real build pick a bigger rating.' : ''}`;
		}
		if (!onTarget) return '';
		return hits.length >= 2
			? `✓ ${fmt(I, 'A')}: you found it with two different resistors.`
			: `✓ ${fmt(I, 'A')} with ${fmt(R, 'Ω')}. Now do it again with a different resistor.`;
	});

	// ── geometry ─────────────────────────────────────────────
	const TOP = 120,
		BOT = 270,
		LEFT = 60,
		RIGHT = 500;
	const RX = 225,
		RW = 110,
		RH = 32;
	const BAT = 195; // battery centre on the left wire
	const L = 2 * (RIGHT - LEFT) + 2 * (BOT - TOP);
	function along(s: number): [number, number] {
		s = ((s % L) + L) % L;
		const W = RIGHT - LEFT,
			H = BOT - TOP;
		if (s < W) return [LEFT + s, TOP];
		s -= W;
		if (s < H) return [RIGHT, TOP + s];
		s -= H;
		if (s < W) return [RIGHT - s, BOT];
		s -= W;
		return [LEFT, BOT - s];
	}
	const hidden = ([x, y]: [number, number]) =>
		(x === LEFT && y > BAT - 36 && y < BAT + 36) || (y === TOP && x > RX - 4 && x < RX + RW + 4) || (x === RIGHT && y > 173 && y < 217);

	// ── electrons ────────────────────────────────────────────
	let offset = $state(0);
	const N = 32;
	const speed = $derived(I <= 0 ? 0 : Math.min(200, 38 * Math.log10(1 + I * 1000)));
	onMount(() => {
		let last = performance.now();
		let raf = 0;
		const tick = (t: number) => {
			const dt = Math.min(0.05, (t - last) / 1000);
			last = t;
			// electrons drift from − to +: anticlockwise in this drawing
			offset = (offset - speed * dt + L) % L;
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});
	const electrons = $derived(
		Array.from({ length: N }, (_, i) => along(offset + (i * L) / N)).filter((p) => !hidden(p))
	);

	// ── resistor look ────────────────────────────────────────
	const BAND = ['#1b1b1b', '#7a4a21', '#d22f27', '#f07f1d', '#f4d01d', '#2f9e44', '#2563c9', '#7b3fb6', '#8a8a8a', '#f4f4f4'];
	const bands = $derived.by(() => {
		const exp = Math.floor(Math.log10(R)) - 1;
		const two = Math.round(R / Math.pow(10, exp));
		// colour code: two digits, then the multiplier (gold = ×0.1)
		return [BAND[Math.floor(two / 10)], BAND[two % 10], exp === -1 ? '#d4af37' : BAND[exp]];
	});
	const bodyFill = $derived(
		burnt
			? '#2b211b'
			: heat < 0.5
				? '#e9d3a8'
				: `color-mix(in srgb, #ff5a1f ${Math.round(Math.min(1, (heat - 0.5) / 0.5) * 85)}%, #e9d3a8)`
	);

	const fmt = (v: number, u: string) => si(v, u, 3);
	const formula = $derived.by(() => {
		if (burnt) return 'The resistor has failed open circuit, so no current flows and there is nothing to calculate.';
		if (solve === 'I') return `I = V / R = ${volts.toFixed(1)} V / ${fmt(R, 'Ω')} = ${fmt(I, 'A')}`;
		if (solve === 'V') return `V = I × R = ${fmt(I, 'A')} × ${fmt(R, 'Ω')} = ${volts.toFixed(1)} V`;
		if (volts === 0) return 'R = V / I needs some voltage and current: with 0 V and 0 A it cannot be worked out. Turn the battery up.';
		return `R = V / I = ${volts.toFixed(1)} V / ${fmt(I, 'A')} = ${fmt(R, 'Ω')}`;
	});
	const SMOKE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
</script>

<div class="lab">
	<svg viewBox="0 0 560 292" role="img" aria-label="Circuit: {volts.toFixed(1)} volt battery and a {fmt(R, 'ohm')} resistor. Current {fmt(I, 'A')}.{burnt ? ' The resistor has burnt out.' : ''}">
		<defs>
			<filter id="smoke-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter>
			<radialGradient id="glow-grad">
				<stop offset="0%" stop-color="#ff7a1a" stop-opacity="0.75" />
				<stop offset="100%" stop-color="#ff7a1a" stop-opacity="0" />
			</radialGradient>
		</defs>

		<!-- wires -->
		<path d="M{LEFT} {TOP} H{RIGHT} V{BOT} H{LEFT} Z" class="wire" />
		{#each electrons as p, i (i)}
			<circle cx={p[0]} cy={p[1]} r="3.2" class={['electron', speed === 0 && 'still']} />
		{/each}

		<!-- battery -->
		<rect x={LEFT - 22} y={BAT - 34} width="44" height="68" class="gap" />
		<line x1={LEFT - 22} x2={LEFT + 22} y1={BAT - 20} y2={BAT - 20} class="plate long" />
		<line x1={LEFT - 11} x2={LEFT + 11} y1={BAT - 7} y2={BAT - 7} class="plate" />
		<line x1={LEFT - 22} x2={LEFT + 22} y1={BAT + 6} y2={BAT + 6} class="plate long" />
		<line x1={LEFT - 11} x2={LEFT + 11} y1={BAT + 19} y2={BAT + 19} class="plate" />
		<line x1={LEFT} x2={LEFT} y1={BAT - 34} y2={BAT - 20} class="wire" />
		<line x1={LEFT} x2={LEFT} y1={BAT + 19} y2={BAT + 34} class="wire" />
		<text x={LEFT + 30} y={BAT - 14} class="lbl">+</text>
		<text x={LEFT + 30} y={BAT + 26} class="lbl">−</text>
		<text x={LEFT + 44} y={BAT + 6} class="val">{volts.toFixed(1)} V</text>

		<!-- resistor -->
		{#if heat > 0.6}
			<ellipse cx={RX + RW / 2} cy={TOP} rx={RW * 0.85} ry={RH * 1.4} fill="url(#glow-grad)" opacity={Math.min(1, heat - 0.4)} />
		{/if}
		<g class={['resistor', burnt && 'burnt', heat > 0.85 && 'shake']}>
			<rect x={RX} y={TOP - RH / 2} width={RW} height={RH} rx="10" fill={bodyFill} class="body" />
			{#each bands as c, i (i)}
				<rect x={RX + 20 + i * 16} y={TOP - RH / 2} width="8" height={RH} fill={c} opacity={burnt ? 0.25 : 1} />
			{/each}
			<rect x={RX + RW - 26} y={TOP - RH / 2} width="8" height={RH} fill="#d4af37" opacity={burnt ? 0.25 : 1} />
			{#if burnt}
				<path d="M{RX + 38} {TOP - RH / 2} l6 9 l-5 7 l7 8 l-3 8" class="crack" />
				<path d="M{RX + 72} {TOP - RH / 2} l-4 10 l6 6 l-4 16" class="crack" />
			{/if}
		</g>
		<text x={RX + RW / 2} y={TOP + 38} class="val" text-anchor="middle">R = {fmt(R, 'Ω')}</text>
		{#if power}
			<text x={RX + RW / 2} y={TOP + 54} class="sub" text-anchor="middle">rated {rating} W</text>
		{/if}

		<!-- heat shimmer, then smoke, rising from the resistor body -->
		{#if power && !burnt && heat > 0.6}
			{#each [0, 1, 2] as k (k)}
				<path d="M{RX + 30 + k * 25} {TOP - RH / 2 - 6} q6 -8 0 -16 q-6 -8 0 -16" class="shimmer" style:animation-delay="{k * 0.25}s" />
			{/each}
		{/if}
		{#if burnt}
			<g filter="url(#smoke-blur)">
				{#each SMOKE as k (k)}
					<circle
						cx={RX + 24 + ((k * 37) % 62)}
						cy={TOP - RH / 2 + 4}
						r="10"
						class="puff"
						style:animation-delay="{k * 0.2}s"
						style:--drift="{(k % 2 ? 1 : -1) * (6 + (k % 4) * 5)}px"
					/>
				{/each}
			</g>
			<circle cx={RX + RW / 2} cy={TOP} r="40" class="flash" />
		{/if}

		<!-- ammeter -->
		<circle cx={RIGHT} cy="195" r="22" class="meter" />
		<text x={RIGHT} y="201" class="lbl" text-anchor="middle">A</text>
		<text x={RIGHT - 32} y="201" class="val" text-anchor="end">{fmt(I, 'A')}</text>
	</svg>
	<p class="tiny muted caption">Blue dots are electrons, drifting from − to +. Conventional current is drawn from + to −.</p>

	{#if burnt}
		<div class="burnt-msg" role="status">
			<span>
				<b>Pfft! The smoke came out of the resistor.</b> It had to get rid of more than its {rating} W rating as heat, overheated and failed
				“open circuit”: now no current can flow at all.
			</span>
			<button class="btn small" onclick={fitNew}>Fit a new resistor</button>
		</div>
	{:else if power && heat > 0.8}
		<p class="hot-warn" role="status">🔥 Getting hot: {fmt(P, 'W')} in a {rating} W resistor.</p>
	{/if}

	<div class={['controls', power && 'with-rating']}>
		<label>
			Battery voltage <span class="mono">{volts.toFixed(1)} V</span>
			<input type="range" min="0" max="24" step="0.1" bind:value={volts} oninput={() => (refitNote = '')} />
		</label>
		<label>
			Resistance <span class="mono">{fmt(R, 'Ω')}</span>
			<input type="range" min="0" max={RVALUES.length - 1} step="1" bind:value={rIdx} oninput={() => (refitNote = '')} />
		</label>
		{#if power}
			<label>
				Power rating
				<select bind:value={rating}>
					{#each RATINGS as r (r)}<option value={r}>{r} W{r === 25 ? ' (power resistor)' : ''}</option>{/each}
				</select>
			</label>
		{/if}
	</div>

	<div class="readout">
		<div><span class="k">Current</span><span class="v mono">{fmt(I, 'A')}</span></div>
		{#if power}
			<div><span class="k">Heat in the resistor</span><span class={['v', 'mono', heat > 0.8 && 'hot']}>{fmt(P, 'W')}</span></div>
		{/if}
		<div class="tri">
			<span class="k">Solve for</span>
			<span class="seg">
				{#each SOLVES as q (q)}
					<button class={{ on: solve === q }} aria-pressed={solve === q} onclick={() => (solve = q)}>{q}</button>
				{/each}
			</span>
		</div>
		{#if !power}
			<div class="hits">
				<span class="k"><span class="unit">{TARGET_MA} mA</span> found with</span>
				<span>
					{#each hits as h (h)}<span class="chip ok">{fmt(h, 'Ω')} ✓</span>{:else}<span class="tiny muted">nothing yet</span>{/each}
				</span>
			</div>
		{/if}
	</div>
	<p class="formula mono">{formula}{#if power && !burnt}&nbsp;·&nbsp;P = V × I = {fmt(P, 'W')}{/if}</p>
	<p class="small status" aria-live="polite">{status || refitNote}</p>
</div>

<style>
	svg {
		width: 100%;
		height: auto;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.caption {
		margin: 0.35rem 0 0;
		text-align: center;
	}
	.wire {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 3;
	}
	.gap {
		fill: var(--surface-2);
	}
	.plate {
		stroke: var(--ink);
		stroke-width: 5;
	}
	.plate.long {
		stroke-width: 3;
	}
	.electron {
		fill: var(--series);
	}
	.electron.still {
		opacity: 0.4;
	}
	.body {
		stroke: #6b5536;
		stroke-width: 2;
		transition: fill 0.3s;
	}
	.burnt .body {
		stroke: #000;
	}
	.crack {
		fill: none;
		stroke: #ff7a1a;
		stroke-width: 1.5;
		opacity: 0.8;
	}
	.shake {
		animation: shake 0.18s linear infinite;
		transform-box: fill-box;
		transform-origin: center;
	}
	@keyframes shake {
		0%,
		100% {
			transform: translate(0, 0);
		}
		50% {
			transform: translate(0.6px, -0.6px);
		}
	}
	.shimmer {
		fill: none;
		stroke: #ff7a1a;
		stroke-width: 2;
		stroke-linecap: round;
		opacity: 0;
		animation: shimmer 1.1s ease-out infinite;
	}
	@keyframes shimmer {
		0% {
			opacity: 0;
			transform: translateY(4px);
		}
		40% {
			opacity: 0.7;
		}
		100% {
			opacity: 0;
			transform: translateY(-10px);
		}
	}
	.puff {
		fill: #5a5a5a;
		opacity: 0;
		transform-box: fill-box;
		transform-origin: center;
		animation: puff 1.8s ease-out infinite;
	}
	@keyframes puff {
		0% {
			opacity: 0.95;
			transform: translate(0, 0) scale(0.7);
		}
		60% {
			opacity: 0.5;
		}
		100% {
			opacity: 0;
			transform: translate(var(--drift), -100px) scale(2.8);
		}
	}
	.flash {
		fill: #ffb547;
		opacity: 0;
		animation: flash 0.6s ease-out 1;
	}
	@keyframes flash {
		0% {
			opacity: 0.9;
		}
		100% {
			opacity: 0;
		}
	}
	.meter {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.lbl {
		font: 700 16px var(--font-sans);
		fill: var(--ink);
	}
	.val {
		font: 700 14px var(--font-mono);
		fill: var(--ink);
	}
	.sub {
		font: 11px var(--font-sans);
		fill: var(--muted);
	}
	.burnt-msg {
		margin-top: 0.75rem;
		padding: 0.6rem 0.8rem;
		border-radius: var(--radius-sm);
		background: var(--bad-soft);
		display: flex;
		gap: 0.75rem;
		align-items: center;
		justify-content: space-between;
	}
	.hot-warn {
		margin: 0.75rem 0 0;
		color: var(--bad);
		font-weight: 600;
	}
	.controls {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		margin-top: 1rem;
		align-items: end;
	}
	.controls.with-rating {
		grid-template-columns: 1fr 1fr auto;
	}
	.controls label {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.controls label .mono {
		font-weight: 700;
		color: var(--accent-ink);
	}
	.readout {
		display: flex;
		gap: 1.5rem;
		flex-wrap: wrap;
		margin-top: 0.9rem;
		align-items: center;
	}
	.readout > div {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	/* capitals would turn mA (milliamps) into MA (megaamps) */
	.k .unit {
		text-transform: none;
	}
	.status {
		margin: 0.5rem 0 0;
		font-weight: 600;
	}
	.status:empty {
		margin: 0;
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
	.v.hot {
		color: var(--bad);
	}
	.hits .chip {
		margin-right: 0.3rem;
	}
	.seg {
		display: inline-flex;
		gap: 2px;
		background: var(--surface-2);
		padding: 2px;
		border-radius: 8px;
	}
	.seg button {
		border: 0;
		background: none;
		font: 700 0.95rem var(--font-mono);
		padding: 0.2rem 0.7rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.formula {
		margin: 0.6rem 0 0;
		font-size: 0.88rem;
		color: var(--ink-2);
	}
	@media (max-width: 640px) {
		.controls,
		.controls.with-rating {
			grid-template-columns: 1fr;
		}
		.burnt-msg {
			flex-direction: column;
			align-items: flex-start;
		}
	}
</style>
