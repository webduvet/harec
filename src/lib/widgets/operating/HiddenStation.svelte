<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { CAST, ME } from '#lib/content/data/operating';
	import Tagged from './Tagged.svelte';

	const w = useWidget();
	const A = CAST.stationA;
	const B = CAST.stationB;

	// ── scene geometry (viewBox 640 × 270) ──
	const G = 228; // ground level
	const PEAK = { x: 335, y: 95 };
	const hillY = (x: number) => G - (G - PEAK.y) * Math.exp(-(((x - PEAK.x) / 88) ** 2));
	const hillPath = (() => {
		let d = `M 110 ${G}`;
		for (let x = 110; x <= 560; x += 5) d += ` L ${x} ${hillY(x).toFixed(1)}`;
		return d + ` L 560 ${G} Z`;
	})();
	const MAST = 42;
	const ST = {
		you: { x: 70, y: G, color: 'var(--series)', label: `${ME} (you)`, short: 'You' },
		B: { x: PEAK.x, y: PEAK.y, color: 'var(--series-3)', label: `${B} (B)`, short: 'B' },
		A: { x: 590, y: G, color: 'var(--series-2)', label: `${A} (A)`, short: 'A' }
	} as const;
	type Who = keyof typeof ST;
	const top = (s: Who) => ({ x: ST[s].x, y: ST[s].y - MAST });
	// where the you–A line (at antenna height) meets the hill, on each side
	const LOS_Y = G - MAST;
	const cut = PEAK.x - 88 * Math.sqrt(-Math.log((G - LOS_Y) / (G - PEAK.y)));
	const cutR = 2 * PEAK.x - cut;

	/** a small arrowhead at the end of a line, pulled back a little from the antenna */
	function arrow(from: Who, to: Who) {
		const a = top(from);
		const b = top(to);
		const len = Math.hypot(b.x - a.x, b.y - a.y);
		const ux = (b.x - a.x) / len;
		const uy = (b.y - a.y) / len;
		const tip = { x: b.x - ux * 8, y: b.y - uy * 8 };
		const base = { x: tip.x - ux * 11, y: tip.y - uy * 11 };
		const n = { x: -uy * 5, y: ux * 5 };
		return {
			line: { x1: a.x + ux * 6, y1: a.y + uy * 6, x2: base.x, y2: base.y },
			head: `M ${tip.x} ${tip.y} L ${base.x + n.x} ${base.y + n.y} L ${base.x - n.x} ${base.y - n.y} Z`
		};
	}

	// ── missions ──
	const MISSIONS = [
		{ title: 'Crash in', text: 'Call CQ straight away, without asking, and watch what B hears.' },
		{ title: 'Find out properly', text: 'The frequency sounds free to you. Find out whether it really is.' },
		{ title: 'The full routine', text: 'You move to 145.450 MHz, where nobody is. Do every step before your CQ, in the right order.' },
		{ title: 'Swap seats', text: 'Now you are the one in a contact, and someone asks the question.' }
	];
	let mission = $state(0);
	let done = $state([false, false, false, false]);

	type Tx = 'A' | 'B' | 'you' | 'none';
	const A_TALK = `${A}: …and the new antenna is up on the roof now, so tell me how I sound. Over.`;
	let tx = $state<Tx>('A');
	let youHear = $state<string[]>(['(only hiss)']);
	let bHear = $state<string>(A_TALK);
	let bBad = $state(false);
	let note = $state('');

	function complete(i: number) {
		done[i] = true;
		if (done.every(Boolean)) w.complete();
	}

	function setMission(i: number) {
		mission = i;
		tx = i <= 1 ? 'A' : 'none';
		youHear = i === 2 ? ['(silence on 145.450 MHz)'] : ['(only hiss)'];
		bHear = A_TALK;
		bBad = false;
		note = '';
		listened = false;
		steps = [];
		hint = '';
		reply = null;
	}

	// missions 1 and 2. A is in the middle of a long over and B only listens, so listening alone hears nothing.
	let listened = $state(false);
	function listen(long: boolean) {
		youHear = ['(only hiss)'];
		if (mission === 0) {
			note = 'Only hiss. Sounds free… Now call CQ and watch what B hears.';
			return;
		}
		listened = true;
		note = long
			? 'A whole minute of hiss. Yet A is still talking to B behind the hill, and B is quietly listening. Listening alone can’t tell you that. What else can you do?'
			: 'Ten seconds of hiss. Listen longer, but remember: B might be listening to someone you can’t hear.';
	}
	function callCq() {
		tx = 'you';
		youHear = [`You: CQ CQ CQ from ${ME} ${ME} ${ME}, standing by…`];
		bHear = `▒▒ CQ CQ CQ from ${ME} ▒▒ … (A is drowned out)`;
		bBad = true;
		note = `B was listening to A. You never heard A, because the hill is in the way, so you crashed right into their contact. B now hears you instead of A.`;
		complete(0);
	}
	function ask() {
		tx = 'B';
		youHear = [`You: Is this frequency in use? This is ${ME}.`, `${B}: Yes, this frequency is in use. ${B}.`];
		bHear = `You: Is this frequency in use? This is ${ME}.`;
		note = listened
			? 'B heard your short question and answered in the next pause. You listened and still heard nothing: only asking could reveal the contact.'
			: 'B heard your short question and answered in the next pause. Asking works even when you can’t hear the other half of a contact. (Next time, listen first too: the full routine is mission 3.)';
		complete(1);
	}

	// mission 3
	const ROUTINE = [
		{ id: 'plan', label: 'Check the band plan', log: '✓ Band plan: 145.450 MHz is in the part of the 2 m band used for FM voice.', hint: 'First check the band plan: are you in the right part of the band for FM voice?' },
		{ id: 'listen', label: 'Listen carefully', log: '✓ You listen for a minute: nothing at all.', hint: 'Next, listen carefully for a while.' },
		{ id: 'ask', label: 'Ask “Is this frequency in use?”', log: `✓ You: “Is this frequency in use? This is ${ME}.” No reply.`, hint: 'Now ask whether the frequency is in use, and give your call sign.' },
		{ id: 'again', label: 'Ask again, listen and wait', log: '✓ You ask once more, then listen and wait. Still nothing.', hint: 'Ask once more, then listen and wait: someone may have missed your first question.' },
		{ id: 'cq', label: 'Call CQ', log: `✓ You: “CQ CQ CQ from ${ME} ${ME} ${ME}, standing by.”`, hint: '' }
	];
	const ROUTINE_ORDER = ['cq', 'ask', 'plan', 'again', 'listen'].map((id) => ROUTINE.find((r) => r.id === id)!);
	let steps = $state<string[]>([]);
	let hint = $state('');
	function routine(id: string) {
		const next = ROUTINE[steps.length];
		if (!next || steps.includes(id)) return;
		if (id !== next.id) {
			hint = `${id === 'cq' ? 'Not yet! ' : 'Not that one yet. '}${next.hint}`;
			return;
		}
		hint = '';
		steps = [...steps, id];
		if (id === 'cq') {
			tx = 'you';
			youHear = [`${CAST.answerer}: ${ME} from ${CAST.answerer}, good evening! Over.`];
			note = 'A clean start: you checked, listened, asked twice, and only then called. Someone answered, and nobody’s contact was spoiled.';
			complete(2);
		}
	}

	// mission 4
	const REPLIES = ['QRL?', 'R', '(say nothing)', 'YES', 'QRZ?', 'C', 'QRL', 'Y'];
	const VALID = ['QRL', 'C', 'R', 'Y', 'YES'];
	const WRONG_WHY: Record<string, string> = {
		'QRL?': 'That just asks the same question back.',
		'QRZ?': 'QRZ? asks “who is calling me?”. It doesn’t answer the question.',
		'(say nothing)': 'Silence tells them the frequency is free: they may start transmitting right on top of your contact.'
	};
	let reply = $state<string | null>(null);
	const replyOk = $derived(reply !== null && VALID.includes(reply));
	function answer(r: string) {
		if (replyOk) return;
		reply = r;
		if (VALID.includes(r)) complete(3);
	}

	// what the picture shows
	const scene = $derived.by(() => {
		if (mission === 2)
			return `You (${ME}) are now on 145.450 MHz. A and B are still on 145.425 MHz, so they can’t hear you and you can’t hear them.${tx === 'you' ? ' You are transmitting.' : ''}`;
		const who = tx === 'A' ? `A (${A}) is transmitting to B. B hears A; you hear only hiss, because the hill blocks A from you.` : tx === 'B' ? `B (${B}) is transmitting: both you and A hear B.` : tx === 'you' ? 'You are transmitting: B hears you and can no longer hear A. A doesn’t hear you, because of the hill.' : '';
		return `Side view: you in a valley, B on a hilltop, A beyond the hill. The hill blocks the path between you and A. ${who}`;
	});
	const links = $derived.by(() => {
		if (mission === 2) return [];
		const out: { from: Who; to: Who; on: boolean }[] = [
			{ from: 'you', to: 'B', on: tx === 'you' },
			{ from: 'B', to: 'you', on: tx === 'B' },
			{ from: 'A', to: 'B', on: tx === 'A' },
			{ from: 'B', to: 'A', on: tx === 'B' }
		];
		return out;
	});
	const onAir = (s: Who) => (s === 'you' && tx === 'you') || (s === 'A' && tx === 'A' && mission < 2) || (s === 'B' && tx === 'B' && mission < 2);
