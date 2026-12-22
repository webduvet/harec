<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { DISTRESS_CARDS, SIGNAL_BUTTONS, signalHint, type SignalPick } from '#lib/content/data/emergency-stories';

	const w = useWidget();
	const CARDS = DISTRESS_CARDS;
	let idx = $state(0);
	let wrong = $state<SignalPick[]>([]);
	let solved = $state(false);
	let results = $state<('first' | 'retry')[]>([]);

	const card = $derived(CARDS[idx]);
	const over = $derived(results.length === CARDS.length);
	const firstTry = $derived(results.filter((r) => r === 'first').length);
	/** dot = 1, dash = 3 units: the SOS keying pattern */
	const SOS = [1, 1, 1, 3, 3, 3, 1, 1, 1];
	const sosBars = (() => {
		let x = 4;
		return SOS.map((len) => {
			const bar = { x, w: len * 10 };
			x += len * 10 + 10;
			return bar;
		});
	})();

	function pick(p: SignalPick) {
		if (solved || wrong.includes(p)) return;
		if (p === card.answer) {
			solved = true;
			results = [...results, wrong.length ? 'retry' : 'first'];
			if (results.length === CARDS.length) w.complete();
		} else wrong = [...wrong, p];
	}
	function next() {
		idx++;
		wrong = [];
		solved = false;
	}
	const lastWrong = $derived(wrong.at(-1));
</script>

