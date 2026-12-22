<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';

	const w = useWidget();
	// the first deal is fixed so the server-rendered page and the browser agree; later deals are random
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));
	const NEED = 5;

	const CASES = [
		{
			clue: 'Mid-June, late morning. 6 m suddenly fills with loud signals from Spain and Italy, 1200–2000 km away. Two hours later the band is silent again.',
			answer: 'Sporadic E',
			wrong: ['Tropospheric ducting', 'F2-layer reflection', 'Aurora'],
			why: 'Dense, patchy clouds of ionisation in the E layer, most common around midsummer days. They reflect VHF signals in a single hop of up to about 2500 km.'
		},
		{
			clue: 'A still, foggy autumn evening under high pressure. Your 2 m handheld opens repeaters 300 km away that are normally out of reach.',
			answer: 'Tropospheric ducting',
			wrong: ['Sporadic E', 'Meteor scatter', 'Ground wave'],
			why: 'A temperature inversion (warm air above cool air) bends VHF/UHF signals back down, guiding them well beyond the normal horizon. High pressure and calm weather are the giveaway.'
		},
		{
			clue: 'During a geomagnetic storm, CW signals on 2 m sound rough and buzzy, like a hoarse whisper, and arrive best with the beam pointing north.',
			answer: 'Aurora',
			wrong: ['Man-made interference (QRM)', 'Multipath fading', 'D-layer absorption'],
			why: 'The moving, ionised auroral curtain reflects VHF signals but smears them with Doppler spread. That gives the typical rasping note. Point north and use CW or SSB.'
		},
		{
			clue: 'Mid-August. On 2 m you hear brief “pings” of a station 1500 km away, each lasting from a split second to a few seconds.',
			answer: 'Meteor scatter',
			wrong: ['Sporadic E', 'Tropospheric ducting', 'Moonbounce (EME)'],
			why: 'Each meteor leaves a short-lived ionised trail that can reflect VHF signals. Annual showers such as the Perseids in August give the most pings.'
		},
		{
			clue: 'Winter noon: 80 m is dead beyond about 300 km. Just after sunset, stations 1500 km away arrive at S9.',
			answer: 'Daytime D-layer absorption',
			wrong: ['The MUF was too low at noon', 'Sporadic E at night', 'Ground-wave range improves after dark'],
			why: 'Sunlight builds the D layer, which absorbs low HF frequencies. At night it disappears in minutes and 80 m and 160 m open up for long distances.'
		},
		{
			clue: 'On 20 m, a friend 300 km away cannot hear you at all, yet stations 4000 km away report you 59 (loud and clear).',
			answer: 'Your friend is in the skip zone',
			wrong: ['Your friend is beyond the radio horizon for sky wave', 'The D layer absorbs signals at 300 km', 'The F2 layer is too high to reach'],
			why: 'The ground wave has died out, and the sky wave comes down much further away. The gap in between hears nothing: the skip zone.'
		},
		{
			clue: 'A 40 m signal swells and sinks over a few seconds, at times vanishing completely, then comes back.',
			answer: 'Fading (QSB) from multipath',
			wrong: ['The other station is changing power', 'Tropospheric ducting', 'Meteor scatter'],
			why: 'Waves arriving by different paths, or with changing polarisation, add up or cancel as the ionosphere shifts. That is QSB.'
		},
		{
			clue: 'Solar minimum. 10 m stays silent all day apart from local stations a few km away.',
			answer: 'The MUF is below 28 MHz',
			wrong: ['The D layer absorbs 10 m', 'The skip zone is too short', 'Sporadic E has ended'],
			why: 'Few sunspots means weaker F2 ionisation and a lower MUF. 10 m signals pass straight through into space. Only the ground wave (local) remains.'
		}
	];

	function deal(r: Rng = random()) {
		return r.shuffle(CASES).map((c) => ({ ...c, options: r.shuffle([c.answer, ...c.wrong]) }));
	}
	let cases = $state(deal(makeRng(37)));
	let i = $state(0);
	let picked = $state<string | null>(null);
	let score = $state(0);
	const c = $derived(cases[i]);
	const finished = $derived(i >= cases.length);

	function pick(o: string) {
		if (picked) return;
		picked = o;
		if (o === c.answer) score++;
	}
	function next() {
		picked = null;
		i++;
		if (i >= cases.length && score >= NEED) w.complete();
	}
	function again() {
		cases = deal();
		i = 0;
		score = 0;
		picked = null;
	}
</script>

<div class="det">
	{#if !finished}
		<div class="spread small muted"><span>Case {i + 1} of {cases.length}</span><span>solved {score}</span></div>
		<blockquote class="clue">🔎 <AbbrText text={c.clue} /></blockquote>
		<div class="opts">
			{#each c.options as o (o)}
				<button
					class={['btn', 'opt', picked && o === c.answer && 'right', picked === o && o !== c.answer && 'wrong']}
					disabled={!!picked}
					onclick={() => pick(o)}><span><AbbrText text={o} interactive={false} /></span></button
				>
			{/each}
		</div>
		<div aria-live="polite">
			{#if picked}
				<p class="why">
					<b><AbbrText text={picked === c.answer ? `Case closed: ${c.answer}.` : `Not this time. It was: ${c.answer}.`} /></b>
					<AbbrText text={c.why} />
				</p>
			{/if}
		</div>
		{#if picked}
			<button class="btn primary small" onclick={next}>{i + 1 < cases.length ? 'Next case →' : 'See verdict'}</button>
		{/if}
	{:else}
		<p>
			You solved <b>{score} of {cases.length}</b> cases.
			{score >= NEED ? 'A fine propagation detective!' : `Solve at least ${NEED} to earn the badge. The explanations above will help.`}
		</p>
		<button class="btn small" onclick={again}>New investigation</button>
	{/if}
</div>

<style>
	.clue {
		margin: 0.75rem 0;
		padding: 0.8rem 1rem;
		background: var(--surface-2);
		border-left: 4px solid var(--accent);
		border-radius: var(--radius-sm);
		font-family: var(--font-serif);
		font-size: 1.05rem;
	}
	.opts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
	}
	.opt {
		text-align: left;
		justify-content: flex-start;
	}
	/* after answering the buttons are disabled: keep the verdict colours at full strength */
	.opt:disabled {
		opacity: 0.6;
		cursor: default;
	}
	.opt.right:disabled,
	.opt.wrong:disabled {
		opacity: 1;
	}
	.opt.right {
		background: var(--ok-soft);
		border-color: var(--ok);
	}
	.opt.wrong {
		background: var(--bad-soft);
		border-color: var(--bad);
	}
	.why {
		margin: 0.75rem 0 0.5rem;
	}
	@media (max-width: 560px) {
		.opts {
			grid-template-columns: 1fr;
		}
	}
</style>
