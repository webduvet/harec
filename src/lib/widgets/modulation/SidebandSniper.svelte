<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { parseNumber, plain } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();

	type Kind = 'whistle' | 'chord' | 'voice';
	interface Puzzle {
		kind: Kind;
		/** carrier, kHz */
		c: number;
		/** audio tones, kHz (for a voice: its lowest and highest frequency) */
		tones: number[];
	}
	const KINDS: Kind[] = ['whistle', 'chord', 'voice'];
	const MISSION: Record<Kind, string> = {
		whistle: 'One whistle: find both sidebands of a single tone.',
		chord: 'A two-note chord: find all four sidebands.',
		voice: 'A whole voice: find the two outer edges of the signal.'
	};
	// the first three are fixed, so the server-rendered page matches the browser
	const FIXED: Puzzle[] = [
		{ kind: 'whistle', c: 3700, tones: [2] },
		{ kind: 'chord', c: 7150, tones: [1, 3] },
		{ kind: 'voice', c: 3730, tones: [0.3, 3] }
	];
	const CARRIERS = [1850, 3650, 3700, 3760, 7100, 7150, 14200, 21300, 29000];
	const TONES = [1.5, 2, 2.5, 3, 4, 5];
	const CHORDS = [
		[1, 3],
		[1, 2.5],
		[1.5, 3],
		[1, 4],
		[2, 4],
		[1, 3.5],
		[1.5, 5]
	];

	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));

	let index = $state(0);
	let p = $state<Puzzle>(FIXED[0]);
	let marks = $state<number[]>([]);
	let result = $state<'right' | 'wrong' | 'shown' | null>(null);
	let solved = $state<Partial<Record<Kind, boolean>>>({});
	let typed = $state('');
	/** what happened to the last typed frequency */
	let note = $state('');

	const answers = $derived(
		p.kind === 'voice' ? [p.c - p.tones[1], p.c + p.tones[1]] : p.tones.flatMap((t) => [p.c - t, p.c + t]).sort((a, b) => a - b)
	);
	const fmt = (f: number) => {
		const [i, d] = String(f).split('.');
		return (i.length > 4 ? i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : i.length === 4 ? `${i[0]} ${i.slice(1)}` : i) + (d ? `.${d}` : '');
	};
	const toneText = (t: number) => (t < 1 ? `${t * 1000} Hz` : `${t} kHz`);
	const question = $derived(
		p.kind === 'whistle'
			? `A ${toneText(p.tones[0])} whistle modulates a ${fmt(p.c)} kHz AM carrier. Mark both sidebands.`
			: p.kind === 'chord'
				? `Two notes at once, ${toneText(p.tones[0])} and ${toneText(p.tones[1])}, modulate a ${fmt(p.c)} kHz AM carrier. Mark every sideband line.`
				: `Someone talks into a ${fmt(p.c)} kHz AM transmitter. Their voice runs from ${toneText(p.tones[0])} up to ${toneText(p.tones[1])}. Mark the lowest and highest frequency the whole signal reaches.`
	);

	// drawing: carrier ± 8 kHz across the plot
	const X0 = 30;
	const X1 = 590;
	const SPAN = 8;
	const X = (f: number) => X0 + ((f - (p.c - SPAN)) / (2 * SPAN)) * (X1 - X0);
	const BASE = 200;
	const ticks = $derived(Array.from({ length: 2 * SPAN + 1 }, (_, i) => p.c - SPAN + i));
	const snap = (f: number) => Math.round(f * 2) / 2;

	function toggle(f: number) {
		if (result === 'right' || result === 'shown') return;
		f = snap(f);
		if (Math.abs(f - p.c) > SPAN) return;
		const near = marks.findIndex((m) => Math.abs(m - f) < 0.3);
		marks = near >= 0 ? marks.filter((_, i) => i !== near) : [...marks, f].sort((a, b) => a - b);
		result = null;
		note = '';
	}
	// a click, not pointerdown: on a phone, a finger that lands on the plot to scroll the page must not drop a mark
	function tap(e: MouseEvent) {
		const svg = (e.currentTarget as SVGElement).closest('svg')!;
		const r = svg.getBoundingClientRect();
		const x = ((e.clientX - r.left) / r.width) * 620;
		toggle(p.c - SPAN + ((x - X0) / (X1 - X0)) * 2 * SPAN);
	}
	function addTyped(e: Event) {
		e.preventDefault();
		if (reveal) return;
		const v = parseNumber(typed, 'kHz');
		if (v === null) return; // the note under the box already says why
		const f = snap(v);
		if (Math.abs(f - p.c) > SPAN) {
			note = `${plain(v, 10)} is off this plot. Type a frequency in kHz between ${fmt(p.c - SPAN)} and ${fmt(p.c + SPAN)}.`;
			return;
		}
		// “Add mark” never removes one: tapping the plot does that
		if (marks.some((m) => Math.abs(m - f) < 0.3)) note = `There is already a mark at ${fmt(f)} kHz. Tap it on the plot to remove it.`;
		else {
			toggle(f);
			note = f === v ? `Mark added at ${fmt(f)} kHz.` : `Mark added at ${fmt(f)} kHz (marks snap to the nearest 0.5 kHz).`;
		}
		typed = '';
	}
	const hit = (m: number) => answers.some((a) => Math.abs(a - m) < 0.26);
	function check() {
		const ok = marks.length === answers.length && marks.every(hit);
		note = '';
		result = ok ? 'right' : 'wrong';
		if (ok) {
			solved[p.kind] = true;
			if (KINDS.every((k) => solved[k])) w.complete();
		}
	}
	function next() {
		index++;
		if (index < FIXED.length) p = FIXED[index];
		else {
			const r = random();
			// keep offering the kinds not yet solved on your own
			const kind = KINDS.find((k) => !solved[k]) ?? r.pick(KINDS);
			const c = r.pick(CARRIERS);
			const tones = kind === 'whistle' ? [r.pick(TONES)] : kind === 'chord' ? r.pick(CHORDS) : [0.3, r.pick([2.5, 3])];
			p = { kind, c, tones };
		}
		marks = [];
		typed = '';
		note = '';
		result = null;
	}

	const feedback = $derived.by(() => {
		if (result === 'right') return `✓ Right! ${explain}`;
		if (result === 'shown') return explain;
		if (result === 'wrong') {
			if (marks.length !== answers.length)
				return `You have ${marks.length} mark${marks.length === 1 ? '' : 's'}, but there should be ${answers.length}. ${p.kind === 'voice' ? 'Mark the two outer edges.' : 'Every tone makes one line above the carrier and one below.'}`;
			return 'Not quite: the marks ringed in red are off. Each sideband sits exactly one audio frequency away from the carrier.';
		}
		return null;
	});
	const explain = $derived.by(() => {
		if (p.kind === 'voice') {
			const t = p.tones[1];
			return `The highest note, ${t} kHz, lands furthest out: ${fmt(p.c)} − ${t} = ${fmt(p.c - t)} kHz and ${fmt(p.c)} + ${t} = ${fmt(p.c + t)} kHz. Bandwidth = 2 × ${t} = ${2 * t} kHz.`;
		}
		return p.tones.map((t) => `${fmt(p.c)} ± ${t} = ${fmt(p.c - t)} and ${fmt(p.c + t)} kHz`).join('; ') + '.';
	});
	const reveal = $derived(result === 'right' || result === 'shown');
	const aria = $derived(
		`Spectrum around ${fmt(p.c)} kilohertz with the carrier in the middle. Your marks: ${marks.length ? marks.map(fmt).join(', ') : 'none'}.` +
			(reveal ? ` Answer: ${answers.map(fmt).join(', ')} kilohertz.` : '')
	);
