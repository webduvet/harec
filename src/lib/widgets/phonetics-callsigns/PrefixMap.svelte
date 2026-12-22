<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng } from '#lib/quiz/rng';
	import { GROUPS, PLACES, PLACE_BY_ID, stationFrom, type Place } from '#lib/content/data/callsigns';
	import { showCall } from '#lib/content/data/phonetic';

	const w = useWidget();
	const GOAL = 15;

	// one fixed sequence (server and browser must agree): every place once, in shuffled order, then again
	const rng = makeRng(44);
	let deck = rng.shuffle(PLACES.map((p) => p.id));
	let pos = 0;
	function draw(): { place: Place; call: string } {
		if (pos >= deck.length) {
			deck = rng.shuffle(PLACES.map((p) => p.id));
			pos = 0;
		}
		const place = PLACE_BY_ID.get(deck[pos++])!;
		return { place, call: stationFrom(rng, place) };
	}

	let station = $state(draw());
	let found = $state<Record<string, boolean>>({});
	let count = $state(0);
	let misses = $state(0);
	let wrongId = $state<string | null>(null);
	let helped = $state(false);
	let fb = $state<{ ok: boolean; text: string } | null>(null);

	function tap(p: Place) {
		if (p.id === station.place.id) {
			found[p.id] = true;
			count++;
			fb = { ok: true, text: `✓ ${showCall(station.call)}: ${p.name} (${p.shown}).${p.hook ? ` ${p.hook}` : ''}` };
			wrongId = null;
			helped = false;
			station = draw();
			if (count >= GOAL) w.complete();
		} else {
			misses++;
			wrongId = p.id;
			helped = true;
			fb = { ok: false, text: `✗ That’s ${p.name}: ${p.shown}. The right country now has an orange ring.` };
		}
	}

	const byGroup = (g: string) => PLACES.filter((p) => p.group === g);
</script>

<div class="pm">
	<div class="heard">
		<div>
			<span class="eyebrow">Station heard</span>
			<span class="call mono" aria-live="polite">{showCall(station.call)}</span>
		</div>
		<p class="small"><b>{Math.min(count, GOAL)}/{GOAL} found</b> · {misses} miss{misses === 1 ? '' : 'es'}<br /><span class="muted">Tap the station’s home country.</span></p>
	</div>

	<div class="map" role="group" aria-label="Tile map of Europe, with North America in a box">
		<div class="inset" aria-hidden="true"><span>Across the Atlantic</span></div>
		{#each PLACES as p (p.id)}
			<button
				class={['tile', found[p.id] && 'found', wrongId === p.id && 'wrong', helped && station.place.id === p.id && 'hint']}
				style="grid-column: {p.col + 1}; grid-row: {p.row + 1}"
				title={p.name}
				aria-label="{p.name}{found[p.id] ? `, prefix ${p.shown}` : ''}"
				onclick={() => tap(p)}
			>
				<span class="nm">{p.short}</span>
				{#if found[p.id] || wrongId === p.id}<span class="pxs">{#each p.shown.split(' · ') as x (x)}<span class="px mono">{x}</span>{/each}</span>{/if}
			</button>
		{/each}
	</div>

	<div class="lists" role="group" aria-label="Countries by region">
		{#each GROUPS as g (g)}
			<!-- the call sign again at every group, so it stays in view while scrolling down the chips -->
			<p class="eyebrow grp"><span>{g}</span><span class="again mono" aria-hidden="true">heard: {showCall(station.call)}</span></p>
			<div class="chips">
				{#each byGroup(g) as p (p.id)}
					<button
						class={['chipbtn', found[p.id] && 'found', wrongId === p.id && 'wrong', helped && station.place.id === p.id && 'hint']}
						aria-label="{p.name}{found[p.id] ? `, prefix ${p.shown}` : ''}"
						onclick={() => tap(p)}
					>
						{p.name}{#if found[p.id] || wrongId === p.id}<span class="px mono">{p.shown}</span>{/if}
					</button>
				{/each}
			</div>
		{/each}
	</div>

	<div aria-live="polite">
		{#if fb}<p class={['small', 'fb', fb.ok ? 'ok' : 'bad']}>{fb.text}</p>{/if}
	</div>
</div>

<style>
	.pm {
		container-type: inline-size;
	}
	.heard {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
		padding: 0.5rem 0.8rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--line);
		background: radial-gradient(120% 140% at 0% 0%, var(--night-2), var(--night));
		color: var(--night-ink);
		margin-bottom: 0.6rem;
	}
	.heard .eyebrow {
		display: block;
		margin: 0;
		color: var(--glow);
	}
	.heard p {
		margin: 0;
		text-align: right;
	}
	.heard .muted {
		color: #aab3c4;
	}
	.call {
		font-size: 1.7rem;
		font-weight: 800;
		letter-spacing: 0.06em;
	}
	.map {
		display: grid;
		grid-template-columns: repeat(9, minmax(0, 1fr));
		grid-template-rows: repeat(9, 2.9rem);
		gap: 0.25rem;
	}
	.inset {
		grid-column: 1 / 3;
		grid-row: 8 / 10;
		border: 1.5px dashed var(--line-strong);
		border-radius: 8px;
		margin: -0.15rem;
		padding: 0.15rem 0.35rem;
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.tile,
	.chipbtn {
		font: inherit;
		color: var(--ink);
		background: var(--surface-2);
		border: 1.5px solid var(--line-strong);
		cursor: pointer;
		transition:
			background 0.15s,
			border-color 0.15s;
	}
	.tile {
		position: relative;
		z-index: 1;
		display: grid;
		align-content: center;
		justify-items: center;
		padding: 0.1rem 0.15rem;
		border-radius: 7px;
		line-height: 1.05;
		overflow: hidden;
	}
	.tile .nm {
		font-size: 0.7rem;
		font-weight: 600;
		text-align: center;
		hyphens: manual;
		overflow-wrap: anywhere;
	}
	.pxs {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		column-gap: 0.3rem;
	}
	.px {
		font-size: 0.64rem;
		font-weight: 800;
		color: var(--ok);
	}
	.tile:hover,
	.chipbtn:hover {
		border-color: var(--ink-2);
	}
	.found {
		background: var(--ok-soft);
		border-color: var(--ok);
	}
	.wrong {
		background: var(--bad-soft);
		border-color: var(--bad);
	}
	.wrong .px {
		color: var(--bad);
	}
	.hint {
		box-shadow: 0 0 0 3px var(--accent);
		border-color: var(--accent);
	}
	.lists {
		display: none;
	}
	.lists .eyebrow {
		margin: 0.5rem 0 0.25rem;
	}
	.grp {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.5rem;
		border-bottom: 1px solid var(--line);
		padding-bottom: 0.15rem;
	}
	/* only needed on phones, where the chip list is taller than the screen */
	.again {
		display: none;
		text-transform: none;
		letter-spacing: 0.04em;
		font-size: 0.8rem;
		font-weight: 800;
		color: var(--accent-ink);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.chipbtn {
		font-size: 0.85rem;
		padding: 0.3rem 0.6rem;
		border-radius: 999px;
	}
	.chipbtn .px {
		margin-left: 0.4rem;
		font-size: 0.75rem;
	}
	.fb {
		margin: 0.6rem 0 0;
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
	}
	.fb.ok {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	/* the tile map needs about 620px to keep every name whole; narrower than that, use grouped chips */
	@container (max-width: 620px) {
		.map {
			display: none;
		}
		.lists {
			display: block;
		}
		.heard p {
			text-align: left;
		}
	}
	@container (max-width: 480px) {
		.again {
			display: inline;
		}
	}
</style>
