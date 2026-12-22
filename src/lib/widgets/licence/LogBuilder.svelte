<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Terms from './Terms.svelte';
	import { LOG_FIELDS, hhmm, irishToUtc, parseTime, type LogField } from '#lib/content/data/licence-ie';

	const w = useWidget();

	// ── stage 1: which columns does the licence require? (fixed order, from the shared rules table) ──
	type Field = LogField;
	const FIELDS: Field[] = LOG_FIELDS;
	let sort = $state<Record<string, 'req' | 'extra' | undefined>>({});
	let sortChecked = $state(false);
	const sortedAll = $derived(FIELDS.every((f) => sort[f.id]));
	const sortRight = (f: Field) => (sort[f.id] === 'req') === f.required;
	const stage1Done = $derived(sortChecked && FIELDS.every(sortRight));
	const reqSlots = $derived(FIELDS.filter((f) => sort[f.id] === 'req'));
	const extraTray = $derived(FIELDS.filter((f) => sort[f.id] === 'extra'));

	function put(f: Field, where: 'req' | 'extra') {
		sort[f.id] = where;
		sortChecked = false;
	}

	// ── stages 2 and 3: write the times in UTC ──────────────────────────
	type Ev = { local: string; band: string; mode: string; power: string; call: string; note: string; example?: boolean };
	type Evening = { id: string; date: string; summer: boolean; badge: string; events: Ev[] };
	const EVENINGS: Evening[] = [
		{
			id: 'summer',
			date: '11 Jul 2026',
			summer: true,
			badge: 'Irish summer time: UTC is 1 hour behind your clock',
			events: [
				{ local: '19:05', band: '20 m', mode: 'SSB', power: '100 W', call: 'EA3QXZ', note: 'First transmission: a contact', example: true },
				{ local: '19:18', band: '20 m', mode: 'SSB', power: '100 W', call: 'G4QZX', note: 'Contact' },
				{ local: '19:40', band: '40 m', mode: 'CW', power: '50 W', call: '(none)', note: 'Change of band, mode and power' },
				{ local: '19:47', band: '40 m', mode: 'CW', power: '50 W', call: 'OK1VWT', note: 'Contact' },
				{ local: '20:31', band: '40 m', mode: 'CW', power: '50 W', call: 'OK1VWT', note: 'Last transmission of the day' }
			]
		},
		{
			id: 'winter',
			date: '12 Dec 2026',
			summer: false,
			badge: 'Irish winter time: UTC and your clock agree',
			events: [
				{ local: '18:20', band: '2 m', mode: 'FM', power: '25 W', call: 'MW0XKA', note: 'First transmission: a contact' },
				{ local: '18:55', band: '70 cm', mode: 'FM', power: '10 W', call: 'EI4HQ', note: 'Change of band and power, then a contact' },
				{ local: '19:30', band: '70 cm', mode: 'FM', power: '10 W', call: 'EI4HQ', note: 'Last transmission of the day' }
			]
		}
	];
	const answer = (ev: Evening, e: Ev) => hhmm(irishToUtc(parseTime(e.local)!, ev.summer));

	let tab = $state(0);
	let typed = $state<Record<string, string>>({});
	let timesChecked = $state<Record<string, boolean>>({});
	const key = (ev: Evening, i: number) => `${ev.id}-${i}`;
	const cellRight = (ev: Evening, i: number) => {
		const t = parseTime(typed[key(ev, i)] ?? '');
		return t !== null && hhmm(t) === answer(ev, ev.events[i]);
	};
	// tidy what was typed (1847, 18.47, 18 47 → 18:47) so the log reads the way it should be written
	function checkTimes(ev: Evening) {
		ev.events.forEach((e, i) => {
			const t = parseTime(typed[key(ev, i)] ?? '');
			if (!e.example && t !== null) typed[key(ev, i)] = hhmm(t);
		});
		timesChecked[ev.id] = true;
	}
	/** why a box can't be read as a time (empty string: it can, right or wrong) */
	function unread(ev: Evening, i: number) {
		const text = (typed[key(ev, i)] ?? '').trim();
		return !text ? 'empty' : parseTime(text) === null ? 'not a time' : '';
	}
	const anyUnread = (ev: Evening) => ev.events.some((e, i) => !e.example && unread(ev, i) !== '');
	const eveningDone = (ev: Evening) => !!timesChecked[ev.id] && ev.events.every((e, i) => e.example || cellRight(ev, i));
	const doneTabs = $derived([stage1Done, eveningDone(EVENINGS[0]), eveningDone(EVENINGS[1])]);

	$effect(() => {
		if (doneTabs.every(Boolean)) w.complete();
	});

	const TABS = ['1 · Design the log page', '2 · A summer evening', '3 · A winter evening'];
</script>

