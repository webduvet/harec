<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { EURO_PREFIXES, NA_PREFIXES, countryOf, inSentence, lookAlikes, spoken, visitorCall, type Prefix } from '#lib/content/data/regulations';

	const w = useWidget();

	// ── part A: build the call sign ─────────────────────────────────────
	interface Build {
		who: string;
		place: string;
		tiles: string[];
		answer: string;
		/** advice for tempting wrong builds */
		hints: Record<string, string>;
	}
	const ME = 'EI6XYZ';
	const BUILDS: Build[] = [
		{ who: ME, place: 'A holiday in Denmark', tiles: ['OH', ME, 'OZ', '/', 'DK', 'ON'], answer: visitorCall('OZ', ME), hints: { [`DK/${ME}`]: 'DK looks like Denmark, but it is a German prefix. Denmark is OZ.', [`OH/${ME}`]: 'OH is Finland.', [`ON/${ME}`]: 'ON is Belgium.' } },
		{ who: ME, place: 'A day trip to Northern Ireland', tiles: ['GI', '/', 'M', ME, 'MI', '2I'], answer: `MI/${ME}`, hints: { [`GI/${ME}`]: 'GI is for UK licence holders. CEPT visitors use the M form.', [`2I/${ME}`]: '2I is for UK licence holders. CEPT visitors use the M form.', [`M/${ME}`]: 'M/ alone is England. Northern Ireland is MI.' } },
		{ who: ME, place: 'Hiking in Scotland', tiles: [ME, 'GM', '2M', '/', 'MW', 'MM'], answer: `MM/${ME}`, hints: { [`GM/${ME}`]: 'GM is for UK licence holders. Visitors use MM.', [`2M/${ME}`]: '2M is for UK licence holders. Visitors use MM.', [`MW/${ME}`]: 'MW is Wales.' } },
		{ who: ME, place: 'Camping on Corsica, an island of France', tiles: ['F', ME, 'CT9', '/', 'TK'], answer: `TK/${ME}`, hints: { [`F/${ME}`]: 'F/ is mainland France. Corsica has its own prefix: TK.', [`CT9/${ME}`]: 'CT9 is Madeira, a Portuguese island.' } },
		{ who: ME, place: 'Visiting California, USA (call area W6)', tiles: ['VE7', '/', ME, 'W', 'W6'], answer: visitorCall('W6', ME), hints: { [`${ME}/W6`]: 'In the USA the regional prefix goes in front. Only Canada puts it after.', [`W/${ME}`]: 'The USA wants the regional prefix too: W6 for California.' } },
		{ who: ME, place: 'Visiting British Columbia, Canada (call area VE7)', tiles: ['W6', ME, 'VE7', '/', 'VE'], answer: `${ME}/VE7`, hints: { [`VE7/${ME}`]: 'Canada is the odd one out: the regional indicator goes after your call.', [`${ME}/VE`]: 'Canada wants the regional indicator: VE7 for British Columbia.' } },
		{ who: ME, place: 'You, on one of Ireland’s offshore islands', tiles: ['EI', '/', '6XYZ', ME, 'EJ'], answer: 'EJ6XYZ', hints: { [`EJ/${ME}`]: 'EJ/ with a slash is for visitors from other countries. An Irish licensee just swaps EI for EJ.', [`EI/${ME}`]: 'No slash prefix for Irish licensees: just swap EI for EJ.', [ME]: 'That is your mainland call. On an offshore island, swap EI for EJ.' } },
		{ who: 'PA3XYZ', place: 'Your Dutch friend PA3XYZ, on Cape Clear (an Irish offshore island)', tiles: ['EI', 'PA3XYZ', '/', 'EJ'], answer: visitorCall('EJ', 'PA3XYZ'), hints: { 'EI/PA3XYZ': 'EI/ is for the Irish mainland. Visitors on the offshore islands use EJ/.', 'PA3XYZ/EJ': 'The prefix goes in front.', PA3XYZ: 'A visitor always adds the host prefix: here the island one.' } }
	];
	let b = $state(0);
	let built = $state<boolean[]>(BUILDS.map(() => false));
	let slots = $state<number[]>([]);
	let fbA = $state<{ ok: boolean; text: string } | null>(null);

	const build = $derived(BUILDS[b]);
	const joined = $derived(slots.map((i) => build.tiles[i]).join(''));

	function place(i: number) {
		if (built[b] || slots.includes(i)) return;
		slots = [...slots, i];
		fbA = null;
	}
	function unplace(k: number) {
		if (built[b]) return;
		slots = slots.filter((_, j) => j !== k);
		fbA = null;
	}
	function checkA() {
		if (joined === build.answer) {
			built[b] = true;
			fbA = { ok: true, text: `✓ ${build.answer}. Said: “${spoken(build.answer)}”.` };
		} else fbA = { ok: false, text: build.hints[joined] ?? 'Not quite. Think: whose prefix, and does it go before or after?' };
	}
	function goA(i: number) {
		b = i;
		slots = built[i] ? tilesFor(BUILDS[i]) : [];
		fbA = built[i] ? { ok: true, text: `✓ ${BUILDS[i].answer}` } : null;
	}
	/** tile indexes that spell the answer (to show a finished build) */
	function tilesFor(x: Build): number[] {
		const out: number[] = [];
		let rest = x.answer;
		while (rest) {
			// the longest unused piece that fits (EJ6XYZ before EJ)
			let i = -1;
			x.tiles.forEach((t, j) => {
				if (!out.includes(j) && rest.startsWith(t) && (i < 0 || t.length > x.tiles[i].length)) i = j;
			});
			if (i < 0) break;
			out.push(i);
			rest = rest.slice(x.tiles[i].length);
		}
		return out;
	}

	// ── part B: prefix sprint ───────────────────────────────────────────
	const ROUND = 15;
	const GOAL = 12;
	const POOL = EURO_PREFIXES.filter((p) => p.prefix !== 'EI');
	const USA = NA_PREFIXES.filter((p) => p.country === 'USA');
	const CANADA = NA_PREFIXES.find((p) => p.country === 'Canada')!;
	interface Q {
		ask: string;
		chips: string[];
		answer: number;
	}
	/** 13 European questions plus the USA and Canada, each with look-alike wrong answers (Ireland, home, left out). */
	function deal(r: Rng): Q[] {
		const items: Prefix[] = r.shuffle([...r.sample(POOL, ROUND - 2), r.pick(USA), CANADA]);
		return items.map((p, n) => {
			const wrong = r.sample(
				lookAlikes(p.prefix).filter((x) => x !== 'EI'),
				3
			);
			const byPrefix = n % 2 === 0;
			const chips = r.shuffle([p.prefix, ...wrong]);
			return {
				ask: byPrefix ? `Which prefix does ${inSentence(p)} use?` : `Which country uses ${p.prefix}?`,
				chips: byPrefix ? chips : chips.map((x) => countryOf(x)!),
				answer: chips.indexOf(p.prefix)
			};
		});
	}
	let qs = $state(deal(makeRng(61)));
	let qi = $state(0);
	let chosen = $state<number | null>(null);
	let score = $state(0);
	let best = $state(0);
	const q = $derived(qs[qi]);
	const sprintOver = $derived(qi === ROUND - 1 && chosen !== null);

	function pickB(i: number) {
		if (chosen !== null) return;
		chosen = i;
		if (i === q.answer) score++;
		if (qi === ROUND - 1) best = Math.max(best, score);
	}
	function nextB() {
		qi++;
		chosen = null;
	}
	function newRound() {
		qs = deal(makeRng(randomSeed()));
		qi = 0;
		chosen = null;
		score = 0;
	}

	$effect(() => {
		if (built.every(Boolean) && best >= GOAL) w.complete();
	});
