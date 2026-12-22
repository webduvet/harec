<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { BANDS, bandAt, bandByName } from '#lib/content/data/bands';
	import { plotPath } from '#lib/waves/wave';
	import { parseNumber } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';

	const w = useWidget();
	const N = 5;
	const QUICK = ['80 m', '40 m', '20 m', '6 m', '2 m'];

	let f = $state(3.6);
	let fText = $state('3.6');
	let sel = $state(2);
	let filter = $state(false);

	const harmonics = $derived(Array.from({ length: N }, (_, i) => ({ n: i + 1, f: +(f * (i + 1)).toPrecision(6), band: bandAt(f * (i + 1)) })));
	const ordinal = (n: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

	const fits = (v: number) => v >= 0.1 && v <= 1000;
	function setF(v: number) {
		if (fits(v)) f = v;
	}
	/** a readable number the chart cannot show: say so instead of ignoring it */
	const range = $derived.by(() => {
		const v = parseNumber(fText, 'MHz');
		return v !== null && !fits(v) ? `Pick something from 0.1 to 1000 MHz. Still showing ${f} MHz.` : '';
	});
	function quick(name: string) {
		const b = bandByName(name);
		f = +((b.lo + b.hi) / 2).toPrecision(4);
		fText = String(f);
	}

	// time view: two cycles of the fundamental with the chosen harmonic on top
	const TX0 = 30;
	const TX1 = 560;
	const TX = (c: number) => TX0 + ((TX1 - TX0) * c) / 2;
	const fund = plotPath((c) => Math.sin(2 * Math.PI * c), 0, 2, TX, (v) => 60 - v * 40);
	const harm = $derived(plotPath((c) => Math.sin(2 * Math.PI * c * sel), 0, 2, TX, (v) => 60 - v * 40, 400));

	// spectrum: a linear frequency axis from 0 to 5.5 × f, so the harmonics line up like a comb
	const SX0 = 30;
	const SX1 = 570;
	const top = $derived(f * (N + 0.5));
	const SX = (mhz: number) => SX0 + ((SX1 - SX0) * mhz) / top;
	const shown = $derived(BANDS.filter((b) => b.hi > 0 && b.lo < top));
	const LEVEL = [1, 0.5, 0.36, 0.26, 0.2];
	const height = (n: number) => (n === 1 ? 1 : filter ? 0.04 : LEVEL[n - 1]);
	const ticks = $derived(Array.from({ length: N + 1 }, (_, i) => i * f));

	const MISSIONS = [
		{
			id: 'related',
			text: 'Pick a 40 m frequency whose 2nd harmonic lands inside the 20 m band.',
			test: () => bandAt(f)?.name === '40 m' && bandAt(2 * f)?.name === '20 m'
		},
		{
			id: 'uhf',
			text: 'Transmit on 2 m, then select the harmonic that lands in the 70 cm band.',
			test: () => bandAt(f)?.name === '2 m' && bandAt(sel * f)?.name === '70 cm'
		},
		{ id: 'filter', text: 'Fit a low-pass filter to tame the harmonics.', test: () => filter }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
</script>

<div class="hh">
	<div class="row top">
		<label class="fin">
			<span class="small"><b>Transmit on</b></span>
			<span class="row" style="--gap: 0.35rem">
				<input
					class="mono"
					value={fText}
					oninput={(e) => {
						fText = e.currentTarget.value;
						const v = parseNumber(fText, 'MHz');
						if (v) setF(v);
					}}
					inputmode="text"
					aria-label="Transmit frequency in MHz"
				/>
				<span class="mono">MHz</span>
			</span>
		</label>
		<div class="quick">
			{#each QUICK as q (q)}<button class="btn small" onclick={() => quick(q)}>{q}</button>{/each}
		</div>
		<label class="row tog" style="--gap: 0.4rem"><input type="checkbox" bind:checked={filter} /> <span class="small">Low-pass filter</span></label>
	</div>
	<NumberNote text={fText} unit="MHz" />
	{#if range}<p class="tiny out" aria-live="polite">{range}</p>{/if}

	<svg viewBox="0 0 600 120" class="time" role="img" aria-label="Two cycles of the fundamental with the {ordinal(sel)} harmonic, which fits {sel} times as many cycles in the same time">
		<line x1={TX0} y1="60" x2={TX1} y2="60" class="zero" />
		<path d={fund} class="fund" />
		{#if sel > 1}<path d={harm} class="harm" />{/if}
		<text x={TX1 + 6} y="44" class="lbl">1st</text>
		{#if sel > 1}<text x={TX1 + 6} y="80" class="lbl">{ordinal(sel)}</text>{/if}
	</svg>

	<svg viewBox="0 0 600 200" class="spec" role="img" aria-label="Spectrum: the signal and its harmonics at {harmonics.map((h) => `${h.f} MHz`).join(', ')}">
		{#each shown as b (b.name)}
			{const x = $derived(SX(Math.max(0, b.lo)))}
			{const wd = $derived(Math.max(3, SX(Math.min(top, b.hi)) - x))}
			<rect {x} y="24" width={wd} height="136" class="band" />
			{#if wd > 3 || harmonics.some((h) => h.band === b)}
				<text x={x + wd / 2} y="16" text-anchor="middle" class="band-t">{b.name}</text>
			{/if}
		{/each}
		<line x1={SX0} y1="160" x2={SX1} y2="160" class="axis" />
		{#each ticks as t, i (i)}
			<line x1={SX(t)} y1="160" x2={SX(t)} y2="166" class="axis" />
			<text x={SX(t)} y="182" text-anchor="middle" class="tick">{i === 0 ? '0' : `${+t.toPrecision(4)}`}</text>
		{/each}
		<text x={SX1} y="198" text-anchor="end" class="tick">MHz</text>
		{#each harmonics as h (h.n)}
			{const y = $derived(160 - height(h.n) * 120)}
			<g class={['spike', h.n === 1 && 'main', h.n === sel && 'sel']} role="button" tabindex="-1" aria-hidden="true" onclick={() => (sel = h.n)}>
				<rect x={SX(h.f) - 10} y="24" width="20" height="136" fill="transparent" />
				<line x1={SX(h.f)} y1="160" x2={SX(h.f)} y2={y} />
				<circle cx={SX(h.f)} cy={y} r="4" />
				<text x={SX(h.f)} y={y - 8} text-anchor="middle">{h.n === 1 ? 'you' : ordinal(h.n)}</text>
			</g>
		{/each}
	</svg>

	<table class="list small">
		<tbody>
			{#each harmonics as h (h.n)}
				<tr class={{ sel: h.n === sel }}>
					<td><button class={["btn", "small", h.n === sel && "primary"]} onclick={() => (sel = h.n)}>{ordinal(h.n)}</button></td>
					<td class="mono">{h.n} × {f} = <b>{h.f} MHz</b></td>
					<td>
						{#if h.n === 1}
							{h.band ? `your signal, in the ${h.band.name} band` : 'your signal: not in an amateur band!'}
						{:else if h.band}
							lands in the <b>{h.band.name}</b> amateur band {filter ? '(now very weak)' : ''}
						{:else}
							<span class="warn">⚠ outside the amateur bands{filter ? ' (now very weak)' : ': could interfere with other services'}</span>
						{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	<p class="tiny muted">In the lower chart the green strips are amateur bands. Harmonic strengths are illustrative. Band edges are typical for Region 1; your licence conditions give the exact ones.</p>
</div>

<style>
	.top {
		align-items: flex-end;
		gap: 0.75rem 1.25rem;
		flex-wrap: wrap;
	}
	.fin {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.fin input {
		width: 7rem;
	}
	.quick {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0.6rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.zero,
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.fund {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.harm {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2.5;
		stroke-dasharray: 7 4;
	}
	.lbl {
		font: 700 12px var(--font-sans);
		fill: var(--ink);
	}
	.band {
		fill: var(--ok-soft);
		stroke: var(--ok);
		stroke-opacity: 0.4;
	}
	.band-t {
		font: 700 10px var(--font-sans);
		fill: var(--ok);
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.spike {
		cursor: pointer;
	}
	.spike line {
		stroke: var(--series-2);
		stroke-width: 3;
		transition: all 0.25s;
	}
	.spike circle {
		fill: var(--series-2);
		transition: all 0.25s;
	}
	.spike text {
		font: 700 11px var(--font-sans);
		fill: var(--ink);
	}
	.spike.main line {
		stroke: var(--series);
	}
	.spike.main circle {
		fill: var(--series);
	}
	.spike.sel line {
		stroke-width: 5;
	}
	.list {
		width: 100%;
		margin-top: 0.6rem;
		border-collapse: collapse;
	}
	.list td {
		padding: 0.25rem 0.4rem;
		border-bottom: 1px solid var(--line);
	}
	.list tr.sel {
		background: var(--accent-soft);
	}
	.warn,
	.out {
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
</style>
