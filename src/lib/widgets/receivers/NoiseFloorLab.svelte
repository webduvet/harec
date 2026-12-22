<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { noiseModel, type NoiseBand } from '#lib/radio/receivers-maths';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();

	let band = $state<NoiseBand>('2m');
	let k = $state(64); // generator: 0.05 µV × 10^(k/40), i.e. 0.5 dB steps
	let preamp = $state(false);
	let atten = $state(false);
	let change = $state<{ what: string; delta: number } | null>(null);
	let toggled80 = $state<{ pre: boolean; att: boolean }>({ pre: false, att: false });

	const uV = $derived(0.05 * 10 ** (k / 40));
	const m = $derived(noiseModel({ band, signal: uV, preamp, atten }));
	const fmt = (v: number) => (v >= 1 ? v.toFixed(2) : v >= 0.1 ? v.toFixed(3) : v.toFixed(4));
	/** one decimal, with the typographic minus the lesson uses */
	const db = (v: number) => v.toFixed(1).replace('-', '−');

	function flip(what: 'pre' | 'att') {
		const before = m.snr;
		if (what === 'pre') preamp = !preamp;
		else atten = !atten;
		const after = noiseModel({ band, signal: uV, preamp, atten }).snr;
		change = { what: what === 'pre' ? `Preamp ${preamp ? 'on' : 'off'}` : `Attenuator ${atten ? 'in' : 'out'}`, delta: after - before };
		if (band === '80m') toggled80[what] = true;
	}
	function setBand(b: NoiseBand) {
		band = b;
		change = null;
	}
	function nudge(d: number) {
		k = Math.max(0, Math.min(80, k + d));
	}

	// display: audio passband 0–3 kHz across, level 0.01–10 µV up (log)
	// the drawing is as wide as its box (1 unit = 1 px), so its text stays readable on a phone
	let cw = $state(640);
	const VW = $derived(Math.max(280, Math.min(640, Math.round(cw))));
	const narrow = $derived(VW < 520);
	const X0 = 64;
	const X1 = $derived(VW - (narrow ? 14 : 50));
	const YT = 22;
	const YB = 190;
	const X = $derived((khz: number) => X0 + (khz / 3) * (X1 - X0));
	const Y = (v: number) => YB - ((Math.log10(Math.max(v, 0.005)) + 2) / 3) * (YB - YT);
	const hash = (n: number) => {
		const s = Math.sin(n * 91.7 + 41) * 43758.5453;
		return s - Math.floor(s);
	};
	const JITTER = Array.from({ length: 121 }, (_, i) => (hash(i) - 0.5) * 0.36); // ±1.6 dB of ragged noise, fixed
	const floorPath = $derived(JITTER.map((j, i) => `${i ? 'L' : 'M'}${X((i / 120) * 3).toFixed(1)} ${Y(m.noise * 10 ** (j / 2)).toFixed(1)}`).join(' '));
	const peakX = $derived(X(1.5));
	const peakTop = $derived(Y(Math.sqrt(m.s * m.s + m.noise * m.noise)));
	const readable = $derived(Y(m.noise * Math.sqrt(10)));
	const bracketX = $derived(X(1.5) + 26);

	const MISSIONS = [
		{
			id: 's2m',
			text: '2 m, preamp off: lower the generator until the SNR is 10 dB. That voltage is the receiver’s sensitivity.',
			test: () => band === '2m' && !preamp && !atten && Math.abs(m.snr - 10) <= 0.5
		},
		{
			id: 's2m-pre',
			text: '2 m, preamp on: find the new sensitivity (10 dB SNR again).',
			test: () => band === '2m' && preamp && !atten && Math.abs(m.snr - 10) <= 0.5
		},
		{ id: 'pre80', text: 'Switch to 80 m and try the preamp there: switch it on or off and watch the SNR.', test: () => band === '80m' && toggled80.pre },
		{ id: 'att80', text: '80 m: switch the 10 dB attenuator in. How much SNR do you lose?', test: () => band === '80m' && toggled80.att && atten }
	];
	let achieved = $state<Record<string, boolean>>({});
	let found = $state<{ off?: number; on?: number }>({});
	$effect(() => {
		for (const mi of MISSIONS)
			if (!achieved[mi.id] && mi.test()) {
				achieved[mi.id] = true;
				if (mi.id === 's2m') found.off = uV;
				if (mi.id === 's2m-pre') found.on = uV;
			}
		if (MISSIONS.every((mi) => achieved[mi.id])) w.complete();
	});
	const label = $derived(
		`Signal ${fmt(uV)} microvolts on ${band}. Noise floor ${fmt(m.noise)} microvolts. Signal-to-noise ratio ${m.snr.toFixed(1)} decibels. ${Math.round(m.bandShare * 100)} percent of the noise comes from the band.`
	);