</script>

<div class="cs">
	<section>
		<h4><span aria-hidden="true">{built.every(Boolean) ? '✓' : '○'}</span> Part A: build it ({built.filter(Boolean).length} / {BUILDS.length})</h4>
		<div class="tabs" role="group" aria-label="Destinations">
			{#each BUILDS as _, i (i)}
				<button class={['tab', i === b && 'cur', built[i] && 'ok']} aria-pressed={i === b} aria-label="Destination {i + 1}{built[i] ? ', done' : ''}" onclick={() => goA(i)}
					>{built[i] ? '✓' : i + 1}</button
				>
			{/each}
		</div>
		<div class="dest">
			<span class="badge mono">{build.who === ME ? 'Your call' : 'Friend’s call'}: {build.who}</span>
			<p class="place">{build.place}</p>
		</div>
		<div class="bar" aria-label="Your call sign so far: {joined || 'empty'}">
			{#each slots as ti, k (ti)}
				<button class="tile placed mono" onclick={() => unplace(k)} aria-label="Remove {build.tiles[ti]}">{build.tiles[ti]}</button>
			{:else}
				<span class="small muted">Tap the pieces below, in order.</span>
			{/each}
		</div>
		<div class="tray" role="group" aria-label="Pieces">
			{#each build.tiles as t, i (i)}
				<button class={['tile', 'mono', slots.includes(i) && 'used']} disabled={slots.includes(i) || built[b]} onclick={() => place(i)}>{t}</button>
			{/each}
		</div>
		<p class="small said">Spoken: <span class="mono">{joined ? spoken(joined) : '…'}</span></p>
		<div class="row" style="--gap: 0.5rem; align-items: center">
			{#if !built[b]}
				<button class="btn small primary" onclick={checkA} disabled={!slots.length}>Check</button>
				<button class="btn small ghost" onclick={() => ((slots = []), (fbA = null))} disabled={!slots.length}>Clear</button>
			{:else if b < BUILDS.length - 1}
				<button class="btn small primary" onclick={() => goA(built.findIndex((x) => !x) >= 0 ? built.findIndex((x) => !x) : b + 1)}>Next destination →</button>
			{/if}
		</div>
		<p class={['small', 'fb', fbA && (fbA.ok ? 'good' : 'bad')]} aria-live="polite">{#if fbA?.ok}{fbA.text}{:else if fbA}<AbbrText text={fbA.text} />{/if}</p>
	</section>

	<section>
		<h4><span aria-hidden="true">{best >= GOAL ? '✓' : '○'}</span> Part B: prefix sprint (goal: {GOAL} of {ROUND})</h4>
		{#if !sprintOver}
			<p class="eyebrow">Question {qi + 1} of {ROUND} · score {score}</p>
		{/if}
		<p class="ask">{q.ask}</p>
		<div class="chips" role="group" aria-label={q.ask}>
			{#each q.chips as c, i (i)}
				<button class={['chip-b', chosen !== null && i === q.answer && 'right', chosen === i && i !== q.answer && 'wrong']} disabled={chosen !== null} onclick={() => pickB(i)}>
					{c}{#if chosen !== null && i === q.answer}<span class="mark" aria-label="correct">✓</span>{:else if chosen === i}<span class="mark" aria-label="wrong">✗</span>{/if}
				</button>
			{/each}
		</div>
		<div class="row" style="--gap: 0.6rem; align-items: center" aria-live="polite">
			{#if sprintOver}
				<span class={['small', score >= GOAL ? 'good' : 'bad']}><b>Round over: {score} / {ROUND}.</b> {score >= GOAL ? 'Sprint passed!' : `You need ${GOAL}. Have another go.`}</span>
				<button class="btn small" onclick={newRound}>New round</button>
			{:else if chosen !== null}
				<button class="btn small primary" onclick={nextB}>Next →</button>
			{/if}
		</div>
	</section>
</div>

<style>
	section + section {
		margin-top: 1rem;
		padding-top: 0.9rem;
		border-top: 1px solid var(--line);
	}
	h4 {
		margin: 0 0 0.4rem;
		font-size: 1rem;
	}
	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin-bottom: 0.5rem;
	}
	.tab {
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink-2);
		font: 700 0.8rem var(--font-mono);
		cursor: pointer;
	}
	.tab.cur {
		border-color: var(--accent);
		background: var(--accent-soft);
		color: var(--ink);
	}
	.tab.ok {
		color: var(--ok);
		border-color: var(--ok);
	}
	.dest {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.55rem 0.8rem;
		border-left: 4px solid var(--accent);
	}
	.badge {
		font-size: 0.78rem;
		font-weight: 700;
		background: var(--night);
		color: var(--night-ink);
		border-radius: 6px;
		padding: 0.1rem 0.45rem;
	}
	.place {
		margin: 0.35rem 0 0;
		font-weight: 700;
		font-size: 1.05rem;
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
		min-height: 2.9rem;
		margin: 0.6rem 0;
		padding: 0.35rem 0.5rem;
		border: 2px dashed var(--line-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
	}
	.tray {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.tile {
		min-width: 2.4rem;
		padding: 0.35rem 0.6rem;
		border-radius: 7px;
		border: 1.5px solid var(--line-strong);
		background: var(--surface-2);
		color: var(--ink);
		font-size: 1.05rem;
		font-weight: 800;
		cursor: pointer;
	}
	.tile.placed {
		background: var(--accent-soft);
		border-color: var(--accent);
	}
	.tile.used {
		opacity: 0.35;
	}
	.said {
		margin: 0.5rem 0;
	}
	.fb {
		min-height: 1.3em;
		margin: 0.4rem 0 0;
	}
	.eyebrow {
		margin: 0;
		font-size: 0.7rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.ask {
		font-weight: 800;
		font-size: 1.1rem;
		margin: 0.2rem 0 0.5rem;
	}
	.chips {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.4rem;
		margin-bottom: 0.5rem;
	}
	.chip-b {
		padding: 0.45rem 0.4rem;
		border-radius: var(--radius-sm);
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		font: 700 0.95rem var(--font-sans);
		cursor: pointer;
	}
	.mark {
		margin-left: 0.35em;
	}
	.chip-b.right {
		border-color: var(--ok);
		background: var(--ok-soft);
	}
	.chip-b.wrong {
		border-color: var(--bad);
		background: var(--bad-soft);
	}
	.good {
		color: var(--ok);
	}
	.bad {
		color: var(--bad);
	}
	@media (max-width: 640px) {
		.chips {
			grid-template-columns: 1fr 1fr;
		}
	}
</style>
