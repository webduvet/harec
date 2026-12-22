<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { plotPath } from '#lib/waves/wave';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();

	type Line = { f: number; v: number; lo?: boolean; tag?: string };
	type View =
		| { kind: 'none'; text: string }
		| { kind: 'spec'; segs: [number, number][]; unit: string; lines: Line[]; scale: [number, number] }
		| { kind: 'audio'; amp: number; tag: string };
	interface Probe {
		name: string;
		inn: View;
		out: View;
		says: string;
	}

	const RF_IN: Line[] = [
		{ f: 14.1, v: 5, tag: '5' },
		{ f: 14.15, v: 2, tag: '2' },
		{ f: 14.2, v: 10, tag: '10' },
		{ f: 14.3, v: 20, tag: '20' }
	];
	const RF_OUT: Line[] = RF_IN.map((l) => ({ ...l, v: l.v * 10, tag: String(l.v * 10) }));
	const LO_LINE: Line = { f: 14.655, v: 1e9, lo: true, tag: 'LO' };
	const MIX_OUT: Line[] = [
		...RF_OUT.map((l) => ({ f: Number((14.655 - l.f).toFixed(3)), v: l.v / 2 })),
		...RF_OUT.map((l) => ({ f: Number((14.655 + l.f).toFixed(3)), v: l.v / 2 }))
	];
	const MIX_SEGS: [number, number][] = [
		[0.3, 0.6],
		[28.7, 29.0]
	];
	const IF_SEGS: [number, number][] = [[300, 600]];

	// the hidden boxes, in signal order; box 7 feeds box 2
	const PROBES: Probe[] = [
		{
			name: 'RF amplifier',
			inn: { kind: 'spec', segs: [[14.0, 14.4]], unit: 'MHz', lines: RF_IN, scale: [1, 300] },
			out: { kind: 'spec', segs: [[14.0, 14.4]], unit: 'MHz', lines: RF_OUT, scale: [1, 300] },
			says: 'The same four frequencies come out, each one 10 times stronger.'
		},
		{
			name: 'Mixer',
			inn: { kind: 'spec', segs: [[14.0, 14.8]], unit: 'MHz', lines: [...RF_OUT.map((l) => ({ ...l, tag: undefined })), LO_LINE], scale: [5, 400] },
			out: { kind: 'spec', segs: MIX_SEGS, unit: 'MHz', lines: MIX_OUT, scale: [5, 400] },
			says: 'Two inputs go in. Brand-new frequencies come out: differences near 0.5 MHz and sums near 29 MHz.'
		},
		{
			name: 'IF filter',
			inn: { kind: 'spec', segs: MIX_SEGS, unit: 'MHz', lines: MIX_OUT, scale: [5, 400] },
			out: { kind: 'spec', segs: MIX_SEGS, unit: 'MHz', lines: [{ f: 0.455, v: 50 }], scale: [5, 400] },
			says: 'Of everything that goes in, only 0.455 MHz (455 kHz) gets through.'
		},
		{
			name: 'IF amplifier',
			inn: { kind: 'spec', segs: IF_SEGS, unit: 'kHz', lines: [{ f: 455, v: 50, tag: '50 µV' }], scale: [10, 200000] },
			out: { kind: 'spec', segs: IF_SEGS, unit: 'kHz', lines: [{ f: 455, v: 50000, tag: '50 mV' }], scale: [10, 200000] },
			says: 'Still the one 455 kHz signal, now 1000 times stronger.'
		},
		{
			name: 'Detector',
			inn: { kind: 'spec', segs: IF_SEGS, unit: 'kHz', lines: [{ f: 455, v: 50000, tag: '50 mV' }], scale: [10, 200000] },
			out: { kind: 'audio', amp: 0.2, tag: 'about 20 mV' },
			says: 'The 455 kHz signal is gone. What comes out is sound: audio you could hear.'
		},
		{
			name: 'AF amplifier',
			inn: { kind: 'audio', amp: 0.2, tag: 'about 20 mV' },
			out: { kind: 'audio', amp: 0.95, tag: 'about 2 V' },
			says: 'The same sound, 100 times bigger: now strong enough to drive a loudspeaker.'
		},
		{
			name: 'Local oscillator',
			inn: { kind: 'none', text: 'Nothing goes in.' },
			out: { kind: 'spec', segs: [[14.0, 14.8]], unit: 'MHz', lines: [LO_LINE], scale: [5, 400] },
			says: 'Nothing goes in: this box makes a single steady signal of its own, at 14.655 MHz.'
		}
	];
	const NAMES = ['Detector', 'Mixer', 'AF amplifier', 'Local oscillator', 'IF amplifier', 'RF amplifier', 'IF filter'];

	let current = $state<number | null>(null);
	let probed = $state<boolean[]>(PROBES.map(() => false));
	let named = $state<(string | null)[]>(PROBES.map(() => null));
	let checked = $state(false);

	const probedCount = $derived(probed.filter(Boolean).length);
	const allNamed = $derived(named.every(Boolean));
	const right = $derived(named.map((n, i) => n === PROBES[i].name));
	const allRight = $derived(checked && right.every(Boolean));

	function probe(i: number) {
		current = i;
		probed[i] = true;
	}
	function assign(name: string) {
		if (current === null) return;
		for (let i = 0; i < named.length; i++) if (named[i] === name) named[i] = null;
		named[current] = name;
		checked = false;
	}

	const MISSIONS = [
		{ id: 'probe', text: 'Probe all seven boxes: compare what goes in with what comes out.' },
		{ id: 'name', text: 'Name all seven boxes correctly, then press “Check names”.' }
	];
	const achieved = $derived({ probe: probedCount === PROBES.length, name: allRight });
	$effect(() => {
		if (achieved.probe && achieved.name) w.complete();
	});

	// mini display geometry
	const PW = 300;
	const AX = 122;
	const L0 = 14;
	const L1 = 290;
	function segX(segs: [number, number][], f: number): number | null {
		const gap = segs.length > 1 ? 18 : 0;
		const span = (L1 - L0 - gap * (segs.length - 1)) / segs.length;
		for (let k = 0; k < segs.length; k++) {
			const [a, b] = segs[k];
			if (f >= a - 1e-9 && f <= b + 1e-9) return L0 + k * (span + gap) + ((f - a) / (b - a)) * span;
		}
		return null;
	}
	function segBounds(segs: [number, number][]) {
		const gap = segs.length > 1 ? 18 : 0;
		const span = (L1 - L0 - gap * (segs.length - 1)) / segs.length;
		return segs.map(([a, b], k) => ({ a, b, x0: L0 + k * (span + gap), x1: L0 + k * (span + gap) + span }));
	}
	const p = $derived(current === null ? null : PROBES[current]);
	/** each line of a spectrum view with its x position and bar height (lines outside the axis are dropped) */
	function placed(v: View) {
		if (v.kind !== 'spec') return [];
		return v.lines.flatMap((l) => {
			const x = segX(v.segs, l.f);
			return x === null ? [] : [{ l, x, h: height(l.v, v.scale) }];
		});
	}
	const height = (v: number, [lo, hi]: [number, number]) => Math.max(4, Math.min(1, (Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * 86);
	const fmt = (f: number) => String(Number(f.toFixed(2)));
	const voice = (t: number) => Math.sin(2 * Math.PI * 300 * t) + 0.5 * Math.sin(2 * Math.PI * 750 * t + 1) + 0.3 * Math.sin(2 * Math.PI * 1250 * t + 2);
	const audioPath = (amp: number) => plotPath((t) => voice(t), 0, 0.01, (t) => L0 + (t / 0.01) * (L1 - L0), (v) => 66 - (v / 1.6) * 48 * amp, 400);

	const describeView = (v: View) =>
		v.kind === 'none'
			? v.text
			: v.kind === 'audio'
				? `an audio wave, ${v.tag}`
				: `${v.lines.length} signal${v.lines.length > 1 ? 's' : ''} at ${v.lines.map((l) => `${fmt(l.f)} ${v.unit}`).join(', ')}`;
</script>

{#snippet boxBtn(i: number)}
	<button
		class={['box', current === i && 'cur', probed[i] && 'seen', checked && named[i] && (right[i] ? 'right' : 'wrong')]}
		onclick={() => probe(i)}
		aria-pressed={current === i}
		aria-label="Box {i + 1}{named[i] ? `, named ${named[i]}` : ''}. Probe it."
	>
		<span class="qn mono">?{i + 1}</span>
		<span class="nm"><AbbrText text={named[i] ?? (probed[i] ? 'probed' : 'probe me')} interactive={false} /></span>
	</button>
{/snippet}

{#snippet display(v: View, title: string)}
	<figure class="disp">
		<figcaption class="cap">{title}</figcaption>
		<svg viewBox="0 0 {PW} 150" role="img" aria-label="{title}: {describeView(v)}">
			{#if v.kind === 'none'}
				<text x={PW / 2} y="70" class="none" text-anchor="middle">{v.text}</text>
			{:else if v.kind === 'audio'}
				<line x1={L0} y1="66" x2={L1} y2="66" class="axis" />
				<path d={audioPath(v.amp)} class="audio" />
				<text x={L0} y="136" class="tick">0 ms</text>
				<text x={L1} y="136" class="tick" text-anchor="end">10 ms</text>
				<text x={(L0 + L1) / 2} y="136" class="tick" text-anchor="middle">time →</text>
				<text x={L1} y="16" class="tag" text-anchor="end">{v.tag}</text>
			{:else}
				{#each segBounds(v.segs) as s, k (k)}
					<line x1={s.x0} y1={AX} x2={s.x1} y2={AX} class="axis" />
					<text x={s.x0} y={AX + 14} class="tick" text-anchor="start">{fmt(s.a)}</text>
					<text x={s.x1} y={AX + 14} class="tick" text-anchor="end">{fmt(s.b)}</text>
					{#if k > 0}<text x={s.x0 - 9} y={AX + 4} class="brk" text-anchor="middle">//</text>{/if}
				{/each}
				<text x={L1} y={AX + 27} class="tick" text-anchor="end">{v.unit}</text>
				<text x={L0} y="14" class="tick">level ↑</text>
				{#each placed(v) as { l, x, h }, k (k)}
					{#if l.lo}
						<line x1={x} y1={AX} x2={x} y2={AX - h} class="lo" />
					{:else}
						<rect x={x - 2.5} y={AX - h} width="5" height={h} rx="1.5" class="sig" />
					{/if}
					{#if l.tag}<text x={x} y={AX - h - 5} class={['tag', l.lo && 'lo-t']} text-anchor="middle">{l.tag}</text>{/if}
				{/each}
				{#if v.lines.some((l) => l.tag && !l.lo && /^\d+$/.test(l.tag))}<text x={L1} y="14" class="tick" text-anchor="end">bars in µV</text>{/if}
			{/if}
		</svg>
	</figure>
{/snippet}

<div class="mb">
	<p class="small muted intro">A receiver with its labels torn off. Click a box to probe it: you see the signals going in and coming out.</p>

	<div class="chain wide" role="group" aria-label="The receiver's boxes, in signal order">
		<span class="end" aria-hidden="true">antenna</span>
		{#each [0, 1, 2, 3, 4, 5] as i (i)}
			<span class="arr" aria-hidden="true">→</span>
			<div class={['slot', i === 1 && 'mix']}>
				{@render boxBtn(i)}
				{#if i === 1}
					<span class="up" aria-hidden="true">↑</span>
					{@render boxBtn(6)}
				{/if}
			</div>
		{/each}
		<span class="arr" aria-hidden="true">→</span>
		<span class="end" aria-hidden="true">speaker</span>
	</div>

	<div class="chain tall" role="group" aria-label="The receiver's boxes, in signal order">
		<span class="end" aria-hidden="true">antenna ↓</span>
		{#each [0, 1, 2, 3, 4, 5] as i (i)}
			<div class="trow">
				{@render boxBtn(i)}
				{#if i === 1}<span class="left" aria-hidden="true">←</span>{@render boxBtn(6)}{/if}
			</div>
			<span class="end" aria-hidden="true">↓</span>
		{/each}
		<span class="end" aria-hidden="true">speaker</span>
	</div>

	{#if current !== null && p}
		<div class="probe" aria-live="polite">
			<p class="small ptitle"><b>Probing box ?{current + 1}</b></p>
			<div class="disps">
				{@render display(p.inn, 'In')}
				{@render display(p.out, 'Out')}
			</div>
			<p class="small says">{p.says}</p>
			<div class="names" role="group" aria-label="Name box {current + 1}">
				<span class="small">This box is the…</span>
				{#each NAMES as n (n)}
					<button class={['chipb', named[current] === n && 'on']} onclick={() => assign(n)} aria-pressed={named[current] === n}><span><AbbrText text={n} interactive={false} /></span></button>
				{/each}
			</div>
		</div>
	{:else}
		<p class="small hint">Start with box ?1, right after the antenna.</p>
	{/if}

	<div class="row" style="--gap: 0.5rem; margin-top: 0.6rem">
		<button class="btn small primary" onclick={() => (checked = true)} disabled={!allNamed}>Check names</button>
		<span class="small muted">Probed {probedCount}/7 · named {named.filter(Boolean).length}/7</span>
	</div>
	{#if checked}
		<p class={['small', 'verdict', allRight ? 'good' : 'bad']} aria-live="polite">
			{#if allRight}
				✓ All seven right. That is a superhet: <AbbrText text="RF amplifier, mixer with its local oscillator, IF filter, IF amplifier, detector, AF amplifier." />
			{:else}
				{right.filter((r) => !r).length} not right yet (marked in red). Probe each one again: what changed between In and Out?
			{/if}
		</p>
	{/if}

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id as 'probe' | 'name'] }}>
				<span aria-hidden="true">{achieved[m.id as 'probe' | 'name'] ? '✓' : '○'}</span>
				{m.text}{m.id === 'probe' ? ` (${probedCount}/7)` : ''}
			</li>
		{/each}
	</ul>
</div>

<style>
	.intro {
		margin: 0 0 0.6rem;
	}
	.chain.wide {
		display: flex;
		align-items: flex-start;
		gap: 0.25rem;
	}
	.chain.tall {
		display: none;
	}
	.slot {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.15rem;
		flex: 1 1 0;
		min-width: 0;
	}
	.arr,
	.end {
		color: var(--muted);
		font-size: 0.78rem;
		font-weight: 600;
		padding-top: 0.9rem;
	}
	.arr {
		font-size: 1rem;
		padding-top: 0.75rem;
	}
	.up {
		color: var(--muted);
		line-height: 1;
	}
	.box {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		padding: 0.35rem 0.25rem;
		border: 1.5px solid var(--line-strong);
		border-radius: 8px;
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
		font: inherit;
		min-height: 3.3rem;
	}
	.box:hover {
		border-color: var(--ink-2);
	}
	.box.seen {
		background: var(--surface-2);
	}
	.box.cur {
		border-color: var(--accent);
		box-shadow: 0 0 0 3px var(--accent-soft);
	}
	.box.right {
		background: var(--ok-soft);
		border-color: var(--ok);
	}
	.box.wrong {
		background: var(--bad-soft);
		border-color: var(--bad);
	}
	.qn {
		font-weight: 800;
		font-size: 1rem;
	}
	.nm {
		font-size: 0.72rem;
		line-height: 1.15;
		color: var(--ink-2);
		text-align: center;
	}
	.probe {
		margin-top: 0.8rem;
		padding: 0.6rem;
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
	}
	.ptitle {
		margin: 0 0 0.4rem;
	}
	.disps {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
	}
	.disp {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.4rem;
	}
	.cap {
		font-size: 0.72rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
	}
	.disp svg {
		width: 100%;
		display: block;
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.tick {
		font: 600 11px var(--font-mono);
		fill: var(--muted);
	}
	.brk {
		font: 700 12px var(--font-mono);
		fill: var(--muted);
	}
	.sig {
		fill: var(--series);
	}
	.lo {
		stroke: var(--series-2);
		stroke-width: 2.5;
		stroke-dasharray: 5 3;
	}
	.tag {
		font: 700 11px var(--font-mono);
		fill: var(--ink);
	}
	.lo-t {
		fill: var(--series-2);
	}
	.audio {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
	}
	.none {
		font: 600 14px var(--font-sans);
		fill: var(--muted);
	}
	.says {
		margin: 0.5rem 0;
		padding: 0.4rem 0.6rem;
		background: var(--info-soft);
		border-radius: var(--radius-sm);
	}
	.names {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem;
	}
	.chipb {
		padding: 0.25rem 0.6rem;
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		background: var(--surface);
		color: var(--ink);
		font: 600 0.82rem var(--font-sans);
		cursor: pointer;
	}
	.chipb.on {
		background: var(--accent-soft);
		border-color: var(--accent);
		box-shadow: inset 0 0 0 1px var(--accent);
		color: var(--accent-ink);
		font-weight: 800;
	}
	.hint {
		margin: 0.6rem 0 0;
		color: var(--muted);
	}
	.verdict {
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
	}
	.verdict.good {
		background: var(--ok-soft);
	}
	.verdict.bad {
		background: var(--bad-soft);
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
		.chain.wide {
			display: none;
		}
		.chain.tall {
			display: flex;
			flex-direction: column;
			align-items: stretch;
			gap: 0.15rem;
		}
		.chain.tall .end {
			padding: 0;
			text-align: center;
			width: 50%;
		}
		.trow {
			display: grid;
			grid-template-columns: 1fr 1.5rem 1fr;
			align-items: center;
		}
		.trow > .box:first-child {
			grid-column: 1;
		}
		.left {
			text-align: center;
			color: var(--muted);
		}
		.disps {
			grid-template-columns: 1fr;
		}
	}
</style>
