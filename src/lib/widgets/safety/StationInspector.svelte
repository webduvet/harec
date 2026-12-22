<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed } from '#lib/quiz/rng';

	const w = useWidget();
	const PASS = 8;

	interface Variant {
		facts: string;
		why: string;
	}
	interface Item {
		title: string;
		block: string;
		blockTitle: string;
		safe: Variant;
		hazard: Variant;
	}
	const ITEMS: Item[] = [
		{
			title: 'Bench supply plug',
			block: 'fuses',
			blockTitle: 'Plugs, cables and fuses',
			hazard: {
				facts: 'The bench power supply’s label says 230 V ~ 1.2 A. Its plug holds a 13 A fuse.',
				why: 'Hazard. 1.2 A needs a 3 A fuse: the lowest rating just above the draw. With 13 A in the plug, a fault can overheat the thin lead long before the fuse blows.'
			},
			safe: {
				facts: 'The bench power supply’s label says 230 V ~ 1.2 A. Its plug holds a 3 A fuse.',
				why: 'Safe. 3 A is the lowest plug fuse rating above 1.2 A, with a sensible margin.'
			}
		},
		{
			title: 'Earth wiring',
			block: 'mains',
			blockTitle: 'Mains: master switch, RCD and earth',
			hazard: {
				facts: 'One earth wire runs from the radio to the amplifier, then on to the power supply, and from there to the earthing point.',
				why: 'Hazard. That is a daisy chain: disconnect one unit and everything after it loses its earth. Each unit needs its own strap to one common earthing point.'
			},
			safe: {
				facts: 'Each unit has its own short, wide strap to a copper bar behind the desk. The bar goes to the earthing point, which is bonded to the house’s protective earth.',
				why: 'Safe. Every unit has its own path to one common point, and that point is bonded to the house earth.'
			}
		},
		{
			title: 'Master switch',
			block: 'mains',
			blockTitle: 'Mains: master switch, RCD and earth',
			safe: {
				facts: 'A double-pole master switch by the door, clearly labelled. Everyone in the house knows what it is for.',
				why: 'Safe. It breaks both live and neutral, and anyone can find it in an emergency.'
			},
			hazard: {
				facts: 'A single-pole switch, hidden behind the desk. Only the owner knows it is there.',
				why: 'Hazard. The master switch should be double-pole (live and neutral) and known to everyone, so that anyone can cut the power in an emergency.'
			}
		},
		{
			title: 'RCD',
			block: 'mains',
			blockTitle: 'Mains: master switch, RCD and earth',
			safe: {
				facts: 'The station circuit has a 30 mA RCD. Its TEST button was last pressed in June and in December.',
				why: 'Safe. A 30 mA RCD, tested at least twice a year.'
			},
			hazard: {
				facts: 'There is no RCD: the station circuit has only an ordinary circuit breaker in the fuse box.',
				why: 'Hazard. A breaker or fuse won’t trip on the 50 mA that can stop a heart. Fit a 30 mA RCD.'
			}
		},
		{
			title: 'Linear amplifier',
			block: 'high-voltage',
			blockTitle: 'High voltage and live work',
			hazard: {
				facts: 'The valve amplifier runs with its cover off, so that visitors can watch the valves glow while it transmits.',
				why: 'Hazard. Thousands of volts and strong RF fields inside. Covers on and shields in place whenever it is in use.'
			},
			safe: {
				facts: 'The cover is on and screwed down. A micro-switch interlock cuts the high voltage if the cover is lifted.',
				why: 'Safe. Cover on, and an interlock as a second line of defence.'
			}
		},
		{
			title: 'Power supply repair',
			block: 'high-voltage',
			blockTitle: 'High voltage and live work',
			hazard: {
				facts: 'He switched the high-voltage supply off a minute ago. “The bleeder will have drained it,” he says, and an unchecked meter reads 0 V.',
				why: 'Hazard. Bleeders fail and meters fail. Unplug, use the shorting stick, and check the meter on a known live source before trusting a 0 V reading.'
			},
			safe: {
				facts: 'The supply is unplugged. He shorted the capacitors with a shorting stick, checked his meter on a known live source, and it reads 0 V.',
				why: 'Safe. Unplugged, discharged, and measured with a meter that was proven to work.'
			}
		},
		{
			title: 'Antenna ends',
			block: 'rf-burns',
			blockTitle: 'RF burns and hot antennas',
			hazard: {
				facts: 'One end of the inverted-V is tied to the garden fence, 1.5 m above the lawn, next to the children’s trampoline.',
				why: 'Hazard. The ends carry the highest RF voltage. Every part of an antenna must be at least 2.4 m above where people can stand.'
			},
			safe: {
				facts: 'Both ends of the inverted-V are tied off 3 m above the garden, well out of reach.',
				why: 'Safe. More than 2.4 m above where anyone can stand.'
			}
		},
		{
			title: 'Mast and guys',
			block: 'masts',
			blockTitle: 'Masts, guys and lightning',
			safe: {
				facts: 'A 10 m mast. Its guy ropes are anchored 7 m from its base. The nearest overhead power line is 22 m away.',
				why: 'Safe. 7 m is 70 % of the height (60–80 % is right), and 22 m is more than twice the height from the power line.'
			},
			hazard: {
				facts: 'A 10 m mast. Its guy ropes are anchored 2 m from its base. The nearest overhead power line is 12 m away.',
				why: 'Hazard. Guys should be anchored 6–8 m out (60–80 % of 10 m), and the mast should be at least 20 m (twice its height) from the power line.'
			}
		},
		{
			title: 'Feeders and storms',
			block: 'masts',
			blockTitle: 'Masts, guys and lightning',
			safe: {
				facts: 'Static dischargers sit on the feeders outside, where they enter the house. When thunder is forecast, he disconnects the feeders and earths them outside.',
				why: 'Safe. Protection outdoors, and feeders disconnected and earthed before a storm.'
			},
			hazard: {
				facts: 'The feeders come straight in through the window, and stay connected to the radio during thunderstorms.',
				why: 'Hazard. Fit static dischargers outdoors, and disconnect and earth the feeders (outside if possible) when storms are forecast.'
			}
		},
		{
			title: 'Handheld radio',
			block: 'exposure-control',
			blockTitle: 'Distance, power and the beam',
			safe: {
				facts: 'A 5 W handheld, used with a speaker-microphone so that the antenna stays away from his face.',
				why: 'Safe. 5 W or less, and the antenna kept away from the head.'
			},
			hazard: {
				facts: 'An 8 W handheld, held right against the side of his head for long chats.',
				why: 'Hazard. Above 5 W, keep handheld antennas away from the head and body: use lower power or a speaker-microphone.'
			}
		}
	];

	// first inspection fixed (server and browser must agree): six hazards, four safe
	let hazards = $state<boolean[]>([true, true, false, false, true, true, true, false, false, true]);
	let verdicts = $state<(boolean | null)[]>(Array(10).fill(null));
	let open = $state<number | null>(null);

	const judged = $derived(verdicts.filter((v) => v !== null).length);
	const correct = $derived(verdicts.filter((v, i) => v !== null && v === hazards[i]).length);
	const finished = $derived(judged === ITEMS.length);

	function judge(i: number, saysHazard: boolean) {
		if (verdicts[i] !== null) return;
		verdicts[i] = saysHazard;
		const nowJudged = verdicts.filter((v) => v !== null).length;
		const nowCorrect = verdicts.filter((v, k) => v !== null && v === hazards[k]).length;
		if (nowJudged === ITEMS.length && nowCorrect >= PASS) w.complete();
	}
	function nextUnjudged() {
		const n = verdicts.findIndex((v) => v === null);
		open = n === -1 ? null : n;
	}
	function again() {
		verdicts = Array(10).fill(null);
		open = null;
	}
	function fresh() {
		const r = makeRng(randomSeed());
		hazards = ITEMS.map(() => r.chance(0.55));
		again();
	}
	const item = $derived(open === null ? null : ITEMS[open]);
	const variant = $derived(open === null || !item ? null : hazards[open] ? item.hazard : item.safe);
