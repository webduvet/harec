<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng } from '#lib/quiz/rng';
	import Tagged from './Tagged.svelte';

	const w = useWidget();
	const MAX_SLIPS = 2;
	const FINE = 'This line is fine';

	interface Option {
		text: string;
		ok: boolean;
		why: string;
	}
	interface Line {
		text: string;
		options: Option[];
	}
	interface Round {
		title: string;
		speaker: string;
		intro: string;
		lines: Line[];
	}

	const fine = (why: string, wrong: [string, string][]): Option[] => [{ text: FINE, ok: true, why }, ...wrong.map(([text, w]) => ({ text, ok: false, why: w }))];
	const fix = (text: string, why: string, wrong: [string, string], fineWhy: string): Option[] => [
		{ text, ok: true, why },
		{ text: wrong[0], ok: false, why: wrong[1] },
		{ text: FINE, ok: false, why: fineWhy }
	];

	const ROUND1: Round = {
		title: 'Round 1 · Niamh answers her first CQ',
		speaker: 'EI8JMS · Niamh, first week on the air, answering K2WQV (Dave)',
		intro: 'Check each of Niamh’s lines. Is it fine, or what should she fix?',
		lines: [
			{
				text: 'Hi Dave, it’s Niamh here!',
				options: fix(
					'Start with the call signs: “K2WQV from EI8JMS”',
					'Call signs identify stations; first names don’t. Their call first, then hers.',
					['Add her surname, so he knows exactly who she is', 'Surnames are rarely used on air, and a name still isn’t a call sign.'],
					'A first name isn’t a call sign. She hasn’t identified at all.'
				)
			},
			{
				text: 'Thanks for coming back to me, Dave, you’re loud and clear here.',
				options: fine('First names are exactly how hams address each other, once the call signs have been given.', [
					['Use “Mr” and his surname instead: first names are too casual', 'Hams use first names, or nicknames. Surnames are rare.'],
					['Say it in Q-codes instead', 'Plain words are better on phone. Q-codes are not compulsory.']
				])
			},
			{
				text: 'My name is Niamh: November India Alfa Mike Hotel.',
				options: fine('First name, spelled with the ITU alphabet. Perfect.', [
					['Spell it with funnier words, so he remembers it', 'Home-made words can’t be guessed through noise. Only the ITU words.'],
					['Give her surname too', 'Not needed: hams use first names.']
				])
			},
			{
				text: 'My call is Echo Ireland Eight Juliett Mike Sugar.',
				options: fix(
					'Use only ITU words: Echo India Eight Juliett Mike Sierra',
					'“Ireland” and “Sugar” aren’t ITU words. Through noise, they can be misheard.',
					['Spell it a second time with different words', 'Two spellings in one breath just add confusion.'],
					'“Ireland” and “Sugar” are not in the ITU alphabet: India and Sierra.'
				)
			},
			{
				text: 'Ten-four, what’s your twenty?',
				options: fix(
					'Drop the CB codes: “Thanks, where are you located?”',
					'CB codes aren’t used in amateur radio, and many hams won’t understand them.',
					['Say “ten-four” twice, so it’s clear', 'Repeating a code he may not know doesn’t help. Plain words do.'],
					'Those are CB codes. Many radio amateurs won’t understand them.'
				)
			},
			{
				text: 'QSL QSL, QRK five, QSB here, QTH Galway, QRU.',
				options: fix(
					'On phone, say most of it in plain words; a few Q-codes are fine',
					'A sentence made only of Q-codes is a puzzle, not a conversation.',
					['Add more Q-codes to be more precise', 'Even more codes makes it even harder to follow.'],
					'On phone, a string of Q-codes is hard to follow. Use plain words, with a few common codes.'
				)
			},
			{
				text: 'I’m running 5 watts, so this is EI8JMS stroke QRP.',
				options: fix(
					'No /QRP in Ireland: sign EI8JMS and just say she’s on low power',
					'Irish rules allow only /M and /MM after a call sign. Saying “low power” in words is fine.',
					['Sign EI8JMS/P instead', '/P isn’t allowed in Ireland either.'],
					'/QRP isn’t allowed in Ireland: only /M and /MM may be added.'
				)
			},
			{
				text: 'Best 73s to you and the family!',
				options: fix(
					'Just “73”: it already means best regards',
					'73 means “best regards”. “Best 73s” says best twice and adds an s.',
					['Make it “many 73s”', 'Still an s too many: 73 is already “best regards”.'],
					'73 already means “best regards”, so no “best” and no “s”.'
				)
			},
			{
				text: 'K2WQV from 8JMS, over.',
				options: fix(
					'Give her full call: “K2WQV from EI8JMS”',
					'Always the full call sign, exactly as issued. In Ireland anything else is illegal.',
					['Leave out K2WQV as well', 'Then nobody knows who is talking to whom.'],
					'“8JMS” is only part of her call sign. Always the full call.'
				)
			}
		]
	};

	type Reason = 'Religion' | 'Politics' | 'Advertising a business' | 'Broadcasting' | 'Insulting a group' | 'Bathroom humour';
	const REASONS: Reason[] = ['Religion', 'Politics', 'Advertising a business', 'Broadcasting', 'Insulting a group', 'Bathroom humour'];
	const rr = makeRng(29);
	/** a line with one off-limits reason, or a fine line (reason null) */
	function topic(text: string, reason: Reason | null, why: string): Line {
		const others = rr.sample(
			REASONS.filter((r) => r !== reason),
			reason ? 1 : 2
		);
		const opts: Option[] = reason
			? [
					{ text: `Avoid: ${reason.toLowerCase()}`, ok: true, why },
					{ text: FINE, ok: false, why },
					...others.map((o) => ({ text: `Avoid: ${o.toLowerCase()}`, ok: false, why: `Not ${o.toLowerCase()}. ${why}` }))
				]
			: [{ text: FINE, ok: true, why }, ...others.map((o) => ({ text: `Avoid: ${o.toLowerCase()}`, ok: false, why }))];
		return { text, options: opts };
	}
	const ROUND2: Round = {
		title: 'Round 2 · A ragchew goes off the rails',
		speaker: 'EI7RNL · Ronan, in a long chat with Niamh',
		intro: 'Which lines are fine? Which break a rule (no broadcasting, no business) or bring up one of the five subjects to avoid?',
		lines: [
			topic('The new antenna is working great on 20 metres.', null, 'Radio itself is always a fine topic.'),
			topic('Back from a hike in Connemara today. Amazing views!', null, 'Your weekend is a remark of a personal character: fine.'),
			topic('By the way, you really must vote for the Green Shamrock Party on Friday.', 'Politics', 'Telling people how to vote is politics.'),
			topic('I’m an electrician by trade.', null, 'Saying what you do for a living is fine.'),
			topic('…and if you need any rewiring, ring my business: best prices in Galway!', 'Advertising a business', 'Mentioning your job is fine; touting for customers is not.'),
			topic('Let me play a song I recorded, for anyone out there listening.', 'Broadcasting', 'Music for an unknown audience is broadcasting, which needs a different licence.'),
			topic('[starts a joke that makes fun of people from another country]', 'Insulting a group', 'Jokes that put down any group of people are out.'),
			topic('[starts a rude toilet joke]', 'Bathroom humour', 'The playback test: would you want it played over the school loudspeakers with your call sign on it? No? Then it stays off the air.'),
			topic('Let me explain why my religion is the only true one.', 'Religion', 'Religion is one of the five subjects to avoid.')
		]
	};

	// mix the options (same order on the server and in the browser)
	const rng = makeRng(31);
	const ROUNDS = [ROUND1, ROUND2].map((r) => ({ ...r, lines: r.lines.map((l) => ({ ...l, options: rng.shuffle(l.options) })) }));

	let round = $state(0);
	let cleared = $state<boolean[]>([false, false]);
	let judged = $state<Record<number, number>>({});
	let missed = $state<Record<number, number[]>>({});
	let open = $state<number | null>(0);
	let slips = $state(0);
	let failed = $state(false);

	const R = $derived(ROUNDS[round]);
	const checked = $derived(Object.keys(judged).length);

	function choose(li: number, oi: number) {
		if (failed || judged[li] !== undefined) return;
		const o = R.lines[li].options[oi];
		if (o.ok) {
			judged[li] = oi;
			const next = R.lines.findIndex((_, i) => judged[i] === undefined);
			open = next >= 0 ? next : null;
			if (next < 0) {
				cleared[round] = true;
				if (cleared.every(Boolean)) w.complete();
			}
		} else {
			missed[li] = [...(missed[li] ?? []), oi];
			slips++;
			if (slips > MAX_SLIPS) failed = true;
		}
	}
	function restart(to = round) {
		round = to;
		judged = {};
		missed = {};
		slips = 0;
		failed = false;
		open = 0;
	}
	const lineMark = (i: number) => (judged[i] !== undefined ? '✓' : missed[i]?.length ? '✗' : '○');
