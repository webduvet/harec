<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed } from '#lib/quiz/rng';
	import { EXAM_BANDS, DECK_1, DECK_2, CARD_POOL, ituBandOf, freqText, lengthText, lambdaOf, type BandCard } from '#lib/content/data/radio-waves-spectrum';

	const w = useWidget();

	// a range shown the way people say it: "30–300 kHz", "300 MHz–3 GHz"
	const rangeText = (lo: number, hi: number) => {
		const a = freqText(lo);
		const b = freqText(hi);
		const [av, au] = a.split(' ');
		const [bv, bu] = b.split(' ');
		return au === bu ? `${av}–${bv} ${bu}` : `${a}–${b}`;
	};

	let round = $state(1); // 1: ranges shown, 2: from memory, 3+: extra random decks
	let deck = $state<BandCard[]>(DECK_1);
	let pos = $state(0);
	let mistakes = $state(0);
	let roundMistakes = $state<number[]>([]);
	let sorted = $state<Record<string, BandCard[]>>({});
	let flash = $state<string | null>(null);
	let flashTimer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => () => clearTimeout(flashTimer));
	let hint = $state('');
	let finishedRounds = $state(0);

	const card = $derived(pos < deck.length ? deck[pos] : null);
	const showRanges = $derived(round === 1);
	const roundDone = $derived(card === null);

	function convert(c: BandCard) {
		return c.lambda !== undefined ? `λ = ${lengthText(c.lambda)} → f = ${freqText(c.f)}` : `${freqText(c.f)} → λ ≈ ${lengthText(Number(lambdaOf(c.f).toPrecision(2)))}`;
	}
	function drop(abbr: string) {
		if (!card) return;
		const right = ituBandOf(card.f)!;
		if (right.abbr === abbr) {
			sorted[abbr] = [...(sorted[abbr] ?? []), card];
			hint = '';
			flash = null;
			pos++;
			if (pos === deck.length) {
				roundMistakes = [...roundMistakes, mistakes];
				finishedRounds++;
			}
		} else {
			mistakes++;
			flash = abbr;
			const between = `between ${freqText(right.lo)} and ${freqText(right.hi)}`;
			if (card.lambda !== undefined) {
				const mhz = Number((300 / card.lambda).toPrecision(3));
				const f = freqText(card.f);
				const tail = f.endsWith(' MHz') ? '' : ` = ${f}`;
				hint = `Not ${abbr}. λ = ${lengthText(card.lambda)} means f = 300 ÷ ${Number(card.lambda.toPrecision(3))} = ${mhz} MHz${tail}, which is ${between}.`;
			} else hint = `Not ${abbr}. ${freqText(card.f)} is ${between}.`;
			clearTimeout(flashTimer);
			flashTimer = setTimeout(() => (flash = null), 600);
		}
	}
	$effect(() => {
		if (finishedRounds >= 2) w.complete();
	});
	function nextRound() {
		round++;
		deck = round === 2 ? DECK_2 : makeRng(randomSeed()).sample(CARD_POOL, 8);
		pos = 0;
		mistakes = 0;
		sorted = {};
		hint = '';
	}
</script>

