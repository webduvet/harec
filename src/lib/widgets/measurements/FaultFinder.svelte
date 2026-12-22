<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { FAULTS, PARTS, TEST_POINTS, isHigh, partInText, partsInPath, proves, swrLabel, testSwr, type PartIndex, type TestResult } from '#lib/circuits/measurements-station';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const GOAL = 3;

	// station 1 is fixed (server and browser must agree); later stations are random
	let rng: Rng = makeRng(7);
	let fresh: Rng | undefined;
	let fault = $state<PartIndex>(3);
	let station = $state(1);
	let point = $state(0);
	let log = $state<TestResult[]>([]);
	let accused = $state<PartIndex | null>(null);
	let verdict = $state<{ kind: 'good' | 'bad' | 'info'; text: string } | null>(null);
	let solved = $state(false);
	let solvedCount = $state(0);
	let startedRight = $state(false);
	let station1 = $state(false);

	const last = $derived(log.at(-1));
	const inPath = $derived(partsInPath(point));

	function transmit() {
		const swr = testSwr(fault, point, rng);
		if (log.length === 0 && point === 0) startedRight = true;
		log = [...log, { point, swr }];
		verdict = !Number.isFinite(swr)
			? { kind: 'bad', text: 'SWR ∞! Everything is coming back. On a real station you would stop at once: luckily this was a short, low-power test.' }
			: isHigh(swr)
				? { kind: 'bad', text: `SWR ${swrLabel(swr)}: high. Something in the path is wrong.` }
				: { kind: 'good', text: `SWR ${swrLabel(swr)}: fine. Everything up to the dummy load is healthy.` };
	}
	function accuse(p: PartIndex) {
		if (solved) return;
		accused = p;
		const name = partInText(p);
		const testNo = (t: TestResult) => `test #${log.indexOf(t) + 1}`;
		if (p === fault && proves(log, p)) {
			solved = true;
			solvedCount++;
			if (station === 1) station1 = true;
			verdict = { kind: 'good', text: `Found it in ${log.length} test${log.length === 1 ? '' : 's'}: ${FAULTS[fault].what}.` };
			if (solvedCount >= GOAL) w.complete();
			return;
		}
		// only what the log itself shows: the same answer whether or not this part is the real fault
		const other = PARTS.findIndex((_, q) => q !== p && proves(log, q as PartIndex));
		const clears = log.find((t) => partsInPath(t.point) > p && !isHigh(t.swr));
		const before = log.find((t) => partsInPath(t.point) <= p && isHigh(t.swr));
		if (other >= 0)
			verdict = { kind: 'bad', text: `Your tests point at the ${partInText(other)}, not the ${name}: the SWR was fine just before the ${partInText(other)} and high once it was added.` };
		else if (clears) verdict = { kind: 'bad', text: `Your log clears the ${name}: in ${testNo(clears)} it was connected and the SWR was fine.` };
		else if (before) verdict = { kind: 'bad', text: `In ${testNo(before)} the SWR was already high before the ${name} was even connected, so the trouble is earlier in the chain.` };
		else
			verdict = {
				kind: 'info',
				text: `Not proven yet. To blame the ${name}, show a normal SWR with the dummy load just before it, and a high SWR once it is added.`
			};
	}
	function next() {
		fresh ??= makeRng(randomSeed());
		rng = fresh;
		fault = fresh.int(0, 4) as PartIndex;
		station++;
		point = 0;
		log = [];
		accused = null;
		verdict = null;
		solved = false;
	}

	const MISSIONS = $derived([
		{ id: 'start', text: 'Start the way the pros do: first test with the dummy load right on the transceiver.', done: startedRight },
		{ id: 'one', text: 'Find the faulty part in station 1, and prove it with your tests.', done: station1 },
		{ id: 'three', text: `Find the faults in ${GOAL} stations (${solvedCount}/${GOAL}).`, done: solvedCount >= GOAL }
	]);
</script>

