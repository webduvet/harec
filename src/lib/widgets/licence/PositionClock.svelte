<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import { readNumber } from '#lib/quiz/format';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { REPORT_ROUNDS, checkReports, dealContacts, minimalReports, IE, type Contact } from '#lib/content/data/licence-ie';

	const w = useWidget();
	const SPAN = 90; // minutes shown
	// The chart is drawn at its real pixel width, so text stays readable on a phone.
	let cw = $state(640);
	const VW = $derived(Math.max(300, Math.min(640, Math.round(cw))));
	const narrow = $derived(VW < 480);
	const X0 = $derived(narrow ? 18 : 36);
	const X1 = $derived(VW - (narrow ? 14 : 20));
	const X = (m: number) => X0 + ((X1 - X0) * m) / SPAN;
	// Lift a minute label when it would collide with the one before it.
	const lifted = $derived.by(() => {
		const out: boolean[] = [];
		let lastLow = -Infinity;
		for (const m of marks) {
			const low = X(m) - lastLow >= 18;
			out.push(!low);
			if (low) lastLow = X(m);
		}
		return out;
	});
	const BAR_Y = 58;
	const BAR_H = 24;
	const CALLS = ['G4QZX', 'EI7QV', 'MW0XKA', 'EI4HQ', 'GM3VZT', 'ON4XLT', 'EA3QXZ', 'OK1VWT', 'DL2RHB', 'F5PMQ'];

	type Round = { title: string; contacts: Contact[] };
	let rounds = $state<Round[]>(REPORT_ROUNDS.map((r) => ({ title: r.title, contacts: r.contacts.map((c) => ({ ...c })) })));
	let idx = $state(0);
	let marks = $state<number[]>([]);
	let checked = $state(false);
	let solved = $state<boolean[]>([false, false, false]);
	let extra = $state(0);
	let typed = $state('');
	/** what the last press of "Add or remove" (or Enter) did */
	let typedNote = $state<{ ok: boolean; text: string } | null>(null);
	let rng: Rng | undefined;

	const round = $derived(rounds[idx]);
	const verdict = $derived(checkReports(round.contacts, marks));
	const need = $derived(round.contacts.reduce((n, c) => n + minimalReports(c), 0));
	const fixedDone = $derived(solved.slice(0, 3).every(Boolean));
	let svgEl = $state<SVGSVGElement>();

	/** Add a report at exactly this minute, or remove the one that is there. Returns true if it was added. */
	function toggle(m: number) {
		const had = marks.includes(m);
		marks = had ? marks.filter((x) => x !== m) : [...marks, m].sort((a, b) => a - b);
		checked = false;
		return !had;
	}
	// A tap is imprecise: it removes a marker close by, and snaps to the start or end of a contact.
	function tap(e: MouseEvent) {
		if (!svgEl) return;
		const box = svgEl.getBoundingClientRect();
		const vx = ((e.clientX - box.left) / box.width) * VW;
		const raw = ((vx - X0) / (X1 - X0)) * SPAN;
		typedNote = null;
		const near = [...marks].sort((a, b) => Math.abs(a - raw) - Math.abs(b - raw))[0];
		if (near !== undefined && Math.abs(near - raw) <= 2.5) return void toggle(near);
		let m = Math.min(SPAN, Math.max(0, Math.round(raw)));
		for (const c of round.contacts) {
			for (const edge of [c.start, c.end]) if (Math.abs(edge - raw) <= 2) m = edge;
		}
		toggle(m);
	}
	// A typed minute is taken exactly as typed.
	function addTyped() {
		const m = readNumber(typed, 'min').value;
		const refuse = (text: string) => (typedNote = { ok: false, text });
		if (m === null) return refuse(`Nothing added: type a minute from 0 to ${SPAN}, such as 30.`);
		if (m < 0 || m > SPAN) return refuse(`The chart runs from minute 0 to minute ${SPAN}. Type a minute in that range.`);
		if (!Number.isInteger(m)) return refuse('Use whole minutes, such as 30.');
		const added = toggle(m);
		typedNote = { ok: true, text: `${added ? 'Added' : 'Removed'} the report at minute ${m}.` };
		typed = '';
	}
	function check() {
		checked = true;
		if (verdict.minimal) {
			if (!solved[idx]) {
				solved[idx] = true;
				if (idx >= 3) extra++;
			}
			if (solved.slice(0, 3).every(Boolean)) w.complete();
		}
	}
	function goTo(i: number) {
		idx = i;
		marks = [];
		checked = false;
		typed = '';
		typedNote = null;
	}
	function fresh() {
		rng ??= makeRng(randomSeed());
		rounds = [...rounds.slice(0, 3), { title: 'New contacts', contacts: dealContacts(rng, CALLS, SPAN) }];
		solved = [...solved.slice(0, 3), false];
		goTo(3);
	}

	const vOf = (c: Contact) => verdict.verdicts.find((v) => v.contact === c)!;
	/** "EI7QV from minute 5 to 80" for each contact: read out by screen readers (the same times are printed under the chart) */
	const spans = $derived(round.contacts.map((c) => `${c.call} from minute ${c.start} to ${c.end}`).join(', '));
	const summary = $derived(
		verdict.verdicts
			.map(
				(v) =>
					`Contact with ${v.contact.call}: start ${v.hasStart ? '✓' : '✗'}, end ${v.hasEnd ? '✓' : '✗'}, longest gap ${v.longest} min ${v.longest > IE.positionMinutes ? '✗' : '✓'}.`
			)
			.join(' ')
	);
	const message = $derived.by(() => {
		if (!checked) return null;
		if (!verdict.ok) return { kind: 'bad', text: 'Not legal yet: look at the red marks on the chart.' };
		if (!verdict.minimal)
			return {
				kind: 'info',
				text: `Legal, but more reports than the rule needs. You placed ${marks.length}; ${need} would do. ${verdict.stray.length ? 'Reports between contacts aren’t needed. ' : ''}Tap a marker to remove it.`
			};
		return { kind: 'good', text: `Perfect: ${need} report${need === 1 ? '' : 's'}, the fewest that keep the rule.` };
	});