</script>

<div class="ss">
	<p class="q"><AbbrText text={question} /></p>
	<div class="plot">
		<svg viewBox="0 0 620 262" role="img" aria-label={aria}>
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
			<rect x={X0 - 10} y="20" width={X1 - X0 + 20} height={BASE - 8} class="hit" onclick={tap} />
			{#each ticks as f, i (f)}
				<line x1={X(f)} y1={BASE} x2={X(f)} y2={BASE + ((f - p.c) % 2 === 0 ? 8 : 4)} class="tick" />
				{#if (f - p.c) % 2 === 0}
					<text
						x={X(f) + (i === 0 ? -4 : i === ticks.length - 1 ? 4 : 0)}
						y={BASE + 24}
						class={['tl', (f - p.c) % 4 !== 0 && 'odd']}
						text-anchor={i === 0 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle'}>{fmt(f)}</text
					>
				{/if}
			{/each}
			<line x1={X0} y1={BASE} x2={X1} y2={BASE} class="axis" />

			{#if reveal && p.kind === 'voice'}
				{const t = $derived(p.tones)}
				<rect x={X(p.c - t[1])} y={BASE - 62} width={X(p.c - t[0]) - X(p.c - t[1])} height="62" class="band" />
				<rect x={X(p.c + t[0])} y={BASE - 62} width={X(p.c + t[1]) - X(p.c + t[0])} height="62" class="band" />
				<text x={(X(p.c - t[1]) + X(p.c - t[0])) / 2} y={BASE - 40} class="lbl" text-anchor="middle">LSB</text>
				<text x={(X(p.c - t[1]) + X(p.c - t[0])) / 2} y={BASE - 24} class="sub bandsub" text-anchor="middle">high ← low</text>
				<text x={(X(p.c + t[0]) + X(p.c + t[1])) / 2} y={BASE - 40} class="lbl" text-anchor="middle">USB</text>
				<text x={(X(p.c + t[0]) + X(p.c + t[1])) / 2} y={BASE - 24} class="sub bandsub" text-anchor="middle">low → high</text>
				<line x1={X(p.c - t[1])} y1="64" x2={X(p.c + t[1])} y2="64" class="bracket" />
				<line x1={X(p.c - t[1])} y1="58" x2={X(p.c - t[1])} y2="70" class="bracket" />
				<line x1={X(p.c + t[1])} y1="58" x2={X(p.c + t[1])} y2="70" class="bracket" />
				<text x={X(p.c - t[1]) - 6} y="58" class="lbl" text-anchor="end">bandwidth {2 * t[1]} kHz</text>
			{:else if reveal}
				{#each answers as a (a)}
					<line x1={X(a)} y1={BASE} x2={X(a)} y2={BASE - 70} class="true" />
				{/each}
			{/if}

			<line x1={X(p.c)} y1={BASE} x2={X(p.c)} y2="44" class="carrier" />
			<text x={X(p.c)} y="34" class="lbl" text-anchor="middle">carrier {fmt(p.c)} kHz</text>

			{#each marks as m (m)}
				{const good = $derived(result && result !== 'shown' ? hit(m) : null)}
				<line x1={X(m)} y1={BASE} x2={X(m)} y2={BASE - 112} class={['mark', good === true && 'ok', good === false && 'bad']} />
				<text x={X(m)} y={BASE - 118} class={['mk', good === true && 'ok', good === false && 'bad']} text-anchor="middle">{fmt(m)}{result ? '' : '?'}</text>
				{#if good !== null}<circle cx={X(m)} cy={BASE} r="9" class={['ring', good ? 'ok' : 'bad']} />{/if}
			{/each}
			{#if reveal && p.kind !== 'voice'}
				{#each answers as a (a)}
					<text x={X(a)} y={BASE - 76} class="sub halo" text-anchor="middle">{a < p.c ? 'LSB' : 'USB'}</text>
				{/each}
			{/if}
			<text x={X1} y="254" class="sub" text-anchor="end">frequency (kHz) →</text>
		</svg>
	</div>
	<p class="tiny muted hint">Tap the plot where you think each sideband line goes (tap a mark again to remove it). Marks snap to the nearest 0.5 kHz.</p>

	<form class="row typed" style="--gap: 0.4rem" onsubmit={addTyped}>
		<label class="small" for="ss-typed">or type a frequency</label>
		<input id="ss-typed" class="mono" bind:value={typed} oninput={() => (note = '')} inputmode="text" autocomplete="off" aria-label="Frequency in kilohertz to mark" disabled={reveal} />
		<span class="small mono">kHz</span>
		<button class="btn small" disabled={reveal || !typed.trim()}>Add mark</button>
		{#if !reveal}<NumberNote text={typed} unit="kHz" />{/if}
		<span class="tiny muted note" aria-live="polite">{reveal ? '' : note}</span>
	</form>

	<div class="row actions" style="--gap: 0.5rem">
		{#if !reveal}
			<button class="btn small primary" onclick={check} disabled={!marks.length}>Check</button>
			<button class="btn small ghost" onclick={() => (result = 'shown')}>Show me</button>
		{:else}
			<button class="btn small primary" onclick={next}>Next puzzle →</button>
		{/if}
	</div>
	{#if feedback}
		<p class={['small', 'status', result === 'right' ? 'good' : result === 'wrong' ? 'bad' : 'info']} aria-live="polite">{feedback}</p>
	{/if}

	<ul class="missions">
		{#each KINDS as k (k)}
			<li class={{ done: solved[k] }}><span aria-hidden="true">{solved[k] ? '✓' : '○'}</span> {MISSION[k]}</li>
		{/each}
	</ul>
</div>

<style>
	.q {
		margin: 0 0 0.5rem;
		font-weight: 600;
	}
	.plot {
		position: relative;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.25rem 0;
	}
	svg {
		width: 100%;
		display: block;
		touch-action: manipulation;
	}
	.hit {
		fill: transparent;
		cursor: crosshair;
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		stroke: var(--muted);
	}
	.carrier {
		stroke: var(--series);
		stroke-width: 5;
		stroke-linecap: round;
	}
	.true {
		stroke: var(--series-2);
		stroke-width: 5;
		stroke-linecap: round;
	}
	.band {
		fill: var(--series-2);
		fill-opacity: 0.35;
		stroke: var(--series-2);
		stroke-width: 2;
	}
	.bracket {
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.mark {
		stroke: var(--series-2);
		stroke-width: 2.5;
		stroke-dasharray: 6 4;
		pointer-events: none;
	}
	.mark.ok {
		stroke: var(--ok);
	}
	.mark.bad {
		stroke: var(--bad);
	}
	.ring {
		fill: none;
		stroke-width: 2.5;
	}
	.ring.ok {
		stroke: var(--ok);
	}
	.ring.bad {
		stroke: var(--bad);
	}
	.lbl {
		font: 700 15px var(--font-sans);
		fill: var(--ink);
	}
	.sub {
		font: 600 13px var(--font-sans);
		fill: var(--muted);
	}
	.mk {
		font: 700 14px var(--font-mono);
		fill: var(--series-2);
		pointer-events: none;
	}
	.mk.ok {
		fill: var(--ok);
	}
	.mk.bad {
		fill: var(--bad);
	}
	.tl {
		font: 600 13px var(--font-mono);
		fill: var(--muted);
	}
	.hint {
		margin: 0.35rem 0;
	}
	.typed {
		align-items: center;
		flex-wrap: wrap;
		margin: 0.3rem 0 0.5rem;
	}
	.typed input {
		width: 6.5rem;
	}
	.typed .note {
		flex-basis: 100%;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0;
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
		.tl {
			font-size: 19px;
		}
		.tl.odd {
			display: none;
		}
		/* the plot shrinks to under half size on a phone: keep its words readable */
		.lbl {
			font-size: 20px;
		}
		.sub {
			font-size: 17px;
		}
		.mk {
			font-size: 19px;
		}
		.bandsub {
			display: none;
		}
	}
	.halo {
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 5px;
		stroke-linejoin: round;
	}
</style>