<div class="lb">
	<div class="top">
		<span class="chip ie">Irish rules</span>
		<div class="tabs" role="group" aria-label="Stages">
			{#each TABS as t, i (t)}
				<button type="button" aria-pressed={tab === i} class={['tab', tab === i && 'now', doneTabs[i] && 'ok']} onclick={() => (tab = i)}
					>{doneTabs[i] ? '✓ ' : ''}{t}</button
				>
			{/each}
		</div>
	</div>

	{#if tab === 0}
		<p class="small">Which columns does the licence <b>require</b>, and which are just <b>useful extras</b>? Sort all twelve, then check.</p>
		<div class="page" aria-label="Your log page">
			<div class="page-h">Required by your licence ({reqSlots.length}/6)</div>
			<div class="slots">
				{#each Array.from({ length: Math.max(6, reqSlots.length) }, (_, i) => i) as i (i)}
					<div class={['slot', !reqSlots[i] && 'empty', i >= 6 && 'over']}><Terms text={reqSlots[i]?.label ?? ''} /></div>
				{/each}
			</div>
			<div class="page-h">Useful extras ({extraTray.length})</div>
			<div class="tray">
				{#each extraTray as f (f.id)}<span class="tchip"><Terms text={f.label} /></span>{:else}<span class="tiny muted">nothing yet</span>{/each}
			</div>
		</div>
		<ul class="fields">
			{#each FIELDS as f (f.id)}
				{const verdict = $derived(sortChecked && sort[f.id] ? sortRight(f) : null)}
				<li class={['field', verdict === true && 'good', verdict === false && 'bad']}>
					<span class="flabel"><Terms text={f.label} /></span>
					<span class="row" style="--gap: 0.3rem">
						<button type="button" class={['opt', sort[f.id] === 'req' && 'on']} aria-pressed={sort[f.id] === 'req'} onclick={() => put(f, 'req')}>Required</button>
						<button type="button" class={['opt', sort[f.id] === 'extra' && 'on']} aria-pressed={sort[f.id] === 'extra'} onclick={() => put(f, 'extra')}>Extra</button>
					</span>
					{#if verdict !== null}
						<span class="why tiny">{verdict ? '✓' : '✗'} <Terms text={verdict ? f.why : f.required ? 'Not an extra: the licence requires this.' : 'Not required by the licence. Try again.'} /></span>
					{/if}
				</li>
			{/each}
		</ul>
		<div class="row" style="--gap: 0.5rem; align-items: center">
			<button type="button" class="btn small primary" disabled={!sortedAll} onclick={() => (sortChecked = true)}>Check</button>
			<span class="small" aria-live="polite">
				{#if !sortedAll}<span class="muted">{FIELDS.filter((f) => sort[f.id]).length}/12 sorted</span>
				{:else if stage1Done}<span class="good">✓ All twelve right. Now log two evenings in <Terms text="UTC" />.</span>
				{:else if sortChecked}<span class="bad">{FIELDS.filter((f) => !sortRight(f)).length} wrong: fix the red ones and check again.</span>{/if}
			</span>
		</div>
	{:else}
		{const ev = $derived(EVENINGS[tab - 1])}
		<div class={["badge", ev.summer && "summer"]}>
			<span class="clock" aria-hidden="true">{ev.summer ? '☀' : '❄'}</span>
			<span><b>{ev.date}.</b> <Terms text={ev.badge} />.</span>
		</div>
		<p class="small">Your clock showed the <b>local</b> times on the left. Write each one into the log in <b><Terms text="UTC" /></b> (hh:mm).</p>
		<div class="log" role="table" aria-label="Logbook for {ev.date}">
			<div class="lrow head" role="row">
				<span role="columnheader">Your clock</span><span role="columnheader">Time (<Terms text="UTC" />)</span><span role="columnheader">Band</span><span role="columnheader"
					>Mode</span
				><span role="columnheader">Power</span><span role="columnheader">Call sign</span><span role="columnheader">Note</span>
			</div>
			{#each ev.events as e, i (i)}
				{const k = $derived(key(ev, i))}
				{const v = $derived(timesChecked[ev.id] && !e.example ? cellRight(ev, i) : null)}
				<div class="lrow" role="row">
					<span role="cell" class="mono local" data-h="Your clock">{e.local}</span>
					<span role="cell" class="utc" data-h="Time (UTC)">
						{#if e.example}
							<span class="mono ex">{answer(ev, e)}</span><span class="tiny muted"> worked example</span>
						{:else}
							<input
								type="text"
								inputmode="numeric"
								placeholder="hh:mm"
								class={['tin', 'mono', v === true && 'good', v === false && 'bad']}
								aria-label="UTC time for the event at {e.local} local time"
								bind:value={typed[k]}
								oninput={() => (timesChecked[ev.id] = false)}
								onkeydown={(e) => e.key === 'Enter' && checkTimes(ev)}
							/>
							{#if v === false}<span class="tiny bad">✗ {unread(ev, i)}</span>{:else if v === true}<span class="tiny good">✓</span>{/if}
						{/if}
					</span>
					<span role="cell" data-h="Band">{e.band}</span>
					<span role="cell" data-h="Mode"><Terms text={e.mode} /></span>
					<span role="cell" class="mono" data-h="Power">{e.power}</span>
					<span role="cell" class="mono" data-h="Call sign">{e.call}</span>
					<span role="cell" class="note" data-h="Note">{e.note}</span>
				</div>
			{/each}
		</div>
		<div class="row" style="--gap: 0.5rem; align-items: center; margin-top: 0.6rem">
			<button type="button" class="btn small primary" onclick={() => checkTimes(ev)}>Check the times</button>
			<span class="small" aria-live="polite">
				{#if eveningDone(ev)}
					<span class="good">✓ All in UTC. <Terms text={ev.summer ? 'Summer: one hour less than your clock.' : 'Winter: Irish time and UTC are the same.'} /></span>
				{:else if timesChecked[ev.id]}
					<span class="bad"
						>Not yet. {anyUnread(ev) ? 'Write every time as hh:mm, for example 08:45. ' : ''}<Terms
							text={ev.summer
								? 'In summer Irish clocks run 1 hour ahead of UTC, so take 1 hour off.'
								: 'In winter Irish time is UTC: nothing to change.'}
						/></span
					>
				{/if}
			</span>
		</div>
	{/if}
</div>

<style>
	.top {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
		margin-bottom: 0.6rem;
	}
	.ie {
		background: var(--part-b-soft);
		color: var(--part-b);
		border-color: transparent;
	}
	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.tab {
		font: 600 0.82rem var(--font-sans);
		padding: 0.3rem 0.7rem;
		border-radius: 999px;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.tab.now {
		border-color: var(--accent);
		box-shadow: 0 0 0 3px var(--accent-soft);
	}
	.tab.ok {
		background: var(--ok-soft);
		color: var(--ok);
	}
	.page {
		background: var(--surface-2);
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		padding: 0.6rem;
		margin: 0.5rem 0 0.75rem;
	}
	.page-h {
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted);
		margin: 0.2rem 0 0.3rem;
	}
	.slots {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 0.3rem;
		margin-bottom: 0.5rem;
	}
	.slot {
		min-height: 3.2rem;
		border: 1.5px solid var(--line-strong);
		border-radius: 6px;
		background: var(--surface);
		font-size: 0.74rem;
		font-weight: 600;
		padding: 0.3rem;
		line-height: 1.2;
	}
	.slot.empty {
		border-style: dashed;
		background: transparent;
	}
	.slot.over {
		border-color: var(--bad);
	}
	.tray {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.tchip {
		font-size: 0.76rem;
		padding: 0.15rem 0.5rem;
		border-radius: 999px;
		background: var(--surface);
		border: 1px solid var(--line-strong);
	}
	.fields {
		list-style: none;
		padding: 0;
		margin: 0 0 0.6rem;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem;
	}
	.field {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.3rem 0.5rem;
		padding: 0.4rem 0.55rem;
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		background: var(--surface);
	}
	.field.good {
		background: var(--ok-soft);
	}
	.field.bad {
		background: var(--bad-soft);
	}
	.flabel {
		font-size: 0.88rem;
		font-weight: 600;
		flex: 1 1 12rem;
	}
	.why {
		flex-basis: 100%;
	}
	.opt {
		font: 600 0.78rem var(--font-sans);
		padding: 0.22rem 0.55rem;
		border-radius: 6px;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.opt.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	.badge {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--info-soft);
		font-size: 0.92rem;
		margin-bottom: 0.5rem;
	}
	.badge.summer {
		background: var(--accent-soft);
	}
	.clock {
		font-size: 1.2rem;
	}
	.log {
		background: var(--surface-2);
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		overflow: hidden;
		font-size: 0.86rem;
	}
	.lrow {
		display: grid;
		grid-template-columns: 4.2rem 8.6rem 3.6rem 3rem 3.6rem 5rem minmax(0, 1fr);
		gap: 0.4rem;
		align-items: center;
		padding: 0.35rem 0.55rem;
		border-bottom: 1px solid var(--line);
	}
	.lrow:last-child {
		border-bottom: 0;
	}
	.lrow.head {
		font-size: 0.7rem;
		font-weight: 800;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--muted);
		background: var(--surface-3);
	}
	.local {
		color: var(--ink-2);
	}
	.utc {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.ex {
		font-weight: 700;
		color: var(--ok);
	}
	.tin {
		width: 5.4rem;
		padding: 0.25rem 0.4rem;
	}
	.tin.good {
		border-color: var(--ok);
	}
	.tin.bad {
		border-color: var(--bad);
		background: var(--bad-soft);
	}
	.note {
		color: var(--ink-2);
		font-size: 0.8rem;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
		font-weight: 600;
	}
	@media (max-width: 760px) {
		.slots {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.fields {
			grid-template-columns: 1fr;
		}
		.lrow.head {
			display: none;
		}
		.lrow {
			grid-template-columns: 1fr 1fr;
			background: var(--surface);
			margin: 0.4rem;
			border: 1px solid var(--line);
			border-radius: var(--radius-sm);
		}
		.lrow [data-h]::before {
			content: attr(data-h) ': ';
			font-size: 0.7rem;
			font-weight: 700;
			color: var(--muted);
			text-transform: uppercase;
			margin-right: 0.2rem;
		}
		.utc,
		.note {
			grid-column: 1 / -1;
		}
	}
</style>
