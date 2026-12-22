<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import { spurs, TX_FREQS, SPUR_LIMIT_DB, SPUR_LETTER, type Spur, type SpurKind } from '#lib/waves/emc-models';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();
	const narrow = useNarrow();
	/** axis label offsets: phones show the screens at about half size, with bigger text (see the styles) */
	const AX = $derived(narrow.on ? { tick: 28, title: 56, mid: 8, head: 24, h1: 278, h2: 222 } : { tick: 14, title: 28, mid: 4, head: 14, h1: 236, h2: 182 });
	const NAMES: { kind: SpurKind; label: string }[] = [
		{ kind: 'harmonic', label: 'Harmonic' },
		{ kind: 'mixing', label: 'Mixing product' },
		{ kind: 'parasitic', label: 'Parasitic oscillation' },
		{ kind: 'self', label: 'Self-oscillation' },
		{ kind: 'phase', label: 'Phase noise' }
	];
	const ORDER = ['h2', 'h3', 'mix', 'par', 'pn', 'self'];

	let tx = $state<number>(TX_FREQS[0]);
	let prevTx = $state<number | null>(null);
	let picked = $state<string | null>(null);
	let named = $state<Record<string, boolean>>({});
	let feedback = $state<{ ok: boolean; text: string } | null>(null);

	const list = $derived(spurs(tx));
	const before = $derived(prevTx === null ? null : spurs(prevTx));
	const byId = (id: string, l: Spur[]) => l.find((s) => s.id === id)!;
	const pickedSpur = $derived(picked ? byId(picked, list) : null);
	const main = $derived(list.filter((s) => !s.zoom));
	const zoom = $derived(list.filter((s) => s.zoom));
	const count = $derived(ORDER.filter((id) => named[id]).length);

	function retune(f: number) {
		if (f === tx) return;
		prevTx = tx;
		tx = f;
		feedback = null;
	}
	function pick(id: string) {
		picked = id;
		feedback = null;
	}

	const fmt = (x: number) => x.toFixed(1);
	function where(s: Spur): string {
		if (s.kind === 'phase') return 'the smooth skirt hugging your signal';
		if (s.zoom) return `${s.f} kHz above your signal`;
		return `${fmt(s.f)} MHz`;
	}
	function moved(id: string): string | null {
		if (!before || prevTx === null) return null;
		const a = byId(id, before);
		const b = byId(id, list);
		const d = +(tx - prevTx).toFixed(1);
		if (a.zoom) return null;
		const m = +(b.f - a.f).toFixed(1);
		const you = `You moved ${d > 0 ? '+' : ''}${fmt(d)} MHz (${fmt(prevTx)} → ${fmt(tx)} MHz)`;
		if (m === 0) return `${you}, and it stayed put at ${fmt(b.f)} MHz.`;
		return `${you}, and it moved ${m > 0 ? '+' : ''}${fmt(m)} MHz.`;
	}
	const HINT: Record<SpurKind, string> = {
		harmonic: 'Retune and watch this one. Does it move? By how much, compared with you? Then compare its frequency with yours.',
		mixing: 'Retune and watch this one. Does it move? By how much, compared with you?',
		parasitic: 'Retune and watch this one. Does it move at all?',
		self: 'It is a single clean line, close to your own frequency. Something near your working frequency is oscillating.',
		phase: 'It is not a single line: it is a smooth skirt of noise either side of your signal.'
	};
	const WHY: Record<string, (s: Spur) => string> = {
		h2: (s) => `Right: 2 × ${fmt(tx)} = ${fmt(s.f)} MHz, the 2nd harmonic. Retune and it moves twice as far as you.`,
		h3: (s) => `Right: 3 × ${fmt(tx)} = ${fmt(s.f)} MHz, the 3rd harmonic. It moves three times as far as you.`,
		mix: (s) => `Right: a leftover from the mixer, ${fmt(s.f)} MHz. It moves exactly as far as you do, always 18 MHz above.`,
		par: () => 'Right: a parasitic oscillation. A stray feedback loop makes the amplifier oscillate on an unrelated frequency, so it stays at 47.0 MHz whatever you tune.',
		self: () => 'Right: self-oscillation. The amplifier is oscillating slightly, close to your working frequency.',
		pn: () => 'Right: phase noise from the frequency synthesiser, a soft skirt of noise either side of your signal.'
	};
	function answer(kind: SpurKind) {
		const s = pickedSpur;
		if (!s) return;
		if (kind === s.kind) {
			named[s.id] = true;
			feedback = { ok: true, text: WHY[s.id](s) };
		} else {
			const mv = moved(s.id);
			feedback = { ok: false, text: `Not quite. ${HINT[s.kind]}${mv ? ` ${mv}` : ''}` };
		}
	}
	$effect(() => {
		if (count === ORDER.length) w.complete();
	});

	// ── main screen ──
	const P = $derived(narrow.on ? { x0: 62, x1: 570, top: 40, bot: 216, hi: 60, floor: -90 } : { x0: 46, x1: 588, top: 28, bot: 206, hi: 60, floor: -90 });
	const X = (mhz: number) => P.x0 + (mhz / P.hi) * (P.x1 - P.x0);
	const Y = (db: number) => P.top + (Math.max(P.floor, Math.min(0, db)) / P.floor) * (P.bot - P.top);
	const noise = Array.from({ length: 271 }, (_, i) => {
		const s = Math.sin(i * 91.7) * 4375.85;
		return -86 + 4 * (s - Math.floor(s));
	});
	const noisePath = $derived('M' + noise.map((d, i) => `${(P.x0 + (i / 270) * (P.x1 - P.x0)).toFixed(1)} ${Y(d).toFixed(1)}`).join('L'));

	// ── zoom ──
	const Z = $derived(narrow.on ? { x0: 62, x1: 570, top: 38, bot: 158, span: 100, floor: -90 } : { x0: 46, x1: 588, top: 26, bot: 150, span: 100, floor: -90 });
	const ZX = (khz: number) => Z.x0 + ((khz + Z.span) / (2 * Z.span)) * (Z.x1 - Z.x0);
	const ZY = (db: number) => Z.top + (Math.max(Z.floor, Math.min(0, db)) / Z.floor) * (Z.bot - Z.top);
	const pnDb = (k: number) => Math.max(-88, -60 - 26 * Math.log10(1 + Math.abs(k) / 6));
	const pnPath = $derived.by(() => {
		const pts: string[] = [];
		for (let k = -Z.span; k <= Z.span; k += 1) pts.push(`${ZX(k).toFixed(1)} ${ZY(Math.abs(k) < 1.5 ? -60 : pnDb(k)).toFixed(1)}`);
		return `M${ZX(-Z.span)} ${Z.bot}L${pts.join('L')}L${ZX(Z.span)} ${Z.bot}Z`;
	});

	const excessive = (s: Spur) => s.db > SPUR_LIMIT_DB;
	/** where each letter goes: over its line, but pushed apart when two lines are close (B and C at 10.1 MHz) */
	const letterX = $derived.by(() => {
		const gap = narrow.on ? 26 : 13;
		const order = [...main].sort((a, b) => a.f - b.f);
		const xs = order.map((s) => X(s.f));
		for (let i = 1; i < xs.length; i++) {
			const short = gap - (xs[i] - xs[i - 1]);
			if (short > 0) {
				xs[i - 1] -= short / 2;
				xs[i] += short / 2;
			}
		}
		return Object.fromEntries(order.map((s, i) => [s.id, xs[i]]));
	});
	const aria1 = $derived(
		`Spectrum analyser, 0 to 60 MHz. Your signal at ${fmt(tx)} MHz. ${main.map((s) => `Spur ${SPUR_LETTER[s.id]} at ${fmt(s.f)} MHz, ${-s.db} dB down${named[s.id] ? `: ${s.label}` : ''}`).join('. ')}. Dashed limit line at ${SPUR_LIMIT_DB} dB.`
	);
	const aria2 = $derived(
		`Zoom, 100 kHz either side of your signal. Spur E: a smooth skirt either side, about 60 dB down${named.pn ? ', phase noise' : ''}. Spur F: a thin line ${byId('self', list).f} kHz above, 48 dB down${named.self ? ', self-oscillation' : ''}.`
	);
