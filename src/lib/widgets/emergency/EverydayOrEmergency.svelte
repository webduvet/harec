<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { SORT_CHIPS, type SortChip } from '#lib/content/data/emergency-stories';

	const w = useWidget();
	type Side = SortChip['side'];
	const COLS: { side: Side; title: string; sub: string }[] = [
		{ side: 'everyday', title: 'Everyday radio', sub: 'home station, club nets, contests, public events' },
		{ side: 'emergency', title: 'Emergency communication', sub: 'when lives may depend on it' }
	];

	let sorted = $state<string[]>([]);
	let sel = $state(SORT_CHIPS[0].id);
	let fb = $state<{ ok: boolean; text: string } | null>(null);
	let misses = $state(0);

	const left = $derived(SORT_CHIPS.filter((c) => !sorted.includes(c.id)));
	const chip = $derived(SORT_CHIPS.find((c) => c.id === sel));

	function drop(side: Side) {
		if (!chip || sorted.includes(chip.id)) return;
		if (chip.side === side) {
			sorted = [...sorted, chip.id];
			fb = { ok: true, text: chip.pair };
			sel = left[0]?.id ?? '';
			if (sorted.length === SORT_CHIPS.length) w.complete();
		} else {
			misses++;
			fb = { ok: false, text: `Not quite: that one belongs under ${side === 'emergency' ? 'everyday radio' : 'emergency communication'}. ${chip.pair}` };
		}
	}
</script>

<div class="ee">
	{#if left.length}
		<div class="tray" role="group" aria-label="Statements still to sort">
			{#each left as c (c.id)}
				<button class={['st', sel === c.id && 'on']} aria-pressed={sel === c.id} onclick={() => ((sel = c.id), (fb = null))}>{c.text}</button>
			{/each}
		</div>
		<p class="small ask">Where does <b>“{chip?.text}”</b> belong? Tap a column.</p>
	{/if}
	<div class="cols">
		{#each COLS as col (col.side)}
			{const inCol = $derived(SORT_CHIPS.filter((c) => c.side === col.side && sorted.includes(c.id)))}
			<div class={['col', col.side]}>
				<!-- the heading is the button; the sorted list sits outside it, so screen readers can read it -->
				<button class="drop" onclick={() => drop(col.side)} disabled={!left.length}>
					<span class="sr-only">Put it under: </span>
					<span class="ct">{col.title}</span>
					<span class="cs">{col.sub}</span>
					{#if left.length}<span class="tap" aria-hidden="true">Tap to put it here ▾</span>{/if}
				</button>
				<ul class="items" aria-label="Sorted under {col.title}" aria-live="polite">
					{#each inCol as c (c.id)}<li class="it">✓ {c.text}</li>{/each}
					{#if !inCol.length}<li class="empty">nothing yet</li>{/if}
				</ul>
			</div>
		{/each}
	</div>
	<div aria-live="polite">
		{#if fb}<p class={['fb', fb.ok ? 'good' : 'bad']}><b>{fb.ok ? '✓' : '✗'}</b> {fb.text}</p>{/if}
		{#if !left.length}<p class="fb end"><b>All sorted.</b> Same hobby, different job: in an emergency it’s about getting messages to the right place, fast, as a team.</p>{/if}
	</div>
	<p class="tiny muted">Sorted: {sorted.length}/{SORT_CHIPS.length} · wrong tries: {misses}</p>
</div>

<style>
	.tray {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-bottom: 0.4rem;
	}
	.st {
		font: 600 0.85rem var(--font-sans);
		line-height: 1.3;
		text-align: left;
		padding: 0.3rem 0.7rem;
		border-radius: 999px;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.st.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	.ask {
		margin: 0.2rem 0 0.5rem;
	}
	.cols {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
	}
	.col {
		display: flex;
		flex-direction: column;
		background: var(--surface-2);
		border: 2px solid var(--line-strong);
		border-radius: var(--radius-sm);
		min-height: 9rem;
		overflow: hidden;
	}
	.drop {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		text-align: left;
		font: inherit;
		color: var(--ink);
		background: none;
		border: 0;
		padding: 0.6rem 0.75rem 0.4rem;
		cursor: pointer;
	}
	.col.everyday {
		border-color: var(--series);
	}
	.col.emergency {
		border-color: var(--series-2);
		border-style: dashed;
	}
	.drop:hover:not(:disabled) {
		background: var(--surface-3);
	}
	.drop:disabled {
		cursor: default;
	}
	.tap {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--accent-ink);
	}
	.ct {
		font-weight: 800;
	}
	.cs {
		font-size: 0.78rem;
		color: var(--ink-2);
		margin-bottom: 0.2rem;
	}
	.items {
		list-style: none;
		margin: 0;
		padding: 0.2rem 0.75rem 0.6rem;
		display: grid;
		gap: 0.25rem;
	}
	.it {
		font-size: 0.85rem;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		padding: 0.2rem 0.45rem;
	}
	.empty {
		font-size: 0.8rem;
		color: var(--muted);
		font-style: italic;
	}
	.fb {
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		margin: 0.5rem 0 0;
		font-size: 0.92rem;
	}
	.fb.good {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.fb.end {
		background: var(--info-soft);
	}
	@media (max-width: 640px) {
		.cols {
			grid-template-columns: 1fr;
		}
	}
</style>
