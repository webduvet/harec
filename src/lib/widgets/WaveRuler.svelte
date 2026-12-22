<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { bandAt } from '#lib/content/data/bands';
	import { plotPath } from '#lib/waves/wave';
	import { parseNumber } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';

	const w = useWidget();
	const FMIN = 1;
	const FMAX = 1500;
	const toSlider = (f: number) => (1000 * Math.log10(f / FMIN)) / Math.log10(FMAX / FMIN);
	const fromSlider = (s: number) => FMIN * Math.pow(FMAX / FMIN, s / 1000);
	const tidy = (v: number) => +v.toPrecision(v < 10 ? 3 : 4);

	// start outside every mission (14.2 MHz would tick "Tune into the 20 m band" before the student does anything)
	let f = $state(7.1);
	let fText = $state('7.1');
	let lText = $state(tidy(300 / 7.1).toString());
	const lambda = $derived(300 / f);
	const band = $derived(bandAt(f));

	function setF(v: number, from: 'f' | 'l' | 'slider') {
		if (!(v >= FMIN * 0.999 && v <= FMAX * 1.001)) return;
		f = v;
		if (from !== 'f') fText = String(tidy(v));
		if (from !== 'l') lText = String(tidy(300 / v));
	}
	const onF = (t: string) => {
		fText = t;
		const v = parseNumber(t, 'MHz');
		if (v) setF(v, 'f');
	};
	const onL = (t: string) => {
		lText = t;
		const v = parseNumber(t, 'm');
		if (v) setF(300 / v, 'l');
	};
	/** a readable number the ruler cannot show: say so instead of ignoring it */
	const outside = (t: string, unit: string, lo: number, hi: number) => {
		const v = parseNumber(t, unit);
		return v !== null && !(v >= lo * 0.999 && v <= hi * 1.001) ? `This ruler covers ${lo} to ${hi} ${unit}.` : '';
	};
	const range = $derived(outside(fText, 'MHz', FMIN, FMAX) || outside(lText, 'm', 300 / FMAX, 300 / FMIN));

	// ── the scene: a ruler in metres with a familiar thing drawn to the same scale ──
	const SPANS = [1, 2, 5, 10, 20, 50, 100, 200, 500];
	const THINGS = [
		{ len: 0.3, name: 'school ruler' },
		{ len: 2, name: 'doorway (height)' },
		{ len: 11, name: 'double-decker bus' },
		{ len: 24, name: 'tennis court' },
		{ len: 105, name: 'football pitch' }
	];
	const L = 30;
	const RT = 570;
	const span = $derived(SPANS.find((s) => s >= Math.max(2.3 * lambda, 2)) ?? 500);
	const M = (m: number) => L + ((RT - L) * m) / span;
	const thing = $derived([...THINGS].reverse().find((t) => t.len <= span * 0.9)!);
	const cycles = $derived(span / lambda);
	const wave = $derived(plotPath((m) => Math.sin((2 * Math.PI * m) / lambda + Math.PI / 2), 0, span, M, (v) => 70 - v * 36, Math.min(1200, Math.max(200, Math.round(cycles * 24)))));
	const ticks = $derived(Array.from({ length: 11 }, (_, i) => (span * i) / 10));

	const MISSIONS = [
		{ id: 'two', text: 'Tune into the 2 m amateur band.', test: () => band?.name === '2 m' },
		{ id: 'twenty', text: 'Tune into the 20 m band.', test: () => band?.name === '20 m' },
		{ id: 'bus', text: 'Find the frequency whose waves are as long as a bus (11 m).', test: () => Math.abs(lambda - 11) <= 0.25 }
	];
	let achieved = $state<Record<string, boolean>>({});
	// a mission counts when the tuning rests on it for a moment: sweeping or typing past a value is not enough
	$effect(() => {
		void f;
		const timer = setTimeout(() => {
			for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		}, 600);
		return () => clearTimeout(timer);
	});
	$effect(() => {
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
</script>

<div class="ruler">
	<div class="inputs">
		<label>
			<span class="small"><b>Frequency</b></span>
			<span class="row" style="--gap: 0.35rem"><input class="mono" value={fText} oninput={(e) => onF(e.currentTarget.value)} inputmode="text" aria-label="Frequency in MHz" /><span class="mono">MHz</span></span>
		</label>
		<span class="eq mono" aria-hidden="true">⇄</span>
		<label>
			<span class="small"><b>Wavelength</b></span>
			<span class="row" style="--gap: 0.35rem"><input class="mono" value={lText} oninput={(e) => onL(e.currentTarget.value)} inputmode="text" aria-label="Wavelength in metres" /><span class="mono">m</span></span>
		</label>
		<div class="band" aria-live="polite">
			{#if band}
				<span class="chip ok">{band.name} amateur band</span>
			{:else}
				<span class="chip">not an amateur band</span>
			{/if}
		</div>
	</div>
	<div class="notes">
		<NumberNote text={fText} unit="MHz" />
		<NumberNote text={lText} unit="m" />
		{#if range}<span class="tiny out" aria-live="polite">{range}</span>{/if}
	</div>
	<input
		class="slider"
		type="range"
		min="0"
		max="1000"
		step="1"
		value={toSlider(f)}
		oninput={(e) => setF(+fromSlider(+e.currentTarget.value).toPrecision(4), 'slider')}
		aria-label="Tune the frequency"
	/>
	<div class="ends tiny muted"><span>1 MHz · long waves</span><span>1500 MHz · short waves</span></div>

	<svg viewBox="0 0 600 190" role="img" aria-label="A {tidy(lambda)} metre wave drawn to scale against a {thing.name} of {thing.len} metres">
		<path d={wave} class="wave" />
		{#if cycles >= 1.05}
			<line x1={M(0)} y1="22" x2={M(lambda)} y2="22" class="lam" />
			<line x1={M(0)} y1="16" x2={M(0)} y2="28" class="lam" />
			<line x1={M(lambda)} y1="16" x2={M(lambda)} y2="28" class="lam" />
			<text x={M(lambda / 2)} y="13" text-anchor="middle" class="lam-t">λ = {tidy(lambda)} m</text>
		{/if}
		<rect x={M(0)} y="122" width={M(thing.len) - M(0)} height="14" rx="3" class="thing" />
		<text x={M(0)} y="117" class="thing-t">{thing.name} · {thing.len} m</text>
		<line x1={L} y1="150" x2={RT} y2="150" class="axis" />
		{#each ticks as t, i (i)}
			<line x1={M(t)} y1="150" x2={M(t)} y2={i % 5 === 0 ? 160 : 155} class="axis" />
			{#if i % 5 === 0}<text x={M(t)} y="176" text-anchor="middle" class="tick">{t} m</text>{/if}
		{/each}
	</svg>
	<p class="small calc mono">λ = 300 ÷ {tidy(f)} MHz = {tidy(lambda)} m</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	{#if achieved.bus}
		<p class="small aha">
			About 27 MHz: that is the <b><Abbr t="CB" /> radio</b> band, often called “11 metres”, right next door to the 10 m amateur band.
		</p>
	{/if}
</div>

<style>
	.inputs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1rem;
		align-items: flex-end;
	}
	.inputs label {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.inputs input {
		width: 7rem;
	}
	.eq {
		font-size: 1.3rem;
		color: var(--muted);
		padding-bottom: 0.3rem;
	}
	.band {
		margin-left: auto;
		padding-bottom: 0.3rem;
	}
	.out {
		color: var(--bad);
		font-weight: 600;
	}
	.slider {
		width: 100%;
		margin-top: 0.9rem;
	}
	.ends {
		display: flex;
		justify-content: space-between;
	}
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0.5rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.wave {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.lam {
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.lam-t {
		font: 700 12px var(--font-mono);
		fill: var(--ink);
	}
	.thing {
		fill: var(--accent-soft);
		stroke: var(--accent);
		stroke-width: 1.5;
	}
	.thing-t {
		font: 600 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.axis {
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.calc {
		margin: 0.4rem 0 0;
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
