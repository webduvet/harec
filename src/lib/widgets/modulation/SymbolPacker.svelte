<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { plotPath } from '#lib/waves/wave';
	import { bitRate, bitsPerSymbol, toSymbols } from '#lib/waves/modulation-math';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();

	const BITS = '101101001110';
	type Kind = 'fsk' | 'psk';
	let kind = $state<Kind>('fsk');
	let M = $state(2);
	let baud = $state(10);

	const k = $derived(bitsPerSymbol(M));
	const symbols = $derived(toSymbols(BITS, k));
	const rate = $derived(bitRate(baud, M));
	const seconds = $derived(symbols.length / baud);
	const code = (v: number, bits: number) => v.toString(2).padStart(bits, '0');
	const phaseOf = (v: number, m: number) => (360 / m) * v;

	// On a phone the pictures are drawn narrower (bigger text, PSK dials wrapped into rows of 4). The server and the
	// first render use the wide layout; the browser switches after mounting if the screen is narrow.
	let narrow = $state(false);
	$effect(() => {
		const mq = matchMedia('(max-width: 640px)');
		const on = () => (narrow = mq.matches);
		on();
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	});

	// FSK ladder
	const LW = $derived(narrow ? 330 : 570);
	const LX0 = $derived(narrow ? 60 : 64);
	const LX1 = $derived(LW - 10);
	const cellW = $derived((LX1 - LX0) / symbols.length);
	const rowH = $derived(M === 8 ? (narrow ? 22 : 17) : M === 4 ? (narrow ? 28 : 26) : 34);
	const ladderH = $derived(M * rowH + 34);
	// PSK dials: one row on a wide screen, rows of up to 4 on a phone
	const perRow = $derived(narrow ? Math.min(4, symbols.length) : symbols.length);
	const PW = $derived(narrow ? 330 : 570);
	const dialW = $derived((PW - 30) / perRow);
	const dialR = $derived(Math.min(20, dialW / 2 - 5));
	const ROWH = 128;
	const pskH = $derived(Math.ceil(symbols.length / perRow) * ROWH);

	const arrow = (cx: number, cy: number, r: number, deg: number) => {
		const a = (deg * Math.PI) / 180;
		return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
	};

	// ── decoding puzzle (4-PSK): first message fixed, then random ──
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));
	let puzzle = $state<number[]>([1, 3, 0]); // 90°, 270°, 0° → 01 11 00
	let guess = $state<number[]>([0, 0, 0, 0, 0, 0]);
	let verdict = $state<'right' | 'wrong' | 'shown' | null>(null);
	let decoded = $state(false);
	const want = $derived(puzzle.map((v) => code(v, 2)).join(''));
	/** which of the three symbols have a wrong pair of bits, as words */
	const wrongSymbols = $derived.by(() => {
		const bad = puzzle.map((_, i) => i).filter((i) => `${guess[2 * i]}${guess[2 * i + 1]}` !== want.slice(2 * i, 2 * i + 2));
		const names = bad.map((i) => String(i + 1));
		if (names.length === 3) return 'All three symbols are off.';
		return names.length === 2 ? `Symbols ${names[0]} and ${names[1]} are off.` : `Symbol ${names[0]} is off.`;
	});
	function flip(i: number) {
		if (verdict === 'right' || verdict === 'shown') return;
		guess[i] = guess[i] ? 0 : 1;
		verdict = null;
	}
	function check() {
		verdict = guess.join('') === want ? 'right' : 'wrong';
		if (verdict === 'right') decoded = true;
	}
	function newPuzzle() {
		const r = random();
		let next: number[];
		do next = [r.int(0, 3), r.int(0, 3), r.int(0, 3)];
		while (next.join() === puzzle.join());
		puzzle = next;
		guess = [0, 0, 0, 0, 0, 0];
		verdict = null;
	}

	const MISSIONS = [
		{ id: 'four', text: 'Send all 12 bits in only 4 symbols.', test: () => M === 8 },
		{ id: 'forty', text: 'Reach 40 bit/s while sending 20 symbols a second (20 baud).', test: () => baud === 20 && rate === 40 },
		{ id: 'decode', text: 'Decode the 4-PSK message below, on your own.', test: () => decoded }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const ms of MISSIONS) if (!achieved[ms.id] && ms.test()) achieved[ms.id] = true;
		if (MISSIONS.every((ms) => achieved[ms.id])) w.complete();
	});
