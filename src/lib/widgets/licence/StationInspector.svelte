<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Terms from './Terms.svelte';
	import { makeRng, randomSeed } from '#lib/quiz/rng';

	const w = useWidget();
	const MAX_WRONG = 2;

	type Line = { icon: string; text: string; breach?: boolean; why: string };
	type Case = { tag: string; lines: Line[] };
	// fixed cases and order (the same on the server and in the browser); exactly one breach each, placed on lines 1–4 twice each
	const CASES: Case[] = [
		{
			tag: 'At home',
			lines: [
				{ icon: '🏠', text: 'Aoife’s station is at the address shown on her licence.', why: 'Fine: that is exactly where the licence says the station is.' },
				{ icon: '🎧', text: 'On Saturday, Cian, a short-wave listener with no licence, made contacts while Aoife sat beside him.', why: 'Fine: anyone may operate under the licensee’s direct supervision, with no licence of their own.' },
				{ icon: '🧑', text: 'On Tuesday, Aoife’s son, who has no licence, made contacts while she was at work.', breach: true, why: 'Without a licence you may operate only under the licensee’s direct supervision. She wasn’t there.' },
				{ icon: '🛠️', text: 'Her 40 m transmitter is home-built and has no CE mark.', why: 'Fine: licensed amateurs may build and use their own gear.' }
			]
		},
		{
			tag: 'In the car',
			lines: [
				{ icon: '⚓', text: 'Today she is calling from her car, parked on a harbour quay.', breach: true, why: 'No land mobile station in a harbour, dock or estuary, or near an airport.' },
				{ icon: '🚗', text: 'The radio is installed in the car, and she signs EI2XKD/M.', why: 'Fine: /M is for a station installed in a land vehicle.' },
				{ icon: '📍', text: 'She gives her location at the start and end of every contact, and every 30 minutes in long ones.', why: 'Fine: start and end, and at least every 30 minutes.' },
				{ icon: '📶', text: 'She uses 50 W on 2 m.', why: 'Fine: 50 W is the land mobile limit on 2 m.' }
			]
		},
		{
			tag: 'On the lake',
			lines: [
				{ icon: '⛵', text: 'She signs EI2XKD/MM from a friend’s sailing dinghy on a lake.', why: 'Fine: any water counts as maritime mobile, lakes too.' },
				{ icon: '✋', text: 'Her friend, who owns the dinghy, said yes before she switched on.', why: 'Fine: the owner’s or skipper’s OK comes first.' },
				{ icon: '📓', text: 'Her position goes into the log for every contact.', why: 'Fine: on /MM the position must be logged.' },
				{ icon: '📻', text: 'She calls CQ on the 4 m band at 10 W.', breach: true, why: '/MM is not allowed on 4 m (70 MHz). 10 W is right, but only on the allowed bands.' }
			]
		},
		{
			tag: 'Licence details',
			lines: [
				{ icon: '📇', text: 'Her licence is Class 2: she has never taken a Morse test.', why: 'Fine: Class 2 has the same rights as Class 1.' },
				{ icon: '📦', text: 'She moved house, station and all, 9 weeks ago. The licence still shows her old address.', breach: true, why: 'Changes must reach ComReg within 28 days, and a new station address needs a licence amendment.' },
				{ icon: '📅', text: 'Her licence was issued in 2021, and she confirmed her details online in 2026.', why: 'Fine: confirm every 5 years.' },
				{ icon: '🕑', text: 'Her logbook times are all in UTC.', why: 'Fine: that is the rule.' }
			]
		},
		{
			tag: 'The logbook',
			lines: [
				{ icon: '📓', text: 'Unanswered CQ calls are not written down.', why: 'Fine: they no longer need logging.' },
				{ icon: '📓', text: 'Power is written in dBW, not in watts.', why: 'Fine: W or dBW are both allowed.' },
				{ icon: '📓', text: 'There is no column for the other operators’ names.', why: 'Fine: names are a nice extra, not required.' },
				{ icon: '📓', text: 'In July, times are copied straight from the kitchen clock.', breach: true, why: 'Log times must be in UTC. In Irish summer time that is one hour less than the clock.' }
			]
		},
		{
			tag: 'On the hill',
			lines: [
				{ icon: '🥾', text: 'She climbs a hill with a 5 W handheld for 2 m.', why: 'Fine: you may operate away from home.' },
				{ icon: '📻', text: 'From the summit she signs EI2XKD/P.', breach: true, why: 'Irish rules have no /P. Away from home, but not in a vehicle or on water: plain call sign.' },
				{ icon: '🏡', text: 'Last week, at a holiday cottage, she used her plain call sign.', why: 'Fine: away from home, not in a vehicle or on water, the plain call sign is right.' },
				{ icon: '🕑', text: 'She logs the summit contacts in UTC.', why: 'Fine.' }
			]
		},
		{
			tag: 'The club',
			lines: [
				{ icon: '🪪', text: 'The club’s named licensee is the secretary, who holds no amateur licence of their own.', breach: true, why: 'The club’s named licensee must hold their own licence, and answers for all the club’s radio equipment.' },
				{ icon: '🏛️', text: 'The club has a station of its own, under a club licence.', why: 'Fine: a club may have a licence, held for it by a named licensee.' },
				{ icon: '🤝', text: 'The members agree that the club call sign belongs to the club, not the secretary.', why: 'Fine: rights and call signs vest in the club.' },
				{ icon: '🏷️', text: 'Every control, meter and socket in the club shack is labelled.', why: 'Fine: good practice, and a licence requirement.' }
			]
		},
		{
			tag: 'Special event',
			lines: [
				{ icon: '🎉', text: 'The club plans a special event station for a festival on 20 June.', why: 'Fine: special call signs are made for this.' },
				{ icon: '⏳', text: 'They want the special call sign for three days.', why: 'Fine: from a couple of days up to a year.' },
				{ icon: '📝', text: 'They apply for the special call sign on eLicensing on 10 June.', breach: true, why: 'Apply at least one month before the event. Ten days is far too late.' },
				{ icon: '📶', text: 'They will use the club’s normal bands and powers.', why: 'Fine.' }
			]
		}
	];

	let cases = $state(CASES);
	let at = $state(0);
	let picked = $state<number[]>([]);
	let wrong = $state(0);
	let firstClick = $state(0);
	let round = $state(1);
	let completed = $state(false);

	const c = $derived(cases[at]);
	const found = $derived(picked.some((i) => c.lines[i].breach));
	const allClosed = $derived(at === cases.length - 1 && found);

	function pick(i: number) {
		if (found || picked.includes(i)) return;
		picked = [...picked, i];
		if (c.lines[i].breach) {
			if (picked.length === 1) firstClick++;
			if (at === cases.length - 1 && wrong <= MAX_WRONG && !completed) {
				completed = true;
				w.complete();
			}
		} else wrong++;
	}
	function next() {
		at++;
		picked = [];
	}
	function newRound() {
		const r = makeRng(randomSeed());
		cases = r.shuffle(CASES).map((k) => ({ ...k, lines: r.shuffle(k.lines) }));
		at = 0;
		picked = [];
		wrong = 0;
		firstClick = 0;
		round++;
	}
