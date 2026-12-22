<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { fits80, khz, type SignalKind } from '#lib/content/data/bandplans';

	const w = useWidget();
	const GOAL = 2;

	interface Sig {
		n: number;
		kind: SignalKind;
		/** occupied range, kHz */
		lo: number;
		hi: number;
	}
	const WIDTH: Record<SignalKind, number> = { cw: 0.1, data: 0.5, ssb: 2.7 };
	const NAME: Record<SignalKind, string> = { cw: 'CW (Morse)', data: 'data (digital mode)', ssb: 'SSB voice' };
	/** CW is placed by its centre, data and voice by their lowest frequency */
	const make = (kind: SignalKind, at: number): Omit<Sig, 'n'> =>
		kind === 'cw' ? { kind, lo: +(at - 0.05).toFixed(2), hi: +(at + 0.05).toFixed(2) } : { kind, lo: at, hi: +(at + WIDTH[kind]).toFixed(2) };
	const number = (list: Omit<Sig, 'n'>[]): Sig[] => [...list].sort((a, b) => a.lo - b.lo).map((s, i) => ({ ...s, n: i + 1 }));

	// first patrol fixed (server and browser must draw the same thing)
	const FIRST = number([
		make('cw', 3505),
		make('data', 3525),
		make('ssb', 3537.3),
		make('data', 3582),
		make('ssb', 3598.8),
		make('ssb', 3687),
		make('data', 3715),
		make('cw', 3742)
	]);

	/** a random patrol: 7 signals, 2 or 3 of them in the wrong place, none ambiguous */
	function patrol(r: Rng): Sig[] {
		for (let attempt = 0; attempt < 200; attempt++) {
			const bad = r.int(2, 3);
			const list: Omit<Sig, 'n'>[] = [];
			const offenders: (() => Omit<Sig, 'n'>)[] = [
				() => make('data', r.int(3503, 3564) + r.pick([0, 0.5])),
				() => make('ssb', r.int(3503, 3562) + r.pick([0, 0.3, 0.6])),
				() => make('ssb', r.int(3572, 3594) + r.pick([0, 0.5])),
				() => make('ssb', r.pick([3597.8, 3598.2, 3598.6, 3599]))
			];
			const fine: (() => Omit<Sig, 'n'>)[] = [
				() => make('cw', r.int(3502, 3794) + r.pick([0, 0.5])),
				() => make('cw', r.int(3602, 3794)),
				// 500 Hz data only from 3 580 kHz up: the detailed plan caps 3 570–3 580 kHz at 200 Hz
				() => make('data', r.int(3581, 3597) + r.pick([0, 0.5])),
				() => make('data', r.int(3602, 3794)),
				() => make('ssb', r.int(3602, 3790) + r.pick([0, 0.3, 0.5]))
			];
			for (const f of r.sample(offenders, bad)) list.push(f());
			while (list.length < 7) list.push(r.pick(fine)());
			const sorted = [...list].sort((a, b) => a.lo - b.lo);
			const spaced = sorted.every((s, i) => i === 0 || (s.lo + s.hi) / 2 - (sorted[i - 1].lo + sorted[i - 1].hi) / 2 >= 10);
			// nothing that only just touches a boundary, except the deliberate 3 600 kHz straddles
			const clear = sorted.every((s) =>
				[3570, 3600].every((b) => s.hi < b - 1 || s.lo > b + 1 || (b === 3600 && s.kind === 'ssb' && s.lo <= 3599 && s.hi >= 3600.5))
			);
			const offending = sorted.filter((s) => !fits80(s.kind, s.lo, s.hi)).length;
			if (spaced && clear && offending === bad) return number(sorted);
		}
		return FIRST;
	}

	let rng: Rng | undefined;
	let sigs = $state<Sig[]>(FIRST);
	let judged = $state<Record<number, boolean>>({});
	let sel = $state<number | null>(null);
	let feedback = $state<{ ok: boolean; text: string } | null>(null);
	let cleared = $state(0);
	let slips = $state(0);

	const current = $derived(sigs.find((s) => s.n === sel) ?? null);
	const allJudged = $derived(sigs.every((s) => judged[s.n]));

	const K3500 = khz(3500);
	const K3570 = khz(3570);
	const K3600 = khz(3600);
	function reason(s: Sig): string {
		const occ = `${khz(s.lo, 1)}–${khz(s.hi, 1)} kHz`;
		if (s.kind === 'cw') return 'CW is welcome everywhere in the band: “all modes” includes CW.';
		if (s.kind === 'data') {
			if (s.lo < 3570) return `${K3500}–${K3570} kHz is for CW only. Data has to move up to ${K3570} kHz or above.`;
			if (!fits80(s.kind, s.lo, s.hi)) return `Data is allowed here, but the detailed plan allows only 200 Hz below ${khz(3580)} kHz, and this signal is wider.`;
			return `Data belongs from ${K3570} kHz up, and “all modes” includes data. ${occ} is fine.`;
		}
		if (s.lo >= 3600) return `Voice is fine anywhere from ${K3600} kHz up. All of ${occ} is in the all-modes part.`;
		if (s.hi > 3600)
			return `The signal occupies ${occ}: the bottom ${khz(3600 - s.lo, 1)} kHz spills below ${K3600} kHz into the data segment. Voice must stay completely above ${K3600} kHz.`;
		if (s.lo >= 3570) return `${K3570}–${K3600} kHz is for narrow data modes. Voice starts at ${K3600} kHz.`;
		return 'A wide voice signal in the CW-only part would wipe out a whole row of Morse signals.';
	}

	/** ignore a second click that lands within 350 ms (a double-click would judge the next signal unseen) */
	let lastJudge = 0;
	function judge(saysOk: boolean) {
		if (!current || judged[current.n]) return;
		const t = performance.now();
		if (t - lastJudge < 350) return;
		lastJudge = t;
		const truth = fits80(current.kind, current.lo, current.hi);
		if (saysOk === truth) {
			judged[current.n] = true;
			feedback = { ok: true, text: `Signal ${current.n}: right, ${truth ? 'in the right place' : 'out of place'}. ${reason(current)}` };
			if (sigs.every((s) => judged[s.n])) {
				cleared++;
				if (cleared >= GOAL) w.complete();
			} else {
				const next = sigs.find((s) => !judged[s.n] && s.n > current.n) ?? sigs.find((s) => !judged[s.n]);
				if (next) sel = next.n;
			}
		} else {
			slips++;
			feedback = { ok: false, text: `Signal ${current.n}: look again, it is ${truth ? 'in the right place' : 'out of place'}. ${reason(current)}` };
		}
	}

	function next() {
		sigs = patrol((rng ??= makeRng(randomSeed())));
		judged = {};
		sel = null;
		feedback = null;
	}

	// ── drawing: a narrower viewBox on a phone, so the labels keep a readable size ──
	let wrapW = $state(640);
	const compact = $derived(wrapW < 560);
	const VW = $derived(compact ? 400 : 640);
	const X = (k: number) => 20 + ((k - 3500) * (VW - 40)) / 300;
	const TOP = 36;
	const BOT = 106;
	/** where signals start: lower on a phone, where the number tags sit in two staggered rows */
	const SIG = $derived(compact ? TOP + 32 : TOP + 22);
	const tagY = (n: number) => (compact && n % 2 === 0 ? TOP + 23 : TOP + 9);
	const STRIP_TICKS = $derived(compact ? [3500, 3570, 3600, 3700, 3800] : [3500, 3550, 3570, 3600, 3650, 3700, 3750, 3800]);
	const ZONES = [
		{ lo: 3500, hi: 3570, label: 'CW only', fill: 'var(--series-soft)' },
		{ lo: 3570, hi: 3600, label: 'data', fill: 'var(--ok-soft)' },
		{ lo: 3600, hi: 3800, label: 'all modes: CW, data and voice', fill: 'var(--accent-soft)' }
	];
	const mid = (s: Sig) => (s.lo + s.hi) / 2;

	// zoom inset: 12 kHz around the selected signal
	const ZW = 12;
	const z0 = $derived(current ? Math.max(3500, Math.min(3800 - ZW, mid(current) - ZW / 2)) : 3500);
	const ZX = (k: number) => 20 + ((k - z0) / ZW) * (VW - 40);
	const zTicks = $derived(Array.from({ length: 7 }, (_, i) => Math.ceil(z0 / 2) * 2 + i * 2).filter((k) => k <= z0 + ZW));
	const zBounds = $derived([3570, 3600].filter((b) => b > z0 && b < z0 + ZW));
	const zZones = $derived(
		ZONES.filter((z) => z.hi > z0 && z.lo < z0 + ZW).map((z) => ({
			a: ZX(Math.max(z.lo, z0)),
			b: ZX(Math.min(z.hi, z0 + ZW)),
			fill: z.fill,
			t: z.lo === 3600 ? 'all modes' : z.label
		}))
	);