<div class="ds">
	<div class="pips" aria-label="{results.length} of {CARDS.length} situations handled">
		{#each CARDS as c, i (c.id)}
			{const r = $derived(results[i])}
			<span class={['pip', r, i === idx && !over && 'now']} title={r === 'first' ? 'right first time' : r === 'retry' ? 'right after a retry' : 'to do'}
				>{r === 'first' ? '✓' : r === 'retry' ? '↻' : i + 1}</span
			>
		{/each}
	</div>

	<div class="card">
		<p class="eyebrow">Situation {idx + 1} of {CARDS.length}</p>
		<p class="text"><AbbrText text={card.text} /></p>
		<div class="radio">
			<span class="rlabel">Your radio: <b><AbbrText text={card.radio} /></b></span>
			<span class={['cap', !card.mic && 'off']}>
				<svg viewBox="0 0 20 24" width="16" height="19" aria-hidden="true"
					><rect x="6" y="1" width="8" height="13" rx="4" /><path d="M3 10a7 7 0 0 0 14 0M10 17v5M6 22h8" fill="none" /></svg
				>
				microphone{card.mic ? '' : ': none'}
			</span>
			<span class={['cap', !card.key && 'off']}>
				<svg viewBox="0 0 28 20" width="20" height="15" aria-hidden="true"><rect x="2" y="15" width="24" height="4" rx="1" /><path d="M5 15 L22 9" fill="none" /><circle cx="23" cy="8.5" r="2.6" /></svg>
				Morse key{card.key ? '' : ': none'}
			</span>
		</div>
	</div>

	<div class="opts" role="group" aria-label="What do you send?">
		{#each SIGNAL_BUTTONS as b (b.pick)}
			{const isWrong = $derived(wrong.includes(b.pick))}
			{const isRight = $derived(solved && b.pick === card.answer)}
			<button class={['opt', isWrong && 'no', isRight && 'yes']} disabled={isWrong || (solved && !isRight)} onclick={() => pick(b.pick)}>
				<span class="mk" aria-hidden="true">{isRight ? '✓' : isWrong ? '✗' : ''}</span><span><AbbrText text={b.label} interactive={false} /></span>
			</button>
		{/each}
	</div>

	<div class="fbwrap" aria-live="polite">
		{#if solved}
			<div class="fb good">
				<p><b>✓ Right.</b> <AbbrText text={card.why} /></p>
				{#if card.answer === 'mayday'}
					<p class="say" aria-label="You say: MAYDAY, MAYDAY, MAYDAY">“MAYDAY, MAYDAY, MAYDAY…”</p>
				{:else if card.answer === 'sos'}
					<svg class="key" viewBox="0 0 {sosBars.at(-1)!.x + sosBars.at(-1)!.w + 4} 24" role="img" aria-label="The key sends SOS: three short, three long, three short, with no gaps between the letters">
						{#each sosBars as b, i (i)}<rect x={b.x} y="4" width={b.w} height="16" rx="2" style="animation-delay: {i * 0.18}s" />{/each}
					</svg>
				{/if}
			</div>
		{:else if lastWrong}
			<p class="fb bad"><b>✗ Not that.</b> <AbbrText text={signalHint(card, lastWrong)} /> Try again.</p>
		{/if}
	</div>

	<div class="row" style="--gap: 0.6rem">
		{#if solved && !over}<button class="btn small primary" onclick={next}>Next situation →</button>{/if}
		{#if over}<p class="small done"><b>All {CARDS.length} handled</b>, {firstTry} right first time.{firstTry === CARDS.length ? ' Perfect!' : ''}</p>{/if}
	</div>
	<p class="tiny muted">Handled: {results.length}/{CARDS.length} · right first time: {firstTry}</p>
</div>

<style>
	.pips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin-bottom: 0.5rem;
	}
	.pip {
		width: 1.55rem;
		height: 1.55rem;
		display: grid;
		place-items: center;
		border-radius: 50%;
		font: 700 0.74rem var(--font-mono);
		background: var(--surface-2);
		color: var(--muted);
		border: 1px solid var(--line);
	}
	.pip.now {
		border: 2px solid var(--accent);
		color: var(--ink);
	}
	.pip.first {
		background: var(--ok-soft);
		color: var(--ok);
		border-color: var(--ok);
	}
	.pip.retry {
		background: var(--surface-3);
		color: var(--series-2);
		border-color: var(--series-2);
	}
	.card {
		background: var(--surface-2);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.7rem 0.9rem;
		margin-bottom: 0.6rem;
	}
	.card .eyebrow {
		margin: 0 0 0.2rem;
		font-size: 0.66rem;
	}
	.text {
		margin: 0 0 0.55rem;
		font-size: 1rem;
	}
	.radio {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem 0.8rem;
		align-items: center;
		font-size: 0.84rem;
	}
	.rlabel {
		color: var(--ink-2);
		flex-basis: 100%;
	}
	.cap {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.15rem 0.55rem;
		border-radius: 999px;
		border: 1.5px solid var(--ok);
		color: var(--ink);
		font-weight: 600;
		background: var(--surface);
	}
	.cap svg {
		fill: var(--ink-2);
		stroke: var(--ink-2);
		stroke-width: 1.8;
	}
	.cap.off {
		border: 1.5px dashed var(--line-strong);
		color: var(--muted);
		text-decoration: line-through;
	}
	.cap.off svg {
		opacity: 0.45;
	}
	.opts {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.45rem;
		margin-bottom: 0.5rem;
	}
	.opt {
		display: flex;
		gap: 0.35rem;
		align-items: center;
		justify-content: center;
		text-align: center;
		font: inherit;
		font-size: 0.9rem;
		font-weight: 600;
		line-height: 1.25;
		color: var(--ink);
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.55rem 0.5rem;
		cursor: pointer;
	}
	.opt:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.opt:disabled {
		cursor: default;
	}
	.opt:disabled:not(.no):not(.yes) {
		opacity: 0.55;
	}
	.opt.no {
		border-color: var(--bad);
		background: var(--bad-soft);
		color: var(--ink-2);
	}
	.opt.no .mk {
		color: var(--bad);
	}
	.opt.yes {
		border-color: var(--ok);
		background: var(--ok-soft);
	}
	.opt.yes .mk {
		color: var(--ok);
	}
	.fbwrap {
		min-height: 2.6rem;
	}
	.fb {
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		margin: 0 0 0.5rem;
		font-size: 0.92rem;
	}
	.fb p {
		margin: 0;
	}
	.fb.good {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.say {
		margin-top: 0.35rem !important;
		font: 800 1.05rem var(--font-mono);
		letter-spacing: 0.04em;
		color: var(--ink);
	}
	.key {
		display: block;
		width: 100%;
		max-width: 300px;
		margin-top: 0.4rem;
	}
	.key rect {
		fill: var(--series);
		opacity: 0.25;
		animation: key 0.3s ease forwards;
	}
	@keyframes key {
		to {
			opacity: 1;
		}
	}
	.done {
		margin: 0;
		color: var(--ok);
	}
	@media (max-width: 640px) {
		.opts {
			grid-template-columns: 1fr 1fr;
		}
	}
</style>
