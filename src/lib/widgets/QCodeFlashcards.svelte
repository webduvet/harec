<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { CORE_QCODES, type QCode } from '#lib/content/data/qcodes';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';

	const w = useWidget();
	const GOAL = 12;
	// the first deck is fixed so the server-rendered page and the browser agree; later shuffles are random
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));

	let direction = $state<'code' | 'meaning'>('code');
	let deck = $state<QCode[]>(makeRng(23).shuffle(CORE_QCODES));
	let flipped = $state(false);
	let known = $state<Set<string>>(new Set());
	let again = $state(0);

	const card = $derived(deck[0]);

	function answer(knewIt: boolean) {
		const [c, ...rest] = deck;
		if (knewIt) {
			known = new Set([...known, c.code]);
			deck = rest.length ? rest : random().shuffle(CORE_QCODES.filter((q) => !known.has(q.code)));
		} else {
			again++;
			// put it back 3 cards later so it returns soon
			const pos = Math.min(3, rest.length);
			deck = [...rest.slice(0, pos), c, ...rest.slice(pos)];
		}
		flipped = false;
		if (known.size >= GOAL) w.complete();
	}

	function restart() {
		known = new Set();
		again = 0;
		deck = random().shuffle(CORE_QCODES);
		flipped = false;
	}
</script>

<div class="fc">
	<div class="spread">
		<div class="seg" role="group" aria-label="Card direction">
			<button class={{ on: direction === 'code' }} onclick={() => ((direction = 'code'), (flipped = false))}>Code → meaning</button>
			<button class={{ on: direction === 'meaning' }} onclick={() => ((direction = 'meaning'), (flipped = false))}>Meaning → code</button>
		</div>
		<span class="small muted">Known {known.size}/{CORE_QCODES.length} · “again” {again}×</span>
	</div>

	{#if card}
		<button class={['card3d', { flipped }]} onclick={() => (flipped = !flipped)} title="Flip card">
			<span class="face front" aria-hidden={flipped}>
				{#if direction === 'code'}
					<span class="code mono">{card.code}</span>
					<span class="hint small muted">What does it mean? Click to flip.</span>
				{:else}
					<span class="meaning">“{card.answer}”</span>
					<span class="hint small muted">Which Q-code? Click to flip.</span>
				{/if}
			</span>
			<span class="face back" aria-hidden={!flipped}>
				<span class="code mono small-code">{card.code}</span>
				<span class="row-q"><b>{card.code}?</b> {card.question}</span>
				<span class="row-q"><b>{card.code}</b> {card.answer}</span>
				{#if card.tip}<span class="tip small"><AbbrText text={card.tip} interactive={false} /></span>{/if}
			</span>
		</button>
		<div class="actions">
			<button class="btn" onclick={() => answer(false)} disabled={!flipped}>Again</button>
			<button class="btn ok" onclick={() => answer(true)} disabled={!flipped}>I knew it ✓</button>
		</div>
	{:else}
		<p>All cards known! <button class="btn small" onclick={restart}>Shuffle again</button></p>
	{/if}
</div>

<style>
	.seg {
		display: flex;
		background: var(--surface-2);
		border-radius: 999px;
		padding: 3px;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.82rem;
		font-weight: 600;
		padding: 0.3rem 0.75rem;
		border-radius: 999px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--surface);
		color: var(--ink);
		box-shadow: var(--shadow);
	}
	.card3d {
		display: grid;
		width: 100%;
		max-width: 460px;
		min-height: 210px;
		margin: 1rem auto;
		border: 0;
		background: none;
		cursor: pointer;
		padding: 0;
		perspective: 900px;
		font: inherit;
		color: inherit;
	}
	/* both faces share one grid cell, so the card grows to fit the longer side on narrow screens */
	.face {
		grid-area: 1 / 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		padding: 1rem 1.5rem;
		border-radius: var(--radius);
		backface-visibility: hidden;
		transition: transform 0.45s ease;
		box-shadow: var(--shadow-lg);
		text-align: center;
	}
	.front {
		background: var(--night);
		color: var(--night-ink);
	}
	.back {
		background: var(--surface);
		border: 1px solid var(--line-strong);
		transform: rotateY(180deg);
		align-items: flex-start;
		text-align: left;
	}
	.flipped .front {
		transform: rotateY(-180deg);
	}
	.flipped .back {
		transform: rotateY(0);
	}
	.code {
		font-size: 3rem;
		font-weight: 800;
		color: var(--glow);
		letter-spacing: 0.08em;
	}
	.small-code {
		font-size: 1.3rem;
		color: var(--accent-ink);
	}
	.meaning {
		font-size: 1.25rem;
		font-family: var(--font-serif);
	}
	.hint {
		color: #9aa3b5;
	}
	.tip {
		color: var(--part-b);
		margin-top: 0.25rem;
	}
	.actions {
		display: flex;
		justify-content: center;
		gap: 0.75rem;
	}
</style>