</script>

<div class="bc" bind:clientWidth={wrapW}>
	<svg viewBox="0 0 {VW} 140" role="img" aria-label="80 metre band from 3500 to 3800 kilohertz with {sigs.length} numbered signals. {cleared} patrols cleared.">
		{#each ZONES as z (z.lo)}
			<rect x={X(z.lo)} y="8" width={X(z.hi) - X(z.lo)} height="24" fill={z.fill} class="ribbon" />
			<text x={(X(z.lo) + X(z.hi)) / 2} y="25" text-anchor="middle" class="rl">{compact && z.lo === 3600 ? 'all modes: CW, data, voice' : z.label}</text>
		{/each}
		<rect x={X(3500)} y={TOP} width={VW - 40} height={BOT - TOP} class="screen" />
		{#each [3570, 3600] as b (b)}<line x1={X(b)} y1={TOP} x2={X(b)} y2={BOT} class="bound" />{/each}
		{#each sigs as s (s.n)}
			<g class={['sig', sel === s.n && 'sel']}>
				{#if s.kind === 'ssb'}
					<rect x={X(s.lo)} y={SIG} width={X(s.hi) - X(s.lo)} height={BOT - SIG - 2} class="ssb" />
				{:else if s.kind === 'data'}
					{#each [0, 0.5, 1] as d (d)}<line x1={X(s.lo) + d} y1={SIG + 2 + d * 6} x2={X(s.lo) + d} y2={BOT - 4} class="data" />{/each}
				{:else}
					<line x1={X(mid(s))} y1={SIG} x2={X(mid(s))} y2={BOT - 2} class="cw" />
				{/if}
				{#if sel === s.n}<rect x={X(s.lo) - 5} y={SIG - 4} width={X(s.hi) - X(s.lo) + 10} height={BOT - SIG + 6} class="ring" />{/if}
				<circle cx={X(mid(s))} cy={tagY(s.n)} r={compact ? 7 : 8} class={['tag', judged[s.n] && 'ok']} />
				<text x={X(mid(s))} y={tagY(s.n) + 3.5} text-anchor="middle" class="tn">{s.n}</text>
			</g>
		{/each}
		{#each STRIP_TICKS as k (k)}
			<line x1={X(k)} y1={BOT} x2={X(k)} y2={BOT + 5} class="tk" />
			<text x={X(k)} y={BOT + 17} text-anchor={k === 3800 ? 'end' : k === 3500 ? 'start' : 'middle'} class="tl">{k}</text>
		{/each}
		<text x={VW - 20} y={BOT + 31} text-anchor="end" class="tl">kHz</text>
	</svg>

	<div class="picks" role="group" aria-label="Choose a signal to inspect">
		{#each sigs as s (s.n)}
			<button class={['pick', sel === s.n && 'on', judged[s.n] && 'ok']} onclick={() => ((sel = s.n), (feedback = null))} aria-pressed={sel === s.n}>
				<span aria-hidden="true">{judged[s.n] ? '✓' : '○'}</span> Signal {s.n}
			</button>
		{/each}
	</div>

	{#if current}
		<div class="inspect">
			<p class="small info">
				<b>Signal {current.n}</b> · <AbbrText text={NAME[current.kind]} /> ·
				{#if current.kind === 'cw'}at <b class="mono">{khz(mid(current), 1)} kHz</b>, about 0.1 kHz wide{:else}occupies
					<b class="mono">{khz(current.lo, 1)}–{khz(current.hi, 1)} kHz</b>{/if}
			</p>
			<svg viewBox="0 0 {VW} 106" role="img" aria-label="Close-up of 12 kilohertz around signal {current.n}, from {z0.toFixed(1)} kilohertz.">
				{#each zZones as z (z.t)}
					<rect x={z.a} y="14" width={z.b - z.a} height="62" fill={z.fill} />
					<text x={(z.a + z.b) / 2} y="30" text-anchor="middle" class="zl">{z.t}</text>
				{/each}
				{#each zBounds as b (b)}
					<line x1={ZX(b)} y1="6" x2={ZX(b)} y2="76" class="zb" />
					<text x={ZX(b) + 4} y="12" class="zbl">{khz(b)}</text>
				{/each}
				{#if current.kind === 'ssb'}
					<rect x={ZX(current.lo)} y="38" width={ZX(current.hi) - ZX(current.lo)} height="38" rx="2" class="zs" />
					<text x={(ZX(current.lo) + ZX(current.hi)) / 2} y="62" text-anchor="middle" class="zst">{compact ? 'voice' : 'voice, 2.7 kHz'}</text>
				{:else if current.kind === 'data'}
					{#each [0.1, 0.25, 0.4] as d (d)}<rect x={ZX(current.lo + d) - 1.5} y="42" width="3" height="34" class="zs" />{/each}
				{:else}
					<rect x={ZX(mid(current)) - 2} y="38" width="4" height="38" class="zs" />
				{/if}
				{#each zTicks as k (k)}
					<line x1={ZX(k)} y1="76" x2={ZX(k)} y2="81" class="tk" />
					<text x={ZX(k)} y="93" text-anchor="middle" class="tl">{khz(k)}</text>
				{/each}
				<text x={VW - 6} y="104" text-anchor="end" class="tl">kHz</text>
			</svg>
			{#if !judged[current.n]}
				<div class="row" style="--gap: 0.5rem">
					<button class="btn small ok" onclick={() => judge(true)}>In the right place</button>
					<button class="btn small bad-btn" onclick={() => judge(false)}>Out of place</button>
				</div>
			{/if}
		</div>
	{:else}
		<p class="small muted">Pick a signal by its number to inspect it.</p>
	{/if}

	{#if feedback}<p class={['small', 'fb', feedback.ok ? 'good' : 'badfb']} aria-live="polite"><AbbrText text={feedback.text} /></p>{/if}

	<div class="row foot" style="--gap: 0.6rem">
		<span class="small" aria-live="polite"
			>Patrols cleared: <b>{cleared}/{GOAL}</b> · judged {Object.keys(judged).length}/{sigs.length}{slips ? ` · ${slips} slip${slips > 1 ? 's' : ''}` : ''}</span
		>
		{#if allJudged}<button class="btn small primary" onclick={next}>New patrol →</button>{/if}
	</div>
</div>

<style>
	svg {
		width: 100%;
		display: block;
	}
	.ribbon {
		stroke: var(--line-strong);
	}
	.rl {
		font: 700 11.5px var(--font-sans);
		fill: var(--ink);
	}
	.screen {
		fill: #0b1020;
	}
	.bound {
		stroke: #ffffff;
		stroke-opacity: 0.55;
		stroke-dasharray: 4 3;
	}
	.cw {
		stroke: #ffe3a3;
		stroke-width: 1.6;
		stroke-dasharray: 6 3 2 3;
	}
	.data {
		stroke: #ffd27a;
		stroke-width: 1;
		stroke-dasharray: 3 2;
	}
	.ssb {
		fill: #f0a020;
		opacity: 0.85;
	}
	.ring {
		fill: none;
		stroke: #ffffff;
		stroke-width: 1.5;
	}
	.tag {
		fill: var(--series);
		stroke: #0b1020;
		stroke-width: 1.5;
	}
	.tag.ok {
		fill: var(--ok);
	}
	.sel .tag {
		stroke: #ffffff;
		stroke-width: 2;
	}
	.tn {
		font: 700 10px var(--font-sans);
		fill: #fff;
		pointer-events: none;
	}
	.tk {
		stroke: var(--line-strong);
	}
	.tl {
		font: 600 10px var(--font-mono);
		fill: var(--ink-2);
	}
	.picks {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0.4rem 0 0.6rem;
	}
	.pick {
		font: 600 0.82rem var(--font-sans);
		padding: 0.25rem 0.6rem;
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.pick.on {
		border-color: var(--series);
		background: var(--series-soft);
	}
	.pick.ok {
		color: var(--ok);
	}
	.inspect {
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.7rem;
		background: var(--surface-2);
	}
	.info {
		margin: 0 0 0.3rem;
	}
	.zl {
		font: 700 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.zb {
		stroke: var(--ink);
		stroke-width: 1.5;
		stroke-dasharray: 5 3;
	}
	.zbl {
		font: 700 10.5px var(--font-mono);
		fill: var(--ink);
	}
	.zs {
		fill: var(--series);
	}
	.zst {
		font: 700 10.5px var(--font-sans);
		fill: #fff;
	}
	.bad-btn {
		--b: var(--bad);
		--c: #fff;
		--bd: var(--bad);
	}
	/* white on the light dark-mode greens and reds is too faint: use dark ink instead */
	@media (prefers-color-scheme: dark) {
		.btn.ok,
		.bad-btn {
			--c: var(--night);
		}
	}
	.fb {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0;
	}
	.fb.good {
		background: var(--ok-soft);
	}
	.fb.badfb {
		background: var(--bad-soft);
	}
	.foot {
		margin-top: 0.6rem;
	}
</style>
