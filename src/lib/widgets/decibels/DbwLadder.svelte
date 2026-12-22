<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { levelText, wattsText } from '#lib/content/data/decibels';

	const w = useWidget();
	const MAX = 35;
	const MIN = -30;
	const TOP = 26;
	const PER = 8;
	const H = TOP * 2 + (MAX - MIN) * PER;
	const Y = (d: number) => TOP + (MAX - d) * PER;
	const RAIL_L = 140;
	const RAIL_R = 210;

	interface Card {
		w: number;
		dbw: number;
		hint: string;
		why: string;
	}
	const CARDS: Card[] = [
		{ w: 50, dbw: 17, hint: '50 W is half of 100 W, and 100 W is 20 dBW. Half is −3 dB.', why: '50 W is half of 100 W: 20 − 3 = 17 dBW.' },
		{ w: 400, dbw: 26, hint: '400 W is four times 100 W (20 dBW). Four times is +6 dB.', why: '400 W is 100 W × 4: 20 + 6 = 26 dBW.' },
		{ w: 10, dbw: 10, hint: '10 W is ten times the 1 W anchor. Ten times is +10 dB.', why: '10 W is 1 W × 10: 0 + 10 = 10 dBW.' },
		{ w: 1500, dbw: 32, hint: 'One to memorise: 1 kW is 30 dBW, and 1.5 kW sits just above it.', why: '1.5 kW is 32 dBW. The table rounds it: really 32 dBW is 1.58 kW.' },
		{ w: 25, dbw: 14, hint: '25 W is a quarter of 100 W (20 dBW). A quarter is −6 dB.', why: '25 W is 100 W ÷ 4: 20 − 6 = 14 dBW.' },
		{ w: 100, dbw: 20, hint: '100 W is 1 W × 10 × 10. Each ×10 is +10 dB.', why: '100 W is 1 W × 10 × 10: 10 + 10 = 20 dBW.' },
		{ w: 15, dbw: 12, hint: 'One to memorise: 10 W is 10 dBW, and 15 W sits a little above it.', why: '15 W is 12 dBW. The table rounds it: really 12 dBW is 15.8 W.' },
		{ w: 1000, dbw: 30, hint: '1000 W is 1 W × 10 × 10 × 10.', why: '1 kW is 1 W × 10 × 10 × 10: 30 dBW.' },
		{
			w: 0.001,
			dbw: -30,
			hint: '1 mW is a thousandth of a watt: ÷10 three times. Or switch on the dBm scale: 1 mW is 0 dBm.',
			why: '1 mW is 1 W ÷ 10 ÷ 10 ÷ 10: −30 dBW, which is 0 dBm.'
		}
	];

	let selected = $state<number | null>(null);
	let cursor = $state(0);
	let placed = $state<Record<number, boolean>>({});
	let dbm = $state(false);
	let status = $state<{ kind: 'info' | 'good' | 'bad'; text: string }>({
		kind: 'info',
		text: 'Pick a power card, move the marker to its rung, and hang it there. 1 W is already hung: it is the anchor, 0 dBW.'
	});
	const done = $derived(CARDS.filter((c) => placed[c.w]).length);

	$effect(() => {
		if (done === CARDS.length) w.complete();
	});

	function pick(i: number) {
		selected = i;
		status = { kind: 'info', text: `Where does ${wattsText(CARDS[i].w)} hang? Move the marker, then press Hang.` };
	}
	function move(d: number) {
		cursor = Math.max(MIN, Math.min(MAX, cursor + d));
	}
	function hang() {
		if (selected === null) return;
		const c = CARDS[selected];
		if (cursor === c.dbw) {
			placed[c.w] = true;
			const next = CARDS.findIndex((x) => !placed[x.w]);
			status = { kind: 'good', text: `Right! ${c.why}${next < 0 ? ' All nine cards are hung.' : ''}` };
			selected = next >= 0 ? next : null;
		} else {
			status = { kind: 'bad', text: `Not ${levelText(cursor)}. ${c.hint}` };
		}
	}
	let svgEl = $state<SVGSVGElement>();
	function tapLadder(e: MouseEvent) {
		if (!svgEl) return;
		const r = svgEl.getBoundingClientRect();
		const y = ((e.clientY - r.top) * H) / r.height;
		cursor = Math.max(MIN, Math.min(MAX, Math.round(MAX - (y - TOP) / PER)));
	}

	// tags on the right: hung cards plus the 1 W anchor, nudged apart so they never overlap
	const tags = $derived.by(() => {
		const list = [{ dbw: 0, text: '1 W', anchor: true }, ...CARDS.filter((c) => placed[c.w]).map((c) => ({ dbw: c.dbw, text: wattsText(c.w), anchor: false }))].sort(
			(a, b) => b.dbw - a.dbw
		);
		const out: { dbw: number; text: string; anchor: boolean; ty: number }[] = [];
		for (const t of list) {
			const want = Y(t.dbw);
			const prev = out[out.length - 1];
			out.push({ ...t, ty: prev ? Math.max(want, prev.ty + 24) : want });
		}
		return out;
	});
	const decades = Array.from({ length: 7 }, (_, i) => 30 - i * 10);
	const ticks = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);