</script>

<div class="sp">
	<div class="controls">
		<div>
			<span class="small">Send with</span>
			<div class="row" style="--gap: 0.25rem" role="group" aria-label="Kind of keying">
				<button class={['btn', 'small', kind === 'fsk' && 'primary']} aria-pressed={kind === 'fsk'} onclick={() => (kind = 'fsk')}><span><AbbrText text="tones (FSK)" interactive={false} /></span></button>
				<button class={['btn', 'small', kind === 'psk' && 'primary']} aria-pressed={kind === 'psk'} onclick={() => (kind = 'psk')}><span><AbbrText text="phases (PSK)" interactive={false} /></span></button>
			</div>
		</div>
		<div>
			<span class="small">Different symbols</span>
			<div class="row" style="--gap: 0.25rem" role="group" aria-label="How many different symbols">
				{#each [2, 4, 8] as m (m)}
					<button class={['btn', 'small', M === m && 'primary']} aria-pressed={M === m} onclick={() => (M = m)}>{m}</button>
				{/each}
			</div>
		</div>
		<div>
			<span class="small">Symbol rate</span>
			<div class="row" style="--gap: 0.25rem" role="group" aria-label="Symbols per second">
				{#each [10, 20, 50] as b (b)}
					<button class={['btn', 'small', baud === b && 'primary']} aria-pressed={baud === b} onclick={() => (baud = b)}>{b} baud</button>
				{/each}
			</div>
		</div>
	</div>

	<div class="msg" aria-label="The message {BITS}, grouped into {symbols.length} symbols of {k} bit{k > 1 ? 's' : ''}">
		{#each symbols as s, i (i)}
			<span class={['grp', i % 2 ? 'b' : 'a']}>
				<span class="bits mono">{code(s, k)}</span>
				<span class="num">#{i + 1}</span>
			</span>
		{/each}
	</div>

	<div class="layout">
		<figure>
			{#if kind === 'fsk'}
				<svg viewBox="0 0 {LW} {ladderH}" class={{ n: narrow }} role="img" aria-label="{M} tones; the symbols use tones {symbols.join(', ')}">
					{#each Array.from({ length: M }, (_, t) => t) as t (t)}
						{const y = $derived(8 + (M - 1 - t) * rowH)}
						<rect x={LX0} {y} width={LX1 - LX0} height={rowH} class={['lane', t % 2 && 'alt']} />
						<text x={LX0 - 6} y={y + rowH / 2 + 4} class="tick" text-anchor="end">tone {t}</text>
					{/each}
					{#each symbols as s, i (i)}
						{const y = $derived(8 + (M - 1 - s) * rowH)}
						<rect x={LX0 + i * cellW + 2} y={y + 2} width={cellW - 4} height={rowH - 4} rx="3" class={['cell', i % 2 ? 'b' : 'a']} />
						<text x={LX0 + (i + 0.5) * cellW} y={y + rowH / 2 + 4} class="cnum" text-anchor="middle">{i + 1}</text>
					{/each}
					<text x={(LX0 + LX1) / 2} y={M * rowH + 26} class="tick" text-anchor="middle">time → (one column = one symbol)</text>
				</svg>
				<p class="tiny muted">Each row is one tone: the higher the row, the higher the tone. Each coloured block is one symbol.</p>
			{:else}
				<svg viewBox="0 0 {PW} {pskH}" class={{ n: narrow }} role="img" aria-label="{symbols.length} phase symbols: {symbols.map((s) => `${phaseOf(s, M)} degrees`).join(', ')}">
					{#each symbols as s, i (i)}
						{const cx = $derived(15 + ((i % perRow) + 0.5) * dialW)}
						{const y0 = $derived(Math.floor(i / perRow) * ROWH)}
						{const deg = $derived(phaseOf(s, M))}
						{const tip = $derived(arrow(cx, y0 + 32, dialR - 2, deg))}
						<circle {cx} cy={y0 + 32} r={dialR} class={['dial', i % 2 ? 'b' : 'a']} />
						<line x1={cx} y1={y0 + 32} x2={tip.x} y2={tip.y} class="hand" />
						<circle cx={tip.x} cy={tip.y} r="2.5" class="tipdot" />
						<text x={cx} y={y0 + 68} class="deg" text-anchor="middle">{deg}°</text>
						<path d={plotPath((u) => Math.sin(2 * Math.PI * u + (deg * Math.PI) / 180), 0, 1, (u) => cx - dialW / 2 + 4 + u * (dialW - 8), (v) => y0 + 96 - v * 12, 60)} class="snip" />
						<text x={cx} y={y0 + 124} class="cnum2" text-anchor="middle">#{i + 1}</text>
					{/each}
				</svg>
				<p class="tiny muted">Each dial shows where in its cycle the wave starts for that symbol; below it, one cycle of the wave.</p>
			{/if}
		</figure>
		<div class="map">
			<p class="cap">Code book</p>
			<table class="mini mono">
				<tbody>
					{#each Array.from({ length: M }, (_, v) => v) as v (v)}
						<tr><td>{code(v, k)}</td><td>→</td><td>{kind === 'fsk' ? `tone ${v}` : `${phaseOf(v, M)}°`}</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>

	<p class="small mono readout">
		{M} symbols → k = {k} bit{k > 1 ? 's' : ''} each · 12 bits → {symbols.length} symbols · at {baud} baud that takes {+seconds.toFixed(2)} s · bit rate = {baud} × {k} = {rate} bit/s
	</p>

	<div class="puzzle">
		<p class="small"><b><AbbrText text="Decode a 4-PSK message." /></b> Three symbols arrive. Use the 4-<AbbrText text="PSK" /> code book (0° → 00, 90° → 01, 180° → 10, 270° → 11) and set the six bits.</p>
		<div class="row" style="--gap: 1rem; align-items: center; flex-wrap: wrap">
			<svg viewBox="0 0 180 70" class="pz" role="img" aria-label="Three received phases: {puzzle.map((v) => `${v * 90} degrees`).join(', ')}">
				{#each puzzle as v, i (i)}
					{const tip = $derived(arrow(30 + i * 60, 30, 20, v * 90))}
					<circle cx={30 + i * 60} cy="30" r="24" class="dial a" />
					<line x1={30 + i * 60} y1="30" x2={tip.x} y2={tip.y} class="hand" />
					<circle cx={tip.x} cy={tip.y} r="3" class="tipdot" />
					<text x={30 + i * 60} y="68" class="deg" text-anchor="middle">{v * 90}°</text>
				{/each}
			</svg>
			<div class="bitset" role="group" aria-label="Your decoded bits">
				{#each guess as g, i (i)}
					<button class={['bit', 'mono', g && 'one', i % 2 === 1 && 'gap']} onclick={() => flip(i)} aria-label="Bit {i + 1}: {g}">{g}</button>
				{/each}
			</div>
			<div class="row" style="--gap: 0.4rem">
				{#if verdict === 'right' || verdict === 'shown'}
					<button class="btn small primary" onclick={newPuzzle}>New message →</button>
				{:else}
					<button class="btn small primary" onclick={check}>Check</button>
					<button class="btn small ghost" onclick={() => (verdict = 'shown')}>Show me</button>
				{/if}
			</div>
		</div>
		{#if verdict}
			<p class={['small', 'status', verdict === 'right' ? 'good' : verdict === 'wrong' ? 'bad' : 'info']} aria-live="polite">
				{#if verdict === 'wrong'}
					Not quite. {wrongSymbols} Look up each arrow’s angle in the code book: each one gives two bits.
				{:else}
					{verdict === 'right' ? '✓ Right! ' : ''}{puzzle.map((v) => `${v * 90}° → ${code(v, 2)}`).join(', ')}: the message is {want.match(/../g)!.join(' ')}. Six bits in three symbols.
				{/if}
			</p>
		{/if}
	</div>

	<ul class="missions">
		{#each MISSIONS as ms (ms.id)}
			<li class={{ done: achieved[ms.id] }}><span aria-hidden="true">{achieved[ms.id] ? '✓' : '○'}</span> <AbbrText text={ms.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.2rem;
	}
	.msg {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0.8rem 0 0.4rem;
	}
	.grp {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		border-radius: 6px;
		padding: 0.15rem 0.4rem;
		border: 2px solid;
	}
	.grp.a {
		border-color: var(--series);
		background: color-mix(in srgb, var(--series) 12%, transparent);
	}
	.grp.b {
		border-color: var(--series-2);
		background: color-mix(in srgb, var(--series-2) 12%, transparent);
	}
	.bits {
		font-weight: 700;
		letter-spacing: 0.12em;
	}
	.num {
		font-size: 0.68rem;
		color: var(--muted);
		font-weight: 700;
	}
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 0.8rem;
		align-items: start;
	}
	figure {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	figure p {
		margin: 0.25rem 0 0;
	}
	svg {
		width: 100%;
		display: block;
	}
	.lane {
		fill: var(--surface);
	}
	.lane.alt {
		fill: var(--surface-3);
	}
	.cell.a,
	.dial.a {
		fill: var(--series);
	}
	.cell.b,
	.dial.b {
		fill: var(--series-2);
	}
	.dial {
		fill-opacity: 0.18;
		stroke-width: 2;
	}
	.dial.a {
		stroke: var(--series);
	}
	.dial.b {
		stroke: var(--series-2);
	}
	.hand {
		stroke: var(--ink);
		stroke-width: 2.5;
		stroke-linecap: round;
	}
	.tipdot {
		fill: var(--ink);
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.cnum {
		font: 700 11px var(--font-mono);
		fill: #fff;
	}
	.cnum2 {
		font: 700 10px var(--font-mono);
		fill: var(--muted);
	}
	.deg {
		font: 700 11px var(--font-mono);
		fill: var(--ink);
	}
	.snip {
		fill: none;
		stroke: var(--series);
		stroke-width: 1.6;
	}
	.cap {
		font-size: 0.7rem;
		font-weight: 700;
		color: var(--muted);
		margin: 0 0 0.2rem;
	}
	.mini {
		font-size: 0.85rem;
	}
	.mini td {
		padding: 0.05rem 0.3rem;
	}
	.readout {
		margin: 0.5rem 0;
	}
	.puzzle {
		margin-top: 0.8rem;
		padding-top: 0.6rem;
		border-top: 1px solid var(--line);
	}
	.puzzle p {
		margin: 0 0 0.4rem;
	}
	.pz {
		width: 180px;
		flex: none;
	}
	.bitset {
		display: flex;
		gap: 0.2rem;
	}
	.bit {
		width: 2rem;
		height: 2.2rem;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		border-radius: 6px;
		font-weight: 700;
		font-size: 1rem;
		cursor: pointer;
		color: var(--ink);
	}
	.bit.one {
		background: var(--accent-soft);
		border-color: var(--accent);
	}
	.bit.gap {
		margin-right: 0.5rem;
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
		.layout {
			grid-template-columns: 1fr;
		}
	}
	/* the narrow (phone) drawings are about 330 units across, shown at about 280 px: text a little bigger */
	.n .tick,
	.n .deg {
		font-size: 14px;
	}
	.n .cnum {
		font-size: 13px;
	}
	.n .cnum2 {
		font-size: 13px;
	}
</style>
