<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';

	const w = useWidget();

	interface Trip {
		where: string;
		plan: string;
		file: [string, string][];
		ask: string;
		/** the right answer first */
		options: string[];
		stamp: string;
		why: string;
	}
	// keep a number on the same line as its unit ("400 W", "3 months") when the text wraps
	const nb = (text: string) => text.replace(/(\d) (?=W\b|MHz\b|months?\b|minutes\b)/g, '$1\u00a0');
	const YES = '✓ yes';
	const NO = '✗ no';
	const FRANCE: Trip = {
		where: 'France',
		plan: 'Two weeks’ holiday, bringing a small radio.',
		file: [
			['T/R 61-01 (short visits)', YES],
			['T/R 61-02 (HAREC)', YES]
		],
		ask: 'What do you need before you can operate?',
		options: [
			'Nothing extra: your CEPT licence covers a short visit, and you follow France’s rules',
			'A French temporary licence, applied for in advance',
			'A pass in the French amateur exam',
			'Nothing extra, and you keep following your Irish rules'
		],
		stamp: 'T/R 61-01: SHORT VISIT OK',
		why: 'France has adopted T/R 61-01, so your CEPT licence works there for a short visit, under France’s rules.'
	};
	// the first deck, in order: every condition of a CEPT visit once, plus a country that hasn't signed up
	const TRIPS: Trip[] = [
		{
			where: 'The USA',
			plan: 'A month touring, with a handheld radio.',
			file: [
				['T/R 61-01 (short visits)', YES],
				['T/R 61-02 (HAREC)', NO]
			],
			ask: 'Can you operate there?',
			options: [
				'Yes: on your CEPT licence, following the US rules',
				'No: the USA isn’t a European country',
				'Only after using your HAREC to get a US licence',
				'Yes, following your Irish rules'
			],
			stamp: 'T/R 61-01: SHORT VISIT OK',
			why: 'The USA has adopted T/R 61-01, so a short visit is fine. It hasn’t adopted T/R 61-02, so HAREC wouldn’t get you a US licence anyway.'
		},
		{
			where: 'Country A (a CEPT country)',
			plan: 'A week’s walking holiday. Your home licence includes the 70 MHz band.',
			file: [
				['T/R 61-01 (short visits)', YES],
				['70 MHz band for its amateurs', NO]
			],
			ask: 'Can you use 70 MHz there?',
			options: ['No: don’t use a band the host country doesn’t allow', 'Yes: your own licence allows it', 'Yes, at low power', 'Yes, but only at night'],
			stamp: 'HOST RULES',
			why: 'Abroad you may use only the frequencies the host allows for its equivalent licence.'
		},
		{
			where: 'Country B (a CEPT country)',
			plan: 'A long weekend. At home you may use up to 400 W on 14 MHz.',
			file: [
				['T/R 61-01 (short visits)', YES],
				['CEPT visitors count as', 'its full licence'],
				['Full-licence power on 14 MHz', '100 W']
			],
			ask: 'What is the most power you may use on 14 MHz there?',
			options: ['100 W', '400 W', '10 W: visitors only get beginners’ power', 'Any power: visitors aren’t limited'],
			stamp: 'STRICTER LIMIT',
			why: 'The stricter limit applies: here the host’s 100 W. Your own licence’s limits still apply too, so you never go above either.'
		},
		{
			where: 'Country C (a CEPT country)',
			plan: 'A week by the sea. A local station keeps interfering with your contacts.',
			file: [['T/R 61-01 (short visits)', YES]],
			ask: 'What can you do about the interference?',
			options: [
				'Live with it or move: a visitor can’t ask for protection',
				'Ask the host regulator to protect your frequency',
				'Ask your home regulator to complain for you',
				'Turn up your power to get through'
			],
			stamp: 'NO PROTECTION',
			why: 'One of the conditions of T/R 61-01: a visitor cannot request protection from harmful interference.'
		},
		{
			where: 'Country D',
			plan: 'A fortnight’s holiday.',
			file: [
				['T/R 61-01 (short visits)', NO],
				['T/R 61-02 (HAREC)', NO]
			],
			ask: 'Can you operate on your CEPT licence?',
			options: [
				'No: ask its regulator about a licence before you go',
				'Yes: CEPT licences work in every country',
				'Yes, if you keep your power low',
				'Yes: show your HAREC certificate as a visitor’s pass'
			],
			stamp: 'NOT ADOPTED',
			why: 'CEPT only recommends. A country that hasn’t adopted T/R 61-01 doesn’t accept the CEPT licence.'
		},
		{
			where: 'Country E (a CEPT country)',
			plan: 'A city break. The town council bans antennas on the seafront promenade.',
			file: [
				['T/R 61-01 (short visits)', YES],
				['Town rule', 'no antennas on the promenade']
			],
			ask: 'You wanted to set up on the promenade. What now?',
			options: [
				'Respect the ban and set up somewhere else',
				'Ignore it: your CEPT licence overrides town rules',
				'Ask the national regulator to overrule the council',
				'Go ahead, but only at night'
			],
			stamp: 'LOCAL RULES',
			why: 'Restrictions from national, local or public authorities must be respected by visitors too.'
		},
		{
			where: 'Country F (a CEPT country)',
			plan: 'You will stay 5 months for a work project, but you keep your home in Ireland.',
			file: [
				['T/R 61-01 (short visits)', YES],
				['Longest visit under T/R 61-01', '3 months']
			],
			ask: 'Can you operate for the whole stay on your CEPT licence?',
			options: [
				'No: for a stay longer than its limit, you need a licence from that country',
				'Yes: a CEPT licence has no time limit',
				'Yes, if you leave the country for a day every 3 months',
				'Yes: just switch to your HAREC certificate after 3 months'
			],
			stamp: 'NOT A SHORT VISIT',
			why: 'T/R 61-01 is for short, temporary visits, and each country sets the limit. HAREC is for getting a licence where you live, not a longer visitor’s pass.'
		},
		{
			where: 'Germany',
			plan: 'You are moving there for good and will have a permanent address.',
			file: [
				['T/R 61-01 (short visits)', YES],
				['T/R 61-02 (HAREC)', YES]
			],
			ask: 'How do you get on the air in your new home?',
			options: [
				'Apply for a German licence with your HAREC certificate',
				'Keep using your CEPT licence for as long as you like',
				'You must sit the German exam from scratch',
				'Nothing to do: an Irish licence is valid in Germany for ever'
			],
			stamp: 'T/R 61-02: HAREC',
			why: 'The CEPT licence is only for non-residents. Living there, you use your HAREC certificate to apply for a German licence.'
		}
	];
	const EXTRA: Trip[] = [
		FRANCE,
		{
			where: 'The USA',
			plan: 'You are moving there for good.',
			file: [
				['T/R 61-01 (short visits)', YES],
				['T/R 61-02 (HAREC)', NO]
			],
			ask: 'Will your HAREC certificate get you a US licence?',
			options: [
				'No: the USA hasn’t adopted T/R 61-02, so you follow the US licensing rules',
				'Yes: HAREC is recognised everywhere',
				'Yes: T/R 61-01 lets you swap licences',
				'You won’t need one: keep using your CEPT licence'
			],
			stamp: 'T/R 61-02: NOT ADOPTED',
			why: 'HAREC only helps in countries that have adopted T/R 61-02, and the USA hasn’t.'
		},
		{
			where: 'Country G (a CEPT country)',
			plan: 'Your friend holds an Irish Class 2 licence and wants to come too.',
			file: [['T/R 61-01 (short visits)', YES]],
			ask: 'Does T/R 61-01 cover your friend?',
			options: [
				'Yes: Irish Class 1 and Class 2 are both CEPT licences',
				'No: only Class 1 counts',
				'Only if your friend travels with a Class 1 holder',
				'Only in ITU Region 1'
			],
			stamp: 'BOTH CLASSES',
			why: 'Both Irish licence classes are CEPT licences, treated as equivalent under T/R 61-01.'
		},
		{
			where: 'Country H (a CEPT country)',
			plan: 'You are packing for a summer trip.',
			file: [['T/R 61-01 (short visits)', YES]],
			ask: 'What should you check before you go?',
			options: [
				'The host regulator’s rules and the IARU Region 1 operating-abroad advice',
				'Nothing: CEPT rules are the same everywhere',
				'Only your own licence conditions',
				'Only which ITU Region the country is in'
			],
			stamp: 'DO YOUR HOMEWORK',
			why: 'Bands, power, modes and local rules differ from country to country, so check the host regulator’s rules (the IARU Region 1 pages help).'
		}
	];

	/** a trip with its options shuffled; `answer` is the index of the right one */
	function shuffled(t: Trip, r: Rng) {
		const order = r.shuffle([0, 1, 2, 3]);
		return { ...t, shown: order.map((i) => t.options[i]), answer: order.indexOf(0) };
	}
	// the first deck is fixed (same on server and browser); later decks are random
	const first = makeRng(61);
	let queue = $state(TRIPS.map((t) => shuffled(t, first)));
	let total = $state(TRIPS.length);
	let cleared = $state(0);
	let picked = $state<number | null>(null);

	const trip = $derived(queue[0]);
	const right = $derived(picked !== null && picked === trip?.answer);
	const finished = $derived(queue.length === 0);

	$effect(() => {
		if (finished) w.complete();
	});

	function choose(i: number) {
		if (picked !== null) return;
		picked = i;
		if (i === trip.answer) cleared++;
	}
	function next() {
		const t = trip;
		const ok = right;
		// a wrong trip comes back at the end of the queue, with its answers in a new order
		queue = ok ? queue.slice(1) : [...queue.slice(1), shuffled(t, makeRng(randomSeed()))];
		picked = null;
	}
	function newTrips() {
		const r = makeRng(randomSeed());
		const deck = r.shuffle([...r.sample(TRIPS, 4), ...EXTRA]);
		queue = deck.map((t) => shuffled(t, r));
		total = deck.length;
		cleared = 0;
		picked = null;
	}
