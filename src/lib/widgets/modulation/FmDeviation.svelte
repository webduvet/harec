<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { plotPath } from '#lib/waves/wave';
	import { carson, fmIndex, fmLines, fmPowerWithin } from '#lib/waves/modulation-math';

	const w = useWidget();

	type Band = '2m' | '70cm';
	const BANDS: { id: Band; name: string; spacing: number }[] = [
		{ id: '2m', name: '2 m (12.5 kHz channels)', spacing: 12.5 },
		{ id: '70cm', name: '70 cm (25 kHz channels)', spacing: 25 }
	];
	let band = $state<Band>('2m');
	let dev = $state(1.5);
	let fmod = $state(1);

	const spacing = $derived(BANDS.find((b) => b.id === band)!.spacing);
	const bw = $derived(carson(dev, fmod));
	const index = $derived(fmIndex(dev, fmod));
	const lines = $derived(fmLines(dev, fmod, 0.01));
	const inside = $derived(fmPowerWithin(dev, fmod, bw));
	const splash = $derived(bw > spacing);
	const n = (v: number) => String(+v.toFixed(2));

	// panel 1: frequency against time, 0…4 ms
	const TX0 = 64;
	const TX1 = 508;
	const TY = (k: number) => 92 - k * 9; // ±8 kHz → ±72 px
	const XT = (ms: number) => TX0 + (ms / 4) * (TX1 - TX0);
	const swing = $derived(plotPath((ms) => dev * Math.sin(2 * Math.PI * fmod * ms), 0, 4, XT, TY, 800));

	// panel 2: spectrum, ±20 kHz
	const SX0 = 20;
	const SX1 = 540;
	const SB = 172;
	const STOP = 56;
	const XS = (k: number) => SX0 + ((k + 20) / 40) * (SX1 - SX0);
	const YA = (a: number) => SB - a * (SB - STOP);
	const clampX = (k: number) => XS(Math.max(-20, Math.min(20, k)));

	const MISSIONS = [
		{ id: 'swing', text: 'Make the frequency swing exactly ±5 kHz.', test: () => dev === 5 },
		{ id: 'pitch', text: 'Find the audio pitch that puts the spectrum lines 2 kHz apart.', test: () => fmod === 2 },
		{ id: 'vhf', text: 'Standard 2 m voice: 2.5 kHz deviation with audio up to 3 kHz, inside your channel.', test: () => band === '2m' && dev === 2.5 && fmod === 3 },
		{ id: 'uhf', text: 'Standard 70 cm voice: 5 kHz deviation with audio up to 3 kHz.', test: () => band === '70cm' && dev === 5 && fmod === 3 },
		{ id: 'splash', text: 'On 2 m, over-deviate until you splash into the next channel.', test: () => band === '2m' && splash }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const ms of MISSIONS) if (!achieved[ms.id] && ms.test()) achieved[ms.id] = true;
		if (MISSIONS.every((ms) => achieved[ms.id])) w.complete();
	});
</script>