</script>

<div class="pc">
	<div class="top">
		<span class="chip ie">Irish rules</span>
		<div class="rounds" role="group" aria-label="Rounds">
			{#each rounds as r, i (i)}
				<button type="button" class={['rd', i === idx && 'now', solved[i] && 'ok']} onclick={() => goTo(i)} aria-pressed={i === idx}>
					{solved[i] ? '✓ ' : ''}{i < 3 ? `Round ${i + 1}` : 'Extra'}
				</button>
			{/each}
		</div>
	</div>
	<p class="small rule">
		<b>{round.title}.</b> Mark each moment you give your position. Rule: at the <b>start</b> and <b>end</b> of every contact, and never more than
		<b>{IE.positionMinutes} minutes</b> without one during a contact.
	</p>

	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
	<div class="chart" bind:clientWidth={cw}>
	<svg
		bind:this={svgEl}
		viewBox="0 0 {VW} 164"
		role="img"
		aria-label="Timeline of {round.contacts.length} contact{round.contacts.length > 1 ? 's' : ''}: {spans}. {marks.length} position reports at {marks.join(', ') || 'no'} minutes. {summary}"
		onclick={tap}
	>
		<rect x={X0 - 6} y="10" width={X1 - X0 + 12} height="112" class="hit" />
		<!-- axis -->
		<line x1={X0} y1="124" x2={X1} y2="124" class="axis" />
		{#each Array.from({ length: SPAN / 10 + 1 }, (_, i) => i * 10) as m (m)}
			<line x1={X(m)} y1="124" x2={X(m)} y2="129" class="axis" />
			<text x={X(m)} y="141" class="tick" text-anchor="middle">{m}</text>
		{/each}
		<text x={(X0 + X1) / 2} y="158" class="axt" text-anchor="middle">minutes since you started</text>

		<!-- contacts -->
		{#each round.contacts as c (c.call)}
			<rect x={X(c.start)} y={BAR_Y} width={X(c.end) - X(c.start)} height={BAR_H} rx="4" class="bar" />
			{#if checked}
				{const v = $derived(vOf(c))}
				{#if !v.hasStart}
					<circle cx={X(c.start)} cy={BAR_Y + BAR_H / 2} r="9" class="ring" />
					<text x={X(c.start)} y={BAR_Y - 6} class="miss" text-anchor="middle">start?</text>
				{/if}
				{#if !v.hasEnd}
					<circle cx={X(c.end)} cy={BAR_Y + BAR_H / 2} r="9" class="ring" />
					<text x={X(c.end)} y={BAR_Y - 6} class="miss" text-anchor="middle">end?</text>
				{/if}
				{#each v.longGaps as [a, b] (a)}
					<path d="M{X(a) + 2} {BAR_Y + BAR_H + 4} v5 H{X(b) - 2} v-5" class="gap" />
					<text x={(X(a) + X(b)) / 2} y={BAR_Y + BAR_H + 20} class="miss" text-anchor="middle">{b - a} min{narrow ? '' : ' with no report'}</text>
				{/each}
			{/if}
		{/each}

		<!-- position reports -->
		{#each marks as m, i (m)}
			{const stray = $derived(checked && verdict.stray.includes(m))}
			<g class={['mark', stray && 'stray']}>
				<line x1={X(m)} y1="34" x2={X(m)} y2={BAR_Y + BAR_H + 2} />
				<path d="M{X(m)} 36 l-6 -9 h12 z" />
				<text x={X(m)} y={lifted[i] ? 11 : 22} text-anchor="middle">{m}</text>
			</g>
		{/each}

		<!-- call signs last, with a halo, so marker lines never cross them -->
		{#each round.contacts as c (c.call)}
			{const wide = $derived(X(c.end) - X(c.start) >= 46)}
			<text x={(X(c.start) + X(c.end)) / 2} y={wide ? BAR_Y + 16 : BAR_Y + BAR_H + 12} class={['call', wide ? 'in' : 'out']} text-anchor="middle">{c.call}</text>
		{/each}
	</svg>
	</div>
	<p class="small contacts">
		<b>Contacts:</b>
		{#each round.contacts as c, i (c.call)}{i ? ' · ' : ' '}<span class="mono">{c.call}</span> minute {c.start} to {c.end}{/each}
	</p>
	<p class="tiny muted legend">
		<span class="lg"><span class="sw bar-k"></span> a contact (who you were talking to)</span>
		<span class="lg"><span class="sw mark-k"></span> a position report: tap the chart to add one, tap it again to remove it</span>
	</p>

	<div class="row entry" style="--gap: 0.5rem">
		<label class="row" style="--gap: 0.4rem">
			<span class="small">Report at minute</span>
			<input
				type="text"
				inputmode="decimal"
				autocomplete="off"
				bind:value={typed}
				class="num"
				aria-label="Minute for a position report"
				onkeydown={(e) => e.key === 'Enter' && addTyped()}
				oninput={() => (typedNote = null)}
			/>
		</label>
		<button type="button" class="btn small" onclick={addTyped}>Add or remove</button>
		<button type="button" class="btn small primary" onclick={check} disabled={!marks.length}>Check</button>
		{#if fixedDone}
			<button type="button" class="btn small" onclick={fresh}>New contacts</button>
		{/if}
	</div>
	<NumberNote text={typed} unit="min" />
	<p class={['small', 'note', typedNote && !typedNote.ok && 'bad-note']} aria-live="polite">{typedNote?.text ?? ''}</p>
	{#if marks.length}
		<p class="tiny muted marks">
			Reports at: {#each marks as m (m)}<button
					type="button"
					class="mchip mono"
					onclick={() => {
						typedNote = null;
						toggle(m);
					}} aria-label="Remove the report at minute {m}">{m} ×</button>{/each}
		</p>
	{/if}

	<div aria-live="polite">
		{#if message}
			<p class={['status', message.kind]}>{message.text}</p>
			<p class="tiny muted">{summary}</p>
		{/if}
	</div>
	<p class="tiny muted">Rounds solved: {solved.slice(0, 3).filter(Boolean).length}/3{extra ? ` · extra rounds: ${extra}` : ''}</p>
</div>

<style>
	.top {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
	}
	.ie {
		background: var(--part-b-soft);
		color: var(--part-b);
		border-color: transparent;
	}
	.rounds {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.rd {
		font: 600 0.8rem var(--font-sans);
		padding: 0.25rem 0.6rem;
		border-radius: 999px;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.rd.now {
		border-color: var(--accent);
		box-shadow: 0 0 0 3px var(--accent-soft);
	}
	.rd.ok {
		background: var(--ok-soft);
		color: var(--ok);
	}
	.rule {
		margin: 0.6rem 0 0.4rem;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		cursor: crosshair;
		touch-action: manipulation;
	}
	.hit {
		fill: transparent;
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.axt {
		font: 600 10.5px var(--font-sans);
		fill: var(--muted);
	}
	.bar {
		fill: var(--series-soft);
		stroke: var(--series);
		stroke-width: 2;
	}
	.call {
		font: 700 10px var(--font-mono);
		fill: var(--ink);
		pointer-events: none;
		paint-order: stroke;
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.call.in {
		stroke: var(--series-soft);
	}
	.call.out {
		stroke: var(--surface-2);
	}
	.mark {
		pointer-events: none;
	}
	.mark line {
		stroke: var(--series-2);
		stroke-width: 2;
	}
	.mark path {
		fill: var(--series-2);
	}
	.mark text {
		font: 700 10px var(--font-mono);
		fill: var(--series-2);
	}
	.mark.stray line {
		stroke-dasharray: 3 3;
	}
	.ring {
		fill: none;
		stroke: var(--bad);
		stroke-width: 2.5;
	}
	.gap {
		fill: none;
		stroke: var(--bad);
		stroke-width: 2;
		stroke-dasharray: 5 3;
	}
	.miss {
		font: 700 10px var(--font-sans);
		fill: var(--bad);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
		margin: 0.35rem 0;
	}
	.lg {
		display: inline-flex;
		gap: 0.35rem;
		align-items: center;
	}
	.sw {
		display: inline-block;
		flex: none;
		margin-left: 0.4rem;
	}
	.bar-k {
		width: 18px;
		height: 10px;
		background: var(--series-soft);
		border: 2px solid var(--series);
		border-radius: 3px;
	}
	.mark-k {
		width: 3px;
		height: 14px;
		background: var(--series-2);
	}
	.entry {
		align-items: center;
		flex-wrap: wrap;
	}
	.contacts {
		margin: 0.4rem 0 0;
	}
	.note {
		margin: 0.2rem 0 0;
	}
	.bad-note {
		color: var(--bad);
		font-weight: 600;
	}
	.note:empty {
		display: none;
	}
	.num {
		width: 5.5rem;
		padding: 0.3rem 0.5rem;
	}
	.marks {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		align-items: center;
		margin: 0.4rem 0 0;
	}
	.mchip {
		font-size: 0.78rem;
		padding: 0.1rem 0.45rem;
		border-radius: 999px;
		border: 1px solid var(--series-2);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0.2rem;
		font-weight: 600;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.status.info {
		background: var(--info-soft);
	}
</style>
