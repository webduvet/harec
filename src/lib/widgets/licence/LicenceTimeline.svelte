<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Terms from './Terms.svelte';
	import { addDays, addMonth, dateText, sameDay, weekday, IE, type Ymd } from '#lib/content/data/licence-ie';

	const w = useWidget();
	const MAX_WRONG = 2;

	type Opt = { text: string; right: boolean; why: string };
	type Step = { when: string; hideWhen?: boolean; at: number; title: string; situation: string; kind: 'choice' | 'calendar' | 'year'; options?: Opt[]; done: string };
	const STEPS: Step[] = [
		{
			when: 'June 2026',
			at: 2026.42,
			title: 'Exam passed',
			situation: 'You passed both parts. Your HAREC certificate arrives from ComReg. What do you do next?',
			kind: 'choice',
			// the right option sits in a different place in every step (fixed, so the page renders the same on the server)
			options: [
				{ text: 'Start transmitting: the certificate is your licence', right: false, why: 'The certificate only proves you passed. You may transmit once your licence, with its call sign, is issued.' },
				{ text: 'Wait: a call sign will arrive in the post by itself', right: false, why: 'Nothing happens until you apply.' },
				{ text: 'Apply for a licence on ComReg’s eLicensing website', right: true, why: 'Every new application goes through eLicensing.' },
				{ text: 'Ask the exam organisers to send you a licence', right: false, why: 'The IRTS runs the exam sittings. Licences come from ComReg.' }
			],
			done: 'You apply online.'
		},
		{
			when: 'July 2026',
			at: 2026.55,
			title: 'Licence arrives',
			situation: 'Your licence arrives, with your call sign on it. How long does it last?',
			kind: 'choice',
			options: [
				{ text: 'One year, then you renew it and pay again', right: false, why: 'There is no yearly renewal.' },
				{ text: 'For life, with a check-in every 5 years', right: true, why: 'Irish licences last for the holder’s lifetime, with a check-in every 5 years.' },
				{ text: 'Five years, then you sit the exam again', right: false, why: 'The 5-year step is only a confirmation of your details, not a new exam.' },
				{ text: 'Ten years, then it simply runs out', right: false, why: 'It doesn’t expire: it lasts for life.' }
			],
			done: 'For life, with a 5-yearly check-in.'
		},
		{
			when: '3 March 2028',
			at: 2028.17,
			title: 'Moving house',
			situation: 'You move house on Friday 3 March 2028, and the station moves with you. Tap the last day on which you can still tell ComReg in time.',
			kind: 'calendar',
			done: 'Told ComReg within 28 days (a licence amendment).'
		},
		{
			when: 'July 2031',
			hideWhen: true,
			at: 2031.55,
			title: 'First check-in',
			situation: 'In which year must you first confirm your licence details? Tap the year on the timeline, or a year button.',
			kind: 'year',
			done: 'Confirmed in 2031, then 2036, 2041…'
		},
		{
			when: '2033',
			at: 2033.5,
			title: 'Morse test',
			situation: 'You pass the IRTS Morse test. What changes for your licence?',
			kind: 'choice',
			options: [
				{ text: 'You get extra bands and more power than Class 2 holders', right: false, why: 'Class 1 and Class 2 have exactly the same rights in Ireland.' },
				{ text: 'Nothing: Ireland has only one class of amateur licence', right: false, why: 'There are two: Class 1 (with Morse evidence) and Class 2.' },
				{ text: 'Your licence now works abroad, which it didn’t before', right: false, why: 'Both classes are CEPT licences already.' },
				{ text: 'You can switch to Class 1: a shorter call sign, same rights', right: true, why: 'The two classes have the same rights. Only the call sign differs.' }
			],
			done: 'Class 1: shorter call sign, same rights.'
		},
		{
			when: '2035',
			at: 2035.5,
			title: 'New email and phone',
			situation: 'Your email address and your phone number change. What must you do?',
			kind: 'choice',
			options: [
				{ text: 'Update them on eLicensing within 28 days', right: true, why: 'Any change to your licence details, contact details included: as soon as possible, at the latest 28 days.' },
				{ text: 'Nothing until the next 5-year confirmation', right: false, why: 'Changes can’t wait years: 28 days at most.' },
				{ text: 'Nothing: only a change of address counts', right: false, why: 'Contact details are licence details too.' },
				{ text: 'Write the change in your logbook', right: false, why: 'The log records transmissions. ComReg must be told directly.' }
			],
			done: 'Updated within 28 days.'
		},
		{
			when: '2040',
			at: 2040.5,
			title: 'Giving up',
			situation: 'You decide to give up radio and close down for good. What do you do?',
			kind: 'choice',
			options: [
				{ text: 'Just stop transmitting: the licence lapses by itself', right: false, why: 'A lifetime licence doesn’t lapse because you go quiet.' },
				{ text: 'Ask ComReg in writing to cancel it; fees aren’t refunded', right: true, why: 'A licence is cancelled at the holder’s written request. No refunds.' },
				{ text: 'Cancel it and claim back the fees you paid', right: false, why: 'Fees are not refunded on cancellation.' },
				{
					text: 'Pass the licence on to your niece',
					right: false,
					why: 'A licence is issued to one person, the licensee. Your niece would pass the exam and apply for a licence of her own.'
				}
			],
			done: 'Cancelled in writing.'
		}
	];

	// the calendar step, computed once (no clock reading: same on server and browser)
	const MOVE: Ymd = { y: 2028, m: 3, d: 3 };
	const LAST = addDays(MOVE, IE.changeDays);
	const MONTH_LATER = addMonth(MOVE);
	const FIRST: Ymd = { y: 2028, m: 3, d: 1 };
	const DAYS: Ymd[] = Array.from({ length: 40 }, (_, i) => addDays(FIRST, i));
	const LEAD = weekday(FIRST);
	const inWindow = (d: Ymd) => !before(d, MOVE) && !before(LAST, d);
	function before(a: Ymd, b: Ymd) {
		return a.y * 10000 + a.m * 100 + a.d < b.y * 10000 + b.m * 100 + b.d;
	}

	let at = $state(0);
	let wrong = $state(0);
	let solved = $state(false);
	let feedback = $state<{ ok: boolean; text: string } | null>(null);
	let tried = $state<string[]>([]);

	const step = $derived(STEPS[at]);
	const finished = $derived(at === STEPS.length - 1 && solved);

	function answer(ok: boolean, text: string, id: string, penalise = true) {
		if (solved) return;
		feedback = { ok, text };
		if (ok) {
			solved = true;
			if (at === STEPS.length - 1 && wrong <= MAX_WRONG) w.complete();
		} else if (penalise && !tried.includes(id)) {
			wrong++;
			tried = [...tried, id];
		}
	}
	function choose(o: Opt) {
		answer(o.right, `${o.right ? 'Right.' : 'Not quite.'} ${o.why}`, o.text);
	}
	function pickDay(d: Ymd) {
		if (sameDay(d, LAST)) answer(true, `Right: 31 March 2028 is ${IE.changeDays} days after the move. Tell ComReg as soon as you can, and at the latest then. A new station address needs a licence amendment, made on eLicensing.`, 'd');
		else if (before(d, MOVE)) answer(false, 'That is before you moved!', dateText(d), false);
		else if (!before(LAST, d)) answer(false, `${dateText(d)} is in time, and sooner is better. But it isn’t the last day you may leave it to.`, dateText(d), false);
		else if (sameDay(d, MONTH_LATER)) answer(false, `${dateText(d)} is a calendar month later: that is 31 days here, 3 days too late. The rule is 28 days.`, dateText(d));
		else answer(false, `${dateText(d)} is too late: the limit is ${IE.changeDays} days after the change.`, dateText(d));
	}
	function pickYear(y: number) {
		if (y === 2031) answer(true, 'Right: 5 years after July 2026. Then every 5 years: 2036, 2041 and so on.', 'y');
		else answer(false, `Not ${y}. Count 5 years from when the licence was issued, in July 2026.`, `y${y}`);
	}
	function next() {
		at++;
		solved = false;
		feedback = null;
	}

	// timeline geometry
	const T0 = 2026.3;
	const T1 = 2042.05;
	// drawn at real pixel width so the year labels stay readable on a phone
	let cw = $state(640);
	const VW = $derived(Math.max(300, Math.min(640, Math.round(cw))));
	const narrow = $derived(VW < 480);
	const X = (t: number) => 26 + ((VW - 52) * (t - T0)) / (T1 - T0);
	const AXIS_Y = 88;
	const YEARS = Array.from({ length: 16 }, (_, i) => 2027 + i);
	const showConfirm = $derived(at > 3 || (at === 3 && solved));
	// once the licence is cancelled, no check-ins are due after that
	const flags = $derived([2031.55, 2036.55, 2041.55].filter((t) => !finished || t < STEPS[STEPS.length - 1].at));
	const over = $derived(wrong > MAX_WRONG);
