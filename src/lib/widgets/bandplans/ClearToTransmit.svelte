<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';

	const w = useWidget();
	type Where = 'home' | 'M' | 'MM';
	interface Case {
		id: string;
		where: Where;
		f: string;
		mode?: string;
		power: string;
		context?: string;
		go: boolean;
		why: string;
		/** lesson block to revisit */
		block: [string, string];
	}
	const WHERE: Record<Where, string> = { home: 'At home', M: 'In a car (/M)', MM: 'On a boat (/MM)' };
	const B: Record<'plan80' | 'sb' | 'edges' | 'cm' | 'pw' | 'bc' | 'em', [string, string]> = {
		plan80: ['eighty-metres', 'The 80 m plan'],
		sb: ['sidebands', 'LSB, USB and the edge'],
		edges: ['band-table', 'Band edges and status'],
		cm: ['contests-mm', 'Contests and maritime mobile'],
		pw: ['power-limits', 'Power limits'],
		bc: ['beacons', 'Beacons'],
		em: ['emergency', 'Emergency centres']
	};

	const SET1: Case[] = [
		{ id: 'b14', where: 'home', f: '14.100', mode: 'CW', power: '100 W', context: 'The frequency sounds completely quiet.', go: false, why: '14.100 MHz is inside the 20 m beacon segment, 14.099–14.101 MHz. Beacons are off-limits to everyone else, even for CW and even when they seem quiet.', block: B.bc },
		{ id: 'e80', where: 'home', f: '3.665', mode: 'LSB voice', power: '100 W', context: 'You listened for a while and asked if the frequency is in use: no reply. There is no emergency in the news.', go: true, why: '3.665 MHz is within 20 kHz of the 3.660 MHz emergency centre, but centres of activity are not reserved. You listened carefully and nothing is going on, so it is fine.', block: B.em },
		{ id: 'e40', where: 'home', f: '7.125', mode: 'LSB voice', power: '100 W', context: 'A major storm is in the news and emergency nets are running.', go: false, why: '7.125 MHz is only 10 kHz from the 7.115 MHz emergency centre. During a well-publicised emergency, keep the whole ±20 kHz zone clear.', block: B.em },
		{ id: 'c17', where: 'home', f: '18.100', mode: 'CW', power: '100 W', context: 'You want to call CQ in a contest.', go: false, why: 'No contests on 17 m: it is one of the narrow WARC bands (30, 17, 12 m), and none on 60 m either.', block: B.cm },
		{ id: 'mm20', where: 'MM', f: '14.250', mode: 'USB voice', power: '10 W', context: 'You are on a sailing boat in the bay.', go: true, why: 'Maritime mobile is allowed on 20 m, at up to 10 W, and USB is right above 10 MHz.', block: B.cm },
		{ id: 'm4', where: 'M', f: '70.450', mode: 'FM voice', power: '50 W', context: 'The radio is installed in your car.', go: false, why: 'Land mobile on 4 m is limited to 25 W PEP: the one band with its own mobile limit. 50 W is the /M limit elsewhere.', block: B.pw },
		{ id: 's30', where: 'home', f: '10.130', mode: 'SSB voice', power: '50 W', go: false, why: 'No SSB voice on 30 m at all: only CW and narrow data modes.', block: B.sb },
		{ id: 'h15', where: 'home', f: '21.200', mode: 'USB voice', power: '400 W', go: true, why: '15 m: 400 W PEP is the home limit, USB is right above 10 MHz, and 21.200 MHz is well inside 21.000–21.450.', block: B.pw }
	];
	const MORE: Case[] = [
		{ id: 'b2', where: 'home', f: '144.450', mode: 'FM voice', power: '25 W', go: false, why: '144.400–144.490 MHz is the 2 m beacon segment: keep off it.', block: B.bc },
		{ id: 'b10', where: 'home', f: '28.200', mode: 'CW', power: '50 W', go: false, why: '28.190–28.225 MHz is the 10 m beacon segment: no transmitting there.', block: B.bc },
		{ id: 'sixty', where: 'home', f: '5.360', mode: 'USB voice', power: '15 W EIRP', go: true, why: 'Inside the 60 m range (5.3515–5.3665 MHz), at the 15 W EIRP limit, on USB: 60 m is the exception to “LSB below 10 MHz”.', block: B.sb },
		{ id: 'sixtyhi', where: 'home', f: '5.360', mode: 'USB voice', power: '100 W', go: false, why: 'The 60 m range allows only 15 W EIRP. The higher 200 W limit applies only on ComReg’s six spot frequencies.', block: B.pw },
		{ id: 'mm30', where: 'MM', f: '10.120', mode: 'CW', power: '10 W', go: false, why: 'No maritime mobile on 30 m (nor on 160, 60, 6, 4 m or 70 cm).', block: B.cm },
		{ id: 'e40ok', where: 'home', f: '7.140', mode: 'LSB voice', power: '100 W', context: 'A storm is in the news. You listened first: the frequency is clear.', go: true, why: '7.140 MHz is 25 kHz from 7.115 MHz, outside the ±20 kHz emergency zone, and you listened first.', block: B.em },
		{ id: 'top160', where: 'home', f: '1.900', mode: 'LSB voice', power: '100 W', go: false, why: 'Above 1.850 MHz on 160 m the limit is only 10 W.', block: B.pw },
		{ id: 'm160', where: 'M', f: '1.900', mode: 'LSB voice', power: '10 W', go: true, why: 'Above 1.850 MHz the 10 W limit applies in a car too, and 10 W keeps you inside it.', block: B.pw },
		{ id: 'low70', where: 'home', f: '431.000', power: '100 W', go: false, why: 'From 430 to 432 MHz the limit is 50 W. 400 W is allowed only from 432 MHz up.', block: B.pw },
		{ id: 'fm2', where: 'home', f: '145.500', mode: 'FM voice', power: '50 W', go: true, why: '2 m allows 400 W at home, so 50 W is fine.', block: B.pw },
		{ id: 'mm2', where: 'MM', f: '145.500', mode: 'FM voice', power: '10 W', go: true, why: 'Maritime mobile is allowed on 2 m, at up to 10 W.', block: B.cm },
		{ id: 'mm70', where: 'MM', f: '433.500', mode: 'FM voice', power: '10 W', go: false, why: 'No maritime mobile on 70 cm.', block: B.cm },
		{ id: 'v80', where: 'home', f: '3.540', mode: 'LSB voice', power: '100 W', go: false, why: '3 500–3 570 kHz is for CW only. Voice belongs from 3 600 kHz up.', block: B.plan80 },
		{ id: 'cw80', where: 'home', f: '3.700', mode: 'CW', power: '100 W', go: true, why: 'All modes means all: CW is welcome in the all-modes part of the band too.', block: B.plan80 },
		{ id: 'd80', where: 'home', f: '3.585', mode: 'data', power: '50 W', go: true, why: '3 570–3 600 kHz is the data segment of 80 m.', block: B.plan80 },
		{ id: 'out40', where: 'home', f: '7.250', mode: 'LSB voice', power: '100 W', go: false, why: 'The 40 m band ends at 7.200 MHz in Ireland. 7.250 MHz is outside it: illegal.', block: B.edges },
		{ id: 'm20', where: 'M', f: '14.200', mode: 'USB voice', power: '50 W', go: true, why: 'Land mobile limit is 50 W, and 20 m is fine from a car.', block: B.pw },
		{ id: 'c12', where: 'home', f: '24.940', mode: 'CW', power: '100 W', context: 'You want to call CQ in a contest.', go: false, why: 'No contests on 12 m, a WARC band.', block: B.cm },
		{ id: 'six', where: 'home', f: '50.150', mode: 'USB voice', power: '200 W', go: false, why: 'The 6 m limit is 100 W.', block: B.pw },
		{ id: 'm4ok', where: 'M', f: '70.450', mode: 'FM voice', power: '25 W', go: true, why: '25 W is exactly the land-mobile limit on 4 m.', block: B.pw }
	];

	let rng: Rng | undefined;
	let queue = $state<Case[]>([...SET1]);
	let total = $state(SET1.length);
	let firstTry = $state(0);
	let missed = $state<string[]>([]);
	let answer = $state<{ ok: boolean; c: Case } | null>(null);
	let sets = $state(0);

	const card = $derived(queue[0]);
	const left = $derived(queue.length);

	/** ignore a click within 350 ms of the last one: the verdict and Next buttons share a spot, so a double-click would skip ahead */
	let lastAct = 0;
	function settled() {
		const t = performance.now();
		if (t - lastAct < 350) return false;
		lastAct = t;
		return true;
	}
	function verdict(go: boolean) {
		if (!card || answer || !settled()) return;
		const ok = go === card.go;
		answer = { ok, c: card };
		if (ok && !missed.includes(card.id)) firstTry++;
		if (!ok && !missed.includes(card.id)) missed = [...missed, card.id];
	}
	function next() {
		if (!answer || !settled()) return;
		const [head, ...rest] = queue;
		queue = answer.ok ? rest : [...rest, head];
		answer = null;
		if (!queue.length) {
			sets++;
			w.complete();
		}
	}
	function newSet() {
		const r = (rng ??= makeRng(randomSeed()));
		let pick: Case[] = [];
		for (let i = 0; i < 50; i++) {
			pick = r.sample([...SET1, ...MORE], 8);
			const go = pick.filter((c) => c.go).length;
			if (go >= 3 && go <= 5) break;
		}
		queue = pick;
		total = pick.length;
		firstTry = 0;
		missed = [];
		answer = null;
	}
