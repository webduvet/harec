<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { plotPath } from '#lib/waves/wave';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import Chain from './Chain.svelte';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();

	type Probe = 'speech' | 'osc' | 'balmod' | 'filter' | 'mixer' | 'vfo' | 'linear';
	const IF = 9000; // kHz
	let probe = $state<Probe>('speech');
	let usb = $state(true);
	let vfo = $state(4800); // kHz
	let keep = $state<'sum' | 'diff'>('sum');

	const sum = $derived(IF + vfo);
	const diff = $derived(IF - vfo);
	const out = $derived(keep === 'sum' ? sum : diff);
	const mhz = (k: number) => (k / 1000).toFixed(3);

	const NAMES: Record<string, string> = {
		mic: 'Microphone',
		speech: 'Speech amplifier',
		osc: 'Oscillator',
		balmod: 'Balanced modulator',
		filter: 'Filter',
		mixer: 'Mixer',
		vfo: 'VFO',
		linear: 'Linear amplifier'
	};

	const MISSIONS = [
		{ id: 'carrier', text: 'Find the stage where the carrier disappears.', test: () => probe === 'balmod' },
		{ id: 'sideband', text: 'Find the stage that removes one sideband.', test: () => probe === 'filter' },
		{ id: 'lsb', text: 'Switch to LSB while you look at the filter, and watch it keep the other side.', test: () => probe === 'filter' && !usb },
		{ id: 'sum', text: 'Put your signal on 14.250 MHz (look at the mixer or the amplifier).', test: () => (probe === 'mixer' || probe === 'linear') && out === 14250 },
		{ id: 'diff', text: 'Now land on 3.750 MHz without moving the VFO.', test: () => (probe === 'mixer' || probe === 'linear') && out === 3750 && vfo === 5250 }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	// ── spectrum panel ──
	const nar = useNarrow();
	/** a narrower viewBox on phones keeps the text readable */
	const VW = $derived(nar.on ? 330 : 480);
	const L = $derived(nar.on ? 48 : 52);
	const R = $derived(VW - 16);
	const T = 34;
	const B = 156;
	const Y = (db: number) => T + (Math.max(-60, Math.min(0, db)) / -60) * (B - T);
	/** a speech spectrum, 0.3–3 kHz, loudest around 0.6–1 kHz */
	const voiceDb = (k: number) => {
		if (k < 0.3 || k > 3) return -90;
		if (k < 0.55) return -18 + ((k - 0.3) / 0.25) * 16;
		if (k < 1) return -2 + ((k - 0.55) / 0.45) * 2;
		return -((k - 1) / 2) * 24;
	};
	/** the crystal filter's steep skirt: dB lost beyond its 0.3–2.7 kHz passband (offset from the carrier) */
	const skirt = (k: number) => {
		const a = Math.abs(k);
		return a > 2.7 ? (a - 2.7) * 150 : a < 0.3 ? (0.3 - a) * 150 : 0;
	};
	const area = (f: (u: number) => number, u0: number, u1: number, X: (u: number) => number) =>
		`${plotPath(f, u0, u1, X, Y, 160)}L${X(u1).toFixed(1)} ${Y(-60)}L${X(u0).toFixed(1)} ${Y(-60)}Z`;

	type Axis = { lo: number; hi: number; ticks: number[]; fmt: (v: number) => string; title: string };
	const AUDIO: Axis = { lo: 0, hi: 4, ticks: [0, 1, 2, 3, 4], fmt: (v) => String(v), title: 'audio frequency (kHz)' };
	const IFAX: Axis = { lo: 8.996, hi: 9.004, ticks: [8.996, 8.998, 9, 9.002, 9.004], fmt: (v) => v.toFixed(3), title: 'frequency (MHz), close up around 9 MHz' };
	const RF: Axis = { lo: 0, hi: 30, ticks: [0, 5, 10, 15, 20, 25, 30], fmt: (v) => String(v), title: 'frequency (MHz)' };
	const axis = $derived(probe === 'speech' ? AUDIO : probe === 'mixer' || probe === 'vfo' || probe === 'linear' ? RF : IFAX);
	const X = $derived((v: number) => L + ((v - axis.lo) / (axis.hi - axis.lo)) * (R - L));
	/** IF axis helper: kHz offset from 9 MHz → pixels */
	const XO = $derived((k: number) => X(9 + k / 1000));

	const MAIN = ['mic', 'speech', 'balmod', 'filter', 'mixer', 'linear', 'antenna'];
	/** the arrow leaving the probed block glows */
	const litArrow = $derived(probe === 'osc' || probe === 'vfo' ? probe : `${probe}>${MAIN[MAIN.indexOf(probe) + 1]}`);
	const keptSide = $derived(usb ? 1 : -1);
	const passLo = $derived(usb ? 0.3 : -2.7);
	const passHi = $derived(usb ? 2.7 : -0.3);

	const power = $derived(probe === 'speech' ? 'audio, a few milliwatts' : probe === 'linear' ? 'about 100 W here' : 'about 1 mW here');

	const said = $derived.by(() => {
		switch (probe) {
			case 'speech':
				return 'The speech amplifier raises the microphone’s tiny audio. Speech sits between about 0.3 and 3 kHz.';
			case 'osc':
				return 'The oscillator makes one steady wave at the fixed IF, 9.000 MHz. It never moves.';
			case 'balmod':
				return 'Out of the balanced modulator: both sidebands, LSB below 9 MHz and USB above. The carrier cancels itself out: only a tiny leftover, 45 dB down.';
			case 'filter':
				return `The crystal filter keeps only the ${usb ? 'upper' : 'lower'} sideband, about 2.4 kHz wide. The ${usb ? 'lower' : 'upper'} one is cut 50 dB down, and the carrier’s tiny leftover, outside the passband too, drops off the bottom of the scale. This is now SSB, still at 9 MHz.`;
			case 'mixer':
				return `The mixer makes the sum (9.000 + ${mhz(vfo)} = ${mhz(sum)} MHz) and the difference (9.000 − ${mhz(vfo)} = ${mhz(diff)} MHz). Its filter keeps the ${keep === 'sum' ? 'sum' : 'difference'}.`;
			case 'vfo':
				return `The VFO is the oscillator you tune: now ${mhz(vfo)} MHz. Turning it moves the output; the IF stays at 9 MHz.`;
			case 'linear':
				return `The linear amplifier makes the ${mhz(out)} MHz signal strong, about 100 W, without changing its shape.`;
		}
	});
</script>

{#snippet node(id: string)}
	{#if id === 'mic'}
		<div class="blk anchor"><span>Microphone</span></div>
	{:else}
		<button class={['blk', probe === id && 'on']} aria-pressed={probe === id} onclick={() => (probe = id as Probe)}>
			<span><AbbrText text={NAMES[id]} interactive={false} /></span>
			{#if id === 'osc'}<span class="tiny mono">9.000 MHz</span>{/if}
			{#if id === 'vfo'}<span class="tiny mono">{mhz(vfo)} MHz</span>{/if}
			{#if id === 'filter'}<span class="tiny mono"><AbbrText text={usb ? 'USB' : 'LSB'} interactive={false} /></span>{/if}
			{#if id === 'mixer'}<span class="tiny">keeps {keep === 'sum' ? 'sum' : 'difference'}</span>{/if}
			{#if probe === id}<span class="tiny probe">● probing</span>{/if}
		</button>
	{/if}
{/snippet}

<div class="ssb">
	<p class="tiny muted hint">Click any block to probe its output.</p>
	<Chain
		main={['mic', 'speech', 'balmod', 'filter', 'mixer', 'linear']}
		sides={[
			{ id: 'osc', attach: 'balmod', pos: 'above', dir: 'in' },
			{ id: 'vfo', attach: 'mixer', pos: 'below', dir: 'in' }
		]}
		{node}
		lit={(a) => a === litArrow}
		label="SSB transmitter: microphone, speech amplifier, balanced modulator fed by the 9 MHz oscillator, filter, mixer fed by the VFO, linear amplifier, antenna."
	/>

	<div class="controls">
		<div class="grp" role="group" aria-label="Sideband the filter keeps">
			<span class="small">Filter keeps</span>
			<button
				class={['btn', 'small', usb && 'primary']}
				aria-pressed={usb}
				onclick={() => {
					usb = true;
				}}><AbbrText text="USB" interactive={false} /></button
			>
			<button
				class={['btn', 'small', !usb && 'primary']}
				aria-pressed={!usb}
				onclick={() => {
					usb = false;
				}}><AbbrText text="LSB" interactive={false} /></button
			>
		</div>
		<div class="grp" role="group" aria-label="What the mixer's filter keeps">
			<span class="small">Mixer’s filter keeps</span>
			<button class={['btn', 'small', keep === 'sum' && 'primary']} aria-pressed={keep === 'sum'} onclick={() => (keep = 'sum')}>sum</button>
			<button class={['btn', 'small', keep === 'diff' && 'primary']} aria-pressed={keep === 'diff'} onclick={() => (keep = 'diff')}>difference</button>
		</div>
		<div class="vfo">
			<span class="small"><AbbrText text="VFO" /> <b class="mono">{mhz(vfo)} MHz</b></span>
			<span class="row" style="--gap: 0.35rem">
				<button class="btn small ghost" onclick={() => (vfo = Math.max(4500, vfo - 10))} aria-label="VFO down 10 kilohertz">−10 kHz</button>
				<input type="range" min="4500" max="5500" step="10" bind:value={vfo} aria-label="VFO frequency in kilohertz" />
				<button class="btn small ghost" onclick={() => (vfo = Math.min(5500, vfo + 10))} aria-label="VFO up 10 kilohertz">+10 kHz</button>
			</span>
		</div>
	</div>

	<div class="panel">
		<div class="ptitle"><b>Output of: <AbbrText text={NAMES[probe]} /></b><span class="chip">{power}</span></div>
		<svg viewBox="0 0 {VW} 196" class={[nar.on && 'nar']} role="img" aria-label="Spectrum at the output of the {NAMES[probe]}. {said}">
			{#each [0, -20, -40, -60] as db (db)}
				<line x1={L} y1={Y(db)} x2={R} y2={Y(db)} class="grid" />
				<text x={L - 6} y={Y(db) + 4} class="tick" text-anchor="end">{db}</text>
			{/each}
			<text x="13" y={(T + B) / 2} class="axl" text-anchor="middle" transform="rotate(-90 13 {(T + B) / 2})">level (dB)</text>
			{#each axis.ticks as t (t)}
				<text x={X(t)} y={B + 16} class="tick" text-anchor="middle">{axis.fmt(t)}</text>
			{/each}
			<text x={(L + R) / 2} y={B + 34} class="axl" text-anchor="middle">{axis.title}</text>

			{#if probe === 'speech'}
				<path d={area(voiceDb, 0, 4, X)} class="sig" />
				<text x={X(1.6)} y={Y(-4)} class="lab">your voice: 0.3–3 kHz</text>
			{:else if probe === 'osc'}
				<line x1={X(9)} y1={Y(-60)} x2={X(9)} y2={Y(0)} class="line" />
				<text x={X(9) + 6} y={Y(-3)} class="lab">9.000 MHz: a steady carrier</text>
			{:else if probe === 'balmod' || probe === 'filter'}
				{#if probe === 'filter'}
					<rect x={XO(passLo)} y={T - 4} width={XO(passHi) - XO(passLo)} height={B - T + 4} class="pass" />
					<text x={(XO(passLo) + XO(passHi)) / 2} y={T - 9} class="lab small-lab" text-anchor="middle">crystal filter, 2.4 kHz wide</text>
				{/if}
				{#each [1, -1] as side (side)}
					{const removed = $derived(probe === 'filter' && side !== keptSide)}
					<path
						d={area((k) => voiceDb(side * k) - (removed ? 50 : probe === 'filter' ? skirt(k) : 0), side > 0 ? 0 : -4, side > 0 ? 4 : 0, XO)}
						class={removed ? 'sig gone' : 'sig'}
					/>
					<text x={XO(side * 1.4)} y={removed ? Y(-50) - 6 : Y(-34)} class={['lab', removed && 'mut']} text-anchor="middle"
						>{removed ? 'removed' : side > 0 ? 'USB' : 'LSB'}</text
					>
				{/each}
				<!-- only the balanced modulator's output shows the leftover carrier: the filter's skirt takes it a further 45 dB down, off the scale -->
				{#if probe === 'balmod'}
					<line x1={XO(0)} y1={Y(-60)} x2={XO(0)} y2={Y(-45)} class="carrier" />
					<circle cx={XO(0)} cy={Y(-45)} r="3" class="cdot" />
					<text x={XO(0)} y={Y(-45) - 8} class="lab orange" text-anchor="middle">carrier: suppressed, −45 dB</text>
				{/if}
			{:else if probe === 'vfo'}
				<line x1={X(vfo / 1000)} y1={Y(-60)} x2={X(vfo / 1000)} y2={Y(0)} class="line" />
				<text x={X(vfo / 1000) + 6} y={Y(-3)} class="lab">VFO {mhz(vfo)} MHz</text>
			{:else}
				{const kd = $derived(keep === 'diff')}
				{#if probe === 'mixer'}
					<rect x={X(out / 1000) - 10} y={T - 4} width="20" height={B - T + 4} class="pass" />
				{/if}
				{#if probe === 'mixer' || kd}
					<line x1={X(diff / 1000)} y1={Y(-60)} x2={X(diff / 1000)} y2={Y(kd ? 0 : -6)} class={kd ? 'line' : 'line gone'} />
					<text x={Math.max(X(diff / 1000), nar.on ? 80 : 0)} y={T - 9} class={['lab', !kd && 'mut']} text-anchor="middle">difference {mhz(diff)} MHz</text>
					{#if !kd}
						<text x={X(diff / 1000) + 7} y={(T + B) / 2} class="lab mut">removed by</text>
						<text x={X(diff / 1000) + 7} y={(T + B) / 2 + 15} class="lab mut">the mixer’s filter</text>
					{/if}
				{/if}
				{#if probe === 'mixer' || !kd}
					<line x1={X(sum / 1000)} y1={Y(-60)} x2={X(sum / 1000)} y2={Y(!kd ? 0 : -6)} class={!kd ? 'line' : 'line gone'} />
					<text x={X(sum / 1000) + 7} y={T + 12} class={['lab', kd && 'mut']}>sum {mhz(sum)} MHz</text>
					{#if kd}
						<text x={X(sum / 1000) + 7} y={(T + B) / 2} class="lab mut">removed by</text>
						<text x={X(sum / 1000) + 7} y={(T + B) / 2 + 15} class="lab mut">the mixer’s filter</text>
					{/if}
				{/if}
			{/if}
		</svg>
		<p class="small said" aria-live="polite"><AbbrText text={said ?? ''} /></p>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={[achieved[m.id] && 'done']}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.hint {
		margin: 0;
	}
	.blk {
		width: 100%;
		min-height: 3.2rem;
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
		font: 600 0.78rem/1.2 var(--font-sans);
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
		background: var(--surface-3);
		color: var(--ink-2);
		cursor: default;
	}
	.probe {
		color: var(--accent-ink);
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.2rem;
		align-items: center;
		margin: 0.6rem 0;
	}
	.grp {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.vfo {
		display: flex;
		flex-direction: column;
		flex: 1 1 260px;
	}
	.vfo input {
		flex: 1;
		min-width: 0;
	}
	.panel {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.75rem;
	}
	.ptitle {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0.3rem auto 0;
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
	.sig {
		fill: var(--series);
		fill-opacity: 0.3;
		stroke: var(--series);
		stroke-width: 2;
	}
	.sig.gone {
		fill: none;
		stroke: var(--muted);
		stroke-dasharray: 4 3;
	}
	.line {
		stroke: var(--series);
		stroke-width: 3;
	}
	.line.gone {
		stroke: var(--muted);
		stroke-dasharray: 4 3;
	}
	.pass {
		fill: var(--accent-soft);
		stroke: var(--accent);
		stroke-dasharray: 3 3;
	}
	.carrier {
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 2 3;
	}
	.cdot {
		fill: var(--series-2);
	}
	.lab {
		font: 700 12.5px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.small-lab {
		font-size: 11.5px;
		fill: var(--accent-ink);
	}
	.lab.mut {
		fill: var(--muted);
		font-weight: 600;
	}
	.lab.orange {
		fill: var(--series-2);
	}
	.said {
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
	.nar .tick,
	.nar .axl {
		font-size: 12px;
	}
	.nar .lab {
		font-size: 13px;
	}
</style>