</script>

<div class="nf">
	<div class="opts">
		<div class="seg" role="group" aria-label="Band">
			<button class={['btn', 'small', band === '80m' && 'primary']} onclick={() => setBand('80m')} aria-pressed={band === '80m'}><span><AbbrText text="80 m (HF)" interactive={false} /></span></button>
			<button class={['btn', 'small', band === '2m' && 'primary']} onclick={() => setBand('2m')} aria-pressed={band === '2m'}><span><AbbrText text="2 m (VHF)" interactive={false} /></span></button>
		</div>
		<label class="row tog" style="--gap: 0.4rem"><input type="checkbox" checked={preamp} onchange={() => flip('pre')} /> <span class="small">Low-noise preamp</span></label>
		<label class="row tog" style="--gap: 0.4rem"><input type="checkbox" checked={atten} onchange={() => flip('att')} /> <span class="small">10 dB attenuator</span></label>
	</div>
	<label class="gen">
		<span class="small">Signal generator at the antenna socket <b class="mono">{fmt(uV)} µV</b></span>
		<input type="range" min="0" max="80" step="1" bind:value={k} aria-label="Signal generator level" />
	</label>
	<div class="row" style="--gap: 0.3rem">
		<button class="btn small" onclick={() => nudge(-12)}>−6 dB</button>
		<button class="btn small" onclick={() => nudge(-1)}>−0.5</button>
		<button class="btn small" onclick={() => nudge(1)}>+0.5</button>
		<button class="btn small" onclick={() => nudge(12)}>+6 dB</button>
	</div>

	<div bind:clientWidth={cw}>
	<svg viewBox="0 0 {VW} 230" role="img" aria-label={label}>
		{#each [0.01, 0.1, 1, 10] as v (v)}
			<line x1={X0} y1={Y(v)} x2={X1} y2={Y(v)} class="grid" />
			<text x={X0 - 6} y={Y(v) + 4} class="tick" text-anchor="end">{v} µV</text>
		{/each}
		<line x1={X0} y1={readable} x2={X1} y2={readable} class="readable" />
		<text x={X0 + 6} y={readable - 5} class="readable-t">{narrow ? '+10 dB' : '+10 dB: just readable'}</text>
		<path d={floorPath} class="floor" />
		<text x={X0 + 6} y={Y(m.noise) + 16} class="floor-t">noise floor</text>
		<line x1={peakX} y1={YB} x2={peakX} y2={peakTop} class="peak" />
		<circle cx={peakX} cy={peakTop} r="3.5" class="peak-dot" />
		<text x={peakX - 8} y={peakTop - 6} class="peak-t" text-anchor="end">signal</text>
		{#if m.snr > 0.5}
			<line x1={bracketX} y1={Y(m.noise)} x2={bracketX} y2={peakTop} class="br" />
			<line x1={bracketX - 5} y1={Y(m.noise)} x2={bracketX + 5} y2={Y(m.noise)} class="br" />
			<line x1={bracketX - 5} y1={peakTop} x2={bracketX + 5} y2={peakTop} class="br" />
			<text x={bracketX + 8} y={(Y(m.noise) + peakTop) / 2 + 4} class="br-t">SNR {db(m.snr)} dB</text>
		{:else}
			<text x={narrow ? X1 : bracketX + 8} y={Y(m.noise) + 30} class="br-t" text-anchor={narrow ? 'end' : 'start'}>signal lost in the noise</text>
		{/if}
		<line x1={X0} y1={YB} x2={X1} y2={YB} class="axis" />
		{#each [0, 1, 2, 3] as f (f)}
			<text x={X(f)} y={YB + 15} class="tick" text-anchor="middle">{f}</text>
		{/each}
		<text x={X1} y={YB + 30} class="tick" text-anchor="end">{narrow ? 'audio (kHz): 3 kHz passband' : 'audio frequency (kHz): a 3 kHz passband'}</text>
		<text x="8" y="14" class="tick">level (log scale)</text>
	</svg>
	</div>

	<div class="reads" aria-live="polite">
		<div class="big"><span class="k"><AbbrText text="SNR" /></span><span class={['v', 'mono', m.snr >= 9.5 ? 'ok' : m.snr < 3 ? 'low' : '']}>{db(m.snr)} dB</span></div>
		<div class="big"><span class="k">Lost inside the receiver</span><span class="v mono">{m.lost.toFixed(1)} dB</span></div>
		{#if change}
			<p class="small chg">{change.what}: <AbbrText text="SNR" /> {change.delta >= 0 ? '+' : '−'}{Math.abs(change.delta).toFixed(2)} dB</p>
		{/if}
	</div>

	<div class="share" aria-label="Where the noise comes from: {Math.round(m.bandShare * 100)} percent band noise, {100 - Math.round(m.bandShare * 100)} percent receiver noise">
		<p class="tiny muted">Where the noise comes from</p>
		<div class="bar">
			<div class="bandn" style:width="{m.bandShare * 100}%"></div>
			<div class="rxn" style:width="{(1 - m.bandShare) * 100}%"></div>
		</div>
		<p class="tiny legend">
			<span><span class="sw b"></span> from the band (outside): {Math.round(m.bandShare * 100)} %</span>
			<span><span class="sw r"></span> the receiver’s own: {100 - Math.round(m.bandShare * 100)} %</span>
		</p>
	</div>

	{#if found.off !== undefined || found.on !== undefined}
		<p class="small sens">
			Sensitivity on 2 m (10 dB <AbbrText text="SNR" />):
			{#if found.off !== undefined}<b>{fmt(found.off)} µV</b> without the preamp{/if}{#if found.off !== undefined && found.on !== undefined},{/if}
			{#if found.on !== undefined}<b>{fmt(found.on)} µV</b> with it{/if}. Smaller is better.
		</p>
	{/if}

	<ul class="missions">
		{#each MISSIONS as mi (mi.id)}
			<li class={{ done: achieved[mi.id] }}><span aria-hidden="true">{achieved[mi.id] ? '✓' : '○'}</span> <AbbrText text={mi.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		align-items: center;
		margin-bottom: 0.4rem;
	}
	.seg {
		display: flex;
		gap: 0.25rem;
	}
	.gen {
		display: flex;
		flex-direction: column;
	}
	svg {
		width: 100%;
		max-width: 680px;
		display: block;
		margin: 0.7rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.grid {
		stroke: var(--line);
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.floor {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.floor-t {
		font: 600 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.readable {
		stroke: var(--ok);
		stroke-width: 1.5;
		stroke-dasharray: 6 4;
	}
	.readable-t {
		font: 600 11px var(--font-sans);
		fill: var(--ok);
	}
	.peak {
		stroke: var(--series);
		stroke-width: 3;
	}
	.peak-dot {
		fill: var(--series);
	}
	.peak-t {
		font: 700 12px var(--font-sans);
		fill: var(--series);
	}
	.br {
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.br-t {
		font: 700 12px var(--font-mono);
		fill: var(--ink);
		/* a halo, so the figure stays readable where the dashed line crosses it */
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
	}
	.reads {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.5rem;
		align-items: center;
		margin: 0.6rem 0;
	}
	.big {
		display: flex;
		flex-direction: column;
	}
	.k {
		font-size: 0.75rem;
		color: var(--muted);
		font-weight: 600;
	}
	.v {
		font-size: 1.2rem;
		font-weight: 800;
	}
	.v.ok {
		color: var(--ok);
	}
	.v.low {
		color: var(--bad);
	}
	.chg {
		margin: 0;
		padding: 0.3rem 0.6rem;
		background: var(--info-soft);
		border-radius: var(--radius-sm);
	}
	.share p {
		margin: 0.1rem 0;
	}
	.bar {
		display: flex;
		height: 14px;
		border-radius: 999px;
		overflow: hidden;
		border: 1px solid var(--line-strong);
	}
	.bandn {
		background: var(--series-2);
	}
	.rxn {
		background: repeating-linear-gradient(45deg, var(--series-3) 0 4px, color-mix(in srgb, var(--series-3) 55%, transparent) 4px 8px);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 1rem;
	}
	.sw {
		display: inline-block;
		width: 12px;
		height: 10px;
		border-radius: 2px;
		vertical-align: middle;
	}
	.sw.b {
		background: var(--series-2);
	}
	.sw.r {
		background: repeating-linear-gradient(45deg, var(--series-3) 0 3px, color-mix(in srgb, var(--series-3) 55%, transparent) 3px 6px);
	}
	.sens {
		padding: 0.4rem 0.7rem;
		background: var(--ok-soft);
		border-radius: var(--radius-sm);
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