</script>

<div class="tp">
	<div class="dots" aria-label="{cleared} of {total} trips cleared">
		{#each Array.from({ length: total }, (_, i) => i) as i (i)}
			<span class={['dot', i < cleared && 'ok']}>{i < cleared ? '✓' : ''}</span>
		{/each}
		<span class="small mono">{cleared} / {total} cleared</span>
	</div>

	{#if trip}
		<div class="card">
			<div class="head">
				<p class="eyebrow">Trip to</p>
				<p class="where">{trip.where}</p>
				<p class="plan"><AbbrText text={nb(trip.plan)} /></p>
				{#if picked !== null}
					<div class={['stamp', right ? 'ok' : 'no']} aria-hidden="true">{trip.stamp}</div>
				{/if}
			</div>
			<div class="file">
				<p class="eyebrow">Country file</p>
				<dl>
					{#each trip.file as [k, v] (k)}<dt><AbbrText text={k} /></dt><dd class={[v === YES && 'y', v === NO && 'n']}>{v}</dd>{/each}
				</dl>
			</div>
		</div>
		<p class="ask"><b><AbbrText text={nb(trip.ask)} /></b></p>
		<div class="opts" role="group" aria-label={trip.ask}>
			{#each trip.shown as o, i (i)}
				<button
					class={['btn', 'small', 'opt', picked !== null && i === trip.answer && 'good-o', picked === i && i !== trip.answer && 'bad-o']}
					disabled={picked !== null}
					onclick={() => choose(i)}><span><AbbrText text={o} interactive={false} /></span></button
				>
			{/each}
		</div>
		<div class="fb" aria-live="polite">
			{#if picked !== null}
				<p class={['small', right ? 'good' : 'bad']}><b>{right ? '✓ Right.' : '✗ Not quite.'}</b> <span class="mono rule"><AbbrText text={trip.stamp} /></span> <AbbrText text={nb(trip.why)} />{right ? '' : ' This trip will come back at the end.'}</p>
				<button class="btn small primary" onclick={next}>{queue.length > 1 || !right ? 'Next trip →' : 'Finish'}</button>
			{/if}
		</div>
	{:else}
		<p class="good done-msg"><b>All trips cleared.</b> You know how to take your licence abroad.</p>
		<button class="btn small" onclick={newTrips}>New trips</button>
	{/if}
</div>

<style>
	.dots {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin-bottom: 0.6rem;
	}
	.dot {
		width: 1.3rem;
		height: 1.3rem;
		border-radius: 50%;
		border: 1.5px solid var(--line-strong);
		display: grid;
		place-items: center;
		font-size: 0.7rem;
		font-weight: 800;
	}
	.dot.ok {
		background: var(--ok-soft);
		border-color: var(--ok);
		color: var(--ok);
	}
	.card {
		display: grid;
		grid-template-columns: 1.2fr 1fr;
		gap: 0.8rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.8rem 1rem;
		border: 1px dashed var(--line-strong);
	}
	.eyebrow {
		margin: 0;
		font-size: 0.68rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.where {
		font-size: 1.3rem;
		font-weight: 800;
		margin: 0.1rem 0 0.3rem;
	}
	.plan {
		margin: 0;
	}
	.file {
		background: var(--surface);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.7rem;
		border: 1px solid var(--line);
	}
	dl {
		margin: 0.3rem 0 0;
		display: grid;
		grid-template-columns: auto auto;
		gap: 0.2rem 0.6rem;
		font-size: 0.85rem;
	}
	dt {
		color: var(--ink-2);
	}
	dd {
		margin: 0;
		font-weight: 700;
	}
	dd.y {
		color: var(--ok);
	}
	dd.n {
		color: var(--bad);
	}
	.stamp {
		display: inline-block;
		margin-top: 0.6rem;
		transform: rotate(-5deg);
		font: 800 0.85rem var(--font-mono);
		letter-spacing: 0.06em;
		padding: 0.2rem 0.6rem;
		border: 3px double;
		border-radius: 6px;
		background: color-mix(in srgb, var(--surface) 85%, transparent);
	}
	.stamp.ok {
		color: var(--ok);
		border-color: var(--ok);
	}
	.stamp.no {
		color: var(--bad);
		border-color: var(--bad);
	}
	.ask {
		margin: 0.7rem 0 0.4rem;
	}
	.opts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem;
	}
	.opt {
		text-align: left;
		justify-content: flex-start;
		white-space: normal;
	}
	.opt.good-o {
		--b: var(--ok-soft);
		--bd: var(--ok);
		--c: var(--ink);
		opacity: 1;
	}
	.opt.bad-o {
		--b: var(--bad-soft);
		--bd: var(--bad);
		opacity: 1;
	}
	.fb {
		margin-top: 0.5rem;
	}
	.fb p {
		margin: 0 0 0.4rem;
	}
	.rule {
		font-size: 0.75rem;
		border: 1px solid currentColor;
		border-radius: 4px;
		padding: 0 0.3rem;
	}
	.good {
		color: var(--ok);
	}
	.bad {
		color: var(--bad);
	}
	.done-msg {
		margin: 0.4rem 0 0.6rem;
	}
	@media (max-width: 640px) {
		.card,
		.opts {
			grid-template-columns: 1fr;
		}
	}
</style>