<div class="bs">
	<div class="top">
		<p class="tiny muted status" aria-live="polite">
			{#if round === 1}Round 1: ranges shown{:else if round === 2}Round 2: from memory{:else}Extra deck {round - 2}: from memory{/if}
			· card {Math.min(pos + 1, deck.length)} of {deck.length} · mistakes: <b>{mistakes}</b>
		</p>
		{#if card}
			<div class="card" aria-live="polite">
				<span class="eyebrow"><AbbrText text="Which ITU band?" /></span>
				<!-- the tooltip for FM names VHF, so on a question card it would give the answer away -->
				<b>{#if /\bFM\b/.test(card.label)}{card.label}{:else}<AbbrText text={card.label} />{/if}</b>
			</div>
		{:else}
			<div class="card done">
				<b>Deck sorted{mistakes === 0 ? ' with no mistakes!' : ` with ${mistakes} mistake${mistakes === 1 ? '' : 's'}.`}</b>
				{#if round === 1}
					<span class="small">Now the same five bins without their ranges. Remember the edges: 30 kHz, 300 kHz, 3 MHz, 30 MHz, 300 MHz, 3 GHz.</span>
					<button class="btn primary small" onclick={nextRound}>Round 2: from memory →</button>
				{:else}
					<span class="small">Both rounds done. Want more practice?</span>
					<button class="btn small" onclick={nextRound}>New deck</button>
				{/if}
			</div>
		{/if}
		{#if hint}<p class="small bad" aria-live="polite">{hint}</p>{/if}
	</div>

	<div class="bins">
		{#each EXAM_BANDS as b (b.abbr)}
			<!-- each bin: a button to drop the card in, and underneath it the cards already sorted there -->
			<div class={['bin', flash === b.abbr && 'nope']}>
				<button class="drop" onclick={() => drop(b.abbr)} disabled={roundDone} aria-label="{b.abbr}, {b.name}{showRanges ? `, ${rangeText(b.lo, b.hi)}` : ''}">
					<span class="abbr">{b.abbr}</span>
					<span class="tiny name">{b.name}</span>
					<span class="mono small range">{showRanges ? rangeText(b.lo, b.hi) : '? – ?'}</span>
					<span class="tiny muted">{showRanges ? `λ ${b.span}` : 'λ ?'}</span>
				</button>
				{#if sorted[b.abbr]?.length}
					<ul class="got" aria-label="Sorted into {b.abbr}">
						{#each sorted[b.abbr] as c (c.label)}
							<li class="tiny"><span><AbbrText text={c.label.replace(/ · .*/, '').replace(/^A radio wave /, 'wave ')} /></span><span class="mono conv">{convert(c)}</span></li>
						{/each}
					</ul>
				{/if}
			</div>
		{/each}
	</div>
	<p class="tiny muted">Tap the bin the card belongs in. To turn a wavelength into a frequency: f in MHz = 300 ÷ λ in metres.</p>
	{#if roundMistakes.length}
		<p class="tiny muted">Mistakes per finished deck: {roundMistakes.join(', ')}</p>
	{/if}
</div>

<style>
	.status {
		margin: 0 0 0.4rem;
	}
	.card {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.3rem;
		text-align: center;
		padding: 0.8rem 1rem;
		border: 2px solid var(--accent);
		border-radius: var(--radius);
		background: var(--surface);
		box-shadow: var(--shadow);
		font-size: 1.1rem;
	}
	.card.done {
		border-color: var(--ok);
		background: var(--ok-soft);
	}
	.bad {
		color: var(--bad);
		margin: 0.4rem 0 0;
	}
	.bins {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 0.45rem;
		margin: 0.8rem 0 0.4rem;
	}
	.bin {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		border: 1px solid var(--line-strong);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		color: var(--ink);
		min-height: 7rem;
		text-align: center;
		transition: background 0.15s;
	}
	.bin:has(.drop:hover:not(:disabled)) {
		border-color: var(--accent);
	}
	.bin.nope {
		background: var(--bad-soft);
		border-color: var(--bad);
	}
	.drop {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.1rem;
		padding: 0.55rem 0.35rem;
		border: 0;
		border-radius: var(--radius-sm);
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
		flex: 1 0 auto;
	}
	.drop:disabled {
		cursor: default;
	}
	.drop:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}
	.abbr {
		font: 800 1.25rem var(--font-sans);
	}
	.name {
		color: var(--ink-2);
		line-height: 1.15;
	}
	.range {
		font-weight: 700;
		margin-top: 0.15rem;
	}
	.got {
		list-style: none;
		padding: 0.35rem 0.35rem 0.5rem;
		margin: 0;
		border-top: 1px dashed var(--line-strong);
		display: grid;
		gap: 0.3rem;
	}
	.got li {
		display: flex;
		flex-direction: column;
		line-height: 1.2;
	}
	.conv {
		color: var(--ok);
		font-size: 0.72rem;
	}
	@media (max-width: 640px) {
		.bins {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