</script>

<div class="ss">
	<div class="top">
		<div class="row" style="--gap: 0.35rem" role="group" aria-label="Transmit frequency">
			<span class="small"><b>Transmit on</b></span>
			{#each TX_FREQS as f (f)}
				<button class={['btn', 'small', tx === f && 'primary']} aria-pressed={tx === f} onclick={() => retune(f)}>{fmt(f)} MHz</button>
			{/each}
		</div>
		<span class="small score" aria-live="polite">Named <b>{count}</b> of 6</span>
	</div>

	<div class="screen">
		<svg viewBox="0 0 600 {AX.h1}" role="img" aria-label={aria1}>
			{#each [0, 10, 20, 30, 40, 50, 60] as m (m)}
				<line x1={X(m)} y1={P.top} x2={X(m)} y2={P.bot} class="grid" />
				<text x={X(m)} y={P.bot + AX.tick} class="ax" text-anchor="middle">{m}</text>
			{/each}
			{#each [0, -30, -60, -90] as d (d)}
				<line x1={P.x0} y1={Y(d)} x2={P.x1} y2={Y(d)} class="grid" />
				<text x={P.x0 - 6} y={Y(d) + AX.mid} class="ax" text-anchor="end">{d}</text>
			{/each}
			<text x="6" y={AX.head} class="ax">dB below your signal</text>
			<text x={P.x1} y={P.bot + AX.title} class="ax" text-anchor="end">frequency (MHz)</text>
			<path d={noisePath} class="noise" />
			<line x1={P.x0} y1={Y(SPUR_LIMIT_DB)} x2={P.x1} y2={Y(SPUR_LIMIT_DB)} class="limit" />
			<text x={P.x1 - 4} y={Y(SPUR_LIMIT_DB) - 5} class="limit-t" text-anchor="end">{narrow.on ? 'limit' : 'limit (example)'}</text>

			{#if before}
				{#each before.filter((s) => !s.zoom) as s (s.id)}
					<line x1={X(s.f)} y1={P.bot} x2={X(s.f)} y2={Y(s.db)} class="ghost" />
				{/each}
				<line x1={X(prevTx ?? 0)} y1={P.bot} x2={X(prevTx ?? 0)} y2={Y(0)} class="ghost" />
			{/if}

			<line x1={X(tx)} y1={P.bot} x2={X(tx)} y2={Y(0)} class="you" />
			<text x={X(tx) + 6} y={Y(0) + (narrow.on ? 20 : 10)} class="you-t">your signal {fmt(tx)} MHz</text>

			{#each main as s (s.id)}
				<g
					class={['spur', named[s.id] && 'named', named[s.id] && excessive(s) && 'over', picked === s.id && 'picked']}
					role="button"
					tabindex="-1"
					aria-label="Spur {SPUR_LETTER[s.id]}"
					onclick={() => pick(s.id)}
					onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && pick(s.id)}
				>
					<rect x={X(s.f) - 11} y={Y(s.db) - 22} width="22" height={P.bot - Y(s.db) + 22} class="hit" />
					<line x1={X(s.f)} y1={P.bot} x2={X(s.f)} y2={Y(s.db)} class="stick" />
					<text x={letterX[s.id]} y={Y(s.db) - 7} class="letter" text-anchor="middle">{SPUR_LETTER[s.id]}</text>
				</g>
			{/each}
		</svg>
		<p class="tiny cap">Faint lines show where everything was before you last retuned.</p>
	</div>

	<div class="screen">
		<svg viewBox="0 0 600 {AX.h2}" role="img" aria-label={aria2}>
			{#each [-100, -50, 0, 50, 100] as k (k)}
				<line x1={ZX(k)} y1={Z.top} x2={ZX(k)} y2={Z.bot} class="grid" />
				<text x={ZX(k)} y={Z.bot + AX.tick} class="ax" text-anchor="middle">{k > 0 ? `+${k}` : k}</text>
			{/each}
			{#each [0, -30, -60, -90] as d (d)}
				<line x1={Z.x0} y1={ZY(d)} x2={Z.x1} y2={ZY(d)} class="grid" />
				<text x={Z.x0 - 6} y={ZY(d) + AX.mid} class="ax" text-anchor="end">{d}</text>
			{/each}
			<text x="6" y={AX.head} class="ax">{narrow.on ? 'zoom: ±100 kHz around you' : 'zoom: 100 kHz either side of your signal'}</text>
			<text x={Z.x1} y={Z.bot + AX.title} class="ax" text-anchor="end">kHz from your signal</text>
			<line x1={Z.x0} y1={ZY(SPUR_LIMIT_DB)} x2={Z.x1} y2={ZY(SPUR_LIMIT_DB)} class="limit" />
			<g
				class={['spur', 'skirt', named.pn && 'named', picked === 'pn' && 'picked']}
				role="button"
				tabindex="-1"
				aria-label="Spur E"
				onclick={() => pick('pn')}
				onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && pick('pn')}
			>
				<path d={pnPath} class="pn" />
				<text x={ZX(-26)} y={ZY(pnDb(-26)) - 8} class="letter" text-anchor="middle">E</text>
			</g>
			<line x1={ZX(0)} y1={Z.bot} x2={ZX(0)} y2={ZY(0)} class="you" />
			<text x={ZX(0) + 6} y={ZY(0) + (narrow.on ? 20 : 10)} class="you-t">you</text>
			{#each zoom.filter((s) => s.id === 'self') as s (s.id)}
				<g
					class={['spur', named[s.id] && 'named', named[s.id] && excessive(s) && 'over', picked === s.id && 'picked']}
					role="button"
					tabindex="-1"
					aria-label="Spur F"
					onclick={() => pick(s.id)}
					onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && pick(s.id)}
				>
					<rect x={ZX(s.f) - 11} y={ZY(s.db) - 22} width="22" height={Z.bot - ZY(s.db) + 22} class="hit" />
					<line x1={ZX(s.f)} y1={Z.bot} x2={ZX(s.f)} y2={ZY(s.db)} class="stick" />
					<text x={ZX(s.f)} y={ZY(s.db) - 7} class="letter" text-anchor="middle">F</text>
				</g>
			{/each}
		</svg>
	</div>

	<div class="pickrow" role="group" aria-label="Pick a spur to name">
		<span class="small"><b>Pick a spur:</b></span>
		{#each ORDER as id (id)}
			<button class={['btn', 'small', 'mono', picked === id && 'primary', named[id] && 'ok']} aria-pressed={picked === id} onclick={() => pick(id)}>
				{SPUR_LETTER[id]}{named[id] ? ' ✓' : ''}
			</button>
		{/each}
	</div>

	{#if pickedSpur}
		<div class="chooser">
			<p class="small">
				<b>Spur {SPUR_LETTER[pickedSpur.id]}</b>: {where(pickedSpur)}, {-pickedSpur.db} <Abbr t="dB" /> below your signal.
				{#if !named[pickedSpur.id]}What is it?{/if}
			</p>
			{#if !named[pickedSpur.id]}
				<div class="row" style="--gap: 0.35rem">
					{#each NAMES as n (n.kind)}
						<button class="btn small" onclick={() => answer(n.kind)}>{n.label}</button>
					{/each}
				</div>
			{/if}
			{#if feedback}
				<p class={['small', 'fb', feedback.ok ? 'good' : 'bad']} aria-live="polite">{feedback.text}</p>
			{/if}
		</div>
	{:else}
		<p class="small muted" aria-live="polite">Pick a spur (click it on the screen or use the letter buttons), then name it. Retune to see what moves.</p>
	{/if}

	{#if count > 0}
		<ul class="named">
			{#each ORDER.filter((id) => named[id]) as id (id)}
				{const s = $derived(byId(id, list))}
				<li class="small">
					<b class="mono">{SPUR_LETTER[id]}</b>
					{s.label[0].toUpperCase() + s.label.slice(1)}{s.kind === 'phase' ? '' : `: ${where(s)}`}
					{#if excessive(s)}<span class="tag">excessive: fix at the source</span>{/if}
				</li>
			{/each}
		</ul>
	{/if}
	{#if count === 6}
		<p class="small status good" aria-live="polite">
			All six named. Three of them (A, D and F) are above the limit: those are excessive spurious emissions, and you must fix them at the transmitter.
		</p>
	{/if}
	<p class="tiny muted">Levels and the limit are made-up game values. Real limits depend on the band and the rules where you live.</p>
</div>

<style>
	.top {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		justify-content: space-between;
		align-items: center;
	}
	.top .row {
		flex-wrap: wrap;
		align-items: center;
	}
	.screen {
		margin-top: 0.6rem;
		padding: 0.3rem 0.3rem 0.1rem;
		border-radius: var(--radius-sm);
		background: var(--night);
		color: var(--night-ink);
	}
	svg {
		width: 100%;
		display: block;
	}
	.cap {
		margin: 0 0.4rem 0.2rem;
		opacity: 0.75;
	}
	.grid {
		stroke: var(--night-2);
		stroke-width: 1;
	}
	.ax {
		font: 600 10px var(--font-mono);
		fill: var(--night-ink);
		opacity: 0.7;
	}
	.noise {
		fill: none;
		stroke: var(--night-ink);
		stroke-width: 0.8;
		opacity: 0.35;
	}
	.limit {
		stroke: #ff6b5e;
		stroke-width: 1.3;
		stroke-dasharray: 6 4;
	}
	.limit-t {
		font: 700 10px var(--font-sans);
		fill: #ff8a7f;
	}
	.you {
		stroke: #5aa9ff;
		stroke-width: 3;
	}
	.you-t {
		font: 700 10.5px var(--font-sans);
		fill: #8cc4ff;
	}
	.ghost {
		stroke: var(--night-ink);
		stroke-width: 1.5;
		stroke-dasharray: 2 3;
		opacity: 0.3;
	}
	.spur {
		cursor: pointer;
		outline: none;
	}
	.hit {
		fill: transparent;
	}
	.stick {
		stroke: #ffa24a;
		stroke-width: 2.5;
		stroke-dasharray: 4 3;
	}
	.letter {
		font: 800 13px var(--font-mono);
		fill: #ffa24a;
	}
	.pn {
		fill: color-mix(in srgb, #ffa24a 30%, transparent);
		stroke: #ffa24a;
		stroke-width: 1.5;
	}
	.spur.named .stick,
	.spur.named .pn {
		stroke: #4fd18b;
	}
	.spur.named .pn {
		fill: color-mix(in srgb, #4fd18b 25%, transparent);
	}
	.spur.named .letter {
		fill: #4fd18b;
	}
	/* named, but above the limit: red, like the limit line */
	.spur.over .stick {
		stroke: #ff6b5e;
		stroke-dasharray: none;
	}
	.spur.over .letter {
		fill: #ff8a7f;
	}
	.spur.picked .stick,
	.spur.picked .pn {
		stroke-width: 4;
	}
	.spur.picked .letter {
		text-decoration: underline;
	}
	.spur:hover .stick {
		stroke-width: 4;
	}
	.pickrow {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
		margin: 0.7rem 0 0.4rem;
	}
	.chooser {
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--line-strong);
		border-radius: var(--radius-sm);
	}
	.chooser p {
		margin: 0 0 0.4rem;
	}
	.chooser .row {
		flex-wrap: wrap;
	}
	.fb {
		margin: 0.5rem 0 0 !important;
		padding: 0.4rem 0.6rem;
		border-radius: var(--radius-sm);
	}
	.good {
		background: var(--ok-soft);
	}
	.bad {
		background: var(--bad-soft);
	}
	.named {
		list-style: none;
		padding: 0;
		margin: 0.6rem 0 0;
		display: grid;
		gap: 0.25rem;
	}
	.tag {
		margin-left: 0.4rem;
		padding: 0.05rem 0.45rem;
		border-radius: 999px;
		background: var(--bad-soft);
		color: var(--bad);
		font-weight: 700;
		font-size: 0.8em;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0.3rem;
	}
	/* the screens are drawn at about half size on a phone */
	@media (max-width: 640px) {
		.ax {
			font-size: 23px;
		}
		.letter {
			font-size: 30px;
		}
		.limit-t,
		.you-t {
			font-size: 24px;
		}
	}
</style>
