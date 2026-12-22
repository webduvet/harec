<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	type Pile = 'law' | 'plan';
	interface Card {
		id: number;
		text: string;
		short: string;
		pile: Pile;
		why: string;
	}
	const CARDS: Card[] = [
		{
			id: 1,
			text: 'Transmit only inside the frequency ranges your licence lists.',
			short: 'Stay inside your bands',
			pile: 'law',
			why: 'Which frequencies you may use is set by your licence. Outside them is illegal, however quiet it sounds.'
		},
		{
			id: 3,
			text: 'Never use more power than the limit for that band.',
			short: 'Respect the power limit',
			pile: 'law',
			why: 'Power limits are written into your licence conditions.'
		},
		{
			id: 2,
			text: 'Keep voice signals out of the part of a band set aside for Morse (CW).',
			short: 'No voice in the Morse segment',
			pile: 'plan',
			why: 'Which kind of signal goes where inside a band is exactly what a band plan is for.'
		},
		{
			id: 5,
			text: 'On a boat, only use the bands where operating from a boat is permitted.',
			short: 'Boats: permitted bands only',
			pile: 'law',
			why: 'Where you may operate from (home, car, boat) and on which bands is a licence condition.'
		},
		{
			id: 4,
			text: 'Practise slow Morse near the frequency where slow-Morse learners gather.',
			short: 'Slow Morse at its meeting point',
			pile: 'plan',
			why: 'Meeting points for an activity are agreed in the band plan. Nobody owns them.'
		},
		{
			id: 6,
			text: 'Keep contests (on-air races to make as many contacts as possible) off the narrowest bands, so there is room for everyone else.',
			short: 'No contests on narrow bands',
			pile: 'plan',
			why: 'The no-contest rule for the small bands comes from the amateurs’ own band plan.'
		},
		{
			id: 7,
			text: 'Use only the types of signal your licence permits on that frequency.',
			short: 'Permitted signal types only',
			pile: 'law',
			why: 'A licence can say which kinds of signal are allowed on some frequencies. That is law.'
		},
		{
			id: 8,
			text: 'Put digital data signals in the part of the band set aside for them.',
			short: 'Data in the data segment',
			pile: 'plan',
			why: 'Data segments are lanes agreed in the band plan.'
		}
	];

	const PILES: { k: Pile; title: string; sub: string }[] = [
		{ k: 'law', title: 'Licence (law)', sub: 'Breaking it is illegal' },
		{ k: 'plan', title: 'Band plan (agreement)', sub: 'Voluntary, but everyone follows it' }
	];

	let deck = $state<Card[]>([...CARDS]);
	let piles = $state<Record<Pile, Card[]>>({ law: [], plan: [] });
	let mistakes = $state(0);
	let feedback = $state<{ ok: boolean; text: string } | null>(null);
	let shake = $state(0);

	const card = $derived(deck[0]);
	const placed = $derived(piles.law.length + piles.plan.length);

	/** ignore a second click within 350 ms: a double-click would otherwise sort the next card unseen */
	let lastSort = 0;
	function sort(pile: Pile) {
		// copy first: `card` is derived from the deck and changes as soon as the deck does
		const c = card;
		if (!c) return;
		const t = performance.now();
		if (t - lastSort < 350) return;
		lastSort = t;
		if (c.pile === pile) {
			piles[pile] = [...piles[pile], c];
			feedback = { ok: true, text: `Right: “${c.short}” is ${c.pile === 'law' ? 'the law' : 'band-plan good practice'}. ${c.why}` };
			deck = deck.slice(1);
			if (!deck.length) w.complete();
		} else {
			mistakes++;
			shake++;
			feedback = {
				ok: false,
				text: `Not quite: “${c.short}” is ${c.pile === 'law' ? 'the law' : 'good practice from the band plan'}. ${c.why} It goes to the back of the deck.`
			};
			deck = [...deck.slice(1), c];
		}
	}
</script>

<div class="ms">
	<div class="table">
		{#if card}
			{#key shake}
				<div class={['card', feedback && !feedback.ok && 'shake']} aria-live="polite">
					<span class="eyebrow">Rule {placed + 1} of {CARDS.length}</span>
					<p class="rule"><AbbrText text={card.text} /></p>
				</div>
			{/key}
			<div class="choices">
				<button class="btn law" onclick={() => sort('law')}>
					<b>Licence: the law</b><span>you <i>must</i></span>
				</button>
				<button class="btn plan" onclick={() => sort('plan')}>
					<b>Band plan: good practice</b><span>you <i>should</i></span>
				</button>
			</div>
		{:else}
			<div class="card done-card" aria-live="polite">
				<span class="eyebrow">All {CARDS.length} rules sorted{mistakes ? ` · ${mistakes} slip${mistakes > 1 ? 's' : ''} on the way` : ', no slips'}</span>
				<p class="rule">And if the two ever clash, the licence wins.</p>
			</div>
		{/if}
	</div>

	{#if feedback}
		<p class={['small', 'fb', feedback.ok ? 'good' : 'bad']} aria-live="polite">{feedback.text}</p>
	{/if}

	<div class="piles">
		{#each PILES as p (p.k)}
			<div class={['pile', p.k]}>
				<div class="ph"><b>{p.title}</b> <span class="chip">{piles[p.k].length}</span></div>
				<p class="tiny muted">{p.sub}</p>
				<ul>
					{#each piles[p.k] as c (c.id)}<li>{c.short}</li>{/each}
				</ul>
			</div>
		{/each}
	</div>
	<p class="tiny muted">Rules sorted: {placed}/{CARDS.length} · slips: {mistakes}</p>
</div>

<style>
	.table {
		display: grid;
		grid-template-columns: 1.3fr 1fr;
		gap: 0.9rem;
		align-items: stretch;
	}
	.card {
		background: var(--surface-2);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.8rem 1rem;
		box-shadow: var(--shadow);
	}
	.done-card {
		grid-column: 1 / -1;
		background: var(--ok-soft);
		border-color: var(--ok);
	}
	.rule {
		font-size: 1.12rem;
		font-weight: 600;
		line-height: 1.4;
		margin: 0.3rem 0 0;
	}
	.shake {
		animation: shake 0.35s ease;
		border-color: var(--bad);
	}
	@keyframes shake {
		0%,
		100% {
			transform: translateX(0);
		}
		25% {
			transform: translateX(-6px);
		}
		75% {
			transform: translateX(6px);
		}
	}
	.choices {
		display: grid;
		gap: 0.5rem;
	}
	.choices .btn {
		flex-direction: column;
		gap: 0.1rem;
		border-radius: var(--radius-sm);
		white-space: normal;
		text-align: center;
		border-width: 2px;
	}
	.choices .btn span {
		font-weight: 400;
		font-size: 0.85rem;
		color: var(--ink-2);
	}
	.btn.law {
		border-color: var(--accent);
	}
	.btn.plan {
		border-color: var(--info);
		border-style: dashed;
	}
	.fb {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.7rem 0 0;
	}
	.fb.good {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.piles {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		margin-top: 0.8rem;
	}
	.pile {
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.75rem;
		min-height: 6rem;
	}
	.pile.law {
		border: 2px solid var(--accent);
		background: var(--accent-soft);
	}
	.pile.plan {
		border: 2px dashed var(--info);
		background: var(--info-soft);
	}
	.ph {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.pile p {
		margin: 0 0 0.3rem;
	}
	.pile ul {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.pile li {
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		padding: 0.15rem 0.5rem;
		font-size: 0.82rem;
	}
	@media (max-width: 640px) {
		.table,
		.piles {
			grid-template-columns: 1fr;
		}
	}
</style>
