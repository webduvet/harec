<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { frontEnd20m, ifOf, imageOf, loFor, type Side } from '#lib/radio/receivers-maths';
	import { plotPath } from '#lib/waves/wave';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const WANTED = 14200; // kHz
	const BCAST = 15110; // kHz: the broadcaster that breaks through

	let side = $state<Side>('above');
	let ifk = $state<455 | 10700>(455);
	let filter = $state(false);
	let test = $state(13000);
	let found = $state<Record<string, boolean>>({});

	const setup = (sd: Side, k: 455 | 10700) => {
		const eff: Side = k === 10700 ? 'above' : sd;
		return { eff, lo: loFor(WANTED, k, eff), image: imageOf(WANTED, k, eff), key: `${eff}-${k}` };
	};
	const wide = $derived(ifk === 10700);
	const cur = $derived(setup(side, ifk));
	const effSide = $derived(cur.eff);
	const lo = $derived(cur.lo);
	const image = $derived(cur.image);
	const key = $derived(cur.key);
	const VIEW = { 455: [12500, 16000], 10700: [10000, 40000] } as const;
	const STEP = { 455: 5, 10700: 100 } as const;
	const view = $derived(VIEW[ifk]);
	const step = $derived(STEP[ifk]);
	const testDiff = $derived(ifOf(lo, test));
	const testHits = $derived(testDiff === ifk);
	const rejection = $derived(filter ? -frontEnd20m(image / 1000) : 0);
	const bcastOnImage = $derived(image === BCAST);
	const imageShown = $derived(wide || found[key]);
	/** the broadcaster's frequency stays a mystery until the first image is found */
	const bcastShown = $derived(wide || found['above-455']);

	/** after anything that moves the test signal, the LO or the IF: note an image that has just been found */
	function look() {
		const c = setup(side, ifk);
		if (ifOf(c.lo, test) === ifk && test === c.image) found[c.key] = true;
	}
	function setTest(v: number) {
		test = v;
		look();
	}
	function setSide(sd: Side) {
		side = sd;
		look();
	}
	/** switching the IF changes the scale: keep the test signal on it, on the new step */
	function setIf(k: 455 | 10700) {
		ifk = k;
		const [a, b] = VIEW[k];
		test = Math.round(Math.max(a, Math.min(b, test)) / STEP[k]) * STEP[k];
		look();
	}

	// the drawing is as wide as its box (1 unit = 1 px), so its text stays readable on a phone
	let cw = $state(640);
	const VW = $derived(Math.max(280, Math.min(640, Math.round(cw))));
	const narrow = $derived(VW < 520);
	const X0 = 30;
	const X1 = $derived(VW - 30);
	const AXY = 206;
	const X = $derived((k: number) => X0 + ((k - view[0]) / (view[1] - view[0])) * (X1 - X0));
	const dbY = (db: number) => 50 + (Math.min(60, -db) / 60) * (AXY - 50);
	const ticks = $derived(
		wide
			? narrow
				? [10000, 20000, 30000, 40000]
				: [10000, 15000, 20000, 25000, 30000, 35000, 40000]
			: narrow
				? [13000, 14000, 15000, 16000]
				: [12500, 13000, 13500, 14000, 14500, 15000, 15500, 16000]
	);
	const filterPath = $derived(
		filter ? plotPath((f) => dbY(frontEnd20m(f / 1000)), view[0], view[1], X, (y) => y, 500) + ` L${X1} ${AXY} L${X0} ${AXY} Z` : ''
	);
	const mhz = (k: number) => (k / 1000).toFixed(3);
	const span = (k: number) => (k >= 1000 ? `${(k / 1000).toFixed(1)} MHz` : `${k} kHz`);
	// image label goes on the LO side of its line, or leftwards when it would run off the right edge
	const loLeft = $derived(lo > image || X(image) > X1 - 100);
	const arrowY = 74;
	// zoomed out on a phone everything near 14 MHz is a few pixels apart: drop the labels the legend already covers
	const crowded = $derived(narrow && wide);

	function nudge(k: number) {
		setTest(Math.max(view[0], Math.min(view[1], test + k)));
	}

	const MISSIONS = [
		{ id: 'find', text: 'LO above, IF 455 kHz: slide the test signal until a second frequency, not your own, lands on the IF.', test: () => found['above-455'] },
		{ id: 'below', text: 'Put the LO below your signal and find the new image.', test: () => found['below-455'] },
		{ id: 'reject', text: 'Get at least 40 dB of image rejection, so whatever sits on the image is silenced.', test: () => rejection >= 40 }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const bcastLevel = $derived(bcastOnImage ? Math.max(0, 100 - rejection * 2.2) : 0);
	const ariaLabel = $derived(
		`Wanted station 14.2 megahertz, local oscillator ${mhz(lo)} megahertz, ${imageShown ? `image at ${mhz(image)} megahertz` : 'image not found yet'}. Test signal at ${mhz(test)} megahertz${testHits ? ', landing on the IF' : ''}. ${filter ? `Front-end filter on, image rejection ${rejection.toFixed(0)} decibels.` : 'Front-end filter off.'}`
	);
</script>

<div class="ih">
	<p class="small story">
		You’re listening to a station on <b>14.200 MHz</b>. Music from a shortwave broadcaster keeps breaking through, although no broadcaster is
		anywhere near your dial. Hunt down where it gets in, then cure it.
	</p>

	<div class="opts">
		<div class="seg" role="group" aria-label="Local oscillator side">
			<button class={['btn', 'small', effSide === 'above' && 'primary']} onclick={() => setSide('above')} aria-pressed={effSide === 'above'}><span><AbbrText text="LO above" interactive={false} /></span></button>
			<button class={['btn', 'small', effSide === 'below' && 'primary']} onclick={() => setSide('below')} aria-pressed={effSide === 'below'} disabled={wide}>
				<span><AbbrText text="LO below" interactive={false} /></span>
			</button>
		</div>
		<div class="seg" role="group" aria-label="Intermediate frequency">
			<button class={['btn', 'small', ifk === 455 && 'primary']} onclick={() => setIf(455)} aria-pressed={ifk === 455}><span><AbbrText text="IF 455 kHz" interactive={false} /></span></button>
			<button class={['btn', 'small', ifk === 10700 && 'primary']} onclick={() => setIf(10700)} aria-pressed={ifk === 10700}><span><AbbrText text="IF 10.7 MHz" interactive={false} /></span></button>
		</div>
		<label class="row tog" style="--gap: 0.4rem"><input type="checkbox" bind:checked={filter} /> <span class="small">Front-end filter (before the mixer)</span></label>
	</div>
	{#if wide}<p class="tiny muted note"><AbbrText text="With a 10.7 MHz IF this receiver keeps its LO above the signal (below would be under 4 MHz)." /></p>{/if}

	<div bind:clientWidth={cw}>
	<svg viewBox="0 0 {VW} 250" role="img" aria-label={ariaLabel}>
		{#if filter}
			<path d={filterPath} class="filt" />
			<text x={X(14175) + (crowded ? 10 : 0)} y="44" class="filt-t" text-anchor={crowded ? 'start' : 'middle'}>front-end filter</text>
			{#each [0, -20, -40, -60] as db (db)}
				<text x={VW - 2} y={dbY(db) + 4} class="tick" text-anchor="end">{db === 0 ? '0 dB' : `${db}`}</text>
			{/each}
		{/if}
		<line x1={X0} y1={AXY} x2={X1} y2={AXY} class="axis" />
		{#each ticks as t (t)}
			<line x1={X(t)} y1={AXY} x2={X(t)} y2={AXY + 4} class="axis" />
			<text x={X(t)} y={AXY + 17} class="tick" text-anchor="middle">{wide ? t / 1000 : (t / 1000).toFixed(1)}</text>
		{/each}
		<text x={X1} y={AXY + 32} class="tick" text-anchor="end">MHz{wide ? ' (zoomed out)' : ''}</text>

		<!-- the broadcaster and you -->
		{#if bcastShown && BCAST >= view[0] && BCAST <= view[1]}
			<rect x={X(BCAST) - 3} y={AXY - 120} width="6" height="120" rx="2" class="bc" />
			<text visibility={crowded ? 'hidden' : 'visible'} x={X(BCAST) + (narrow ? 0 : 7)} y={AXY - (narrow ? 126 : 80)} class="bc-t" text-anchor={narrow ? 'middle' : 'start'}>broadcaster</text>
		{/if}
		<rect x={X(WANTED) - 3} y={AXY - 70} width="6" height="70" rx="2" class="you" />
		<text x={X(WANTED) - 6} y={AXY - 60} class="you-t" text-anchor="end">you</text>

		<!-- the LO and the two equal distances -->
		<line x1={X(lo)} y1="24" x2={X(lo)} y2={AXY} class="lo" />
		<text x={X(lo)} y="18" class="lo-t" text-anchor="middle">LO {mhz(lo)}</text>
		<line x1={X(lo)} y1={arrowY} x2={X(WANTED)} y2={arrowY} class="dist" />
		<text x={(X(lo) + X(WANTED)) / 2} y={arrowY - 5} class="dist-t" text-anchor="middle">{span(ifk)}</text>
		{#if imageShown}
			<line x1={X(lo)} y1={arrowY} x2={X(image)} y2={arrowY} class="dist" />
			<text x={(X(lo) + X(image)) / 2} y={arrowY - 5} class="dist-t" text-anchor="middle">{span(ifk)}</text>
			<line x1={X(image)} y1={arrowY + 8} x2={X(image)} y2={AXY} class="img" />
			<text x={X(image) + (loLeft ? -9 : 9)} y={arrowY + 26} class="img-t" text-anchor={loLeft ? 'end' : 'start'}>image{narrow ? '' : ` ${mhz(image)}`}</text>
		{/if}

		<!-- the test signal -->
		<line x1={X(test)} y1="96" x2={X(test)} y2={AXY} class={['test', testHits && 'hit']} />
		<polygon points="{X(test) - 6},88 {X(test) + 6},88 {X(test)},97" class={['testm', testHits && 'hit']} />
		{#if !crowded}<text x={X(test)} y="84" class="test-t" text-anchor="middle">test</text>{/if}
	</svg>
	</div>
	<p class="tiny muted legend">
		<span><svg class="sw" viewBox="0 0 22 8" aria-hidden="true"><line x1="0" y1="4" x2="22" y2="4" class="you-k" /></svg> your station</span>
		<span><svg class="sw" viewBox="0 0 22 8" aria-hidden="true"><line x1="0" y1="4" x2="22" y2="4" class="bc-k" /></svg> broadcaster</span>
		<span><svg class="sw" viewBox="0 0 22 8" aria-hidden="true"><line x1="0" y1="4" x2="22" y2="4" class="lo" /></svg> local oscillator</span>
		<span><svg class="sw" viewBox="0 0 22 8" aria-hidden="true"><line x1="0" y1="4" x2="22" y2="4" class="img" /></svg> image</span>
		<span><svg class="sw" viewBox="0 0 22 8" aria-hidden="true"><line x1="0" y1="4" x2="22" y2="4" class="test" /></svg> test signal</span>
	</p>

	<label class="testc">
		<span class="small">Test signal <b class="mono">{mhz(test)} MHz</b></span>
		<input
			type="range"
			min={view[0]}
			max={view[1]}
			{step}
			value={test}
			oninput={(e) => setTest(Number(e.currentTarget.value))}
			aria-label="Test signal frequency in kilohertz"
		/>
	</label>
	<div class="row" style="--gap: 0.3rem">
		<button class="btn small" onclick={() => nudge(-20 * step)}>−{span(20 * step)}</button>
		<button class="btn small" onclick={() => nudge(-step)}>−{span(step)}</button>
		<button class="btn small" onclick={() => nudge(step)}>+{span(step)}</button>
		<button class="btn small" onclick={() => nudge(20 * step)}>+{span(20 * step)}</button>
	</div>

	<div class="read" aria-live="polite">
		<p class="small mono">
			Test: |{mhz(lo)} − {mhz(test)}| = {mhz(testDiff)} MHz <AbbrText text={testHits ? '= the IF ✓' : '(not the IF)'} />
		</p>
		{#if testHits && test === WANTED}
			<p class="small">That’s your own station, of course. Is there another frequency that does the same?</p>
		{:else if testHits}
			<p class="small good">
				Found it: {mhz(test)} MHz also lands on the {span(ifk)} <AbbrText text="IF" />. It sits {span(ifk)} on the other side of the <AbbrText text="LO" />, a mirror image of your
				station. {bcastOnImage ? 'And that is exactly where the broadcaster is: it is getting in on the image!' : ''}
			</p>
		{/if}
		<p class="small">
			<b>Image rejection: {rejection.toFixed(0)} dB.</b>
			{#if !filter}
				Nothing before the mixer stops the image, so anything on {imageShown ? `${mhz(image)} MHz` : 'it (wherever it is)'} is heard as well as
				your station.
			{:else if rejection < 40}
				The filter only dents a signal on {imageShown ? `${mhz(image)} MHz` : 'the image'}: it is too close to the band the filter must let
				through.
			{:else}
				The image is far from the band, and the filter crushes it.
			{/if}
		</p>
		<div class="meter" aria-hidden="true">
			<div class="fill" style:width="{Math.min(100, (rejection / 70) * 100)}%"></div>
			<div class="goal" style:left="{(40 / 70) * 100}%"><span>40 dB</span></div>
		</div>
		<p class="small">
			<b>The broadcaster:</b>
			{#if bcastOnImage && !imageShown}
				{bcastLevel > 8 ? `${filter ? 'weaker, but ' : ''}still breaking through. Where does it get in?` : 'cut so far that you no longer hear it.'}
			{:else if bcastOnImage}
				{bcastLevel > 8 ? `on the image, ${filter ? 'weakened but ' : ''}still heard under your station.` : 'on the image, but cut so far that you no longer hear it.'}
			{:else}
				no longer on the image, so it’s gone. {rejection < 40
					? `But anything transmitting on ${imageShown ? `${mhz(image)} MHz` : 'the new image (wherever that is)'} would now break through instead.`
					: ''}
			{/if}
		</p>
		<div class="hear" aria-hidden="true">
			<span class="tiny">You hear the broadcaster:</span>
			<div class="hbar"><div class="hfill" style:width="{bcastLevel}%"></div></div>
		</div>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.story {
		margin: 0 0 0.6rem;
		padding: 0.5rem 0.7rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1rem;
		align-items: center;
	}
	.seg {
		display: flex;
		gap: 0.25rem;
	}
	.note {
		margin: 0.3rem 0 0;
	}
	svg {
		width: 100%;
		max-width: 680px;
		display: block;
		margin: 0.75rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.filt {
		fill: var(--accent-soft);
		stroke: var(--accent);
		stroke-width: 1.5;
		opacity: 0.85;
	}
	.filt-t {
		font: 700 11.5px var(--font-sans);
		fill: var(--accent-ink);
	}
	.you {
		fill: var(--series);
	}
	.you-t {
		font: 700 12px var(--font-sans);
		fill: var(--series);
	}
	.bc {
		fill: var(--ink-2);
		opacity: 0.75;
	}
	.bc-t {
		font: 700 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.lo {
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	.lo-t {
		font: 700 12px var(--font-mono);
		fill: var(--series-2);
	}
	.dist {
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.dist-t {
		font: 700 11.5px var(--font-mono);
		fill: var(--ink-2);
	}
	.img {
		stroke: var(--bad);
		stroke-width: 2.5;
		stroke-dasharray: 10 3 2 3;
	}
	.img-t {
		font: 700 12px var(--font-mono);
		fill: var(--bad);
	}
	.test {
		stroke: var(--series-3);
		stroke-width: 2;
		stroke-dasharray: 2 3;
	}
	.testm {
		fill: var(--series-3);
	}
	.test.hit {
		stroke-width: 3;
	}
	.test-t {
		font: 700 11px var(--font-sans);
		fill: var(--series-3);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.3rem 0.9rem;
		margin: 0.35rem 0;
	}
	svg.sw {
		display: inline-block;
		width: 22px;
		height: 8px;
		max-width: none;
		margin: 0 0.2rem 0 0;
		vertical-align: middle;
		background: none;
		border-radius: 0;
	}
	.you-k {
		stroke: var(--series);
		stroke-width: 5;
	}
	.bc-k {
		stroke: var(--ink-2);
		stroke-width: 5;
		opacity: 0.75;
	}
	.testc {
		display: flex;
		flex-direction: column;
		margin-top: 0.4rem;
	}
	.read {
		margin-top: 0.6rem;
		padding: 0.5rem 0.75rem;
		background: var(--info-soft);
		border-radius: var(--radius-sm);
	}
	.read p {
		margin: 0.25rem 0;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.meter,
	.hbar {
		position: relative;
		height: 10px;
		background: var(--surface);
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		margin: 0.3rem 0 1.1rem;
	}
	.fill {
		height: 100%;
		background: var(--ok);
		border-radius: 999px;
	}
	.goal {
		position: absolute;
		top: -3px;
		bottom: -3px;
		border-left: 2px solid var(--ink);
	}
	.goal span {
		position: absolute;
		top: 14px;
		left: -1.2rem;
		font: 700 0.7rem var(--font-mono);
		white-space: nowrap;
	}
	.hear {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.6rem;
		align-items: center;
	}
	.hbar {
		margin: 0;
	}
	.hfill {
		height: 100%;
		background: var(--ink-2);
		border-radius: 999px;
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
