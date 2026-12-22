<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng } from '#lib/quiz/rng';
	import { TX_DIAGRAMS, slotsOf, slotAccepts, type TxKind } from '#lib/content/data/transmitters-diagrams';
	import Chain from './Chain.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	let { set = 'tx' }: { set?: 'tx' | 'station' } = $props();
	const w = useWidget();

	// the set never changes after mounting
	// svelte-ignore state_referenced_locally
	const KINDS: TxKind[] = set === 'station' ? ['station'] : ['cw', 'ssb', 'fm', 'sdr-full', 'sdr-hybrid'];
	/** tray order is fixed (same on the server and in the browser) */
	const TRAYS = Object.fromEntries(
		KINDS.map((k, i) => {
			const labels = [...slotsOf(k).map((s) => s.label), ...TX_DIAGRAMS[k].decoys];
			return [k, makeRng(5 + i).shuffle(labels)];
		})
	) as Record<TxKind, string[]>;

	let tab = $state<TxKind>(KINDS[0]);
	let placed = $state<Record<string, Record<string, string | undefined>>>(Object.fromEntries(KINDS.map((k) => [k, {}])));
	let checked = $state<Record<string, boolean>>({});
	let solved = $state<Record<string, boolean>>({});
	let selected = $state<string | null>(null);
	let toDummy = $state(false);
	let tuneMsg = $state<{ ok: boolean; text: string } | null>(null);
	let tunedSafely = $state(false);

	const spec = $derived(TX_DIAGRAMS[tab]);
	const slots = $derived(slotsOf(tab));
	const here = $derived(placed[tab]);
	const tray = $derived(TRAYS[tab].filter((t) => !Object.values(here).includes(t)));
	const filled = $derived(slots.every((s) => here[s.id]));
	/** is the block in each slot right, on its own? */
	const own = $derived(Object.fromEntries(slots.map((s) => [s.id, !!here[s.id] && slotAccepts(tab, s.id, here[s.id]!, here)])));
	/** the main block a side block is drawn joined to (anchors such as the switch are always right) */
	const attachOf = (id: string) => spec.sides.find((x) => x.id === id)?.attach;
	/** a side block only counts as right when the block it is joined to is right too: a key drawn keying the oscillator is wrong */
	const verdict = $derived(
		Object.fromEntries(
			slots.map((s) => {
				const a = attachOf(s.id);
				return [s.id, own[s.id] && (!a || !(a in own) || own[a])];
			})
		)
	);

	/** a rightly placed side block can't be judged while the box it is joined to is still empty: no red, no green yet */
	const waiting = $derived(
		Object.fromEntries(
			slots.map((s) => {
				const a = attachOf(s.id);
				return [s.id, own[s.id] && !!a && a in own && !here[a]];
			})
		)
	);

	function choose(tile: string) {
		selected = selected === tile ? null : tile;
	}
	function drop(id: string, tile: string | null = selected) {
		if (solved[tab]) return;
		const cur = here[id];
		if (!tile) {
			if (cur) placed[tab][id] = undefined; // tap a filled box with nothing selected: send it back
		} else {
			for (const [k, v] of Object.entries(here)) if (v === tile) placed[tab][k] = undefined;
			placed[tab][id] = tile;
			selected = null;
		}
		checked[tab] = false;
	}
	function check() {
		checked[tab] = true;
		if (filled && slots.every((s) => verdict[s.id])) {
			solved[tab] = true;
			if (set === 'tx' && KINDS.every((k) => solved[k])) w.complete();
		}
	}
	function tune() {
		tuneMsg = toDummy
			? {
					ok: true,
					text: '✓ A steady carrier into the dummy load: the meter reads full power, the SWR bridge reads 1:1, and nothing goes on the air. That sets up the transceiver and amplifier. The dummy load sits before the tuner, so the tuner itself is adjusted afterwards, on the antenna, at low power and briefly.'
				}
			: { ok: false, text: 'You just put a tuning carrier on the band, on top of whoever was using that frequency. Switch to the dummy load and tune again.' };
		if (toDummy) {
			tunedSafely = true;
			w.complete();
		}
	}

	const wrongReasons = $derived(
		checked[tab]
			? slots
					.filter((s) => here[s.id] && !verdict[s.id] && !waiting[s.id])
					.map((s) =>
						own[s.id]
							? `“${here[s.id]}” is in the right place, but the box it is joined to holds the wrong block. ${spec.reasons[s.id]}`
							: spec.reasons[s.id]
					)
			: []
	);
	const status = $derived.by(() => {
		if (solved[tab]) {
			if (tab === 'station') return tunedSafely ? 'Station built and tuned up safely.' : 'Line-up correct! Now tune up without putting a signal on the air.';
			return `Correct: that is the ${spec.name}.${KINDS.every((k) => solved[k]) ? ' All five diagrams built!' : ' Pick the next diagram above.'}`;
		}
		if (!checked[tab]) return selected ? `Now tap the box where “${selected}” belongs.` : 'Tap a block from the tray, then tap the box where it belongs.';
		const n = wrongReasons.length;
		if (!filled && !n) return 'Fill every box first. Two blocks in each tray are decoys and stay behind.';
		return `${n} box${n === 1 ? ' is' : 'es are'} wrong (red): see why below. Tap a red box to send its block back to the tray.${filled ? '' : ' Fill the empty boxes too.'}`;
	});
	const doneCount = $derived(KINDS.filter((k) => solved[k]).length);