</script>

<div class="si">
	<p class="small intro">
		Your friend has just set up a new station and asks you to look it over. Open each item, read what you find, and rule <b>Safe</b> or
		<b>Hazard</b>.
	</p>

	<ol class="tiles">
		{#each ITEMS as it, i (it.title)}
			{const v = $derived(verdicts[i])}
			<li>
				<button
					class={['tile', open === i && 'open', v !== null && (v === hazards[i] ? 'right' : 'wrong')]}
					onclick={() => (open = open === i ? null : i)}
					aria-expanded={open === i}
				>
					<span class="num" aria-hidden="true">{v === null ? i + 1 : v === hazards[i] ? '✓' : '✗'}</span>
					<span class="tt"><AbbrText text={it.title} interactive={false} /></span>
					<span class="sr-only">{v === null ? 'not inspected' : v === hazards[i] ? 'judged correctly' : 'judged wrongly'}</span>
				</button>
			</li>
		{/each}
	</ol>

	{#if item && variant && open !== null}
		{const i = $derived(open)}
		<div class="card flat inspect" aria-live="polite">
			<p class="eyebrow">Item {i + 1}: <AbbrText text={item.title} /></p>
			<p><AbbrText text={variant.facts} /></p>
			{#if verdicts[i] === null}
				<div class="row" style="--gap: 0.5rem">
					<button class="btn small ok" onclick={() => judge(i, false)}>Safe</button>
					<button class="btn small primary" onclick={() => judge(i, true)}>Hazard</button>
				</div>
			{:else}
				<p class={['small', 'fb', verdicts[i] === hazards[i] ? 'good' : 'bad']}>
					<b>{verdicts[i] === hazards[i] ? 'Correct.' : 'Not quite.'}</b>
					<AbbrText text={variant.why} />
					<a href="#{item.block}">Review: <AbbrText text={item.blockTitle} interactive={false} /></a>
				</p>
				{#if !finished}<button class="btn small" onclick={nextUnjudged}>Next item →</button>{/if}
			{/if}
		</div>
	{/if}

	<p class="small progress" aria-live="polite">
		Inspected <b>{judged}</b> of {ITEMS.length} · correct <b>{correct}</b>
		{#if finished}
			{#if correct >= PASS}
				<span class="good-t">· Inspection passed! {correct === ITEMS.length ? 'A perfect score.' : `${correct} of 10 is enough to pass.`}</span>
			{:else}
				<span class="bad-t">· You need {PASS} of 10. Read the feedback, then try again.</span>
			{/if}
		{/if}
	</p>
	{#if finished}
		<div class="row" style="--gap: 0.5rem">
			{#if correct < PASS}<button class="btn small primary" onclick={again}>Inspect again</button>{/if}
			<button class="btn small" onclick={fresh}>New inspection (different station)</button>
		</div>
	{/if}
</div>

<style>
	.intro {
		margin: 0 0 0.6rem;
	}
	.tiles {
		list-style: none;
		padding: 0;
		margin: 0 0 0.6rem;
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 0.4rem;
	}
	.tiles li {
		margin: 0;
	}
	.tile {
		width: 100%;
		height: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
		padding: 0.55rem 0.4rem;
		border: 1px solid var(--line-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
		color: var(--ink);
		font: 600 0.82rem var(--font-sans);
		cursor: pointer;
		text-align: center;
	}
	.tile:hover {
		border-color: var(--accent);
	}
	.tile.open {
		border-color: var(--accent);
		box-shadow: 0 0 0 2px var(--accent-soft);
	}
	.tile.right {
		background: var(--ok-soft);
	}
	.tile.wrong {
		background: var(--bad-soft);
	}
	.num {
		width: 1.7rem;
		height: 1.7rem;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: var(--surface-2);
		font-weight: 800;
	}
	.tile.right .num {
		color: var(--ok);
	}
	.tile.wrong .num {
		color: var(--bad);
	}
	.inspect {
		padding: 0.7rem 0.9rem;
		margin-bottom: 0.5rem;
		border-color: var(--accent);
	}
	.inspect p {
		margin: 0 0 0.5rem;
	}
	.fb {
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
	}
	.fb.good {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.progress {
		margin: 0.3rem 0;
	}
	.good-t {
		color: var(--ok);
		font-weight: 700;
	}
	.bad-t {
		color: var(--bad);
		font-weight: 700;
	}
	@media (max-width: 640px) {
		.tiles {
			grid-template-columns: repeat(2, 1fr);
		}
	}
</style>
