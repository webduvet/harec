<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed } from '#lib/quiz/rng';
	import { PLACES, FIRST_DECK, placeByName, type Place, type Region } from '#lib/content/data/regulations';
	import { LAND, MAP_H, MAP_W, REGION_BORDERS, REGION_SHAPES, project } from '#lib/content/data/regulations-map';

	const w = useWidget();
	const uid = $props.id();
	const DECK = 12;
	const MAX_MISSES = 2;
	const REGIONS: Region[] = [1, 2, 3];
	const COLOUR: Record<Region, string> = { 1: 'var(--series)', 2: 'var(--series-2)', 3: 'var(--series-3)' };
	// ocean spots inside each Region for its big label
	const LABEL_AT: Record<Region, [number, number]> = { 1: project(-5, -30), 2: project(-105, -15), 3: project(80, -25) };

	let queue = $state<string[]>([...FIRST_DECK]);
	let placed = $state<Place[]>([]);
	let misses = $state(0);
	let peeked = $state(false);
	let feedback = $state<{ ok: boolean; text: string } | null>(null);

	const current = $derived(queue.length ? placeByName(queue[0]) : null);
	const finished = $derived(queue.length === 0);
	const revealed = $derived(finished || peeked);
	// a missed place goes to the back of the queue, so every name is either placed or still queued
	const total = $derived(placed.length + queue.length);
	const passed = $derived(finished && misses <= MAX_MISSES && !peeked);

	$effect(() => {
		if (passed) w.complete();
	});

	function answer(r: Region) {
		const p = current;
		if (!p) return;
		if (r === p.region) {
			placed = [...placed, p];
			queue = queue.slice(1);
			feedback = { ok: true, text: `✓ ${p.name} is Region ${p.region}. ${p.why}` };
		} else {
			misses++;
			queue = [...queue.slice(1), p.name];
			feedback = { ok: false, text: `✗ Not Region ${r}. ${p.name} is Region ${p.region}. ${p.why} It goes to the back of the deck.` };
		}
	}

	function newDeck() {
		const rng = makeRng(randomSeed());
		const traps = rng.sample(
			PLACES.filter((p) => p.trap),
			rng.int(3, 4)
		);
		const rest = rng.sample(
			PLACES.filter((p) => !p.trap),
			DECK - traps.length
		);
		queue = rng.shuffle([...traps, ...rest]).map((p) => p.name);
		placed = [];
		misses = 0;
		peeked = false;
		feedback = null;
	}

	// on a phone the map scrolls sideways: keep the place being sorted in view
	let scroller = $state<HTMLDivElement>();
	$effect(() => {
		const el = scroller;
		if (!el || !current || el.scrollWidth <= el.clientWidth) return;
		const [x] = project(current.lon, current.lat);
		el.scrollTo({ left: (x / MAP_W) * el.scrollWidth - el.clientWidth / 2, behavior: 'smooth' });
	});

	function labelPos(p: Place): { x: number; y: number; anchor: 'start' | 'end' | 'middle' } {
		const [x, y] = project(p.lon, p.lat);
		switch (p.label) {
			case 'l':
				return { x: x - 11, y: y + 4, anchor: 'end' };
			case 'a':
				return { x: x + 4, y: y - 11, anchor: 'middle' };
			case 'b':
				return { x, y: y + 19, anchor: 'middle' };
			default:
				return { x: x + 11, y: y + 4, anchor: 'start' };
		}
	}
</script>

