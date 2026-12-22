<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { signed } from '#lib/content/data/decibels';

	const w = useWidget();
	const R = 50;
	const VREF = 10;
	// voltage steps as multiples of the 10 V reference; their power ratios are k² = 1/16 … 10
	const K = [0.25, 1 / Math.sqrt(10), 0.5, 1 / Math.sqrt(2), 1, Math.sqrt(2), 2, Math.sqrt(10)];
	const START = 4;

	let idx = $state(START);
	let answers = $state<Record<string, string>>({});
	let reply = $state('');

	const k = $derived(K[idx]);
	const v = $derived(VREF * k);
	const p = $derived((v * v) / R);
	const pRef = (VREF * VREF) / R;
	const pRatio = $derived(k * k);
	const powerDb = $derived(10 * Math.log10(pRatio));
	const halfDb = $derived(10 * Math.log10(k)); // the voltage ratio looked up as if it were a power ratio

	const fmt = (x: number, d = 3) => String(Number(x.toPrecision(d)));
	const vText = (x: number) => `${fmt(x, 3)} V`;
	const pText = (x: number) => `${fmt(x, 3)} W`;
	const rText = (r: number) => {
		const t = Number(r.toPrecision(10)); // (1/√2)² is 0.4999999999999999
		return t === 0.5 ? '×½' : t === 0.25 ? '×¼' : t === 0.0625 ? '×1/16' : `×${fmt(t, 3)}`;
	};
	const dbStr = (d: number) => `${signed(Math.round(d * 10) / 10)} dB`;

	const PREDICT = [
		{ at: 6, q: 'You doubled the voltage. By how many dB did the power go up?', options: ['+3 dB', '+6 dB', '+12 dB'], right: '+6 dB' },
		{ at: 2, q: 'You halved the voltage. By how many dB did the power change?', options: ['−3 dB', '−6 dB', '−12 dB'], right: '−6 dB' }
	];
	const MISSIONS = [
		{ id: 'double', text: 'Double the voltage to 20 V, and predict the change in dB.' },
		{ id: 'halve', text: 'Halve the voltage to 5 V, and predict the change in dB.' },
		{ id: 'half', text: 'Find the voltage that gives half the power (−3 dB).' },
		{ id: 'ten', text: 'Find the voltage that gives ten times the power (+10 dB).' }
	];
	let achieved = $state<Record<string, boolean>>({});
	const current = $derived(MISSIONS.findIndex((m) => !achieved[m.id]));
	const asking = $derived(current >= 0 && current < 2 && idx === PREDICT[current].at ? PREDICT[current] : null);

	$effect(() => {
		if (current === 2 && idx === 3) {
			achieved.half = true;
			reply = 'Half the power at 7.07 V: that is 0.707 × 10 V, the same 0.707 as from peak to rms! 0.707 × 0.707 = 0.5.';
		} else if (current === 3 && idx === 7) {
			achieved.ten = true;
			reply = 'Ten times the power, yet the voltage only went up ×3.16 (because 3.16 × 3.16 = 10). +10 dB either way.';
		}
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	function answer(opt: string) {
		// keep a copy: ticking the mission moves `current` on, which clears `asking`
		const ask = asking;
		if (!ask) return;
		answers[ask.q] = opt;
		if (opt === ask.right) {
			achieved[MISSIONS[current].id] = true;
			reply =
				ask.at === 6
					? 'Yes: twice the voltage pushes twice the current, so four times the power (2 × 2). ×4 is +6 dB. Voltage ×2 → 3 dB, doubled: 6 dB.'
					: 'Yes: half the voltage gives a quarter of the power (½ × ½). ×¼ is −6 dB. Voltage ×½ → −3 dB, doubled: −6 dB.';
		} else {
			reply =
				opt === (ask.at === 6 ? '+3 dB' : '−3 dB')
					? `${opt} would be right if the power had ${ask.at === 6 ? 'doubled' : 'halved'}. Here it was the voltage, and P = V² ÷ R: look at the power row. How many times did the power change?`
					: 'Too far: that is ×16 (or ÷16) in power. Look at the power row and turn its ratio into dB.';
		}
	}

	// circuit heat: 0 at the lowest step, 1 at the highest (log scale)
	const heat = $derived(Math.log(p / 0.125) / Math.log(20 / 0.125));

	// plot: voltage 0–32 V across, power 0–20 W up
	const PX = (x: number) => 46 + x * 8.1;
	const PY = (y: number) => 190 - y * 8;
	const curve = Array.from({ length: 65 }, (_, i) => {
		const x = (i / 64) * 32;
		return `${i ? 'L' : 'M'}${PX(x).toFixed(1)} ${PY(Math.min((x * x) / R, 20.5)).toFixed(1)}`;
	}).join('');
	// while a prediction is open, the dB column waits for the answer
	const showDb = $derived(!asking || answers[asking.q] === asking.right);
</script>

<div class="sq">
	<div class="views">
		<figure>
			<svg viewBox="-40 0 340 204" role="img" aria-label="An AC source drives {vText(v)} rms across a 50 ohm dummy load, which turns {pText(p)} into heat.">
				<!-- source -->
				<circle cx="42" cy="100" r="22" class="src" />
				<path d="M29 100 q6.5 -11 13 0 q6.5 11 13 0" class="wave" />
				<!-- wires -->
				<path d="M42 78 V30 H150 V62 M42 122 V170 H150 V138" class="wire" />
				<text x="14" y="105" class="lab" text-anchor="end">source</text>
				<!-- load -->
				<rect x="134" y="62" width="32" height="76" rx="3" class="load" style="fill-opacity: {0.1 + 0.85 * heat}" />
				<rect x="134" y="62" width="32" height="76" rx="3" class="load-edge" />
				{#if heat > 0.6}
					<path d="M140 56 q4 -7 0 -14 q-4 -7 0 -14 M150 56 q4 -7 0 -14 q-4 -7 0 -14 M160 56 q4 -7 0 -14 q-4 -7 0 -14" class="hot" />
				{/if}
				<text x="100" y="96" class="lab" text-anchor="middle">50 Ω</text>
				<text x="100" y="114" class="lab muted" text-anchor="middle">load</text>
				<!-- voltmeter across the load -->
				<path d="M150 30 H246 V72 M150 170 H246 V128" class="wire thin" />
				<rect x="200" y="72" width="92" height="56" rx="7" class="vm" />
				<text x="246" y="117" class="read" text-anchor="middle">{vText(v)}</text>
				<text x="246" y="90" class="lab small" text-anchor="middle">voltmeter</text>
				<text x="150" y="196" class="read heat" text-anchor="middle">{pText(p)} of heat</text>
			</svg>
			<figcaption class="tiny muted">A dummy load is a big resistor that soaks up a transmitter’s power as heat. The meter reads <Abbr t="rms" /> volts.</figcaption>
		</figure>
		<figure>
			<svg viewBox="0 0 320 230" role="img" aria-label="Graph of power against voltage: a curve that gets steeper. Now {vText(v)} gives {pText(p)}.">
				{#each [0, 5, 10, 15, 20] as y (y)}
					<line x1={PX(0)} y1={PY(y)} x2={PX(32)} y2={PY(y)} class="grid" />
					<text x={PX(0) - 6} y={PY(y) + 5} class="tick" text-anchor="end">{y}</text>
				{/each}
				{#each [0, 10, 20, 30] as x (x)}
					<text x={PX(x)} y={PY(0) + 18} class="tick" text-anchor="middle">{x}</text>
				{/each}
				<line x1={PX(0)} y1={PY(0)} x2={PX(32)} y2={PY(0)} class="axis" />
				<line x1={PX(0)} y1={PY(0)} x2={PX(0)} y2={PY(21)} class="axis" />
				<text x={PX(16)} y="226" class="axlab" text-anchor="middle">Voltage across the load (V)</text>
				<text x="12" y={PY(10)} class="axlab" text-anchor="middle" transform="rotate(-90 12 {PY(10)})">Power (W)</text>
				<path d={curve} class="curve" />
				<circle cx={PX(VREF)} cy={PY(pRef)} r="6" class="ref" />
				<line x1={PX(v)} y1={PY(p)} x2={PX(v)} y2={PY(0)} class="guide" />
				<line x1={PX(0)} y1={PY(p)} x2={PX(v)} y2={PY(p)} class="guide" />
				<circle cx={PX(v)} cy={PY(p)} r="6" class="now" />
			</svg>
			<p class="tiny legend"><span class="key ref-k"></span> start: 10 V, 2 W <span class="key now-k"></span> now: {vText(v)}, {pText(p)}</p>
		</figure>
	</div>

	<label class="slider">
		<span class="small">Voltage across the load: <b class="mono">{vText(v)}</b></span>
		<input
			type="range"
			min="0"
			max={K.length - 1}
			step="1"
			value={idx}
			oninput={(e) => {
				idx = Number(e.currentTarget.value);
				reply = '';
			}}
			aria-label="Voltage across the load"
			aria-valuetext={vText(v)}
		/>
	</label>

	<table class="cmp">
		<thead><tr><th></th><th class="start">Start</th><th>Now</th><th>Ratio</th><th>In dB</th></tr></thead>
		<tbody>
			<tr>
				<th>Voltage</th>
				<td class="mono start">{vText(VREF)}</td>
				<td class="mono">{vText(v)}</td>
				<td class="mono">{rText(k)}</td>
				<td>{#if showDb}<span class="mono">{dbStr(halfDb)}</span>, doubled: <b class="mono">{dbStr(powerDb)}</b>{:else}<b class="ask">?</b>{/if}</td>
			</tr>
			<tr>
				<th>Power</th>
				<td class="mono start">{pText(pRef)}</td>
				<td class="mono">{pText(p)}</td>
				<td class="mono">{rText(pRatio)}</td>
				<td>{#if showDb}<b class="mono">{dbStr(powerDb)}</b>{:else}<b class="ask">?</b>{/if}</td>
			</tr>
		</tbody>
	</table>

	{#if asking && answers[asking.q] !== asking.right}
		<div class="predict" aria-live="polite">
			<p class="small"><b>Predict:</b> <AbbrText text={asking.q} /></p>
			<div class="row" style="--gap: 0.4rem">
				{#each asking.options as o (o)}
					<button class={['btn', 'small', answers[asking.q] === o && 'picked']} onclick={() => answer(o)}>{o}</button>
				{/each}
			</div>
		</div>
	{/if}
	{#if reply}<p class="small reply" aria-live="polite"><AbbrText text={reply} /></p>{/if}

	<ul class="missions">
		{#each MISSIONS as m, i (m.id)}
			<li class={{ done: achieved[m.id], now: i === current }}><span aria-hidden="true">{achieved[m.id] ? '✓' : i === current ? '▸' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.views {
		display: grid;
		grid-template-columns: 1fr 1.15fr;
		gap: 0.75rem;
	}
	figure {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	figcaption {
		margin-top: 0.2rem;
	}
	svg {
		width: 100%;
		display: block;
	}
	.wire {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 2.5;
	}
	.wire.thin {
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}
	.src,
	.vm {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 2.5;
	}
	.wave {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.load {
		fill: var(--series-2);
		stroke: none;
		transition: fill-opacity 0.3s;
	}
	.load-edge {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 2.5;
	}
	.hot {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-linecap: round;
	}
	.legend {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin: 0.2rem 0 0;
		color: var(--ink-2);
	}
	.key {
		display: inline-block;
		width: 11px;
		height: 11px;
		border-radius: 50%;
		margin-left: 0.4rem;
	}
	.ref-k {
		border: 2px solid var(--ink-2);
		background: var(--surface);
	}
	.now-k {
		background: var(--accent);
	}
	.lab {
		font: 600 15px var(--font-sans);
		fill: var(--ink);
	}
	.lab.small {
		font-size: 12px;
		fill: var(--muted);
	}
	.lab.muted {
		fill: var(--muted);
	}
	.read {
		font: 800 17px var(--font-mono);
		fill: var(--ink);
	}
	.read.heat {
		fill: var(--series-2);
	}
	.grid {
		stroke: var(--line);
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 13px var(--font-mono);
		fill: var(--muted);
	}
	.axlab {
		font: 600 13px var(--font-sans);
		fill: var(--muted);
	}
	.curve {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.ref {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.now {
		fill: var(--accent);
		stroke: var(--surface);
		stroke-width: 2;
	}
	.guide {
		stroke: var(--accent);
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}
	.slider {
		display: flex;
		flex-direction: column;
		margin: 0.75rem 0 0.5rem;
	}
	.cmp {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.92rem;
	}
	.cmp th,
	.cmp td {
		padding: 0.3rem 0.45rem;
		border-bottom: 1px solid var(--line);
		text-align: left;
	}
	.cmp th {
		text-transform: none;
		letter-spacing: normal;
	}
	.cmp td.mono {
		white-space: nowrap;
	}
	.ask {
		color: var(--accent);
		font-size: 1.1rem;
	}
	.predict {
		margin: 0.6rem 0;
		padding: 0.55rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--accent-soft);
	}
	.predict p {
		margin: 0 0 0.4rem;
	}
	.picked {
		border-color: var(--bad);
	}
	.reply {
		padding: 0.45rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--info-soft);
		margin: 0.5rem 0;
	}
	.missions {
		list-style: none;
		padding: 0;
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
	@media (max-width: 640px) {
		.views {
			grid-template-columns: 1fr;
		}
		.cmp {
			font-size: 0.82rem;
		}
		/* the start values are in the graph's legend; drop the column to fit a phone */
		.cmp .start {
			display: none;
		}
	}
</style>
