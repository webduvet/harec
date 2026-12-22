<script lang="ts">
	import { tick } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed } from '#lib/quiz/rng';
	import { ME, pileUpScript, type DxState, type PileUp } from '#lib/content/data/operating';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import Tagged from './Tagged.svelte';

	const w = useWidget();
	const MAX_SLIPS = 2;
	const CROWD = ['…DL7… EA5Q… K2W…', '…JA1… G0X… SP6R…', '…I2… OH8… EA5Q… DL…', '…K2W… ON3… F4…'];

	interface LogLine {
		kind: 'dx' | 'crowd' | 'you' | 'info';
		text: string;
	}
	let pile = $state<PileUp>(pileUpScript());
	let step = $state(0);
	let slips = $state(0);
	let tried = $state<number[]>([]);
	let lastWhy = $state<{ ok: boolean; text: string } | null>(null);
	let log = $state<LogLine[]>([]);
	let split = $state(false);
	let gaveUp = $state(false);
	let finished = $state(false);
	let runs = $state(0);
	let logEl = $state<HTMLElement>();

	const S = $derived(pile.steps[step]);
	const dxState = $derived<DxState>(finished ? 'listening' : (S?.state ?? 'listening'));
	const STATE_TEXT: Record<DxState, string> = { tx: 'DX transmitting', listening: 'DX listening', working: 'Working someone' };
	/** in the DX log once you are past the step that logs you */
	const inLog = $derived(finished || pile.steps.slice(0, step).some((s) => s.logs));
	/** a new set of options appears under the pointer when a step changes: ignore clicks for a moment, so a double-click can't pick one */
	const SETTLE_MS = 400;
	let settleUntil = 0;

	function enter(i: number) {
		const s = pile.steps[i];
		const lines: LogLine[] = [];
		if (s.dx) lines.push({ kind: 'dx', text: `${pile.dx}: ${s.dx}` });
		if (i === 0 || s.dx?.includes('QRZ')) lines.push({ kind: 'crowd', text: CROWD[i % CROWD.length] });
		log = [...log, ...lines];
		tried = [];
		scroll();
	}
	async function scroll() {
		await tick();
		logEl?.scrollTo({ top: logEl.scrollHeight });
	}
	function start(p: PileUp) {
		pile = p;
		step = 0;
		slips = 0;
		split = false;
		gaveUp = false;
		finished = false;
		lastWhy = null;
		log = [];
		enter(0);
		settleUntil = performance.now() + SETTLE_MS;
	}
	enter(0);

	function choose(i: number) {
		if (gaveUp || finished || tried.includes(i) || performance.now() < settleUntil) return;
		const o = S.options[i];
		if (!o.ok) {
			tried = [...tried, i];
			slips++;
			lastWhy = { ok: false, text: o.why };
			if (slips > MAX_SLIPS) {
				gaveUp = true;
				log = [...log, { kind: 'info', text: `${pile.dx} has stopped listening for you. QRZ? (to everyone else)` }];
				scroll();
			}
			return;
		}
		lastWhy = { ok: true, text: o.why };
		if (S.you) log = [...log, { kind: 'you', text: S.you.startsWith('(') ? S.you : `You: ${S.you}` }];
		if (S.splits) split = true;
		if (step === pile.steps.length - 1) {
			finished = true;
			runs++;
			log = [...log, { kind: 'info', text: 'You stay quiet. The DX works the next station.' }];
			w.complete();
		} else {
			step++;
			enter(step);
			settleUntil = performance.now() + SETTLE_MS;
		}
		scroll();
	}
	const f = (v: number) => v.toFixed(3);
</script>