</script>

<div class="fo">
	<div class="tabs" role="group" aria-label="Rounds">
		{#each ROUNDS as r, i (i)}
			<button class={['tab', round === i && 'on', cleared[i] && 'done']} aria-pressed={round === i} disabled={i === 1 && !cleared[0]} onclick={() => round !== i && restart(i)}>
				{cleared[i] ? '✓' : '○'} <Tagged text={r.title} interactive={false} />
			</button>
		{/each}
	</div>

	<div class="card-t">
		<p class="speaker mono small"><Tagged text={R.speaker} /></p>
		<p class="small intro"><Tagged text={R.intro} /> Tap a line to judge it.</p>
		<ol class="lines">
			{#each R.lines as l, li (li)}
				{const mark = $derived(lineMark(li))}
				<li class={['line', open === li && 'open', mark === '✓' && 'ok']}>
					<button class="say" onclick={() => (open = open === li ? null : li)} aria-expanded={open === li}>
						<span class={['st', mark === '✓' && 'good', mark === '✗' && 'bad']} aria-hidden="true">{mark}</span>
						<span class="txt">“<Tagged text={l.text} interactive={false} />”</span>
					</button>
					{#if open === li || judged[li] !== undefined}
						<div class="ops">
							{#if judged[li] !== undefined}
								<p class="small result">✓ <Tagged text={l.options[judged[li]].text} />. <span class="muted"><Tagged text={l.options[judged[li]].why} /></span></p>
							{:else}
								{#each l.options as o, oi (o.text)}
									{const bad = $derived(missed[li]?.includes(oi))}
									<button class={['op', bad && 'wrong']} disabled={bad || failed} onclick={() => choose(li, oi)}>
										{bad ? '✗ ' : ''}<Tagged text={o.text} interactive={false} />
									</button>
									{#if bad}<p class="tiny why"><Tagged text={o.why} /></p>{/if}
								{/each}
							{/if}
						</div>
					{/if}
				</li>
			{/each}
		</ol>
	</div>

	<p class="small status" aria-live="polite">
		Lines checked <b>{checked}/{R.lines.length}</b> · Slips <b class={[slips > MAX_SLIPS && 'bad']}>{slips}</b> ({MAX_SLIPS} allowed)
		{#if cleared[round] && !cleared.every(Boolean)}
			· <b class="good">Round cleared!</b> <button class="btn small primary" onclick={() => restart(1)}>Next round →</button>
		{:else if cleared.every(Boolean)}
			· <b class="good">Both rounds cleared!</b>
		{/if}
	</p>
	{#if failed}
		<div class="fail small" role="alert">
			<b>Too many slips.</b> Re-read the lines carefully, then try this round again.
			<button class="btn small" onclick={() => restart()}>Start the round again</button>
		</div>
	{/if}
</div>

<style>
	.tabs {
		display: flex;
		gap: 0.4rem;
		flex-wrap: wrap;
		margin-bottom: 0.6rem;
	}
	.tab {
		font: 600 0.85rem var(--font-sans);
		padding: 0.35rem 0.75rem;
		border-radius: 999px;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink-2);
		cursor: pointer;
	}
	.tab.on {
		border-color: var(--accent);
		color: var(--accent-ink);
		background: var(--accent-soft);
	}
	.tab.done {
		color: var(--ok);
	}
	.tab:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.card-t {
		background: var(--surface-2);
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.75rem;
	}
	.speaker {
		margin: 0;
		font-weight: 700;
		color: var(--series-2);
	}
	.intro {
		margin: 0.2rem 0 0.4rem;
		color: var(--ink-2);
	}
	.lines {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 0.3rem;
	}
	.line {
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	.line.open {
		border-color: var(--accent);
	}
	.line.ok {
		border-color: color-mix(in srgb, var(--ok) 50%, var(--line));
	}
	.say {
		display: flex;
		gap: 0.6rem;
		align-items: flex-start;
		width: 100%;
		text-align: left;
		font: inherit;
		font-size: 0.95rem;
		color: var(--ink);
		background: none;
		border: 0;
		padding: 0.45rem 0.6rem;
		cursor: pointer;
	}
	.st {
		font-weight: 800;
		min-width: 1em;
		color: var(--muted);
	}
	.st.good {
		color: var(--ok);
	}
	.st.bad {
		color: var(--bad);
	}
	.txt {
		font-style: italic;
	}
	.ops {
		display: grid;
		gap: 0.3rem;
		padding: 0 0.6rem 0.55rem 2.1rem;
	}
	.op {
		text-align: left;
		font: inherit;
		font-size: 0.88rem;
		color: var(--ink);
		background: var(--surface-2);
		border: 1.5px solid var(--line-strong);
		border-radius: 8px;
		padding: 0.35rem 0.6rem;
		cursor: pointer;
	}
	.op:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.op.wrong {
		color: var(--muted);
		border-color: var(--line);
		cursor: default;
		text-decoration: line-through;
		text-decoration-color: color-mix(in srgb, var(--bad) 60%, transparent);
	}
	.why {
		margin: -0.1rem 0 0.15rem;
		color: var(--bad);
	}
	.result {
		margin: 0;
		color: var(--ok);
		font-weight: 600;
	}
	.result .muted {
		font-weight: 400;
	}
	.status {
		margin: 0.6rem 0 0;
	}
	.good {
		color: var(--ok);
	}
	.bad {
		color: var(--bad);
	}
	.fail {
		margin-top: 0.5rem;
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--bad-soft);
		display: flex;
		gap: 0.6rem;
		align-items: center;
		flex-wrap: wrap;
	}
	@media (max-width: 640px) {
		.ops {
			padding-left: 0.6rem;
		}
	}
</style>
