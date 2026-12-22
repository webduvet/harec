<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { parseNumber } from '#lib/quiz/format';
	import { BAND_HI, BAND_LO, SWEEP_TOP, dipoleZ, edges2to1, legToF0, sweepRuns, sweepSwr } from '#lib/waves/measurements-meters';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	let leg = $state(19.95);
	let f = $state(3650);
	let loIn = $state('');
	let hiIn = $state('');
	let bwResult = $state<'ok' | 'bad' | 'out' | 'empty' | 'unread' | 'mhz' | 'swapped' | null>(null);
	// the trimming buttons stop here: far enough to push the dip off either end of the band, but never a silly length
	const LEG_MIN = 18.75;
	const LEG_MAX = 20.65;

	const f0 = $derived(legToF0(leg));
	const z = $derived(dipoleZ(f, f0));
	const swr = $derived(sweepSwr(f, f0));
	const edges = $derived(edges2to1(f0));
	const edgesIn = $derived(edges.lo >= BAND_LO && edges.hi <= BAND_HI);

	// chart
	const X = (k: number) => 56 + ((k - BAND_LO) / (BAND_HI - BAND_LO)) * 480;
	const Y = (s: number) => 24 + ((SWEEP_TOP - Math.min(s, SWEEP_TOP)) / 4) * 220;
	const runs = $derived(sweepRuns(f0, X, Y));
	// the 2:1 label sits on the side away from the dip, so the curve never runs through it
	const twoRight = $derived(f0 < (BAND_LO + BAND_HI) / 2);
	const fmtX = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(Math.round(x))} Ω`;
	const swrShown = (s: number) => (s >= 9.95 ? 'above 10' : s.toFixed(1));

	function trim(dm: number) {
		leg = Math.min(LEG_MAX, Math.max(LEG_MIN, Math.round((leg + dm) * 100) / 100));
		bwResult = null;
	}
	function checkBw(e: Event) {
		e.preventDefault();
		const lo = parseNumber(loIn, 'kHz');
		const hi = parseNumber(hiIn, 'kHz');
		if (lo === null || hi === null) {
			const unreadable = (lo === null && loIn.trim()) || (hi === null && hiIn.trim());
			bwResult = unreadable ? 'unread' : 'empty';
			return;
		}
		// an 80 m frequency typed in MHz (3.6 instead of 3600)
		if (lo < 10 && hi < 10) {
			bwResult = 'mhz';
			return;
		}
		if (!edgesIn) {
			bwResult = 'out';
			return;
		}
		const near = (a: number, b: number) => Math.abs(a - edges.lo) <= 10 && Math.abs(b - edges.hi) <= 10;
		bwResult = near(lo, hi) ? 'ok' : near(hi, lo) ? 'swapped' : 'bad';
		if (bwResult === 'ok') achieved.bw = true;
	}

	const MISSIONS = [
		{ id: 'res', text: 'Find the resonance: park the cursor on the lowest SWR (within 5 kHz).', test: () => Math.abs(f - f0) <= 5 },
		{ id: 'bw', text: 'Measure the 2:1 bandwidth: type the two frequencies where the SWR crosses 2.', test: () => false },
		{ id: 'trim', text: 'Trim the antenna so its lowest SWR lands between 3700 and 3760 kHz.', test: () => f0 >= 3700 && f0 <= 3760 }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const note = $derived.by(() => {
		if (Math.abs(z.X) < 8) return 'X is about 0 here: the antenna is resonant. The SWR is lowest, and only the resistance is left.';
		if (z.X > 0) return 'X is positive (inductive): at this frequency the antenna is too long.';
		return 'X is negative (capacitive): at this frequency the antenna is too short.';
	});
</script>

<div class="as">
	<div class="layout">
		<div class="chart">
			<svg viewBox="0 0 560 296" role="img" aria-label="Antenna analyser sweep across the 80 metre band. Lowest SWR at {Math.round(f0)} kilohertz. Cursor at {f} kilohertz: SWR {swrShown(swr)}.">
				<rect x="56" y="24" width="480" height="220" class="plot" />
				<!-- the target zone goes under the grid, so the 2:1 line stays visible across it -->
				<rect x={X(3700)} y="24" width={X(3760) - X(3700)} height="220" class="target" />
				{#each [1.5, 3, 4] as s (s)}
					<line x1="56" y1={Y(s)} x2="536" y2={Y(s)} class="grid" />
				{/each}
				<line x1="56" y1={Y(2)} x2="536" y2={Y(2)} class="two" />
				<text x={twoRight ? 532 : 60} y={Y(2) - 6} text-anchor={twoRight ? 'end' : 'start'} class="two-t">2:1</text>
				{#each [1, 1.5, 2, 3, 4, 5] as s (s)}
					<text x="48" y={Y(s) + 5} text-anchor="end" class="tick">{s}</text>
				{/each}
				{#each [3500, 3550, 3600, 3650, 3700, 3750, 3800] as k (k)}
					<line x1={X(k)} y1="244" x2={X(k)} y2="250" class="axis" />
					<text x={X(k)} y="266" text-anchor="middle" class="tick">{k}</text>
				{/each}
				<text x="296" y="290" text-anchor="middle" class="axis-t">frequency (kHz): the whole 80 m band</text>
				<text x="16" y="134" text-anchor="middle" class="axis-t y-title" transform="rotate(-90 16 134)">SWR</text>
				<text x={(X(3700) + X(3760)) / 2} y="17" text-anchor="middle" class="target-t">target for the dip</text>
				{#each runs.off as r (r)}
					<polyline points={r} class="curve off" />
				{/each}
				{#each runs.on as r (r)}
					<polyline points={r} class="curve" />
				{/each}
				<line x1={X(f)} y1="24" x2={X(f)} y2="244" class="cursor" />
				<circle cx={X(f)} cy={Y(swr)} r="6" class="dot" />
			</svg>
			{#if runs.off.length}
				<p class="tiny muted off-note"><span class="off-k" aria-hidden="true"></span> <span><AbbrText text="Dotted along the top: the SWR there is above 5, off the scale." /></span></p>
			{/if}
		</div>

		<div class="side">
			<div class="readout card flat">
				<span class="eyebrow">Analyser reading</span>
				<span class="mono big">{f} kHz</span>
				<span class="mono"><Abbr t="SWR" /> <b>{swrShown(swr)}</b></span>
				<span class="mono"><abbr title="Resistance">R</abbr> <b>{Math.round(z.R)} Ω</b> · <abbr title="Reactance">X</abbr> <b>{fmtX(z.X)}</b></span>
				<span class="tiny muted">{note}</span>
			</div>
			<label class="small">
				Frequency cursor
				<input type="range" min={BAND_LO} max={BAND_HI} step="5" bind:value={f} aria-label="Analyser frequency in kilohertz" />
			</label>
			<div class="ant card flat">
				<span class="eyebrow">The antenna: a dipole</span>
				<span class="small">Each leg <b class="mono">{leg.toFixed(2)} m</b></span>
				<div class="row" style="--gap: 0.3rem">
					<button type="button" class="btn small" disabled={leg <= LEG_MIN} onclick={() => trim(-0.1)}>Shorten each leg 10 cm</button>
					<button type="button" class="btn small" disabled={leg >= LEG_MAX} onclick={() => trim(0.1)}>Lengthen each leg 10 cm</button>
				</div>
				{#if leg <= LEG_MIN || leg >= LEG_MAX}
					<span class="tiny muted" aria-live="polite">That is as {leg <= LEG_MIN ? 'short' : 'long'} as this antenna goes: trim the other way.</span>
				{/if}
			</div>
		</div>
	</div>

	<form class="bw" onsubmit={checkBw}>
		<span class="small"><b>2:1 bandwidth:</b> the <Abbr t="SWR" /> is below 2 from</span>
		<span class="num">
			<input class="mono" bind:value={loIn} inputmode="decimal" autocomplete="off" aria-label="Lower 2 to 1 frequency in kilohertz" />
			<NumberNote text={loIn} unit="kHz" />
		</span>
		<span class="small">to</span>
		<span class="num">
			<input class="mono" bind:value={hiIn} inputmode="decimal" autocomplete="off" aria-label="Upper 2 to 1 frequency in kilohertz" />
			<NumberNote text={hiIn} unit="kHz" />
		</span>
		<span class="small">kHz</span>
		<button class="btn small primary">Check</button>
	</form>
	<p class="small" aria-live="polite">
		{#if bwResult === 'empty'}<span class="bad"><AbbrText text="Type both frequencies first: where the SWR crosses 2 below the dip, and where it crosses 2 above it." /></span>
		{:else if bwResult === 'unread'}<span class="bad">I couldn’t read one of those frequencies: see the note under the box.</span>
		{:else if bwResult === 'mhz'}<span class="bad">Those look like MHz. This box wants kHz: 1 MHz = 1000 kHz, so 3.5 MHz is 3500 kHz.</span>
		{:else if bwResult === 'swapped'}<span class="bad">Both numbers are right, but the wrong way round: the lower frequency goes in the first box.</span>
		{:else if bwResult === 'ok'}<span class="good">✓ Right: about {Math.round(edges.lo)} to {Math.round(edges.hi)} kHz, a bandwidth of about {Math.round(edges.hi - edges.lo)} kHz.</span>
		{:else if bwResult === 'bad'}<span class="bad"><AbbrText text="Not quite. Slide the cursor until the SWR reads 2.0, on each side of the dip." /></span>
		{:else if bwResult === 'out'}<span class="bad">At the moment one edge is outside the band, so the analyser can’t show it. Trim the antenna until both crossings are on the screen.</span>{/if}
	</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(210px, 1fr);
		gap: 1rem;
		align-items: start;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.plot {
		fill: var(--surface);
		stroke: var(--line-strong);
	}
	.grid {
		stroke: var(--line);
	}
	.two {
		stroke: var(--ink-2);
		stroke-dasharray: 6 4;
		stroke-width: 1.5;
	}
	.two-t {
		font: 700 14px var(--font-sans);
		fill: var(--ink-2);
	}
	.tick {
		font: 600 13px var(--font-mono);
		fill: var(--muted);
	}
	.axis {
		stroke: var(--muted);
	}
	.axis-t {
		font: 600 14px var(--font-sans);
		fill: var(--muted);
	}
	.target {
		fill: var(--ok-soft);
	}
	.target-t {
		font: 700 13px var(--font-sans);
		fill: var(--ok);
	}
	.curve {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.curve.off {
		stroke-width: 2;
		stroke-dasharray: 2 5;
		stroke-opacity: 0.6;
	}
	.off-note {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin: 0.35rem 0 0;
	}
	.off-k {
		display: inline-block;
		width: 22px;
		border-top: 2px dotted var(--series);
		opacity: 0.7;
	}
	.cursor {
		stroke: var(--ink-2);
		stroke-dasharray: 4 4;
		stroke-width: 1.5;
	}
	.dot {
		fill: var(--series-2);
		stroke: var(--surface);
		stroke-width: 2;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.side label {
		display: flex;
		flex-direction: column;
	}
	.readout,
	.ant {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.6rem 0.75rem;
	}
	.big {
		font-size: 1.2rem;
		font-weight: 700;
	}
	.bw {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4rem;
		margin-top: 0.8rem;
	}
	.bw input {
		width: 5.5rem;
	}
	.num {
		display: inline-block;
		max-width: 16rem;
	}
	.num input {
		display: block;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.5rem 0 0.25rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 700px) {
		.layout {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 480px) {
		/* the chart shrinks to about half size on a phone: keep its numbers readable */
		.tick {
			font-size: 19px;
		}
		.axis-t,
		.two-t {
			font-size: 19px;
		}
		.target-t {
			font-size: 17px;
		}
		.y-title {
			display: none;
		}
	}
</style>