</script>

<div class="dl">
	<div class="side">
		<p class="small muted lead">Power cards: {done} of {CARDS.length} hung</p>
		<div class="cards" role="group" aria-label="Power cards">
			{#each CARDS as c, i (c.w)}
				<button
					class={['card-btn', 'mono', selected === i && 'sel', placed[c.w] && 'placed']}
					disabled={placed[c.w]}
					aria-pressed={selected === i}
					onclick={() => pick(i)}>{placed[c.w] ? '✓ ' : ''}{wattsText(c.w)}</button
				>
			{/each}
		</div>
		<div class="mover">
			<span class="small">Marker:</span>
			<div class="row nowrap" style="--gap: 0.3rem">
				<button class="btn small" onclick={() => move(-10)} aria-label="Marker down 10 dB">−10</button>
				<button class="btn small" onclick={() => move(-1)} aria-label="Marker down 1 dB">−1</button>
				<b class="mono cur">{levelText(cursor)}</b>
				<button class="btn small" onclick={() => move(1)} aria-label="Marker up 1 dB">+1</button>
				<button class="btn small" onclick={() => move(10)} aria-label="Marker up 10 dB">+10</button>
			</div>
			<button class="btn primary" disabled={selected === null} onclick={hang}>
				{done === CARDS.length
					? 'All nine are hung ✓'
					: selected === null
						? 'Pick a card first'
						: `Hang ${wattsText(CARDS[selected].w)} at ${levelText(cursor)}`}
			</button>
		</div>
		<label class="row tog" style="--gap: 0.4rem"><input type="checkbox" bind:checked={dbm} /> <span class="small">Show the <AbbrText text="dBm" interactive={false} /> scale too</span></label>
		<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>
	</div>

	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<svg
		bind:this={svgEl}
		viewBox="0 0 320 {H}"
		role="img"
		aria-label="A ladder of power levels from minus 30 to 35 dBW. Marker at {levelText(cursor)}. Hung so far: {tags.map((t) => `${t.text} at ${levelText(t.dbw)}`).join(', ')}."
		onclick={tapLadder}
	>
		<line x1={RAIL_L} y1={Y(MAX) - 8} x2={RAIL_L} y2={Y(MIN) + 8} class="rail" />
		<line x1={RAIL_R} y1={Y(MAX) - 8} x2={RAIL_R} y2={Y(MIN) + 8} class="rail" />
		{#each ticks as d (d)}
			{#if d % 10 === 0}
				<line x1={RAIL_L} y1={Y(d)} x2={RAIL_R} y2={Y(d)} class="rung" />
			{:else}
				<line x1={RAIL_L} y1={Y(d)} x2={RAIL_L + (d % 5 === 0 ? 12 : 6)} y2={Y(d)} class="tick" />
				<line x1={RAIL_R - (d % 5 === 0 ? 12 : 6)} y1={Y(d)} x2={RAIL_R} y2={Y(d)} class="tick" />
			{/if}
		{/each}
		{#each decades as d (d)}
			<text x="66" y={Y(d) + 5} class="lab" text-anchor="end">{levelText(d)}</text>
			{#if dbm}<text x="130" y={Y(d) + 5} class="lab dbm" text-anchor="end">{levelText(d + 30, 'dBm')}</text>{/if}
		{/each}
		{#if dbm}<text x="130" y={Y(MAX) - 10} class="head dbm" text-anchor="end">dBm</text>{/if}
		<text x="66" y={Y(MAX) - 10} class="head" text-anchor="end">dBW</text>
		{#each tags as t (t.dbw)}
			<path d="M{RAIL_R} {Y(t.dbw)} L{RAIL_R + 12} {Y(t.dbw)} L{RAIL_R + 22} {t.ty}" class={['leader', t.anchor && 'anchor']} />
			<rect x={RAIL_R + 22} y={t.ty - 11} width="76" height="22" rx="11" class={['tag', t.anchor && 'anchor']} />
			<text x={RAIL_R + 60} y={t.ty + 5} class={['tagt', t.anchor && 'anchor']} text-anchor="middle">{t.text}</text>
		{/each}
		<line x1={RAIL_L - 8} y1={Y(cursor)} x2={RAIL_R + 8} y2={Y(cursor)} class="cursor" />
		<rect x={(RAIL_L + RAIL_R) / 2 - 31} y={Y(cursor) - 25} width="62" height="19" rx="4" class="cbox" />
		<text x={(RAIL_L + RAIL_R) / 2} y={Y(cursor) - 10} class="ct" text-anchor="middle">{levelText(cursor)}</text>
	</svg>
</div>

<style>
	.dl {
		display: grid;
		grid-template-columns: 1fr minmax(220px, 300px);
		gap: 1rem;
		align-items: start;
	}
	.lead {
		margin: 0 0 0.4rem;
	}
	.cards {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.card-btn {
		font-weight: 800;
		font-size: 1rem;
		padding: 0.45rem 0.7rem;
		border-radius: 8px;
		border: 2px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.card-btn.sel {
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.card-btn.placed {
		border-color: transparent;
		background: var(--ok-soft);
		color: var(--ok);
		cursor: default;
	}
	.mover {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		margin: 0.9rem 0 0.6rem;
		align-items: flex-start;
	}
	.nowrap {
		flex-wrap: nowrap;
	}
	.cur {
		min-width: 5.2rem;
		text-align: center;
		font-size: 1.1rem;
		color: var(--accent-ink);
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0;
	}
	.status.info {
		background: var(--info-soft);
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		cursor: pointer;
	}
	.rail {
		stroke: var(--ink-2);
		stroke-width: 4;
		stroke-linecap: round;
	}
	.rung {
		stroke: var(--ink-2);
		stroke-width: 3;
	}
	.tick {
		stroke: var(--muted);
		stroke-width: 1;
	}
	.lab {
		font: 700 14px var(--font-sans);
		fill: var(--ink);
	}
	.head {
		font: 800 12px var(--font-sans);
		letter-spacing: 0.06em;
		fill: var(--muted);
	}
	.dbm {
		fill: var(--series-3);
		font-weight: 600;
	}
	.head.dbm {
		font-weight: 800;
	}
	.leader {
		fill: none;
		stroke: var(--ok);
		stroke-width: 1.5;
	}
	.tag {
		fill: var(--ok-soft);
		stroke: var(--ok);
		stroke-width: 1.5;
	}
	.tagt {
		font: 800 14px var(--font-mono);
		fill: var(--ok);
	}
	.leader.anchor {
		stroke: var(--ink-2);
	}
	.tag.anchor {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-dasharray: 4 3;
	}
	.tagt.anchor {
		fill: var(--ink);
	}
	.cursor {
		stroke: var(--accent);
		stroke-width: 3;
	}
	.cbox {
		fill: var(--accent);
	}
	.ct {
		font: 800 13px var(--font-mono);
		fill: #fff;
	}
	@media (max-width: 640px) {
		.dl {
			grid-template-columns: 1fr;
		}
		svg {
			max-width: 360px;
			margin: 0 auto;
		}
		.cur {
			min-width: 4.6rem;
			font-size: 1rem;
		}
	}
</style>