<div class="rs">
	<div class="deal">
		{#if current}
			<p class="eyebrow">Place {placed.length + 1} of {total}</p>
			<p class="name">{current.name}</p>
			<div class="row picks" style="--gap: 0.5rem" role="group" aria-label="Which ITU Region is {current.name} in?">
				{#each REGIONS as r (r)}
					<button class="btn pick" style="--c: {COLOUR[r]}" onclick={() => answer(r)}><span class="ring" aria-hidden="true">{r}</span> Region {r}</button>
				{/each}
			</div>
		{:else}
			<p class="eyebrow">Deck finished</p>
			<p class="name small-name">
				{#if passed}
					Well sorted: {placed.length} places with {misses} miss{misses === 1 ? '' : 'es'}.
				{:else if peeked}
					Done, but you peeked at the map. Deal a new deck to try without peeking.
				{:else}
					{misses} misses: try a new deck with at most {MAX_MISSES}.
				{/if}
			</p>
		{/if}
		<p class={['small', 'fb', feedback && (feedback.ok ? 'good' : 'bad')]} aria-live="polite">{feedback?.text ?? 'Pick the Region for each place. Careful: some are traps.'}</p>
	</div>

	<figure>
		<div class="scroller" bind:this={scroller}>
		<svg
			viewBox="0 0 {MAP_W} {MAP_H}"
			role="img"
			aria-label="World map with {placed.length} places marked: {placed.map((p) => `${p.name}, Region ${p.region}`).join('; ') || 'none yet'}.{current
				? ` ${current.name} is marked with a question mark.`
				: ''}{revealed ? ' The three Regions are shaded.' : ''}"
		>
			<defs>
				<clipPath id="{uid}-land"><path d={LAND} clip-rule="evenodd" /></clipPath>
				<pattern id="{uid}-p1" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
					<rect width="7" height="7" fill={COLOUR[1]} fill-opacity="0.3" /><line x1="0" y1="0" x2="0" y2="7" stroke={COLOUR[1]} stroke-width="2.5" />
				</pattern>
				<pattern id="{uid}-p2" width="6" height="6" patternUnits="userSpaceOnUse">
					<rect width="6" height="6" fill={COLOUR[2]} fill-opacity="0.3" /><circle cx="3" cy="3" r="1.4" fill={COLOUR[2]} />
				</pattern>
				<pattern id="{uid}-p3" width="7" height="7" patternUnits="userSpaceOnUse">
					<rect width="7" height="7" fill={COLOUR[3]} fill-opacity="0.3" /><path d="M0 3.5H7M3.5 0V7" stroke={COLOUR[3]} stroke-width="1.4" />
				</pattern>
			</defs>
			<rect width={MAP_W} height={MAP_H} class="sea" />
			<path d={LAND} class="land" fill-rule="evenodd" />
			{#if revealed}
				<g clip-path="url(#{uid}-land)" class="overlay">
					{#each REGIONS as r (r)}<path d={REGION_SHAPES[r]} fill="url(#{uid}-p{r})" />{/each}
				</g>
				{#each REGION_BORDERS as d, i (i)}<path {d} class="border" />{/each}
				{#each REGIONS as r (r)}
					<text x={LABEL_AT[r][0]} y={LABEL_AT[r][1]} text-anchor="middle" class="rlabel" style="fill: {COLOUR[r]}">REGION {r}</text>
				{/each}
			{/if}
			{#each placed as p (p.name)}
				{const [x, y] = $derived(project(p.lon, p.lat))}
				{const l = $derived(labelPos(p))}
				<g class="dot">
					<circle cx={x} cy={y} r="8" style="stroke: {COLOUR[p.region]}" />
					<text {x} y={y + 3.6} text-anchor="middle" class="num">{p.region}</text>
					<text x={l.x} y={l.y} text-anchor={l.anchor} class="plabel">{p.name}</text>
				</g>
			{/each}
			{#if current}
				{const [x, y] = $derived(project(current.lon, current.lat))}
				{const l = $derived(labelPos(current))}
				<g class="here">
					<circle cx={x} cy={y} r="8" />
					<text {x} y={y + 3.6} text-anchor="middle" class="num">?</text>
					<text x={l.x} y={l.y} text-anchor={l.anchor} class="plabel cur">{current.name}</text>
				</g>
			{/if}
		</svg>
		</div>
		<figcaption class="tiny muted">
			<span class="swipe">Scroll or swipe the map sideways to see all of it.</span> Simplified map: the Region borders are approximate. {current ? '? marks the place to sort. ' : ''}{revealed
				? 'Dashed lines: Region borders.'
				: 'The Regions appear when the deck is finished.'}
		</figcaption>
	</figure>

	<div class="cols">
		{#each REGIONS as r (r)}
			<div class="col" style="--c: {COLOUR[r]}">
				<p class="ch"><span class="ring" aria-hidden="true">{r}</span> Region {r}</p>
				<p class="small">{placed.filter((p) => p.region === r).map((p) => p.name).join(', ') || '…'}</p>
			</div>
		{/each}
	</div>

	<div class="row foot" style="--gap: 0.6rem">
		<span class="small mono">{placed.length} / {total} placed · {misses} miss{misses === 1 ? '' : 'es'} <span class="muted">(at most {MAX_MISSES})</span></span>
		{#if !revealed}<button class="btn small ghost" onclick={() => (peeked = true)}>Peek at the Regions</button>{/if}
		<button class="btn small" onclick={newDeck}>New deck</button>
		<span class="small bad" aria-live="polite">
			{#if !finished && (peeked || misses > MAX_MISSES)}This deck no longer counts for the challenge ({peeked ? 'you peeked' : 'too many misses'}). Deal a new one to try
				again.{/if}
		</span>
	</div>
</div>

<style>
	.deal {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.75rem 1rem;
		margin-bottom: 0.75rem;
	}
	.eyebrow {
		margin: 0;
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.name {
		font-size: 1.6rem;
		font-weight: 800;
		margin: 0.1rem 0 0.5rem;
		color: var(--ink);
	}
	.small-name {
		font-size: 1rem;
		font-weight: 600;
	}
	.pick {
		border-color: var(--c);
		font-weight: 700;
	}
	.ring {
		display: inline-grid;
		place-items: center;
		width: 1.35rem;
		height: 1.35rem;
		border-radius: 50%;
		border: 3px solid var(--c);
		background: var(--surface);
		color: var(--ink);
		font: 800 0.72rem var(--font-mono);
		box-sizing: border-box;
	}
	.fb {
		margin: 0.6rem 0 0;
		min-height: 2.6em;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
	}
	figure {
		margin: 0;
		/* so the scroll hint can follow the figure's own width, not the window's */
		container-type: inline-size;
	}
	.swipe {
		display: none;
	}
	.scroller {
		/* width 0 + min-width 100%: the wide map never widens the page, it scrolls inside its box */
		width: 0;
		min-width: 100%;
		overflow-x: auto;
		border-radius: var(--radius-sm);
	}
	svg {
		width: 100%;
		min-width: 600px;
		display: block;
		border-radius: var(--radius-sm);
		border: 1px solid var(--line);
	}
	.sea {
		fill: var(--surface-2);
	}
	.land {
		fill: var(--surface-3);
		stroke: var(--line-strong);
		stroke-width: 0.6;
	}
	.border {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.2;
		stroke-dasharray: 5 4;
	}
	.rlabel {
		font: 800 15px var(--font-sans);
		letter-spacing: 0.06em;
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
	}
	.dot circle {
		fill: var(--surface);
		stroke-width: 3;
	}
	.here circle {
		fill: var(--accent-soft);
		stroke: var(--accent);
		stroke-width: 2.5;
		stroke-dasharray: 3 2;
	}
	.plabel.cur {
		font-weight: 800;
	}
	.num {
		font: 800 10px var(--font-mono);
		fill: var(--ink);
	}
	.plabel {
		font: 600 11px var(--font-sans);
		fill: var(--ink);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	figcaption {
		margin-top: 0.3rem;
	}
	.cols {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.5rem;
		margin: 0.6rem 0;
	}
	.col {
		border-top: 3px solid var(--c);
		background: var(--surface-2);
		border-radius: 0 0 var(--radius-sm) var(--radius-sm);
		padding: 0.35rem 0.6rem;
	}
	.col p {
		margin: 0.15rem 0;
	}
	.ch {
		font-weight: 700;
		font-size: 0.85rem;
		display: flex;
		gap: 0.35rem;
		align-items: center;
	}
	.foot {
		align-items: center;
		flex-wrap: wrap;
	}
	/* narrower than the map's smallest size (600px): it scrolls inside its box */
	@container (max-width: 599px) {
		.swipe {
			display: inline;
		}
	}
	@media (max-width: 560px) {
		.picks {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.pick {
			flex-direction: column;
			gap: 0.15rem;
			padding: 0.4rem 0.2rem;
			font-size: 0.85rem;
			border-radius: var(--radius-sm);
		}
		.cols {
			grid-template-columns: 1fr;
		}
		.name {
			font-size: 1.3rem;
		}
	}
</style>