</script>

<div class="hs">
	<div class="tabs" role="group" aria-label="Missions">
		{#each MISSIONS as m, i (i)}
			<button class={['tab', mission === i && 'on', done[i] && 'done']} aria-pressed={mission === i} onclick={() => setMission(i)}>
				<span aria-hidden="true">{done[i] ? '✓' : '○'}</span>
				{i + 1}. {m.title}
			</button>
		{/each}
	</div>
	<p class="small brief"><b>Mission {mission + 1}:</b> <Tagged text={MISSIONS[mission].text} /></p>

	{#if mission < 3}
		<svg viewBox="0 0 640 270" role="img" aria-label={scene}>
			<text x="10" y="18" class="freq">{mission === 2 ? 'You: 145.450 MHz FM' : 'Everyone: 145.425 MHz FM'}</text>
			{#if mission === 2}<text x="630" y="18" class="freq dim" text-anchor="end">A and B: 145.425 MHz</text>{/if}
			<line x1="0" y1={G} x2="640" y2={G} class="ground" />
			<path d={hillPath} class="hill" />

			{#if mission < 2}
				<!-- the blocked path: you ↔ A -->
				<line x1={top('you').x + 6} y1={LOS_Y} x2={cut} y2={LOS_Y} class="blocked" />
				<line x1={cutR} y1={LOS_Y} x2={top('A').x - 6} y2={LOS_Y} class="blocked" />
				{#each [cut, cutR] as cx (cx)}
					<path d="M {cx - 6} {LOS_Y - 6} L {cx + 6} {LOS_Y + 6} M {cx + 6} {LOS_Y - 6} L {cx - 6} {LOS_Y + 6}" class="cross" />
				{/each}
				<text x={PEAK.x} y="196" class="hilltext full" text-anchor="middle">hill blocks you ↔ A</text>
				<text x={PEAK.x} y="198" class="hilltext short" text-anchor="middle">blocked</text>

				{#each links as l (l.from + l.to)}
					{const ar = $derived(arrow(l.from, l.to))}
					{#if l.on}
						<line {...ar.line} class="ray" style="stroke: {ST[l.from].color}" />
						<path d={ar.head} style="fill: {ST[l.from].color}" />
					{:else if l.from < l.to}
						<line x1={top(l.from).x} y1={top(l.from).y} x2={top(l.to).x} y2={top(l.to).y} class="idle" />
					{/if}
				{/each}
			{/if}

			{#each Object.keys(ST) as k (k)}
				{const s = $derived(ST[k as Who])}
				{const dim = $derived(mission === 2 && k !== 'you')}
				<g class={['st', dim && 'dim']}>
					<line x1={s.x} y1={s.y} x2={s.x} y2={s.y - MAST} class="mast" style="stroke: {s.color}" />
					<path d="M {s.x - 9} {s.y} L {s.x} {s.y - 14} L {s.x + 9} {s.y} Z" class="foot" style="fill: {s.color}" />
					<circle cx={s.x} cy={s.y - MAST} r="4" style="fill: {s.color}" />
					{#if onAir(k as Who)}
						<path d="M {s.x - 10} {s.y - MAST - 8} a 13 13 0 0 0 0 16 M {s.x + 10} {s.y - MAST - 8} a 13 13 0 0 1 0 16" class="waves" style="stroke: {s.color}" />
					{/if}
					{#if k === 'B'}
						<text x={s.x} y={s.y - MAST - 14} class="lab full" text-anchor="middle">{s.label}</text>
						<text x={s.x} y={s.y - MAST - 16} class="lab short" text-anchor="middle">{s.short}</text>
						{#if onAir('B')}<text x={s.x + 28} y={s.y - MAST + 5} class="air">● ON AIR</text>{/if}
					{:else}
						<text x={s.x} y={G + 19} class="lab full" text-anchor="middle">{s.label}</text>
						<text x={s.x} y={G + 22} class="lab short" text-anchor="middle">{s.short}</text>
						{#if onAir(k as Who)}<text x={s.x} y={G + 38} class="air" text-anchor="middle">● ON AIR</text>{/if}
					{/if}
				</g>
			{/each}
			{#if bBad && mission < 2}
				<path
					d="M {PEAK.x} {PEAK.y - MAST - 20} l 5 12 l 12 -4 l -6 11 l 11 7 l -13 2 l 2 13 l -11 -8 l -11 8 l 2 -13 l -13 -2 l 11 -7 l -6 -11 l 12 4 Z"
					class="qrm"
				/>
			{/if}
		</svg>
		<p class="legend tiny muted">You = <b class="mono">{ME}</b> · A = <b class="mono">{A}</b> · B = <b class="mono">{B}</b>, on the hilltop</p>

		<div class="panels">
			<div class="panel">
				<p class="ph">What you hear</p>
				{#each youHear as line, i (i)}<p class="mono heard"><Tagged text={line} /></p>{/each}
			</div>
			{#if mission < 2}
				<div class={['panel', bBad && 'bad']}>
					<p class="ph">What B hears</p>
					<p class="mono heard"><Tagged text={bHear} /></p>
				</div>
			{:else}
				<div class="panel">
					<p class="ph">Your routine</p>
					<ol class="routine">
						{#each ROUTINE as r (r.id)}
							<li class={{ ok: steps.includes(r.id) }}><Tagged text={steps.includes(r.id) ? r.log : '○ …'} /></li>
						{/each}
					</ol>
				</div>
			{/if}
		</div>

		<div class="row acts" style="--gap: 0.4rem">
			{#if mission === 0}
				<button class="btn small" onclick={() => listen(false)} disabled={tx === 'you'}>Listen</button>
				<button class="btn small primary" onclick={callCq} disabled={done[0] && tx === 'you'}><Tagged text="Call CQ now" interactive={false} /></button>
			{:else if mission === 1}
				<button class="btn small" onclick={() => listen(false)} disabled={tx === 'B'}>Listen 10 seconds</button>
				<button class="btn small" onclick={() => listen(true)} disabled={tx === 'B'}>Listen 1 minute</button>
				<button class="btn small primary" onclick={ask} disabled={tx === 'B'}>Ask “Is this frequency in use?”</button>
			{:else}
				{#each ROUTINE_ORDER as r (r.id)}
					<button class={['btn', 'small', steps.includes(r.id) && 'ok']} disabled={steps.includes(r.id)} onclick={() => routine(r.id)}>
						{steps.includes(r.id) ? '✓ ' : ''}<Tagged text={r.label} interactive={false} />
					</button>
				{/each}
			{/if}
		</div>
		{#if hint}<p class="small hint" aria-live="polite"><Tagged text={hint} /></p>{/if}
	{:else}
		<div class="morse">
			<p class="small">
				You are <b class="mono">{ME}</b>, in a Morse contact with <b class="mono">{CAST.germany}</b> on 7.025 MHz. In a pause between overs you hear:
			</p>
			<p class="mono big">QRL?</p>
			<p class="small">Which reply tells them “yes, this frequency is in use”?</p>
			<div class="row" style="--gap: 0.35rem" role="group" aria-label="Possible replies">
				{#each REPLIES as r (r)}
					{const picked = $derived(reply === r)}
					<button
						class={['key', 'mono', picked && VALID.includes(r) && 'good', picked && !VALID.includes(r) && 'nope', replyOk && VALID.includes(r) && 'valid']}
						disabled={replyOk}
						onclick={() => answer(r)}>{r}</button
					>
				{/each}
			</div>
		</div>
		{#if reply}
			<p class={['small', 'verdict', replyOk ? 'okv' : 'badv']} aria-live="polite">
				{#if replyOk}
					✓ Right. Any of <b>QRL, C, R, Y</b> or <b>YES</b> says “yes, it’s in use” (all five are lit up). Notice that QRL <i>without</i> the question mark
					is the answer: “this frequency is busy”.
				{:else}
					✗ <Tagged text={WRONG_WHY[reply]} />
				{/if}
			</p>
		{/if}
	{/if}

	{#if note && mission < 3}<p class="small verdict okv" aria-live="polite"><Tagged text={note} /></p>{/if}
</div>

<style>
	.tabs {
		display: flex;
		gap: 0.35rem;
		flex-wrap: wrap;
	}
	.tab {
		font: 600 0.83rem var(--font-sans);
		padding: 0.3rem 0.7rem;
		border-radius: 999px;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink-2);
		cursor: pointer;
	}
	.tab.on {
		border-color: var(--accent);
		background: var(--accent-soft);
		color: var(--accent-ink);
	}
	.tab.done span {
		color: var(--ok);
		font-weight: 800;
	}
	.brief {
		margin: 0.5rem 0;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.freq {
		font: 700 12px var(--font-mono);
		fill: var(--ink-2);
	}
	.freq.dim {
		fill: var(--muted);
	}
	.ground {
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.hill {
		fill: var(--surface-3);
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.hilltext {
		font: 600 12px var(--font-sans);
		fill: var(--bad);
	}
	.blocked {
		stroke: var(--bad);
		stroke-width: 2;
		stroke-dasharray: 6 5;
	}
	.cross {
		stroke: var(--bad);
		stroke-width: 3;
		stroke-linecap: round;
	}
	.idle {
		stroke: var(--line-strong);
		stroke-width: 1.5;
		stroke-dasharray: 3 6;
	}
	.ray {
		stroke-width: 3;
		stroke-linecap: round;
	}
	.mast {
		stroke-width: 3;
	}
	.foot {
		opacity: 0.85;
	}
	.waves {
		fill: none;
		stroke-width: 2;
	}
	.st.dim {
		opacity: 0.35;
	}
	.lab {
		font: 700 12px var(--font-mono);
		fill: var(--ink);
	}
	.air {
		font: 800 10px var(--font-sans);
		fill: var(--bad);
		letter-spacing: 0.05em;
	}
	.qrm {
		fill: color-mix(in srgb, var(--bad) 35%, transparent);
		stroke: var(--bad);
		stroke-width: 1.5;
	}
	.panels {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
		margin-top: 0.5rem;
	}
	.panel {
		background: var(--night);
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.7rem;
		border: 2px solid transparent;
	}
	.panel.bad {
		border-color: var(--bad);
	}
	.panel.bad .heard {
		color: #ff9c8a;
	}
	.ph {
		margin: 0 0 0.25rem;
		font: 700 0.7rem var(--font-sans);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: #9aa3b5;
	}
	.heard {
		margin: 0 0 0.2rem;
		font-size: 0.82rem;
		line-height: 1.45;
	}
	.routine {
		list-style: none;
		padding: 0;
		margin: 0;
		font-size: 0.8rem;
		line-height: 1.45;
		color: #9aa3b5;
	}
	.routine li.ok {
		color: #8fe0b5;
	}
	.acts {
		margin-top: 0.6rem;
	}
	.hint {
		margin: 0.4rem 0 0;
		padding: 0.4rem 0.7rem;
		border-radius: var(--radius-sm);
		background: var(--info-soft);
	}
	.verdict {
		margin: 0.5rem 0 0;
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
	}
	.okv {
		background: var(--ok-soft);
	}
	.badv {
		background: var(--bad-soft);
	}
	.morse {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.75rem;
	}
	.morse p {
		margin: 0 0 0.4rem;
	}
	.big {
		font-size: 1.6rem;
		font-weight: 800;
		color: var(--series-2);
	}
	.key {
		min-width: 3.2rem;
		padding: 0.35rem 0.6rem;
		border-radius: 8px;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		font-weight: 700;
		cursor: pointer;
	}
	.key:disabled {
		cursor: default;
	}
	.key.valid {
		background: var(--ok-soft);
		border-color: var(--ok);
		color: var(--ok);
	}
	.key.nope {
		background: var(--bad-soft);
		border-color: var(--bad);
	}
	.lab.short,
	.hilltext.short,
	.legend {
		display: none;
	}
	@media (max-width: 640px) {
		.panels {
			grid-template-columns: 1fr;
		}
		.lab.full,
		.hilltext.full {
			display: none;
		}
		.hilltext.short {
			display: inline;
		}
		.lab.short {
			display: inline;
			font-size: 22px;
		}
		.air {
			font-size: 15px;
		}
		.freq {
			font-size: 19px;
		}
		.hilltext {
			font-size: 19px;
		}
		.legend {
			display: block;
			margin: 0.3rem 0 0;
		}
	}
</style>