</script>

<div class="ct">
	{#if card}
		<div class="card" aria-live="polite">
			<div class="facts">
				<span class={['where', card.where]}>{WHERE[card.where]}</span>
				<span class="fact"><span class="k">Frequency</span><b class="mono">{card.f} MHz</b></span>
				{#if card.mode}<span class="fact"><span class="k">Mode</span><b><AbbrText text={card.mode} /></b></span>{/if}
				<span class="fact"><span class="k">Power</span><b class="mono"><AbbrText text={card.power} /></b></span>
			</div>
			{#if card.context}<p class="ctx"><AbbrText text={card.context} /></p>{/if}
		</div>
		{#if !answer}
			<div class="row" style="--gap: 0.5rem">
				<button class="btn ok" onclick={() => verdict(true)}>Go ahead</button>
				<button class="btn no" onclick={() => verdict(false)}>Not here</button>
			</div>
		{:else}
			<div class={['fb', answer.ok ? 'good' : 'bad']} aria-live="polite">
				<p class="small">
					<b>{answer.ok ? 'Right' : 'Not quite'}: {answer.c.go ? 'go ahead' : 'not here'}.</b>
					<AbbrText text={answer.c.why} />
				</p>
				<p class="tiny">Revisit: <a href="#{answer.c.block[0]}"><AbbrText text={answer.c.block[1]} interactive={false} /></a>{answer.ok ? '' : ' · this one comes back at the end'}</p>
			</div>
			<button class="btn small primary" onclick={next}>{left === 1 && answer.ok ? 'Finish' : 'Next situation →'}</button>
		{/if}
	{:else}
		<div class="card done" aria-live="polite">
			<p><b>All {total} verdicts right.</b> {firstTry === total ? 'Every one first time!' : `${firstTry} of ${total} right first time.`}</p>
			<button class="btn small primary" onclick={newSet}>New set of situations</button>
		</div>
	{/if}
	<p class="tiny muted progress">Situations left: {left} of {total} · right first time: {firstTry}{sets ? ` · sets finished: ${sets}` : ''}</p>
</div>

<style>
	.card {
		background: var(--surface-2);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.75rem 0.9rem;
		margin-bottom: 0.6rem;
	}
	.card.done {
		background: var(--ok-soft);
		border-color: var(--ok);
	}
	.card.done p {
		margin: 0 0 0.5rem;
	}
	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.1rem;
		align-items: center;
	}
	.where {
		font: 700 0.8rem var(--font-sans);
		padding: 0.2rem 0.6rem;
		border-radius: 999px;
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
	}
	.where.M {
		border-color: var(--series-2);
	}
	.where.MM {
		border-color: var(--series);
		border-style: dashed;
	}
	.fact {
		display: flex;
		flex-direction: column;
		line-height: 1.2;
	}
	.fact .k {
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.fact b {
		font-size: 1.05rem;
	}
	.ctx {
		margin: 0.55rem 0 0;
		font-size: 0.93rem;
	}
	.btn.no {
		--b: var(--bad);
		--c: #fff;
		--bd: var(--bad);
	}
	/* white on the light dark-mode greens and reds is too faint: use dark ink instead */
	@media (prefers-color-scheme: dark) {
		.btn.ok,
		.btn.no {
			--c: var(--night);
		}
	}
	.fb {
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		margin-bottom: 0.5rem;
	}
	.fb p {
		margin: 0 0 0.2rem;
	}
	.fb.good {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.progress {
		margin-top: 0.6rem;
	}
</style>
