<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { IE_BANDS, bandAtIE, mhz, edges, type IeBand, type Status } from '#lib/content/data/bandplans';

	const w = useWidget();
	const uid = $props.id();
	const ROUND = 12;
	const PASS = 10;

	const FIRST_IN = [1.95, 5.36, 7.15, 10.12, 18.1, 50.2, 69.95, 431];
	const FIRST_OUT = [7.25, 14.38, 29.8, 146.5];
	const POOL_IN = [1.83, 1.95, 3.65, 5.36, 7.15, 10.12, 14.25, 18.1, 21.3, 24.95, 28.5, 50.2, 69.95, 70.2, 145, 431, 435];
	// not 5.400 (a ComReg 60 m spot frequency) nor just below 69.900 (ComReg also allocates 54.000–69.900 MHz)
	const POOL_OUT = [1.8, 3.85, 5.37, 7.25, 10.2, 14.4, 18.2, 21.5, 25, 29.8, 52.5, 70.55, 146.5, 441];
	const GROUPS: { itu: string; bands: string[] }[] = [
		{ itu: 'MF', bands: ['160 m'] },
		{ itu: 'HF', bands: ['80 m', '60 m', '40 m', '30 m', '20 m', '17 m', '15 m', '12 m', '10 m'] },
		{ itu: 'VHF', bands: ['6 m', '4 m', '2 m'] },
		{ itu: 'UHF', bands: ['70 cm'] }
	];

	let rng: Rng | undefined;
	let cards = $state<number[]>(makeRng(25).shuffle([...FIRST_IN, ...FIRST_OUT]));
	let idx = $state(0);
	let phase = $state<'band' | 'status' | 'shown'>('band');
	let results = $state<boolean[]>([]);
	let message = $state('');
	let picked = $state<string | null>(null);
	let best = $state(0);

	const f = $derived(cards[idx]);
	const truth = $derived(bandAtIE(f));
	const score = $derived(results.filter(Boolean).length);
	const over = $derived(results.length >= ROUND);

	function nearest(x: number): IeBand {
		let bestB = IE_BANDS[0];
		let d = Infinity;
		for (const b of IE_BANDS) {
			const dd = x < b.lo ? b.lo - x : x > b.hi ? x - b.hi : 0;
			if (dd < d) [d, bestB] = [dd, b];
		}
		return bestB;
	}

	/** ignore a click within 350 ms of the last answer: a double-click on a band would land on Primary/Secondary */
	let lastAct = 0;
	function settled() {
		const t = performance.now();
		if (t - lastAct < 350) return false;
		lastAct = t;
		return true;
	}

	function finish(ok: boolean, text: string) {
		results = [...results, ok];
		message = text;
		phase = 'shown';
		if (results.length >= ROUND) {
			best = Math.max(best, results.filter(Boolean).length);
			if (results.filter(Boolean).length >= PASS) w.complete();
		}
	}

	function pickBand(name: string | null) {
		if (phase !== 'band' || !settled()) return;
		picked = name;
		const t = truth;
		if (!t) {
			const n = nearest(f);
			const side = f < n.lo ? `below the ${n.name} band, which starts at ${mhz(n.lo)} MHz` : `above the ${n.name} band, which ends at ${mhz(n.hi)} MHz`;
			if (name === null) finish(true, `Right: ${mhz(f)} MHz is just ${side}. Transmitting there would be illegal.`);
			else finish(false, `Careful: ${mhz(f)} MHz is just ${side}. It is outside every amateur band.`);
			return;
		}
		if (name === t.name) {
			message = `Yes: ${mhz(f)} MHz is in the ${t.name} band (${edges(t)} MHz). Now: is that band primary or secondary for amateurs?`;
			phase = 'status';
		} else if (name === null) {
			finish(false, `It is inside a band: ${mhz(f)} MHz is in ${t.name} (${edges(t)} MHz), which is ${t.status}.`);
		} else {
			finish(false, `${mhz(f)} MHz is in the ${t.name} band (${edges(t)} MHz), not ${name}. ${t.name} is ${t.status}.`);
		}
	}
	function pickStatus(s: Status) {
		if (phase !== 'status' || !truth || !settled()) return;
		const ok = s === truth.status;
		const why =
			truth.status === 'secondary'
				? 'The four secondary bands are 60, 30, 6 and 4 m (5, 10, 50 and 70 MHz).'
				: 'Every band in the table is primary except 60, 30, 6 and 4 m.';
		finish(ok, `${ok ? 'Right' : 'Not quite'}: ${truth.name} is ${truth.status}. ${why}`);
	}
	function next() {
		if (over || !settled()) return;
		idx++;
		phase = 'band';
		message = '';
		picked = null;
	}
	function newRound() {
		const r = (rng ??= makeRng(randomSeed()));
		cards = r.shuffle([...r.sample(POOL_IN, 8), ...r.sample(POOL_OUT, 4)]);
		idx = 0;
		results = [];
		phase = 'band';
		message = '';
		picked = null;
	}

	// ── the little ruler shown after each answer (a narrower viewBox on a phone keeps the labels readable) ──
	let wrapW = $state(640);
	const VW = $derived(wrapW < 560 ? 400 : 640);
	const ruler = $derived.by(() => {
		const b = truth ?? nearest(f);
		const span = b.hi - b.lo;
		const lo = Math.min(b.lo, f) - span * 0.14;
		const hi = Math.max(b.hi, f) + span * 0.14;
		const X = (v: number) => 20 + ((v - lo) / (hi - lo)) * (VW - 40);
		return { b, X, a: X(b.lo), z: X(b.hi), fx: X(f) };
	});