</script>

<div class="si">
	<div class="top">
		<span class="chip ie">Irish rules</span>
		<span class="small muted"
			>Case {at + 1} of {cases.length} · solved first time: {firstClick} · wrong accusations: <b class={[wrong > MAX_WRONG && 'bad']}>{wrong}</b> (at most {MAX_WRONG}){round >
			1
				? ` · round ${round}`
				: ''}</span
		>
	</div>

	<section class="folder">
		<div class="tabx">CASE {at + 1} · {c.tag}</div>
		<p class="small instr">Aoife holds licence EI2XKD. Exactly one line in this file breaks the Irish rules. Click it.</p>
		<ul class="lines">
			{#each c.lines as l, i (l.text)}
				{const shown = $derived(picked.includes(i))}
				<li>
					<button type="button" class={['line', shown && (l.breach ? 'breach' : 'fine')]} disabled={found && !shown} onclick={() => pick(i)} aria-pressed={shown}>
						<span class="ico" aria-hidden="true">{l.icon}</span>
						<span class="txt">
							<Terms text={l.text} interactive={false} />
							{#if shown}
								<span class="why">{l.breach ? '' : '✓ '}<Terms text={l.why} interactive={false} /></span>
							{/if}
						</span>
						{#if shown && l.breach}<span class="stamp">BREACH</span>{/if}
						{#if shown && !l.breach}<span class="stamp ok">LEGAL</span>{/if}
					</button>
				</li>
			{/each}
		</ul>
	</section>

	<div aria-live="polite" class="foot">
		{#if found && !allClosed}
			<p class="status good">✓ Case closed.</p>
			<button type="button" class="btn small primary" onclick={next}>Next case →</button>
		{:else if allClosed}
			<p class={['status', wrong <= MAX_WRONG ? 'good' : 'bad']}>
				{wrong <= MAX_WRONG
					? `All ${cases.length} cases closed with ${wrong} wrong accusation${wrong === 1 ? '' : 's'}. Inspector material!`
					: `All ${cases.length} cases closed, but with ${wrong} wrong accusations. Try a new round and aim for ${MAX_WRONG} or fewer.`}
			</p>
			<button type="button" class="btn small" onclick={newRound}>New round (shuffled)</button>
		{:else if picked.length}
			<p class="status info">That one is legal. Keep looking.</p>
		{/if}
	</div>
</div>

<style>
	.top {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
		margin-bottom: 0.9rem;
	}
	.ie {
		background: var(--part-b-soft);
		color: var(--part-b);
		border-color: transparent;
	}
	.folder {
		position: relative;
		background: var(--surface-2);
		border: 1px solid var(--line-strong);
		border-radius: 0 var(--radius-sm) var(--radius-sm) var(--radius-sm);
		padding: 0.9rem 0.8rem 0.6rem;
		margin-top: 1.3rem;
	}
	.tabx {
		position: absolute;
		top: -1.45rem;
		left: -1px;
		background: var(--surface-2);
		border: 1px solid var(--line-strong);
		border-bottom: 0;
		border-radius: var(--radius-sm) var(--radius-sm) 0 0;
		padding: 0.2rem 0.8rem;
		font: 800 0.72rem var(--font-mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--ink-2);
	}
	.instr {
		margin: 0 0 0.6rem;
	}
	.lines {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 0.4rem;
	}
	.line {
		width: 100%;
		display: flex;
		align-items: flex-start;
		gap: 0.6rem;
		text-align: left;
		font: inherit;
		font-size: 0.93rem;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		padding: 0.55rem 0.7rem;
		cursor: pointer;
	}
	.line:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.line:disabled {
		cursor: default;
		opacity: 0.75;
	}
	.line.breach {
		background: var(--bad-soft);
		border: 2px solid var(--bad);
		opacity: 1;
	}
	.line.fine {
		background: var(--ok-soft);
		opacity: 1;
	}
	.ico {
		font-size: 1.15rem;
		line-height: 1.3;
	}
	.txt {
		flex: 1;
	}
	.why {
		display: block;
		margin-top: 0.25rem;
		font-size: 0.85rem;
		color: var(--ink-2);
	}
	.stamp {
		font: 800 0.7rem var(--font-mono);
		letter-spacing: 0.1em;
		color: var(--bad);
		border: 2px solid var(--bad);
		border-radius: 4px;
		padding: 0.1rem 0.35rem;
		transform: rotate(-6deg);
		align-self: center;
	}
	.stamp.ok {
		color: var(--ok);
		border-color: var(--ok);
	}
	@media (max-width: 640px) {
		.line {
			flex-wrap: wrap;
		}
		.txt {
			flex: 1 1 calc(100% - 2.5rem);
		}
		.stamp {
			margin-left: 2rem;
		}
	}
	.foot {
		margin-top: 0.6rem;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0 0 0.5rem;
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
	b.bad {
		color: var(--bad);
	}
</style>
