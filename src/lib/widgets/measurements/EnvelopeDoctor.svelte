<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { envelopeSvg, clueText, randomCase, STD, ACTIVITY, DIAGNOSES, DIAGNOSIS_OF, type Diagnosis, type EnvCase, type EnvKind } from '#lib/waves/measurements-envelope';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const GOAL = 5;

	// the first round of patients is fixed (server and browser must agree); random cases afterwards
	const DECK: EnvKind[] = ['cw-clicks', 'two-tone-good', 'two-tone-flat', 'ssb-overprocessed', 'cw-good', 'am-overmod', 'ssb-good', 'am-good'];
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));

	let n = $state(0);
	let c = $state<EnvCase>(STD(DECK[0]));
	let wrong = $state<Diagnosis[]>([]);
	let solved = $state(false);
	let firstTry = $state(0);
	let seen = $state(1);

	const svg = $derived(envelopeSvg(c, { clue: solved }));
	const truth = $derived(DIAGNOSIS_OF[c.kind]);

	const HINT: Record<EnvKind, string> = {
		'cw-clicks': 'Look at the edges of the dot. How quickly does it switch on and off?',
		'cw-good': 'The edges slope gently over a few milliseconds. Is anything actually wrong?',
		'two-tone-good': 'Smooth, rounded humps that dip all the way to zero. Is anything wrong with that?',
		'two-tone-flat': 'Look closely at the tops of the humps.',
		'ssb-good': 'Speech comes in bursts. Does this signal rest at zero between them?',
		'ssb-overprocessed': 'Does this SSB signal ever rest between syllables, or is it always on?',
		'am-good': 'On AM the carrier should never be switched off. Does this signal sit at zero for any length of time?',
		'am-overmod': 'Look at the troughs: does the signal disappear completely for a while?'
	};
	const VERDICT: Record<Diagnosis, string> = {
		healthy: 'Healthy: nothing to fix.',
		clicks: 'Key clicks: edges this sharp spread clicks either side of your frequency. Softer keying shaping (a few ms) cures it.',
		flat: 'Flat-topping: a stage is overdriven. Turn the drive or mic gain down until the tops are round again.',
		overprocessed: 'Over-processed: too much compression or mic gain. It sounds loud but distorted, and it splatters.',
		overmod: 'Overmodulated: the carrier is switched right off in the troughs, which makes splatter. Turn the audio down.'
	};

	function pick(d: Diagnosis) {
		if (solved || wrong.includes(d)) return;
		if (d === truth) {
			solved = true;
			if (wrong.length === 0) {
				firstTry++;
				if (firstTry >= GOAL) w.complete();
			}
		} else wrong = [...wrong, d];
	}
	function next() {
		n++;
		c = n < DECK.length ? STD(DECK[n]) : randomCase(random());
		wrong = [];
		solved = false;
		seen++;
	}
</script>

<div class="ed">
	<div class="layout">
		<div class="screen">
			{@html svg}
			<p class="tiny muted cap">The <Abbr t="RF" /> is drawn with far fewer cycles than the real thing (many thousands), so you can see it as a band.</p>
		</div>
		<div class="side">
			<p class="small patient"><span class="eyebrow">Patient {seen}</span><br />The operator was <b><AbbrText text={ACTIVITY[c.kind]} /></b>.</p>
			<p class="small"><b>Your diagnosis:</b></p>
			<div class="chips" role="group" aria-label="Diagnosis">
				{#each DIAGNOSES as d (d.id)}
					<button
						type="button"
						class={['dchip', wrong.includes(d.id) && 'no', solved && d.id === truth && 'yes']}
						disabled={wrong.includes(d.id) || (solved && d.id !== truth)}
						onclick={() => pick(d.id)}><AbbrText text={d.label} interactive={false} /></button
					>
				{/each}
			</div>
			<div aria-live="polite">
				{#if solved}
					<p class="small status good"><b>{wrong.length === 0 ? 'Right first time!' : 'Got it.'}</b> <AbbrText text={VERDICT[truth]} /></p>
					<p class="small clue">▲ <AbbrText text={clueText(c)} /></p>
				{:else if wrong.length}
					<p class="small status bad">Not that. <AbbrText text={HINT[c.kind]} /></p>
				{/if}
			</div>
			{#if solved}<button type="button" class="btn small primary" onclick={next}>Next patient →</button>{/if}
			<p class="tiny muted">Correct first time: {Math.min(firstTry, GOAL)}/{GOAL}{firstTry >= GOAL ? ' ✓ done. Extra patients are for practice.' : ''}</p>
		</div>
	</div>
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1.25fr) minmax(220px, 1fr);
		gap: 1.1rem;
		align-items: start;
	}
	.cap {
		margin: 0.3rem 0 0;
		text-align: center;
	}
	.side {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.side p {
		margin: 0;
	}
	.patient {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.7rem;
	}
	.chips {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.dchip {
		text-align: left;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		border-radius: 8px;
		padding: 0.35rem 0.6rem;
		cursor: pointer;
		font: inherit;
		font-size: 0.9rem;
	}
	.dchip:hover:not(:disabled) {
		border-color: var(--ink-2);
	}
	.dchip:disabled {
		cursor: default;
		opacity: 0.55;
	}
	.dchip.no {
		text-decoration: line-through;
		background: var(--bad-soft);
	}
	.dchip.yes {
		background: var(--ok);
		border-color: var(--ok);
		color: #fff;
		opacity: 1;
		font-weight: 700;
	}
	.status {
		padding: 0.5rem 0.7rem;
		border-radius: var(--radius-sm);
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.clue {
		color: var(--bad);
		font-weight: 600;
		margin-top: 0.4rem !important;
	}
	@media (max-width: 700px) {
		.layout {
			grid-template-columns: 1fr;
		}
	}
</style>