<div class="fmd">
	<div class="row bands" style="--gap: 0.4rem" role="group" aria-label="Band">
		{#each BANDS as b (b.id)}
			<button class={['btn', 'small', band === b.id && 'primary']} aria-pressed={band === b.id} onclick={() => (band = b.id)}>{b.name}</button>
		{/each}
	</div>
	<div class="controls">
		<label>
			<span class="small">Loudness → peak deviation <b class="mono">{n(dev)} kHz</b></span>
			<input type="range" min="0.5" max="8" step="0.5" bind:value={dev} aria-label="Peak deviation {n(dev)} kilohertz" />
		</label>
		<label>
			<span class="small">Highest audio pitch <b class="mono">{n(fmod)} kHz</b></span>
			<input type="range" min="0.5" max="3" step="0.5" bind:value={fmod} aria-label="Highest audio frequency {n(fmod)} kilohertz" />
		</label>
	</div>

	<figure>
		<figcaption class="cap">The transmitter’s frequency, moment by moment · kHz from the channel centre, against time in ms</figcaption>
		<svg viewBox="0 0 560 188" role="img" aria-label="Frequency swinging plus and minus {n(dev)} kilohertz around the channel centre, {n(fmod)} thousand times a second">
			{#each [-8, -6, -4, -2, 0, 2, 4, 6, 8] as k (k)}
				<line x1={TX0} y1={TY(k)} x2={TX1} y2={TY(k)} class={['grid', k === 0 && 'zero']} />
				<text x={TX0 - 6} y={TY(k) + 4} class={['tick', (k % 4 !== 0 || Math.abs(k) === 8) && 'minor']} text-anchor="end">{k > 0 ? `+${k}` : k}</text>
			{/each}
			<line x1={TX0} y1={TY(dev)} x2={TX1} y2={TY(dev)} class="devline" />
			<line x1={TX0} y1={TY(-dev)} x2={TX1} y2={TY(-dev)} class="devline" />
			<path d={swing} class="trace" />
			<text x={TX1 + 4} y={TY(dev) + 4} class="lab">+{n(dev)}</text>
			<text x={TX1 + 4} y={TY(-dev) + 4} class="lab">−{n(dev)}</text>
			{#each [0, 1, 2, 3, 4] as ms (ms)}
				<text x={XT(ms)} y="182" class="tick" text-anchor={ms === 4 ? 'end' : 'middle'}>{ms}</text>
			{/each}
		</svg>
		<p class="tiny muted">Dashed lines: the peak deviation, ±{n(dev)} kHz, set by how loud you are. The trace goes up and down {n(fmod * 1000)} times a second: the pitch.</p>
	</figure>

	<figure>
		<figcaption class="cap">Spectrum: lines {n(fmod)} kHz apart · offset from the channel centre in kHz</figcaption>
		<svg viewBox="0 0 560 210" role="img" aria-label="Spectrum with {lines.length} lines {n(fmod)} kilohertz apart. Carson bandwidth {n(bw)} kilohertz. {splash ? 'Splashing into the next channel.' : 'Inside the channel.'}">
			<rect x={XS(-spacing / 2)} y={STOP - 12} width={XS(spacing / 2) - XS(-spacing / 2)} height={SB - STOP + 12} class="chan" />
			{#each [-1, 1] as side (side)}
				{const a = $derived(clampX(side * (spacing / 2)))}
				{const b = $derived(clampX(side * (spacing * 1.5)))}
				<rect x={Math.min(a, b)} y={STOP - 12} width={Math.abs(b - a)} height={SB - STOP + 12} class={['next', splash && 'hit']} />
				<text x={(a + b) / 2} y={STOP + 6} class="small-l" text-anchor="middle">next channel</text>
			{/each}
			<text x={XS(0)} y={SB + 34} class="lab" text-anchor="middle">your channel: {spacing} kHz</text>
			{#each lines as l (l.k)}
				{#if Math.abs(l.offset) <= 20}
					<line x1={XS(l.offset)} y1={SB} x2={XS(l.offset)} y2={YA(l.amp)} class={l.k === 0 ? 'car' : 'sb'} />
				{/if}
			{/each}
			<line x1={SX0} y1={SB} x2={SX1} y2={SB} class="axis" />
			{#each [-20, -15, -10, -5, 0, 5, 10, 15, 20] as k (k)}
				<text x={XS(k)} y={SB + 16} class="tick" text-anchor={k === 20 ? 'end' : k === -20 ? 'start' : 'middle'}>{k > 0 ? `+${k}` : k}</text>
			{/each}
			<!-- Carson bracket -->
			<line x1={clampX(-bw / 2)} y1="30" x2={clampX(bw / 2)} y2="30" class="bracket" />
			<line x1={clampX(-bw / 2)} y1="24" x2={clampX(-bw / 2)} y2="36" class="bracket" />
			<line x1={clampX(bw / 2)} y1="24" x2={clampX(bw / 2)} y2="36" class="bracket" />
			<text x={XS(0)} y="18" class="lab" text-anchor="middle">Carson: 2 × ({n(dev)} + {n(fmod)}) = {n(bw)} kHz</text>
			{#if splash}<text x={XS(0)} y={STOP + 26} class="warn" text-anchor="middle">splashing into the next channel!</text>{/if}
			<text x="4" y="14" class="small-l">strength ↑</text>
		</svg>
		<p class="tiny muted">
			Line heights: strength compared with the unmodulated carrier. Blue: the carrier line. Orange: sidebands, one audio pitch apart. Carson’s width holds {Math.round(inside * 1000) / 10} % of the power here; the faint
			lines outside it are the rest.
		</p>
	</figure>

	<p class="small mono readout">
		deviation {n(dev)} kHz · highest audio {n(fmod)} kHz · index m = {n(dev)} ÷ {n(fmod)} = {index.toFixed(2)} · Carson bandwidth {n(bw)} kHz
	</p>
	<p class={['small', 'status', splash ? 'bad' : 'good']} aria-live="polite">
		{splash
			? `${n(bw)} kHz is wider than the ${spacing} kHz channel: you would interfere with the stations next to you. Talk more quietly (less deviation).`
			: `${n(bw)} kHz fits inside the ${spacing} kHz channel.`}
	</p>

	<ul class="missions">
		{#each MISSIONS as ms (ms.id)}
			<li class={{ done: achieved[ms.id] }}><span aria-hidden="true">{achieved[ms.id] ? '✓' : '○'}</span> {ms.text}</li>
		{/each}
	</ul>
</div>

<style>
	.bands {
		flex-wrap: wrap;
		margin-bottom: 0.5rem;
	}
	.controls {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}
	.controls label {
		display: flex;
		flex-direction: column;
	}
	figure {
		margin: 0.6rem 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	figure p {
		margin: 0.25rem 0 0;
	}
	.cap {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
	}
	svg {
		width: 100%;
		display: block;
	}
	.grid {
		stroke: var(--line);
	}
	.grid.zero {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 12px var(--font-mono);
		fill: var(--muted);
	}
	.lab {
		font: 700 13px var(--font-sans);
		fill: var(--ink);
	}
	.small-l {
		font: 600 12px var(--font-sans);
		fill: var(--muted);
	}
	.warn {
		font: 700 14px var(--font-sans);
		fill: var(--bad);
	}
	.devline {
		stroke: var(--series-2);
		stroke-width: 1.5;
		stroke-dasharray: 6 4;
	}
	.trace {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.2;
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.chan {
		fill: var(--ok-soft);
		stroke: var(--ok);
		stroke-width: 1;
	}
	.next {
		fill: none;
		stroke: var(--line-strong);
		stroke-dasharray: 4 3;
	}
	.next.hit {
		fill: var(--bad-soft);
		stroke: var(--bad);
	}
	.car {
		stroke: var(--series);
		stroke-width: 4;
	}
	.sb {
		stroke: var(--series-2);
		stroke-width: 3;
	}
	.bracket {
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.readout {
		margin: 0.4rem 0;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.4rem 0;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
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
	@media (max-width: 640px) {
		.controls {
			grid-template-columns: 1fr;
		}
		/* the pictures shrink to about half size on a phone: keep their words readable */
		.tick {
			font-size: 17px;
		}
		.tick.minor {
			display: none;
		}
		.lab,
		.warn {
			font-size: 19px;
		}
		.small-l {
			font-size: 16px;
		}
	}
</style>
