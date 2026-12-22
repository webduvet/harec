<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng } from '#lib/quiz/rng';
	import { ME } from '#lib/content/data/operating';
	import Tagged from './Tagged.svelte';

	const w = useWidget();

	type Principle = 'Friendly spirit' | 'Tolerance' | 'Politeness' | 'Comprehension' | 'Assume no malice';
	/** the four principles, plus the rule for clashes (“Where clashes come from”) */
	const BADGES: Principle[] = ['Friendly spirit', 'Tolerance', 'Politeness', 'Comprehension'];
	const CLASH: Principle = 'Assume no malice';
	interface Reply {
		text: string;
		ok: boolean;
		why: string;
		/** what appears in your speech bubble, if not the reply text itself */
		bubble?: string;
	}
	interface Scene {
		band: string;
		listeners: number;
		from: string;
		/** what you hear */
		says: string;
		/** a line of context in brackets */
		context?: string;
		principle: Principle;
		lesson: string;
		replies: Reply[];
	}

	const SCENES: Scene[] = [
		{
			band: '2 m · 145.450 MHz · FM',
			listeners: 6,
			from: 'EI8JMS',
			context: 'A newcomer answers your call, very nervous.',
			says: 'Em… EI4QXZ, this is… sorry… EI8JMS. It’s my, um, first contact ever. Over.',
			principle: 'Friendly spirit',
			lesson: 'Everyone was new once. Treat a newcomer like a guest in your home: welcome them, and give them time.',
			replies: [
				{
					text: 'EI8JMS from EI4QXZ. Great to hear you, and congratulations on your first contact! Take your time. Over.',
					ok: true,
					why: ''
				},
				{
					text: 'Say nothing, and wait for a more experienced station to call.',
					ok: false,
					why: 'Ignoring someone who called you, on their very first contact, is the opposite of a friendly spirit.'
				},
				{
					text: 'EI8JMS from EI4QXZ. Come back when you know what you’re doing. Over.',
					ok: false,
					why: 'Unkind, and in front of everyone listening. You were a beginner once too.'
				}
			]
		},
		{
			band: '20 m · 14.180 MHz · USB',
			listeners: 31,
			from: 'K2WQV',
			context: 'You love FT8. Dave doesn’t.',
			says: 'Honestly, these digital modes like FT8 aren’t real radio. Computers talking to computers! Over.',
			principle: 'Tolerance',
			lesson: 'People enjoy different corners of the hobby, and they are entitled to their opinions. You don’t have to agree, and you don’t have to win.',
			replies: [
				{
					text: 'Spend the next twenty minutes proving him wrong.',
					ok: false,
					why: 'A long argument won’t change his mind, and it turns a nice contact into a row everyone can hear.'
				},
				{
					text: 'Fair enough, Dave! We all enjoy different corners of the hobby. I like FT8 for weak signals, but I enjoy a chat like this too. Over.',
					ok: true,
					why: ''
				},
				{
					text: 'Typical old-timer! Time to join this century. Over.',
					ok: false,
					why: 'Mocking someone for their taste in radio is intolerant, and rude too.'
				}
			]
		},
		{
			band: '80 m · 3.720 MHz · LSB',
			listeners: 12,
			from: 'DL7XQ',
			context: 'The band is full of noise.',
			says: 'Sorry, the noise is terrible here. Your name again, please? Third time, sorry! Over.',
			principle: 'Politeness',
			lesson: 'Stay courteous and patient, even the third time. Noise is nobody’s fault.',
			replies: [
				{ text: 'Clean your ears out! Over.', ok: false, why: 'Rude, and unfair: he can’t help the noise. Lots of people heard you say it.' },
				{
					text: 'Switch off without a word: this is hopeless.',
					ok: false,
					why: 'Vanishing without a word leaves him calling into the noise. If you must go, say so politely.'
				},
				{
					text: 'No problem at all! My name is Conor: Charlie Oscar November Oscar Romeo. Over.',
					ok: true,
					why: ''
				}
			]
		},
		{
			band: '40 m · 7.155 MHz · LSB',
			listeners: 18,
			from: 'EI7RNL',
			context: 'You are listening. EI7RNL is chatting with Niamh, a newcomer, and gets something wrong.',
			says: '…and that’s why it’s called the 20 metre band, Niamh: the band is 20 metres wide! Over.',
			principle: 'Comprehension',
			lesson: 'If you know better, help constructively: kindly, at the right moment, without showing anyone up.',
			replies: [
				{
					text: 'Break in at once: “Rubbish! Don’t listen to him, Niamh.”',
					ok: false,
					why: 'That shows him up in front of everyone and helps nobody. Correcting is fine; humiliating is not.'
				},
				{
					text: 'Make fun of it in your next contact.',
					ok: false,
					why: 'Laughing at someone behind their back, with the whole band listening, is never constructive.'
				},
				{
					text: 'Wait for a pause, then kindly offer: “Easy one to mix up: the name comes from the wavelength, about 20 metres.”',
					ok: true,
					why: '',
					bubble: '(at the next pause) EI4QXZ here, sorry to butt in! Easy one to mix up: the name comes from the wavelength, about 20 metres. Over.'
				}
			]
		},
		{
			band: '40 m · 7.120 MHz · LSB',
			listeners: 27,
			from: 'F4GZT',
			context: 'You have been chatting here with K2WQV for 40 minutes. Suddenly, right on top of you:',
			says: 'CQ CQ CQ from F4GZT F4GZT F4GZT, standing by.',
			principle: 'Assume no malice',
			lesson: 'Radio conditions change all the time. F4GZT probably couldn’t hear you at all a minute ago. Nobody owns a frequency.',
			replies: [
				{
					text: 'F4GZT from EI4QXZ: sorry, this frequency is in use. Conditions must have changed. Could one of us move up a few kHz?',
					ok: true,
					why: ''
				},
				{
					text: 'F4GZT, I was here first. Clear off!',
					ok: false,
					why: 'Nobody owns a frequency, and he almost certainly didn’t hear you. Assume an honest mix-up.'
				},
				{
					text: 'Turn up your power and keep talking.',
					ok: false,
					why: 'A power battle just adds interference for everyone, and doesn’t solve anything.'
				}
			]
		},
		{
			band: '2 m · 145.425 MHz · FM',
			listeners: 40,
			from: 'no call sign',
			context: 'You are chatting with Niamh, EI8JMS, when a station that won’t identify starts insulting you.',
			says: '…you lot are a joke. Get off the air, nobody wants to hear you…',
			principle: 'Politeness',
			lesson: 'Stay in control of your words and your tone: everyone on the frequency can hear you, even if you can’t hear them.',
			replies: [
				{
					text: 'Give them a piece of your mind, so they know how it feels.',
					ok: false,
					why: 'That just puts a row on the air for every listener, and gives the troublemaker the reaction they wanted.'
				},
				{
					text: 'Don’t answer the insults. Stay calm, and finish your contact politely or move elsewhere.',
					ok: true,
					why: '',
					bubble: '(ignoring the insults) Sorry, Niamh, some noise there. Where were we? Over.'
				},
				{
					text: 'Announce who you think it is, and what you think of them.',
					ok: false,
					why: 'Accusing someone on air is neither polite nor fair, and dozens of people are listening.'
				}
			]
		}
	];
	// mix where the good reply sits, the same way on server and browser
	const rng = makeRng(28);
	const scenes = SCENES.map((s) => ({ ...s, replies: rng.shuffle(s.replies) }));

	let idx = $state(0);
	let solved = $state<boolean[]>(scenes.map(() => false));
	let tried = $state<number[][]>(scenes.map(() => []));
	const scene = $derived(scenes[idx]);
	const pickedOk = $derived(solved[idx]);
	const lastWrong = $derived(tried[idx].at(-1));
	/** the first situation not yet solved (-1 when all are) */
	const nextOpen = $derived(solved.findIndex((s) => !s));
	const lit = $derived(new Set(scenes.filter((s, i) => solved[i]).map((s) => s.principle)));
	const allDone = $derived(solved.every(Boolean));

	function pick(i: number) {
		if (solved[idx] || tried[idx].includes(i)) return;
		if (scene.replies[i].ok) {
			solved[idx] = true;
			if (solved.every(Boolean)) w.complete();
		} else tried[idx] = [...tried[idx], i];
	}
	const okReply = $derived(scene.replies.find((r) => r.ok)!);