<div class="pu">
	<div class="radio">
		<div class="bar">
			<span class="mono"><Abbr t="RX" /> <b>{f(pile.rx)}</b> MHz</span>
			<span class={['mono', split && 'split']}><Abbr t="TX" /> <b>{f(split ? pile.tx : pile.rx)}</b> MHz{split ? ` (up ${pile.up})` : ''}</span>
			<span class="mono dim">20 m · <Abbr t="SSB" /></span>
			<span class={['pill', dxState]} aria-live="polite"><Tagged text={STATE_TEXT[dxState]} interactive={false} /></span>
		</div>
		<ol class="log" bind:this={logEl} aria-label="What you hear and send">
			{#each log as l, i (i)}
				<li class={l.kind}><Tagged text={l.text} /></li>
			{/each}
		</ol>
	</div>

	{#if lastWhy && !finished}
		<p class={['small', 'why', lastWhy.ok ? 'good' : 'bad']} aria-live="polite">{lastWhy.ok ? '✓' : '✗'} <Tagged text={lastWhy.text} /></p>
	{/if}
	{#if S?.note && !finished && !gaveUp}<p class="small note"><Tagged text={S.note} /></p>{/if}

	{#if !finished && !gaveUp}
		<p class="small q"><b>Step {step + 1} of {pile.steps.length}.</b> What do you do?</p>
		<div class="opts" role="group" aria-label="Your options">
			{#each S.options as o, i (o.text)}
				{const wrong = $derived(tried.includes(i))}
				<button class={['opt', wrong && 'wrong']} disabled={wrong} onclick={() => choose(i)}>
					<span aria-hidden="true">{wrong ? '✗' : '○'}</span>
					<Tagged text={o.text} interactive={false} />
				</button>
			{/each}
		</div>
	{/if}

	{#if gaveUp}
		<div class="end bad small" role="alert">
			<b>The <Abbr t="DX" /> operator gave up on you.</b> Three slips is too many in a pile-up. Read the rules again, then try once more.
			<button class="btn small" onclick={() => start(pileUpScript(runs ? makeRng(randomSeed()) : undefined))}>Try again</button>
		</div>
	{/if}
	{#if finished}
		<div class="end good small">
			<b>✓ In the log, with {slips} slip{slips === 1 ? '' : 's'}.</b> Listened first, worked split, called once with your full call, kept quiet when it wasn’t you, and stepped aside.
			<button class="btn small" onclick={() => start(pileUpScript(makeRng(randomSeed())))}>New pile-up</button>
		</div>
	{/if}

	<div class="foot">
		<span class="small">Slips <b class={[slips > MAX_SLIPS && 'badt']}>{slips}</b> ({MAX_SLIPS} allowed)</span>
		<span class={['logcard', 'small', 'mono', inLog && 'in']}>
			{pile.dx} log: <Tagged text={inLog ? `✓ ${ME} · ${f(pile.rx)} MHz · SSB · 59` : 'not yet'} />
		</span>
	</div>
</div>

<style>
	.radio {
		background: radial-gradient(120% 140% at 0% 0%, var(--night-2), var(--night));
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.55rem 0.75rem 0.4rem;
	}
	.bar {
		display: flex;
		gap: 0.4rem 1rem;
		align-items: center;
		flex-wrap: wrap;
		font-size: 0.85rem;
	}
	.bar b {
		color: var(--glow);
	}
	.bar .split b {
		color: #8fe0b5;
	}
	.dim {
		color: #9aa3b5;
	}
	.pill {
		margin-left: auto;
		font: 800 0.7rem var(--font-sans);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		padding: 0.15rem 0.6rem;
		border-radius: 999px;
		color: var(--surface);
	}
	.pill.tx {
		background: var(--series-2);
	}
	.pill.listening {
		background: var(--ok);
	}
	.pill.working {
		background: var(--info);
	}
	.log {
		list-style: none;
		margin: 0.45rem 0 0;
		padding: 0.3rem 0 0;
		border-top: 1px solid #ffffff1a;
		height: 9.5rem;
		overflow-y: auto;
		font-family: var(--font-mono);
		font-size: 0.82rem;
		line-height: 1.5;
	}
	.log .dx {
		font-weight: 800;
		color: var(--night-ink);
	}
	.log .crowd {
		color: #7d8598;
		font-style: italic;
	}
	.log .you {
		color: #8fc1f5;
		font-weight: 700;
	}
	.log .info {
		color: #9aa3b5;
	}
	.note {
		margin: 0.5rem 0 0;
		padding: 0.35rem 0.65rem;
		border-radius: var(--radius-sm);
		background: var(--info-soft);
	}
	.q {
		margin: 0.6rem 0 0.35rem;
	}
	.opts {
		display: grid;
		gap: 0.35rem;
	}
	.opt {
		display: flex;
		gap: 0.55rem;
		align-items: baseline;
		text-align: left;
		font: inherit;
		font-size: 0.92rem;
		color: var(--ink);
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.45rem 0.7rem;
		cursor: pointer;
	}
	.opt:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.opt.wrong {
		color: var(--muted);
		background: var(--surface-2);
		border-color: var(--line);
		cursor: default;
	}
	.opt.wrong span {
		color: var(--bad);
		font-weight: 800;
	}
	.why {
		margin: 0.45rem 0 0;
		padding: 0.4rem 0.65rem;
		border-radius: var(--radius-sm);
	}
	.why.good {
		background: var(--ok-soft);
	}
	.why.bad {
		background: var(--bad-soft);
	}
	.end {
		margin-top: 0.6rem;
		padding: 0.55rem 0.75rem;
		border-radius: var(--radius-sm);
		display: flex;
		gap: 0.4rem 0.75rem;
		align-items: center;
		flex-wrap: wrap;
	}
	.end.good {
		background: var(--ok-soft);
	}
	.end.bad {
		background: var(--bad-soft);
	}
	.foot {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
		margin-top: 0.6rem;
	}
	.badt {
		color: var(--bad);
	}
	.logcard {
		padding: 0.25rem 0.6rem;
		border-radius: 6px;
		border: 1.5px dashed var(--line-strong);
		color: var(--muted);
	}
	.logcard.in {
		border-style: solid;
		border-color: var(--ok);
		color: var(--ok);
		background: var(--ok-soft);
		font-weight: 700;
	}
</style>
