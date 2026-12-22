<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { PLAN_80_DETAILED, COA_80, rowsAt80, khz } from '#lib/content/data/bandplans';

	const w = useWidget();
	const uid = $props.id();
	const LO = 3500;
	const HI = 3800;
	// a narrower viewBox on a phone, so the labels keep a readable size
	let wrapW = $state(640);
	const compact = $derived(wrapW < 560);
	const VW = $derived(compact ? 360 : 640);
	/** height of the drawing: on a phone the centre-of-activity labels need three rows above the strip */
	const VH = $derived(compact ? 136 : 128);
	const X = (k: number) => 20 + ((k - LO) * (VW - 40)) / (HI - LO);
	const SY = $derived(compact ? 52 : 44); // strip top
	const SH = 40;

	let c = $state(3500);
	const set = (v: number) => (c = Math.max(LO, Math.min(HI, Math.round(v))));
	/** a move by hand: the last verdict was about the old spot */
	const move = (v: number) => {
		set(v);
		result = null;
	};
	const rows = $derived(rowsAt80(c));
	const bw = $derived(rows.length ? Math.max(...rows.map((r) => r.bw)) : 0);

	// strip segments by maximum bandwidth (3600–3620 lies inside 3600–3650, so draw from 3600 up as one colour)
	const SEGS = [
		{ lo: 3500, hi: 3570, bw: 200 },
		{ lo: 3570, hi: 3580, bw: 200 },
		{ lo: 3580, hi: 3600, bw: 500 },
		{ lo: 3600, hi: 3800, bw: 2700 }
	];
	const FILL: Record<number, string> = { 200: 'var(--series-soft)', 500: 'var(--ok-soft)', 2700: 'var(--accent-soft)' };
	// two staggered rows of tick labels; fewer on a phone
	const TICKS_A = $derived(compact ? [3500, 3580, 3650, 3775] : [3500, 3560, 3580, 3600, 3650, 3775]);
	const TICKS_B = $derived(compact ? [3570, 3600, 3700, 3800] : [3510, 3570, 3590, 3620, 3700, 3800]);
	const DIVIDERS = [3510, 3560, 3570, 3580, 3590, 3600, 3620, 3650, 3700, 3775];
	type PinLabel = { text: string; anchor: 'start' | 'middle' | 'end'; dx: number; y: number };
	const PIN_WIDE: Record<number, PinLabel> = {
		3555: { text: 'QRS', anchor: 'end', dx: -3, y: 28 },
		3560: { text: 'QRP', anchor: 'start', dx: 3, y: 28 },
		3630: { text: 'digital voice', anchor: 'middle', dx: 0, y: 28 },
		3690: { text: 'SSB QRP', anchor: 'middle', dx: 0, y: 28 },
		3735: { text: 'image', anchor: 'middle', dx: 0, y: 28 },
		3760: { text: 'Region 1 emergency', anchor: 'start', dx: -6, y: 14 }
	};
	/** on a phone: three rows, so no label touches another or a pin line */
	const PIN_COMPACT: Record<number, PinLabel> = {
		3555: { text: 'QRS', anchor: 'end', dx: -3, y: 42 },
		3560: { text: 'QRP', anchor: 'start', dx: 3, y: 42 },
		3630: { text: 'digital voice', anchor: 'middle', dx: 0, y: 27 },
		3690: { text: 'SSB QRP', anchor: 'middle', dx: 0, y: 42 },
		3735: { text: 'image', anchor: 'middle', dx: 0, y: 27 },
		3760: { text: 'Region 1 emergency', anchor: 'end', dx: 6, y: 12 }
	};
	const PINS = $derived(COA_80.map((p) => ({ f: p.f, ...(compact ? PIN_COMPACT : PIN_WIDE)[p.f] })));
	const coaIn = (lo: number, hi: number) => COA_80.filter((p) => p.f >= lo && p.f < hi);

	interface Mission {
		text: string;
		judge: (k: number) => { ok: boolean; say: string };
	}
	const MISSIONS: Mission[] = [
		{
			text: 'Put the cursor where slow-Morse (QRS) learners gather.',
			judge: (k) =>
				k >= 3553 && k <= 3557
					? { ok: true, say: '3 555 kHz: the CW QRS centre of activity. Slow Morse gathers around here.' }
					: k >= 3558 && k <= 3562
						? { ok: false, say: 'That’s the QRP (low-power) centre at 3 560 kHz. Slow Morse is right next door.' }
						: { ok: false, say: 'Look for the QRS pin above the strip, or the QRS line in the usage column.' }
		},
		{
			text: 'Find a frequency below 3 600 kHz where a 500 Hz-wide data signal is allowed.',
			judge: (k) =>
				k > 3580 && k < 3600
					? { ok: true, say: `${khz(k)} kHz: narrow band modes, max bandwidth 500 Hz. Your 500 Hz data signal fits.` }
					: k === 3580
						? { ok: false, say: `Right on the ${khz(3580)} kHz line: half of a 500 Hz signal centred here would hang into the 200 Hz segment below. Move up a little.` }
						: k >= 3570 && k < 3580
							? { ok: false, say: 'Data is allowed here, but the max bandwidth is only 200 Hz: a 500 Hz signal is too wide.' }
							: k < 3570
								? { ok: false, say: 'This part is for CW only: no data signals.' }
								: { ok: false, say: `Data would be fine here, but the mission says below ${khz(3600)} kHz.` }
		},
		{
			text: 'Where should a long-distance voice (SSB) contact with another continent go?',
			judge: (k) =>
				k >= 3778
					? { ok: true, say: `${khz(3775)}–${khz(3800)} kHz: all modes, with priority for intercontinental operation. Leave it for long-distance contacts.` }
					: k >= 3775
						? { ok: false, say: `Right segment, but too close to its bottom edge: an SSB voice signal is about 2.7 kHz wide, so part of it could spill below ${khz(3775)} kHz. Move up a few kHz.` }
						: k < 3510
						? { ok: false, say: 'Intercontinental priority, yes, but this strip is CW only. Voice needs an all-modes segment.' }
						: { ok: false, say: 'Look in the usage column for “priority for intercontinental operation” in an all-modes segment.' }
		},
		{
			text: 'Find the lowest segment wide enough for a 2.7 kHz SSB voice signal.',
			judge: (k) => {
				const b = Math.max(0, ...rowsAt80(k).map((r) => r.bw));
				if (k >= 3603 && k < 3650) return { ok: true, say: `${khz(3600)}–${khz(3650)} kHz: the first segment with a max bandwidth of 2 700 Hz = 2.7 kHz.` };
				if (k >= 3600 && k < 3603)
					return { ok: false, say: `Right segment, but right against its bottom edge: a 2.7 kHz voice signal could spill below ${khz(3600)} kHz. Move up a few kHz (a later block shows exactly how far).` };
				if (b >= 2700) return { ok: false, say: '2.7 kHz fits here, but there is a lower segment that allows it too.' };
				return { ok: false, say: `The max bandwidth here is only ${b} Hz: far too narrow for 2 700 Hz of voice.` };
			}
		}
	];
	let step = $state(0);
	let result = $state<{ ok: boolean; say: string } | null>(null);
	const done = $derived(step >= MISSIONS.length);

	function answer() {
		if (done) return;
		const r = MISSIONS[step].judge(c);
		result = r;
		if (r.ok) {
			step++;
			if (step >= MISSIONS.length) w.complete();
		}
	}

	let svg: SVGSVGElement | undefined = $state();
	let dragging = false;
	function pointTo(e: PointerEvent) {
		if (!svg) return;
		const r = svg.getBoundingClientRect();
		const x = ((e.clientX - r.left) / r.width) * VW;
		move(LO + ((x - 20) * (HI - LO)) / (VW - 40));
	}