</script>

{#snippet node(id: string)}
	{const b = $derived([...spec.main, ...spec.sides].find((x) => x.id === id))}
	{#if b?.anchor}
		<div class="slot anchor"><span class="lock" aria-hidden="true">🔒</span>{b.label}</div>
	{:else if b}
		{const v = $derived(here[id])}
		<button
			data-slot={id}
			class={['slot', !v && 'empty', checked[tab] && v && !waiting[id] && (verdict[id] ? 'ok' : 'bad'), selected && !v && 'ready']}
			aria-label={v ? `Box holding ${v}${checked[tab] && !waiting[id] ? (verdict[id] ? ', correct' : ', wrong') : ''}` : 'Empty box'}
			ondragover={(e) => e.preventDefault()}
			ondrop={(e) => {
				e.preventDefault();
				drop(id, e.dataTransfer?.getData('text/plain') || selected);
			}}
			onclick={() => drop(id)}
		>
			<span><AbbrText text={v ?? '?'} interactive={false} /></span>
		</button>
	{/if}
{/snippet}

<div class="tb">
	{#if KINDS.length > 1}
		<div class="tabs" role="tablist" aria-label="Which diagram">
			{#each KINDS as k (k)}
				<button
					role="tab"
					aria-selected={tab === k}
					class={['btn', 'small', tab === k && 'primary']}
					onclick={() => {
						tab = k;
						selected = null;
					}}><span><AbbrText text={TX_DIAGRAMS[k].tab} interactive={false} />{solved[k] ? ' ✓' : ''}</span></button
				>
			{/each}
			<span class="tiny muted">{doneCount} of {KINDS.length} built</span>
		</div>
	{/if}

	<p class="small title">Build the <b><AbbrText text={spec.name} /></b>{tab === 'station'
			? ': transceiver to antenna, with a dummy load on the switch.'
			: tab === 'cw'
				? ', from the oscillator to the antenna.'
				: ', from the microphone to the antenna.'}</p>

	{#if !solved[tab]}
		<div class="tray" role="group" aria-label="Blocks to place">
			{#each tray as t (t)}
				<button
					class={['tile', selected === t && 'sel']}
					aria-pressed={selected === t}
					draggable="true"
					ondragstart={(e) => {
						e.dataTransfer?.setData('text/plain', t);
						selected = t;
					}}
					onclick={() => choose(t)}><span><AbbrText text={t} interactive={false} /></span></button
				>
			{/each}
			{#if !tray.length}<span class="tiny muted">Tray empty.</span>{/if}
		</div>
	{/if}

	{#key tab}
		<Chain main={spec.main.map((b) => b.id)} sides={spec.sides} {node} label="Block diagram to complete: {spec.name}" />
	{/key}

	<div class="row actions" style="--gap: 0.5rem">
		{#if !solved[tab]}<button class="btn primary" onclick={check}>Check</button>{/if}
		<p class={['small', 'status', solved[tab] && 'good', checked[tab] && !solved[tab] && 'bad']} aria-live="polite"><AbbrText text={status} /></p>
	</div>
	{#if wrongReasons.length}
		<ul class="reasons small">
			{#each wrongReasons as r (r)}<li>✗ <AbbrText text={r} /></li>{/each}
		</ul>
	{/if}
	{#if solved[tab] && tab === 'station'}
		<p class="tiny muted"><AbbrText text="Most drawings put the SWR bridge before the low-pass filter. Both sit on the 50 Ω side, so either order works." /></p>
		<div class="tune">
			<div class="row" style="--gap: 0.3rem" role="group" aria-label="Switch position">
				<span class="small">Switch to</span>
				<button class={['btn', 'small', !toDummy && 'primary']} aria-pressed={!toDummy} onclick={() => (toDummy = false)}>antenna</button>
				<button class={['btn', 'small', toDummy && 'primary']} aria-pressed={toDummy} onclick={() => (toDummy = true)}>dummy load</button>
			</div>
			<button class="btn" onclick={tune}>Tune up (steady carrier)</button>
		</div>
		{#if tuneMsg}<p class={['small', 'status', tuneMsg.ok ? 'good' : 'bad']} aria-live="polite"><AbbrText text={tuneMsg.text} /></p>{/if}
	{/if}
</div>

<style>
	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
		margin-bottom: 0.4rem;
	}
	.title {
		margin: 0.3rem 0;
	}
	.tray {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		padding: 0.55rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		min-height: 2.8rem;
		align-items: center;
	}
	.tile {
		font: 600 0.8rem var(--font-sans);
		padding: 0.4rem 0.65rem;
		border-radius: var(--radius-sm);
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: grab;
	}
	.tile:hover {
		border-color: var(--accent);
	}
	.tile.sel {
		border: 2px solid var(--accent);
		background: var(--accent-soft);
		color: var(--accent-ink);
	}
	.slot {
		width: 100%;
		min-height: 3rem;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		text-align: center;
		padding: 0.3rem 0.25rem;
		border-radius: var(--radius-sm);
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		font: 600 0.78rem/1.2 var(--font-sans);
	}
	button.slot {
		cursor: pointer;
	}
	.slot.empty {
		border: 2px dashed var(--line-strong);
		color: var(--muted);
		background: transparent;
	}
	.slot.ready {
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.slot.anchor {
		flex-direction: column;
		gap: 0;
		background: var(--surface-3);
		color: var(--ink-2);
		font-weight: 500;
		font-size: 0.74rem;
		padding-inline: 0.1rem;
		overflow-wrap: anywhere;
	}
	.lock {
		font-size: 0.7rem;
	}
	.slot.ok {
		border: 2px solid var(--ok);
		background: var(--ok-soft);
		color: var(--ok);
	}
	.slot.bad {
		border: 2px solid var(--bad);
		background: var(--bad-soft);
		color: var(--bad);
	}
	.actions {
		align-items: center;
		flex-wrap: nowrap;
	}
	.status {
		margin: 0.3rem 0;
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		flex: 1;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.reasons {
		list-style: none;
		padding: 0;
		margin: 0.3rem 0;
		display: grid;
		gap: 0.25rem;
		color: var(--bad);
	}
	.tune {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1rem;
		align-items: center;
		margin: 0.4rem 0;
	}
	@media (max-width: 640px) {
		.actions {
			flex-wrap: wrap;
		}
	}
</style>