</script>

<div class="rc">
	<div class="screen">
		<div class="top">
			<span class="band mono"><Tagged text={scene.band} /></span>
			<span class="listen" aria-label="{scene.listeners} stations listening">
				<span class="dots" aria-hidden="true">
					{#each Array.from({ length: scene.listeners }) as _, i (i)}<i></i>{/each}
				</span>
				<span class="small">{scene.listeners} stations listening</span>
			</span>
		</div>
		{#if scene.context}<p class="ctx small"><Tagged text={scene.context} /></p>{/if}
		<div class="bubble them">
			<span class="who mono">{scene.from}</span>
			<span><Tagged text={scene.says} /></span>
		</div>
		{#if pickedOk}
			<div class="bubble me">
				<span class="who mono">{ME} (you)</span>
				<span><Tagged text={okReply.bubble ?? okReply.text} /></span>
			</div>
		{/if}
	</div>

	<p class="small q"><b>Situation {idx + 1} of {scenes.length}.</b> What would you do?</p>
	<div class="opts" role="group" aria-label="Possible replies">
		{#each scene.replies as r, i (r.text)}
			{const wrong = $derived(tried[idx].includes(i))}
			<button class={['opt', wrong && 'wrong', pickedOk && r.ok && 'right']} disabled={wrong || pickedOk} onclick={() => pick(i)}>
				<span class="mark" aria-hidden="true">{wrong ? '✗' : pickedOk && r.ok ? '✓' : '○'}</span>
				<span><Tagged text={r.text} interactive={false} />{#if wrong}<span class="why"><Tagged text={r.why} interactive={false} /></span>{/if}</span>
			</button>
		{/each}
	</div>

	<div aria-live="polite">
		{#if pickedOk}
			<div class="verdict good small">
				<b>✓ {scene.principle}.</b>
				<Tagged text={scene.lesson} />
			</div>
		{:else if lastWrong !== undefined}
			<div class="verdict bad small"><b>Not the best reply.</b> Try another one.</div>
		{/if}
	</div>

	<div class="foot">
		<div class="progress" role="group" aria-label="Situations">
			{#each scenes as s, i (i)}
				<button
					class={['pdot', solved[i] && 'done', i === idx && 'cur']}
					disabled={nextOpen >= 0 && i > nextOpen}
					onclick={() => (idx = i)}
					aria-label="Situation {i + 1}{solved[i] ? ', solved' : ''}"
					aria-current={i === idx}>{solved[i] ? '✓' : i + 1}</button
				>
			{/each}
			{#if pickedOk && nextOpen >= 0}
				<button class="btn small primary" onclick={() => (idx = nextOpen)}>Next situation →</button>
			{/if}
		</div>
		<div class="badges" aria-label="Principles shown so far">
			<span class="tiny muted">The four principles:</span>
			{#each BADGES as b (b)}
				<span class={['chip', lit.has(b) && 'ok']}>{lit.has(b) ? '✓' : '○'} {b}</span>
			{/each}
			<span class="tiny muted">and when stations clash:</span>
			<span class={['chip', lit.has(CLASH) && 'ok']}>{lit.has(CLASH) ? '✓' : '○'} {CLASH}</span>
		</div>
		{#if allDone}<p class="small alldone">All six handled like a pro. That’s the whole code of conduct in practice.</p>{/if}
	</div>
</div>

<style>
	.screen {
		background: radial-gradient(120% 140% at 0% 0%, var(--night-2), var(--night));
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.75rem 0.9rem;
	}
	.top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem 1rem;
		flex-wrap: wrap;
	}
	.band {
		font-weight: 700;
		color: var(--glow);
	}
	.listen {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: #9aa3b5;
	}
	.dots {
		display: flex;
		flex-wrap: wrap;
		gap: 2px;
		max-width: 150px;
	}
	.dots i {
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: #9aa3b5;
		opacity: 0.8;
	}
	.ctx {
		margin: 0.5rem 0 0.4rem;
		color: #b8bfcc;
		font-style: italic;
	}
	.bubble {
		display: grid;
		gap: 0.15rem;
		padding: 0.5rem 0.75rem;
		border-radius: 12px;
		margin: 0.45rem 0;
		max-width: 92%;
		line-height: 1.45;
	}
	.bubble .who {
		font-size: 0.75rem;
		font-weight: 700;
	}
	.bubble.them {
		background: #ffffff10;
		border-left: 3px solid var(--series-2);
	}
	.bubble.them .who {
		color: var(--series-2);
	}
	.bubble.me {
		margin-left: auto;
		background: color-mix(in srgb, var(--series) 22%, transparent);
		border-right: 3px solid var(--series);
	}
	.bubble.me .who {
		color: #8fc1f5;
	}
	.q {
		margin: 0.75rem 0 0.4rem;
	}
	.opts {
		display: grid;
		gap: 0.4rem;
	}
	.opt {
		display: flex;
		gap: 0.6rem;
		align-items: flex-start;
		text-align: left;
		font: inherit;
		font-size: 0.93rem;
		line-height: 1.4;
		color: var(--ink);
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		cursor: pointer;
	}
	.opt:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.opt:disabled {
		cursor: default;
	}
	.opt.wrong {
		background: var(--surface-2);
		color: var(--muted);
		border-color: var(--line);
	}
	.opt.right {
		background: var(--ok-soft);
		border-color: var(--ok);
	}
	.mark {
		font-weight: 800;
		min-width: 1em;
	}
	.opt.wrong .mark {
		color: var(--bad);
	}
	.opt.right .mark {
		color: var(--ok);
	}
	.why {
		display: block;
		font-size: 0.85rem;
		color: var(--bad);
		margin-top: 0.2rem;
	}
	.verdict {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0;
	}
	.verdict.good {
		background: var(--ok-soft);
	}
	.verdict.bad {
		background: var(--bad-soft);
	}
	.foot {
		margin-top: 0.75rem;
		display: grid;
		gap: 0.5rem;
	}
	.progress {
		display: flex;
		gap: 0.35rem;
		align-items: center;
		flex-wrap: wrap;
	}
	.pdot {
		width: 1.9rem;
		height: 1.9rem;
		border-radius: 50%;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink-2);
		font: 700 0.8rem var(--font-sans);
		cursor: pointer;
	}
	.pdot:disabled {
		opacity: 0.45;
		cursor: default;
	}
	.pdot.done {
		background: var(--ok-soft);
		border-color: var(--ok);
		color: var(--ok);
	}
	.pdot.cur {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}
	.progress .btn {
		margin-left: auto;
	}
	.badges {
		display: flex;
		gap: 0.3rem;
		flex-wrap: wrap;
		align-items: center;
	}
	.alldone {
		color: var(--ok);
		font-weight: 600;
		margin: 0;
	}
</style>