</script>

<div class="io" bind:clientWidth={wrapW}>
	<div class="top">
		<div class="freq" aria-live="polite">
			<span class="eyebrow">Card {Math.min(idx + 1, ROUND)} of {ROUND}</span>
			<span class="mono big">{mhz(f)} MHz</span>
		</div>
		<p class="small q">
			{#if phase === 'status'}Is the <b>{truth?.name}</b> band primary or secondary for amateurs in Ireland?{:else}Which Irish amateur band is this in? Or is it out of bounds?{/if}
		</p>
	</div>

	{#if phase === 'status'}
		<div class="row" style="--gap: 0.5rem">
			<button class="btn primary" onclick={() => pickStatus('primary')}>Primary</button>
			<button class="btn primary" onclick={() => pickStatus('secondary')}>Secondary</button>
		</div>
	{:else}
		<div class="groups">
			{#each GROUPS as g (g.itu)}
				<div class="group">
					<span class="itu"><AbbrText text={g.itu} /></span>
					<div class="row" style="--gap: 0.3rem">
						{#each g.bands as b (b)}
							<button
								class={['bb', phase === 'shown' && truth?.name === b && 'right', phase === 'shown' && picked === b && truth?.name !== b && 'wrong']}
								disabled={phase !== 'band'}
								onclick={() => pickBand(b)}>{b}</button
							>
						{/each}
					</div>
				</div>
			{/each}
			<button
				class={['bb', 'none', phase === 'shown' && !truth && 'right', phase === 'shown' && picked === null && !!truth && 'wrong']}
				disabled={phase !== 'band'}
				onclick={() => pickBand(null)}>Not an amateur band</button
			>
		</div>
	{/if}

	{#if message}<p class={['small', 'msg', phase === 'status' || results.at(-1) ? 'good' : 'bad']} aria-live="polite">{message}</p>{/if}

	{#if phase === 'shown'}
		<svg
			viewBox="0 0 {VW} 96"
			role="img"
			aria-label="{ruler.b.name} band from {mhz(ruler.b.lo)} to {mhz(ruler.b.hi)} megahertz, {ruler.b.status}. The card's frequency, {mhz(f)} megahertz, is {truth ? 'inside' : 'outside'} it."
		>
			<defs>
				<pattern id="{uid}-x" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
					<line x1="0" y1="0" x2="0" y2="7" stroke="var(--bad)" stroke-width="1.2" stroke-opacity="0.4" />
				</pattern>
			</defs>
			<rect x="20" y="32" width={VW - 40} height="26" fill="url(#{uid}-x)" />
			<rect x={ruler.a} y="32" width={ruler.z - ruler.a} height="26" class="inband" />
			<text x={(ruler.a + ruler.z) / 2} y="50" text-anchor="middle" class="bn">{ruler.b.name} · {ruler.b.status}</text>
			<line x1={ruler.a} y1="28" x2={ruler.a} y2="64" class="edge" />
			<line x1={ruler.z} y1="28" x2={ruler.z} y2="64" class="edge" />
			<text x={ruler.a} y="78" text-anchor="middle" class="et">{mhz(ruler.b.lo)}</text>
			<text x={ruler.z} y="78" text-anchor="middle" class="et">{mhz(ruler.b.hi)}</text>
			<text x={VW - 20} y="93" text-anchor="end" class="unit">MHz</text>
			<line x1={ruler.fx} y1="20" x2={ruler.fx} y2="62" class={['mark', truth ? 'in' : 'out']} />
			<path d="M{ruler.fx - 6} 14 L{ruler.fx + 6} 14 L{ruler.fx} 22 Z" class={['markhead', truth ? 'in' : 'out']} />
			<text x={ruler.fx} y="10" text-anchor={ruler.fx > VW - 80 ? 'end' : ruler.fx < 80 ? 'start' : 'middle'} class="ft">{mhz(f)}</text>
		</svg>
		<div class="row" style="--gap: 0.6rem">
			{#if !over}
				<button class="btn small primary" onclick={next}>Next card →</button>
			{:else}
				<span class={['small', score >= PASS ? 'goodt' : 'badt']}
					>{score >= PASS ? `Round complete: ${score}/${ROUND}. Well patrolled!` : `Round over: ${score}/${ROUND}. You need ${PASS}: try a new round.`}</span
				>
				<button class="btn small" onclick={newRound}>New round</button>
			{/if}
		</div>
	{/if}

	<div class="dots" aria-label="Score so far: {score} of {results.length}">
		{#each Array.from({ length: ROUND }, (_, i) => i) as i (i)}
			<span class={['d', results[i] === true && 'y', results[i] === false && 'n']} aria-hidden="true">{results[i] === true ? '✓' : results[i] === false ? '✗' : ''}</span>
		{/each}
		<span class="small">Score {score}/{results.length}{best ? ` · best round ${best}/${ROUND}` : ''} · goal {PASS}/{ROUND}</span>
	</div>
</div>

<style>
	.top {
		display: flex;
		gap: 1rem;
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 0.6rem;
	}
	.freq {
		display: flex;
		flex-direction: column;
		background: var(--night);
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.4rem 1rem 0.5rem;
		min-width: 11rem;
	}
	.freq .eyebrow {
		color: #9aa3b5;
	}
	.big {
		font-size: 1.6rem;
		font-weight: 700;
		color: var(--glow);
		white-space: nowrap;
	}
	.q {
		flex: 1;
		min-width: 12rem;
		margin: 0;
	}
	.groups {
		display: grid;
		gap: 0.4rem;
	}
	.group {
		display: grid;
		grid-template-columns: 2.6rem 1fr;
		gap: 0.5rem;
		align-items: center;
	}
	.itu {
		font: 800 0.72rem var(--font-sans);
		letter-spacing: 0.08em;
		color: var(--muted);
	}
	.bb {
		font: 600 0.88rem var(--font-mono);
		padding: 0.3rem 0.6rem;
		border-radius: 8px;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
		min-width: 3.4rem;
	}
	.bb:hover:not(:disabled) {
		border-color: var(--series);
	}
	.bb:disabled {
		cursor: default;
		opacity: 0.75;
	}
	.bb.none {
		font-family: var(--font-sans);
		justify-self: start;
		border-style: dashed;
	}
	.bb.right {
		background: var(--ok-soft);
		border-color: var(--ok);
		opacity: 1;
	}
	.bb.wrong {
		background: var(--bad-soft);
		border-color: var(--bad);
		opacity: 1;
	}
	.msg {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0.4rem;
	}
	.msg.good {
		background: var(--ok-soft);
	}
	.msg.bad {
		background: var(--bad-soft);
	}
	svg {
		width: 100%;
		display: block;
		margin: 0.3rem 0 0.5rem;
	}
	.inband {
		fill: var(--ok-soft);
		stroke: var(--ok);
	}
	.bn {
		font: 700 12px var(--font-sans);
		fill: var(--ink);
	}
	.edge {
		stroke: var(--ok);
		stroke-width: 2;
	}
	.et {
		font: 700 11px var(--font-mono);
		fill: var(--ink-2);
	}
	.unit {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.mark {
		stroke-width: 2.5;
	}
	.mark.in,
	.markhead.in {
		stroke: var(--series);
		fill: var(--series);
	}
	.mark.out,
	.markhead.out {
		stroke: var(--bad);
		fill: var(--bad);
	}
	.ft {
		font: 700 11px var(--font-mono);
		fill: var(--ink);
	}
	.goodt {
		color: var(--ok);
		font-weight: 600;
	}
	.badt {
		color: var(--bad);
		font-weight: 600;
	}
	.dots {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
		margin-top: 0.7rem;
	}
	.d {
		width: 1.15rem;
		height: 1.15rem;
		border-radius: 50%;
		border: 1.5px solid var(--line-strong);
		font-size: 0.7rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-weight: 800;
	}
	.d.y {
		background: var(--ok-soft);
		border-color: var(--ok);
		color: var(--ok);
	}
	.d.n {
		background: var(--bad-soft);
		border-color: var(--bad);
		color: var(--bad);
	}
	.dots .small {
		margin-left: 0.5rem;
	}
</style>