</script>

<div class="pr" bind:clientWidth={wrapW}>
	{#if !done}
		<p class="mission"><span class="eyebrow">Mission {step + 1} of {MISSIONS.length}</span> <AbbrText text={MISSIONS[step].text} /></p>
	{:else}
		<p class="mission done">All four missions done: you can read a band plan.</p>
	{/if}

	<svg
		bind:this={svg}
		viewBox="0 0 {VW} {VH}"
		class={{ compact }}
		role="img"
		aria-label="80 metre band plan from 3500 to 3800 kilohertz, coloured by maximum bandwidth. Cursor at {c} kilohertz, where the maximum bandwidth is {bw} hertz."
	>
		<defs>
			<pattern id="{uid}-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
				<line x1="0" y1="0" x2="0" y2="6" stroke="var(--ok)" stroke-width="1.2" stroke-opacity="0.45" />
			</pattern>
		</defs>
		{#each SEGS as s (s.lo)}
			<rect x={X(s.lo)} y={SY} width={X(s.hi) - X(s.lo)} height={SH} fill={FILL[s.bw]} />
			{#if s.bw === 500}<rect x={X(s.lo)} y={SY} width={X(s.hi) - X(s.lo)} height={SH} fill="url(#{uid}-h)" />{/if}
		{/each}
		{#each DIVIDERS as d (d)}<line x1={X(d)} y1={SY} x2={X(d)} y2={SY + SH} class="div" />{/each}
		<rect x={X(LO)} y={SY} width={X(HI) - X(LO)} height={SH} class="frame" />
		<text x={X(3535)} y={SY + 25} class="zl" text-anchor="middle">CW</text>
		<text x={X(3700)} y={SY + 25} class="zl" text-anchor="middle">all modes</text>
		{#each PINS as p (p.f)}
			<line x1={X(p.f)} y1={p.y + 3} x2={X(p.f)} y2={SY} class="pin" />
			<circle cx={X(p.f)} cy={SY} r="2.5" class="pin-dot" />
			<text x={X(p.f) + p.dx} y={p.y} text-anchor={p.anchor} class="pl">{p.text}</text>
		{/each}
		{#each TICKS_A as k (k)}
			<line x1={X(k)} y1={SY + SH} x2={X(k)} y2={SY + SH + 6} class="tk" />
			<text x={X(k)} y={SY + SH + 17} text-anchor="middle" class="tl">{k}</text>
		{/each}
		{#each TICKS_B as k (k)}
			<line x1={X(k)} y1={SY + SH} x2={X(k)} y2={SY + SH + 20} class="tk" />
			<text x={X(k)} y={SY + SH + 31} text-anchor={k === 3800 ? 'end' : 'middle'} dx={k === 3800 ? 8 : 0} class="tl">{k}</text>
		{/each}
		<text x={VW - 4} y={SY + SH + 17} text-anchor="end" class="unit">kHz</text>
		<line x1={X(c)} y1={SY - 6} x2={X(c)} y2={SY + SH + 2} class="cursor" />
		<path d="M{X(c) - 6} {SY + SH + 9} L{X(c) + 6} {SY + SH + 9} L{X(c)} {SY + SH + 1} Z" class="cursor-head" />
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<rect
			x="10"
			y="0"
			width={VW - 20}
			height={VH}
			fill="transparent"
			class="hit"
			onpointerdown={(e) => {
				dragging = true;
				(e.currentTarget as Element).setPointerCapture(e.pointerId);
				pointTo(e);
			}}
			onpointermove={(e) => dragging && pointTo(e)}
			onpointerup={() => (dragging = false)}
		/>
	</svg>
	<p class="tiny muted legend">
		<span class="li"><span class="sw" style:background="var(--series-soft)"></span> max 200 Hz</span>
		<span class="li"><span class="sw hatch" style:background="var(--ok-soft)"></span> max 500 Hz</span>
		<span class="li"><span class="sw" style:background="var(--accent-soft)"></span> max 2 700 Hz</span>
		<span class="li"><span class="dot"></span> centre of activity</span>
	</p>

	<div class="ctl">
		<div class="row" style="--gap: 0.3rem">
			<button class="btn small" onclick={() => move(c - 5)} aria-label="Down 5 kHz">−5</button>
			<button class="btn small" onclick={() => move(c - 1)} aria-label="Down 1 kHz">−1</button>
			<input type="range" min={LO} max={HI} step="1" value={c} oninput={(e) => move(+e.currentTarget.value)} aria-label="Cursor frequency in kHz" />
			<button class="btn small" onclick={() => move(c + 1)} aria-label="Up 1 kHz">+1</button>
			<button class="btn small" onclick={() => move(c + 5)} aria-label="Up 5 kHz">+5</button>
		</div>
		<p class="readout mono" aria-live="polite">
			<b>{khz(c)} kHz</b> = {(c / 1000).toFixed(3)} MHz · max bandwidth here <b>{bw} Hz</b>
		</p>
	</div>

	<div class="row" style="--gap: 0.6rem">
		<button class="btn small primary" onclick={answer} disabled={done}>This is my answer</button>
		{#if result}<span class={['small', result.ok ? 'good' : 'bad']} aria-live="polite">{result.ok ? '✓' : '✗'} <AbbrText text={result.say} /></span>{/if}
	</div>

	<div class="tablewrap">
		<table class="plan">
			<caption class="small">IARU Region 1 band plan, band <b class="mono">3,5 MHz</b> (the whole 80 m band)</caption>
			<thead>
				<tr><th>Segment (kHz)</th><th>Max <abbr title="bandwidth: how wide a signal is">bw</abbr> (Hz)</th><th class="mode">Mode</th><th>Usage and centres of activity</th></tr>
			</thead>
			<tbody>
				{#each PLAN_80_DETAILED as r, i (i)}
					<tr class={[rows.includes(r) && 'here', r.bw === 200 ? 'b200' : r.bw === 500 ? 'b500' : 'b2700']}>
						<td class="mono nowrap">
							<button
								class="seg"
								onclick={() => move(r.lo)}
								title="Move the cursor to {r.lo} kHz">{r.lo}–{r.hi}</button
							>
						</td>
						<td class="mono">{r.bw}</td>
						<td class="mode"><AbbrText text={r.mode} /></td>
						<td>
							<span class="mode-inline"><AbbrText text={r.mode} /></span><AbbrText text={r.usage} />{#each coaIn(r.lo, r.hi) as p (p.f)}<span class="coa"><b class="mono">{p.f}</b>: <AbbrText text={p.what} /></span>{/each}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<ul class="missions">
		{#each MISSIONS as m, i (i)}
			<li class={{ done: i < step, now: i === step }}><span aria-hidden="true">{i < step ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.mission {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		margin: 0 0 0.5rem;
		font-weight: 600;
	}
	.mission .eyebrow {
		display: block;
	}
	.mission.done {
		background: var(--ok-soft);
		color: var(--ok);
	}
	svg {
		width: 100%;
		display: block;
		touch-action: none;
		user-select: none;
	}
	.hit {
		cursor: ew-resize;
	}
	.frame {
		fill: none;
		stroke: var(--line-strong);
	}
	.div {
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.zl {
		font: 700 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.pin {
		stroke: var(--ink-2);
		stroke-width: 1;
	}
	.pin-dot {
		fill: var(--ink);
	}
	.pl {
		font: 600 10px var(--font-sans);
		fill: var(--ink);
	}
	.compact .pl {
		font-size: 12px;
	}
	.compact .tl,
	.compact .unit {
		font-size: 11px;
	}
	.compact .zl {
		font-size: 13px;
	}
	.tk {
		stroke: var(--line-strong);
	}
	.tl {
		font: 600 10px var(--font-mono);
		fill: var(--ink-2);
	}
	.unit {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.cursor {
		stroke: var(--series-2);
		stroke-width: 2.5;
	}
	.cursor-head {
		fill: var(--series-2);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem 0.6rem;
		align-items: center;
		margin: 0.2rem 0 0.5rem;
	}
	.li {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		white-space: nowrap;
	}
	.sw {
		display: inline-block;
		width: 16px;
		height: 11px;
		border: 1px solid var(--line-strong);
		border-radius: 2px;
		margin-left: 0.3rem;
	}
	.sw.hatch {
		background-image: repeating-linear-gradient(45deg, transparent 0 3px, color-mix(in srgb, var(--ok) 45%, transparent) 3px 4px) !important;
	}
	.dot {
		display: inline-block;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--ink);
		margin-left: 0.3rem;
	}
	.ctl {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 1rem;
		margin-bottom: 0.5rem;
	}
	.ctl input[type='range'] {
		width: 180px;
	}
	.readout {
		margin: 0;
		font-size: 0.9rem;
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
	}
	.mode-inline {
		display: none;
	}
	@media (max-width: 560px) {
		.plan .mode {
			display: none;
		}
		.mode-inline {
			display: block;
			font-weight: 700;
			font-size: 0.78rem;
			text-transform: uppercase;
			letter-spacing: 0.04em;
			color: var(--ink-2);
		}
	}
	.tablewrap {
		overflow-x: auto;
		margin-top: 0.7rem;
	}
	.plan {
		font-size: 0.82rem;
		margin: 0;
	}
	.plan caption {
		text-align: left;
		padding-bottom: 0.3rem;
		color: var(--ink-2);
	}
	.plan th {
		font-size: 0.72rem;
		/* keep unit symbols as written: kHz, not KHZ */
		text-transform: none;
		letter-spacing: 0;
	}
	.plan td {
		padding: 0.3rem 0.5rem;
	}
	.seg {
		font: inherit;
		color: var(--info);
		background: none;
		border: 0;
		padding: 0;
		cursor: pointer;
		text-decoration: underline dotted;
		text-underline-offset: 3px;
	}
	.plan tr td:first-child {
		border-left: 6px solid transparent;
	}
	.plan tr.b200 td:first-child {
		border-left-color: var(--series-soft);
	}
	.plan tr.b500 td:first-child {
		border-left-color: var(--ok-soft);
	}
	.plan tr.b2700 td:first-child {
		border-left-color: var(--accent-soft);
	}
	.plan tr.here td {
		background: color-mix(in srgb, var(--series-2) 16%, transparent);
		font-weight: 600;
	}
	.nowrap {
		white-space: nowrap;
	}
	.coa {
		display: block;
		font-size: 0.78rem;
		color: var(--ink-2);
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
	.missions li.now {
		font-weight: 600;
	}
</style>
