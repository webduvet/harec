<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { twoTone, isOverdriven, isSneaky, isLoudAndClean, TWO_TONE_LIMIT, TONE1, TONE2 } from '#lib/waves/measurements-envelope';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	let drive = $state(60);
	const r = $derived(twoTone(drive));

	// ── scope: about three humps of the envelope ──────────────────────────────
	const SW = 300;
	const SH = 200;
	const SX0 = 10;
	const SY0 = 10;
	const SWD = 280;
	const SHD = 176;
	const SMID = SY0 + SHD / 2;
	const FULL = 1.65; // envelope value at the top of the screen
	const T_MS = 2.5;
	const SX = (t: number) => SX0 + (t / T_MS) * SWD;
	const SY = (v: number) => SMID - (v / FULL) * (SHD / 2);
	const f1 = (n: number) => n.toFixed(1);

	const scope = $derived.by(() => {
		const rf: string[] = [];
		const top: string[] = [];
		const idealTop: string[] = [];
		const N = 900;
		for (let i = 0; i <= N; i++) {
			const t = (i / N) * T_MS;
			const e = r.envAt(t);
			// the RF band: 66 cycles across, flipping phase at each null like a real two-tone signal
			const sign = Math.cos(Math.PI * (TONE2 - TONE1) * t) >= 0 ? 1 : -1;
			rf.push(`${f1(SX(t))},${f1(SY(e * sign * Math.sin(2 * Math.PI * 26.4 * t)))}`);
		}
		for (let i = 0; i <= 250; i++) {
			const t = (i / 250) * T_MS;
			top.push(`${f1(SX(t))},${f1(SY(r.envAt(t)))}`);
			idealTop.push(`${f1(SX(t))},${f1(SY(r.idealAt(t)))}`);
		}
		const bot = top.map((p) => {
			const [x, y] = p.split(',').map(Number);
			return `${x},${f1(2 * SMID - y)}`;
		});
		return { rf: rf.join(' '), top: top.join(' '), bot: bot.join(' '), ideal: idealTop.join(' '), band: `${top.join(' ')} ${bot.reverse().join(' ')}` };
	});

	// ── analyser ─────────────────────────────────────────────────────────────
	const AW = 300;
	const AH = 200;
	const AX = (f: number) => 36 + ((f + 2.5) / 7.5) * 254;
	// the plot runs from y = 30 (0 dB) down to the base line at 166 (−60 dB); the channel label sits above it
	const ATOP = 30;
	const ABASE = 166;
	const AY = (db: number) => ATOP + (Math.min(0, Math.max(-60, db)) / -60) * (ABASE - ATOP);
	const HZ = (k: number) => Math.round(k * 1000);
	/** a whole number of decibels with a proper minus sign */
	const dB = (x: number) => String(Math.round(x)).replace('-', '−');
	const explain = (f: number, order: number) => {
		if (order === 0) return `${HZ(f)} Hz: one of the two test tones`;
		const a = order === 3 ? 2 : 3;
		const b = order === 3 ? 1 : 2;
		const [hi, lo] = f > TONE2 ? [TONE2, TONE1] : [TONE1, TONE2];
		return `${a} × ${HZ(hi)} − ${b} × ${HZ(lo)} = ${HZ(f)} Hz: a new frequency the transmitter invented`;
	};

	const MISSIONS = [
		{ id: 'over', text: 'Overdrive it: push the drive until the tops are squashed by 25\u00a0% or more.', test: () => isOverdriven(r) },
		{
			id: 'sneaky',
			text: 'Sneaky zone: the scope still looks almost fine (tops squashed by less than 10\u00a0%), but the analyser shows a 3rd-order product above the −35\u00a0dB line.',
			test: () => isSneaky(r)
		},
		{
			id: 'clean',
			text: 'Loud but clean: output peaks reach at least 75\u00a0% of the maximum, and every product stays at least 35\u00a0dB below the tones.',
			test: () => isLoudAndClean(r)
		}
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const status = $derived.by(() => {
		if (isOverdriven(r)) return { kind: 'bad', text: 'Overdriven: the tops are flat and the analyser is full of new frequencies spilling out of your channel. That is splatter.' };
		if (isSneaky(r))
			return { kind: 'warn', text: 'Sneaky! The scope picture still looks nearly round, but the analyser already shows 3rd-order products above −35\u00a0dB. Back the drive off a little.' };
		if (r.squash >= 0.1) return { kind: 'warn', text: 'The tops are starting to flatten, and the products are climbing.' };
		if (isLoudAndClean(r))
			return r.worst <= TWO_TONE_LIMIT - 6
				? { kind: 'good', text: 'Loud and clean: high output, and every product is well below the −35\u00a0dB line. This is the drive level you want.' }
				: {
						kind: 'good',
						text: `Loud and clean, just: high output, and the worst product (${dB(r.worst)}\u00a0dB) is only just under the −35\u00a0dB line. This is about the most drive you can use.`
					};
		return { kind: 'info', text: 'Clean, but quiet: the output peaks are well below the amplifier’s maximum. You could turn the drive up.' };
	});
	const pct = (x: number) => `${Math.max(0, Math.round(x * 100))}\u00a0%`;
</script>

<div class="tt">
	<div class="chain small" aria-label="Test set-up">
		<span class="blk">Signal generator<br /><b class="mono">{HZ(TONE1)} Hz + {HZ(TONE2)} Hz</b></span>
		<span class="arr" aria-hidden="true">→</span>
		<span class="blk hl"><Abbr t="SSB" /> transmitter<br /><b>under test</b></span>
		<span class="arr" aria-hidden="true">→</span>
		<span class="blk">Dummy load<br /><b class="mono">50 Ω</b></span>
		<span class="arr" aria-hidden="true">→</span>
		<span class="blk">Scope and<br />spectrum analyser</span>
	</div>

	<!-- on a phone the slider sits between the scope and the analyser, so both stay in view while you drive -->
	<div class="panels">
		<label class="drive">
			<span class="small">Drive (mic gain) <b class="mono">{drive}&nbsp;%</b></span>
			<input type="range" min="20" max="160" step="1" bind:value={drive} aria-label="Drive level in percent" />
		</label>
		<figure class="scope">
			<figcaption class="cap">Oscilloscope: the envelope (time domain)</figcaption>
			<svg viewBox="0 0 {SW} {SH}" role="img" aria-label="Scope: two-tone envelope, tops squashed by {pct(r.squash)}.">
				<rect x={SX0 - 4} y={SY0 - 4} width={SWD + 8} height={SHD + 8} rx="8" class="night" />
				{#each Array.from({ length: 11 }, (_, i) => i) as i (i)}
					<line x1={SX0 + i * 28} y1={SY0} x2={SX0 + i * 28} y2={SY0 + SHD} class="grid" />
				{/each}
				{#each Array.from({ length: 9 }, (_, j) => j) as j (j)}
					<line x1={SX0} y1={SY0 + j * 22} x2={SX0 + SWD} y2={SY0 + j * 22} class="grid" />
				{/each}
				<polygon points={scope.band} class="band" />
				<polyline points={scope.rf} class="rf" />
				<polyline points={scope.ideal} class="ideal" />
				<polyline points={scope.top} class="env" />
				<polyline points={scope.bot} class="env" />
				<line x1={SX0} y1={SY(1)} x2={SX0 + SWD} y2={SY(1)} class="max" />
				<text x={SX0 + SWD - 4} y={SY(1) - 5} text-anchor="end" class="max-t">amplifier maximum</text>
			</svg>
			<p class="tiny legend">
				<span class="lg"><span class="sw env-k"></span> output envelope</span>
				<span class="lg"><span class="sw ideal-k"></span> what a perfect amplifier would give</span>
			</p>
			<p class="small readout">Tops squashed by <b class="mono">{pct(r.squash)}</b> · output peak <b class="mono">{pct(r.peak)}</b> of maximum</p>
		</figure>
		<figure class="an">
			<figcaption class="cap">Spectrum analyser (frequency domain)</figcaption>
			<svg viewBox="0 0 {AW} {AH}" role="img" aria-label="Analyser: tones at {HZ(TONE1)} and {HZ(TONE2)} hertz; worst distortion product {dB(r.worst)} decibels.">
				<rect x={AX(0.3)} y={ATOP} width={AX(2.7) - AX(0.3)} height={ABASE - ATOP} class="chan" />
				<text x={(AX(0.3) + AX(2.7)) / 2} y="11" text-anchor="middle" class="chan-t">your SSB channel</text>
				{#each [0, -10, -20, -30, -40, -50, -60] as d (d)}
					<line x1="36" y1={AY(d)} x2="290" y2={AY(d)} class="agrid" />
					<text x="32" y={AY(d) + 4} text-anchor="end" class="tick">{d}</text>
				{/each}
				<line x1="36" y1={AY(TWO_TONE_LIMIT)} x2="290" y2={AY(TWO_TONE_LIMIT)} class="limit" />
				<!-- the label sits in the gap between tone 2 and the upper 3rd-order product, where no bar label can land on it -->
				<text x={AX(2.5)} y={AY(TWO_TONE_LIMIT) - 4} text-anchor="middle" class="limit-t">−35&nbsp;dB</text>
				{#each [-2, -1, 0, 1, 2, 3, 4, 5] as f (f)}
					<text x={AX(f)} y="180" text-anchor="middle" class="tick">{f}</text>
				{/each}
				<text x="163" y="196" text-anchor="middle" class="tick">offset from the carrier (kHz)</text>
				<text x="8" y="90" text-anchor="middle" class="tick" transform="rotate(-90 8 90)">level (dB)</text>
				{#each r.products as p (p.f)}
					{#if p.dB > -60}
						<g>
							<title>{explain(p.f, p.order)}</title>
							<line x1={AX(p.f)} y1={ABASE} x2={AX(p.f)} y2={AY(p.dB)} class={p.order ? 'prod' : 'tone'} />
							<text x={AX(p.f)} y={AY(p.dB) - 5} text-anchor="middle" class={p.order ? 'prod-t' : 'tone-t'}>{p.order === 3 ? '3rd' : p.order === 5 ? '5th' : p.f === TONE1 ? 'tone 1' : 'tone 2'}</text>
						</g>
					{/if}
				{/each}
			</svg>
			<p class="small readout">Worst product: <b class="mono">{r.worst > -60 ? `${dB(r.worst)}\u00a0dB` : 'below −60 dB'}</b> <span class="muted"><AbbrText text="(every 10 dB down = 10 × less power)" /></span></p>
		</figure>
	</div>
	<p class={['small', 'status', status.kind]} aria-live="polite">{status.text}</p>
	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.chain {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
		margin-bottom: 0.6rem;
	}
	.blk {
		border: 1px solid var(--line-strong);
		background: var(--surface-2);
		border-radius: 8px;
		padding: 0.3rem 0.55rem;
		line-height: 1.25;
	}
	.blk.hl {
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.arr {
		color: var(--muted);
		font-weight: 700;
	}
	.drive {
		grid-area: drive;
		display: flex;
		flex-direction: column;
		max-width: 420px;
	}
	.panels {
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-template-areas: 'drive drive' 'scope an';
		gap: 0.8rem;
	}
	.scope {
		grid-area: scope;
	}
	.an {
		grid-area: an;
	}
	figure {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	.cap {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
		margin-bottom: 0.3rem;
	}
	svg {
		width: 100%;
		display: block;
	}
	.night {
		fill: var(--night);
	}
	.grid {
		stroke: #fff;
		stroke-opacity: 0.12;
	}
	.band {
		fill: var(--glow);
		fill-opacity: 0.2;
	}
	.rf {
		fill: none;
		stroke: var(--glow);
		stroke-width: 0.9;
	}
	.env {
		fill: none;
		stroke: #7fd3ff;
		stroke-width: 2;
		stroke-dasharray: 5 3;
	}
	.ideal {
		fill: none;
		stroke: #fff;
		stroke-opacity: 0.55;
		stroke-width: 1.2;
		stroke-dasharray: 2 3;
	}
	.max {
		stroke: #ff6b6b;
		stroke-width: 1.5;
		stroke-dasharray: 6 4;
	}
	.max-t {
		font: 700 10px var(--font-sans);
		fill: #ff8a8a;
		paint-order: stroke;
		stroke: var(--night);
		stroke-width: 3px;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.2rem 0.9rem;
		margin: 0.3rem 0 0;
		color: var(--muted);
	}
	.lg {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		white-space: nowrap;
	}
	.sw {
		display: inline-block;
		width: 18px;
		height: 0;
	}
	.env-k {
		border-top: 2px dashed #3a9fd8;
	}
	.ideal-k {
		border-top: 2px dotted var(--ink-2);
	}
	.readout {
		margin: 0.3rem 0 0;
	}
	.chan {
		fill: var(--ok-soft);
	}
	.chan-t {
		font: 700 9.5px var(--font-sans);
		fill: var(--ok);
	}
	.agrid {
		stroke: var(--line);
	}
	.tick {
		font: 600 9.5px var(--font-mono);
		fill: var(--muted);
	}
	.limit {
		stroke: var(--bad);
		stroke-width: 1.2;
		stroke-dasharray: 5 4;
	}
	.limit-t {
		font: 700 9.5px var(--font-sans);
		fill: var(--bad);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.tone {
		stroke: var(--series);
		stroke-width: 4;
	}
	.prod {
		stroke: var(--series-2);
		stroke-width: 4;
	}
	.tone-t {
		font: 700 9.5px var(--font-sans);
		fill: var(--series);
	}
	.prod-t {
		font: 700 9.5px var(--font-sans);
		fill: var(--series-2);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.status.warn {
		background: var(--accent-soft);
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
		.panels {
			grid-template-columns: 1fr;
			grid-template-areas: 'scope' 'drive' 'an';
		}
		.drive {
			max-width: none;
			background: var(--surface-2);
			border-radius: var(--radius-sm);
			padding: 0.4rem 0.6rem;
		}
	}
</style>