</script>

<div class="lt">
	<div class="top">
		<span class="chip ie">Irish rules</span>
		<span class="small muted">Step {at + 1} of {STEPS.length} · wrong moves: <b class={[wrong > MAX_WRONG && 'bad']}>{wrong}</b> (at most {MAX_WRONG})</span>
	</div>

	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div bind:clientWidth={cw}>
	<svg viewBox="0 0 {VW} 120" role="img" aria-label="Timeline of your licence from 2026 to 2042. Step {at + 1}: {step.title}.">
		<line x1="26" y1={AXIS_Y} x2={VW - 26} y2={AXIS_Y} class="axis" />
		{#each [2026, ...YEARS] as y (y)}
			{#if y >= 2027}<line x1={X(y)} y1={AXIS_Y - 4} x2={X(y)} y2={AXIS_Y + 4} class="axis" />{/if}
			{#if y % (narrow ? 4 : 2) === 0 && y > 2026}<text x={X(y)} y={AXIS_Y + 18} class="tick" text-anchor="middle">{y}</text>{/if}
		{/each}
		{#if step.kind === 'year' && !solved}
			{#each YEARS.slice(0, 14) as y (y)}
				<g class="yz" onclick={() => pickYear(y)}>
					<rect x={X(y)} y={AXIS_Y - 14} width={X(y + 1) - X(y)} height="28" />
				</g>
			{/each}
		{/if}
		{#if showConfirm}
			{#each flags as t (t)}
				<path d="M{X(t)} {AXIS_Y} v-16 l9 4 l-9 4" class="flag" />
				<text x={X(t)} y={AXIS_Y + 30} class="ftext" text-anchor="middle">confirm</text>
			{/each}
		{/if}
		{#each STEPS as s, i (i)}
			<!-- a step whose date is the question (the first check-in) gets its pin only once it is answered -->
			{#if i < at || (i === at && (!s.hideWhen || solved))}
				{const y = $derived(i % 2 === 0 ? 30 : 54)}
				{const isDone = $derived(i < at || (i === at && solved))}
				<line x1={X(s.at)} y1={y} x2={X(s.at)} y2={AXIS_Y} class="stem" />
				<circle cx={X(s.at)} cy={y} r="8" class={['pin', isDone ? 'done' : 'now']} />
				<text x={X(s.at)} y={y + 3.5} class="pnum" text-anchor="middle">{isDone ? '✓' : i + 1}</text>
			{/if}
		{/each}
	</svg>
	</div>

	<ol class="events">
		{#each STEPS as s, i (i)}
			<li class={[i === at && 'now', (i < at || (i === at && solved)) && 'done']}>
				<b>{i + 1}.</b>
				{#if i < at || (i === at && solved)}{s.when} · {s.title}: <span class="muted"><Terms text={s.done} /></span>
				{:else if i === at}{s.hideWhen ? 'Later' : s.when} · {s.title}
				{:else}<span class="muted">…</span>{/if}
			</li>
		{/each}
	</ol>

	<section class="card flat ev">
		<p class="eyebrow">{step.hideWhen && !solved ? 'Later' : step.when} · {step.title}</p>
		<p><Terms text={step.situation} /></p>
		{#if step.kind === 'choice' && step.options}
			<div class="opts">
				{#each step.options as o (o.text)}
					<button type="button" class={['btn', 'opt', solved && o.right && 'right', tried.includes(o.text) && 'tried']} disabled={solved} onclick={() => choose(o)}><span><Terms text={o.text} interactive={false} /></span></button>
				{/each}
			</div>
		{:else if step.kind === 'calendar'}
			<div class="cal" role="group" aria-label="Calendar, March to April 2028">
				{#each ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as d (d)}<span class="dow" aria-hidden="true">{d}</span>{/each}
				{#each Array.from({ length: LEAD }, (_, i) => i) as i (i)}<span></span>{/each}
				{#each DAYS as d (d.m * 100 + d.d)}
					{const isMove = $derived(sameDay(d, MOVE))}
					<button
						type="button"
						class={['day', isMove && 'move', solved && inWindow(d) && 'win', solved && sameDay(d, LAST) && 'last', tried.includes(dateText(d)) && 'tried']}
						disabled={solved || isMove}
						aria-label={dateText(d)}
						onclick={() => pickDay(d)}
					>
						<span class="dn">{d.d === 1 ? (d.m === 3 ? '1 Mar' : '1 Apr') : d.d}</span>
						{#if isMove}<span class="tag">moved</span>{/if}
						{#if solved && sameDay(d, LAST)}<span class="tag">last day</span>{/if}
						{#if tried.includes(dateText(d)) && !solved}<span class="tag x">✗</span>{/if}
					</button>
				{/each}
			</div>
			{#if solved}<p class="tiny muted legend"><span class="sw"></span> within {IE.changeDays} days of the move (4 weeks: shorter than a month here)</p>{/if}
		{:else}
			<div class="row years" style="--gap: 0.3rem">
				{#each [2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034] as y (y)}
					<button type="button" class={['btn', 'small', tried.includes(`y${y}`) && 'tried']} disabled={solved} onclick={() => pickYear(y)}>{y}</button>
				{/each}
			</div>
		{/if}

		<div aria-live="polite">
			{#if feedback}
				<p class={['status', feedback.ok ? 'good' : 'bad']}>{feedback.ok ? '✓' : '✗'} <Terms text={feedback.text} /></p>
			{/if}
			{#if over && !finished}
				<p class="status bad">Over the limit: {wrong} wrong moves. Finish for practice, or press Reset to try for {MAX_WRONG} or fewer.</p>
			{/if}
		</div>
		{#if solved && at < STEPS.length - 1}
			<button type="button" class="btn small primary" onclick={next}>Next event →</button>
		{/if}
		{#if finished}
			<p class={['status', wrong <= MAX_WRONG ? 'good' : 'bad']}>
				{wrong <= MAX_WRONG
					? `Licence steered from exam to retirement with ${wrong} wrong move${wrong === 1 ? '' : 's'}. Well done!`
					: `You reached the end with ${wrong} wrong moves. Press Reset and try for ${MAX_WRONG} or fewer.`}
			</p>
		{/if}
	</section>
</div>

<style>
	.top {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
		margin-bottom: 0.4rem;
	}
	.ie {
		background: var(--part-b-soft);
		color: var(--part-b);
		border-color: transparent;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.stem {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.pin {
		stroke-width: 2;
	}
	.pin.done {
		fill: var(--ok);
		stroke: var(--ok);
	}
	.pin.now {
		fill: var(--accent);
		stroke: var(--accent);
	}
	.pnum {
		font: 800 9.5px var(--font-sans);
		fill: #fff;
		pointer-events: none;
	}
	.flag {
		fill: var(--series);
		stroke: var(--series);
		stroke-width: 1.5;
	}
	.ftext {
		font: 700 9px var(--font-sans);
		fill: var(--series);
	}
	.yz {
		cursor: pointer;
	}
	.yz rect {
		fill: var(--accent);
		fill-opacity: 0.06;
		stroke: var(--accent);
		stroke-opacity: 0.25;
	}
	.yz:hover rect {
		fill-opacity: 0.25;
	}
	.events {
		list-style: none;
		padding: 0;
		margin: 0.5rem 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.15rem 1rem;
		font-size: 0.84rem;
	}
	.events li.now {
		color: var(--accent-ink);
		font-weight: 600;
	}
	.events li.done b {
		color: var(--ok);
	}
	.ev {
		padding: 0.75rem 0.9rem;
	}
	.ev p {
		margin: 0 0 0.5rem;
	}
	.eyebrow {
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.opts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem;
		margin-bottom: 0.5rem;
	}
	.opt {
		white-space: normal;
		text-align: left;
		justify-content: flex-start;
		border-radius: var(--radius-sm);
		font-weight: 500;
		font-size: 0.9rem;
	}
	.opt.right {
		background: var(--ok-soft);
		border-color: var(--ok);
		opacity: 1;
	}
	.tried {
		background: var(--bad-soft);
		border-color: var(--bad);
	}
	.cal {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 0.25rem;
		max-width: 30rem;
		margin-bottom: 0.4rem;
	}
	.dow {
		font-size: 0.7rem;
		font-weight: 700;
		color: var(--muted);
		text-align: center;
	}
	.day {
		min-height: 2.6rem;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: var(--surface);
		color: var(--ink);
		font: 600 0.85rem var(--font-mono);
		cursor: pointer;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 0.1rem;
	}
	.day:disabled {
		cursor: default;
	}
	.day.move {
		background: var(--accent-soft);
		border-color: var(--accent);
		color: var(--accent-ink);
	}
	.day.win {
		background: var(--ok-soft);
	}
	.day.last {
		border: 2px solid var(--ok);
	}
	.day.tried {
		background: var(--bad-soft);
		border-color: var(--bad);
	}
	.dn {
		font-size: 0.8rem;
	}
	.tag {
		font: 700 0.6rem var(--font-sans);
		text-transform: uppercase;
		letter-spacing: 0.03em;
	}
	.tag.x {
		color: var(--bad);
	}
	@media (max-width: 640px) {
		.tag {
			font-size: 0.5rem;
			letter-spacing: 0;
		}
	}
	.legend {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}
	.sw {
		display: inline-block;
		width: 14px;
		height: 14px;
		background: var(--ok-soft);
		border: 1px solid var(--ok);
		border-radius: 3px;
	}
	.years {
		flex-wrap: wrap;
		margin-bottom: 0.5rem;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.3rem 0 0.5rem;
		font-weight: 600;
		font-size: 0.92rem;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	b.bad {
		color: var(--bad);
	}
	@media (max-width: 640px) {
		.opts,
		.events {
			grid-template-columns: 1fr;
		}
	}
</style>