<div class="ff">
	<p class="small station-h"><b>Station {station}.</b> <AbbrText text="The transceiver shows a high SWR. Which part is to blame?" /></p>
	<div class="chain" role="img" aria-label="Station chain. Dummy load {TEST_POINTS[point]}. Parts beyond it are disconnected.">
		<div class="card part rig">
			<span class="pname">Transceiver</span>
			<span class={['swr', last && isHigh(last.swr) ? 'hi' : last ? 'lo' : '']}><AbbrText text="SWR" interactive={false} /> {last ? swrLabel(last.swr) : '–'}</span>
		</div>
		{#each PARTS as p, i (p)}
			{#if point === i}
				<span class="cable" aria-hidden="true"></span>
				<div class="card part dummy">
					<span class="fins" aria-hidden="true"></span>
					<span class="pname">Dummy load</span>
					<span class="tiny">50 Ω</span>
				</div>
			{/if}
			<span class={['cable', i >= inPath && 'off']} aria-hidden="true"></span>
			<div class={['card', 'part', i >= inPath && 'off', solved && i === fault && 'guilty']}>
				<span class="pname"><AbbrText text={p} interactive={false} /></span>
				{#if i >= inPath}<span class="tiny">disconnected</span>{/if}
				{#if solved && i === fault}<span class="tiny"><b>faulty</b></span>{/if}
			</div>
		{/each}
	</div>
	<p class="tiny muted simple">A simplified station: the linear amplifier and the antenna switch from the drawing above are left out.</p>

	<div class="controls">
		<div class="group">
			<span class="small"><b>Put the dummy load</b></span>
			<div class="chips" role="group" aria-label="Where the dummy load goes">
				{#each TEST_POINTS as t, j (t)}
					<button type="button" class={['chip-b', point === j && 'on']} aria-pressed={point === j} disabled={solved} onclick={() => (point = j)}><AbbrText text={t} interactive={false} /></button>
				{/each}
			</div>
		</div>
		<div class="row" style="--gap: 0.4rem">
			<button type="button" class="btn small primary" disabled={solved} onclick={transmit}>Transmit briefly (low power)</button>
		</div>
	</div>

	<div class="lower">
		<div class="logbox">
			<span class="small"><b>Test log</b></span>
			{#if log.length}
				<table class="log">
					<tbody>
						{#each log as t, i (i)}
							<tr><td class="mono">#{i + 1}</td><td><AbbrText text={t.point === 5 ? 'antenna connected, no dummy load' : `dummy load ${TEST_POINTS[t.point]}`} /></td><td class={['mono', isHigh(t.swr) ? 'hi' : 'lo']}><AbbrText text="SWR" /> {swrLabel(t.swr)}</td></tr>
						{/each}
					</tbody>
				</table>
			{:else}
				<p class="tiny muted">No tests yet.</p>
			{/if}
		</div>
		<div class="accuse">
			<span class="small"><b>The faulty part is:</b></span>
			<div class="chips" role="group" aria-label="Accuse a part">
				{#each PARTS as p, i (p)}
					<button type="button" class={['chip-b', accused === i && (solved ? 'right' : 'on')]} disabled={solved} onclick={() => accuse(i as PartIndex)}><AbbrText text={p} interactive={false} /></button>
				{/each}
			</div>
			{#if verdict}<p class={['small', 'status', verdict.kind]} aria-live="polite"><AbbrText text={verdict.text} /></p>{/if}
			{#if solved}<button type="button" class="btn small primary" onclick={next}>Next station →</button>{/if}
		</div>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: m.done }}><span aria-hidden="true">{m.done ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.station-h {
		margin: 0 0 0.5rem;
	}
	.chain {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		row-gap: 0.5rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem;
	}
	.simple {
		margin: 0.3rem 0 0;
	}
	.part {
		padding: 0.35rem 0.45rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-shadow: none;
		text-align: center;
		transition: opacity 0.2s;
	}
	.pname {
		font-weight: 700;
		font-size: 0.85rem;
	}
	.part.off {
		opacity: 0.35;
		border-style: dashed;
	}
	.part.guilty {
		border-color: var(--bad);
		background: var(--bad-soft);
		opacity: 1;
	}
	.rig {
		border-color: var(--ink-2);
	}
	.swr {
		font: 700 0.85rem var(--font-mono);
		background: var(--night);
		color: var(--night-ink);
		border-radius: 4px;
		padding: 0.05rem 0.4rem;
		margin-top: 0.15rem;
	}
	.swr.hi {
		color: #ff8a7a;
	}
	.swr.lo {
		color: #6fe0a8;
	}
	.dummy {
		border: 2px solid var(--accent);
		background: var(--accent-soft);
		position: relative;
	}
	.fins {
		display: block;
		width: 2.6rem;
		height: 0.45rem;
		background: repeating-linear-gradient(90deg, var(--accent) 0 3px, transparent 3px 6px);
		margin-bottom: 0.15rem;
	}
	.cable {
		display: inline-block;
		width: 0.75rem;
		height: 0;
		border-top: 3px solid var(--ink-2);
	}
	.cable.off {
		border-top-style: dashed;
		opacity: 0.35;
	}
	.controls {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin-top: 0.7rem;
	}
	.group {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.chip-b {
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		border-radius: 8px;
		padding: 0.25rem 0.55rem;
		cursor: pointer;
		font: inherit;
		font-size: 0.85rem;
	}
	.chip-b:disabled {
		cursor: default;
		opacity: 0.6;
	}
	.chip-b.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
		opacity: 1;
	}
	.chip-b.right {
		background: var(--ok);
		border-color: var(--ok);
		color: #fff;
		opacity: 1;
	}
	.lower {
		display: grid;
		grid-template-columns: 1.1fr 1fr;
		gap: 1rem;
		margin-top: 0.8rem;
		align-items: start;
	}
	.log {
		font-size: 0.85rem;
		margin: 0.3rem 0 0;
	}
	.log td {
		padding: 0.15rem 0.4rem;
	}
	.log td.mono {
		white-space: nowrap;
	}
	.log td.hi {
		color: var(--bad);
		font-weight: 700;
	}
	.log td.lo {
		color: var(--ok);
		font-weight: 700;
	}
	.accuse {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.status.info {
		background: var(--info-soft);
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.75rem 0 0.25rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.lower {
			grid-template-columns: 1fr;
		}
		/* on a phone the chain runs down the screen, one part per row */
		.chain {
			flex-direction: column;
			flex-wrap: nowrap;
			align-items: stretch;
			row-gap: 0;
		}
		.part {
			flex-direction: row;
			justify-content: center;
			flex-wrap: wrap;
			gap: 0.2rem 0.6rem;
		}
		.swr,
		.fins {
			margin: 0;
		}
		.cable {
			align-self: center;
			width: 0;
			height: 0.7rem;
			border-top: none;
			border-left: 3px solid var(--ink-2);
		}
		.cable.off {
			border-top-style: none;
			border-left-style: dashed;
		}
	}
</style>
