<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { analyse, lpfLoss, sat, worstProduct, TONES, WIDTH_DB } from '#lib/waves/emc-amp';
	import { BANDS } from '#lib/content/data/bands';
	import { SERVICES } from '#lib/content/data/emc-services';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();
	/** phones show the panels at about half size: bigger text (see the styles), more room for it, fewer labels */
	const narrow = useNarrow();
	const F0 = 21.2;
	let drive = $state(30);
	let filter = $state(false);
	let answer = $state<'harm' | 'splat' | null>(null);

	const r = $derived(analyse(drive));
	const worst = $derived(worstProduct(r));
	const clean = $derived(worst <= WIDTH_DB);
	const ordinal = (n: number) => (n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

	// ── panel 1: one beat of the output, RF drawn as 30 stylised cycles ──
	const W1 = $derived(narrow.on ? { x0: 44, x1: 588, mid: 86, amp: 50, head: 22, tick: 160, h: 166 } : { x0: 44, x1: 588, mid: 70, amp: 50, head: 14, tick: 134, h: 140 });
	const BEAT_MS = 1 / 1.2; // two tones 1.2 kHz apart beat 1200 times a second
	const wave = $derived.by(() => {
		const N = 900;
		const pts: { x: number; y: number; clip: boolean }[] = [];
		for (let i = 0; i <= N; i++) {
			const t = i / N;
			const v = 2 * r.a * Math.cos(Math.PI * t) * Math.cos(2 * Math.PI * 30 * t);
			const o = sat(v);
			pts.push({ x: W1.x0 + (W1.x1 - W1.x0) * t, y: W1.mid - o * W1.amp, clip: Math.abs(o) > 0.97 });
		}
		const all = 'M' + pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L');
		let clipped = '';
		for (let i = 1; i < pts.length; i++)
			if (pts[i].clip && pts[i - 1].clip) clipped += `M${pts[i - 1].x.toFixed(1)} ${pts[i - 1].y.toFixed(1)}L${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
		const firstClip = pts.find((p) => p.clip && p.y < W1.mid);
		return { all, clipped, firstClip };
	});

	// ── panel 2: close to your signal ──
	const P2 = $derived(
		narrow.on
			? { x0: 86, x1: 590, top: 56, bot: 196, lo: -7, hi: 9, floor: -80, tick: 222, title: 246, h: 254 }
			: { x0: 66, x1: 590, top: 30, bot: 170, lo: -7, hi: 9, floor: -80, tick: 184, title: 198, h: 200 }
	);
	const X2 = (khz: number) => P2.x0 + ((khz - P2.lo) / (P2.hi - P2.lo)) * (P2.x1 - P2.x0);
	const Y2 = (db: number) => P2.top + (Math.min(0, Math.max(P2.floor, db)) / P2.floor) * (P2.bot - P2.top);
	const shownProducts = $derived(r.products.filter((p) => p.db > -70 && p.khz > P2.lo && p.khz < P2.hi));
	const loud = $derived(r.products.filter((p) => p.db >= WIDTH_DB));
	const spanLo = $derived(Math.min(TONES[0], ...loud.map((p) => p.khz)));
	const spanHi = $derived(Math.max(TONES[1], ...loud.map((p) => p.khz)));
	const KTICKS = $derived(narrow.on ? [-6, -3, 0, 3, 6] : [-6, -4, -2, 0, 2, 4, 6, 8]);
	/** label the products by order; the weakest, highest orders are left unlabelled (all of them on a phone, beyond the 5th) */
	const labelled = (order: number) => order <= (narrow.on ? 5 : 9);

	// ── panel 3: the whole picture, 0–120 MHz ──
	const P3 = $derived(
		narrow.on
			? { x0: 70, x1: 590, top: 70, bot: 200, hi: 120, floor: -90, tick: 226, title: 250, h: 258 }
			: { x0: 50, x1: 590, top: 34, bot: 170, hi: 120, floor: -90, tick: 184, title: 198, h: 200 }
	);
	const X3 = (mhz: number) => P3.x0 + (Math.min(P3.hi, mhz) / P3.hi) * (P3.x1 - P3.x0);
	const Y3 = (db: number) => P3.top + (Math.min(0, Math.max(P3.floor, db)) / P3.floor) * (P3.bot - P3.top);
	const harm = $derived(r.harmonics.map((h) => ({ ...h, f: +(F0 * h.n).toFixed(1), shown: h.db - (filter ? lpfLoss(F0 * h.n) : 0) })));
	const lpfPath = $derived.by(() => {
		const pts: string[] = [];
		for (let f = 0; f <= P3.hi; f += 0.5) pts.push(`${X3(f).toFixed(1)} ${Y3(-lpfLoss(f)).toFixed(1)}`);
		return 'M' + pts.join('L');
	});
	const services = SERVICES.filter((s) => s.lo < P3.hi);
	const hamBands = BANDS.filter((b) => b.lo >= 40 && b.lo < P3.hi);
	const MTICKS = $derived(narrow.on ? [0, 40, 80, 120] : [0, 20, 40, 60, 80, 100, 120]);

	// ── missions ──
	const wide = $derived(r.widthKHz > 7);
	const showQuestion = $derived(filter && r.widthKHz > 1.2);
	const MISSIONS = [
		{ id: 'wide', text: 'Overdrive it until your signal is more than 7 kHz wide.' },
		{ id: 'filter', text: 'With the signal overdriven, put the 30 MHz low-pass filter in. What did it clean up?' },
		{ id: 'cure', text: 'Then cure it: after overdriving, back off to a clean signal of at least 90 W, with every product at least 30 dB below your tones.' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		if (wide) achieved.wide = true;
		if (answer === 'harm') achieved.filter = true;
		// only a cure if it was overdriven first: dragging the slider up passes through the clean spot too
		if (achieved.wide && r.pep >= 90 && clean) achieved.cure = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const status = $derived.by(() => {
		if (wide)
			return {
				kind: 'bad',
				text: `Splatter! Your signal is ${r.widthKHz} kHz wide instead of a fair 2.7 kHz: loud, distorted and all over your neighbours’ channels. The peak power only went up to ${Math.round(r.pep)} W.`
			};
		if (!clean)
			return {
				kind: 'bad',
				text: `Overdriven: the amplifier is flattening the peaks. Products ${Math.round(-worst)} dB down are spilling into the next channels, and the harmonics are growing.`
			};
		if (r.pep >= 90) return { kind: 'good', text: `Loud and clean: ${Math.round(r.pep)} W, and every product is at least 30 dB below your tones.` };
		return { kind: 'info', text: `Clean, but only ${Math.round(r.pep)} W. You could turn the drive up a little.` };
	});
	const aria1 = $derived(`Output waveform over one beat. ${r.clipped > 0 ? `The peaks are flattened against the amplifier's limit for ${Math.round(r.clipped * 100)}% of the beat.` : 'No clipping: the peaks stay inside the limit.'}`);
	const aria2 = $derived(
		`Close-in spectrum: your two tones at 0.7 and 1.9 kHz, products ${shownProducts.map((p) => `${ordinal(p.order)} order at ${p.khz} kHz, ${Math.round(p.db)} dB`).join('; ') || 'too weak to see'}. Width ${r.widthKHz} kHz.`
	);
	const aria3 = $derived(
		`0 to 120 MHz: your signal at 21.2 MHz; harmonics ${harm.map((h) => `${h.f} MHz at ${Math.round(h.shown)} dB`).join(', ')}.${filter ? ' The 30 MHz low-pass filter is in.' : ''}`
	);
</script>

<div class="od">
	<p class="small setting">
		A 100 W <Abbr t="SSB" /> transmitter on <b>21.200 MHz</b> (15 m, upper sideband). Two steady test tones, 700 Hz and 1900 Hz,
		go into the microphone input, so it sends two <Abbr t="RF" /> tones 1.2 kHz apart.
	</p>
	<div class="controls">
		<label>
			<span class="small">Drive (microphone gain) <b class="mono">{drive} %</b></span>
			<input type="range" min="0" max="100" step="1" bind:value={drive} aria-label="Drive, microphone gain, in percent" />
		</label>
		<button class={['btn', 'small', filter && 'ok']} aria-pressed={filter} onclick={() => (filter = !filter)}>
			30 MHz low-pass filter: <b>{filter ? 'in' : 'out'}</b>
		</button>
	</div>
	<div class="readouts">
		<div class={['ro', r.pep > 101 && 'hot']}>
			<span class="tiny">Peak output</span><b class="mono">{Math.round(r.pep)} W</b>
			{#if r.pep > 101}<span class="tiny note">only a little louder, much dirtier</span>{/if}
		</div>
		<div class={['ro', !clean && 'hot']}><span class="tiny">Worst product</span><b class="mono"><AbbrText text={worst <= -90 ? 'below −90 dB' : `${Math.round(worst)} dB`} /></b></div>
		<div class={['ro', r.widthKHz > 2.7 && 'hot']}><span class="tiny">Width</span><b class="mono">{r.widthKHz} kHz</b></div>
	</div>

	<h4 class="small">Output waveform</h4>
	<svg viewBox="0 0 600 {W1.h}" role="img" aria-label={aria1}>
		<line x1={W1.x0} y1={W1.mid - W1.amp} x2={W1.x1} y2={W1.mid - W1.amp} class="limit" />
		<line x1={W1.x0} y1={W1.mid + W1.amp} x2={W1.x1} y2={W1.mid + W1.amp} class="limit" />
		<text x={W1.x1} y={W1.mid - W1.amp - (narrow.on ? 6 : 4)} class="lim-t" text-anchor="end">amplifier’s limit</text>
		<line x1={W1.x0} y1={W1.mid} x2={W1.x1} y2={W1.mid} class="axis" />
		<path d={wave.all} class="rf" />
		<path d={wave.clipped} class="clip" />
		{#if wave.firstClip}
			<text x={Math.min(W1.x1 - (narrow.on ? 180 : 90), wave.firstClip.x + 8)} y={W1.mid - W1.amp + (narrow.on ? 22 : 14)} class="clip-t">flat tops: clipped</text>
		{/if}
		<text x="8" y={W1.mid + (narrow.on ? 7 : 4)} class="ax-t">0</text>
		{#each [0, 0.2, 0.4, 0.6] as t (t)}
			<text x={W1.x0 + ((W1.x1 - W1.x0) * t) / BEAT_MS} y={W1.tick} class="ax-t" text-anchor="middle">{t}</text>
		{/each}
		<text x={W1.x1} y={W1.tick} class="ax-t" text-anchor="end">time (ms)</text>
		<text x="8" y={W1.head} class="ax-t">output voltage</text>
	</svg>
	<p class="tiny muted cap">One beat of the two tones. The <Abbr t="RF" /> inside is drawn far slower than it really is (21 million cycles a second).</p>

	<h4 class="small">Close to your signal</h4>
	<svg viewBox="0 0 600 {P2.h}" role="img" aria-label={aria2}>
		<rect x={X2(P2.lo)} y={P2.top} width={X2(0.3) - X2(P2.lo)} height={P2.bot - P2.top} class="nbr" />
		<rect x={X2(3.0)} y={P2.top} width={X2(P2.hi) - X2(3.0)} height={P2.bot - P2.top} class="nbr" />
		<rect x={X2(0.3)} y={P2.top} width={X2(3.0) - X2(0.3)} height={P2.bot - P2.top} class="mine" />
		<line x1={P2.x0} y1={Y2(WIDTH_DB)} x2={P2.x1} y2={Y2(WIDTH_DB)} class="clean-line" />
		{#if narrow.on}
			<text x={P2.x0 - 6} y={Y2(WIDTH_DB) + 7} class="clean-t" text-anchor="end">−30</text>
			<text x={P2.x0 - 6} y={Y2(WIDTH_DB) + 29} class="clean-t" text-anchor="end">clean</text>
		{:else}
			<text x={P2.x0 - 6} y={Y2(WIDTH_DB) + 4} class="clean-t" text-anchor="end">−30 clean</text>
		{/if}
		{#each [0, -60, -80] as d (d)}
			<text x={P2.x0 - 6} y={Y2(d) + (narrow.on ? 7 : 4)} class="ax-t" text-anchor="end">{d}</text>
		{/each}
		<line x1={P2.x0} y1={P2.bot} x2={P2.x1} y2={P2.bot} class="axis" />
		{#each KTICKS as k (k)}
			<text x={X2(k)} y={P2.tick} class="ax-t" text-anchor="middle">{k}</text>
		{/each}
		<text x={P2.x1} y={P2.title} class="ax-t" text-anchor="end">kHz above 21.200 MHz</text>
		<text x="6" y={narrow.on ? 22 : 16} class="ax-t">dB below your tones</text>
		{#each shownProducts as p, i (i)}
			<line x1={X2(p.khz)} y1={P2.bot} x2={X2(p.khz)} y2={Y2(p.db)} class="prod" />
			{#if labelled(p.order)}
				<text x={X2(p.khz)} y={Y2(p.db) - 4} class="prod-t" text-anchor="middle">{ordinal(p.order)}</text>
			{/if}
		{/each}
		{#each TONES as t (t)}
			<line x1={X2(t)} y1={P2.bot} x2={X2(t)} y2={Y2(0)} class="tone" />
		{/each}
		{#if narrow.on}
			<!-- no room for a label beside the tones on a phone: name them at the foot of your channel instead -->
			<text x={X2(1.3)} y={P2.bot - 6} class="tone-t zone-halo" text-anchor="middle">your tones</text>
		{:else}
			<text x={X2(1.65)} y={P2.bot - 6} class="zone-t" text-anchor="middle">your channel</text>
		{/if}
		<text x={X2(-3.5)} y={P2.bot - 6} class="zone-t" text-anchor="middle">{narrow.on ? 'below' : 'neighbours below'}</text>
		<text x={X2(6)} y={P2.bot - 6} class="zone-t" text-anchor="middle">{narrow.on ? 'above' : 'neighbours above'}</text>
		{#if !narrow.on}<text x={X2(1.9) + 6} y={Y2(0) + 10} class="tone-t">your tones</text>{/if}
		{#if r.widthKHz > 1.2}
			<path d="M{X2(spanLo)} {P2.top - 6} v-6 H{X2(spanHi)} v6" class="bracket" />
			<text x={(X2(spanLo) + X2(spanHi)) / 2} y={P2.top - (narrow.on ? 16 : 16)} class="br-t" text-anchor="middle">{r.widthKHz} kHz wide</text>
		{/if}
	</svg>

	<h4 class="small">The whole picture</h4>
	<svg viewBox="0 0 600 {P3.h}" role="img" aria-label={aria3}>
		{#each services as sv (sv.name)}
			<rect x={X3(sv.lo)} y={P3.top} width={X3(sv.hi) - X3(sv.lo)} height={P3.bot - P3.top} class="svc" />
		{/each}
		<!-- FM radio and aircraft radio sit side by side: a line marks where one ends and the other starts -->
		<line x1={X3(108)} y1={P3.top} x2={X3(108)} y2={P3.bot} class="svc-edge" />
		{#if narrow.on}
			<text x={X3(97.75)} y={P3.top - 30} class="svc-t" text-anchor="middle">FM radio</text>
			<text x={P3.x1} y={P3.top - 8} class="svc-t" text-anchor="end">aircraft</text>
		{:else}
			<text x={X3(97.75)} y={P3.top + 12} class="svc-t" text-anchor="middle">FM radio</text>
			<text x={X3(114)} y={P3.top + 12} class="svc-t" text-anchor="middle">aircraft</text>
		{/if}
		{#each hamBands as b (b.name)}
			<rect x={X3(b.lo)} y={P3.top} width={Math.max(3, X3(b.hi) - X3(b.lo))} height={P3.bot - P3.top} class="ham" />
			<text x={X3(b.lo) + 2} y={P3.top + (narrow.on ? 20 : 12)} class="ham-t" text-anchor="middle">{b.name}</text>
		{/each}
		<rect x={X3(0)} y={P3.top} width={X3(30) - X3(0)} height={P3.bot - P3.top} class="hf" />
		<text x={X3(15)} y={P3.top + (narrow.on ? 20 : 12)} class="ham-t" text-anchor="middle">HF</text>
		{#each [0, -30, -60, -90] as d (d)}
			<text x={P3.x0 - 6} y={Y3(d) + (narrow.on ? 7 : 4)} class="ax-t" text-anchor="end">{d}</text>
		{/each}
		<line x1={P3.x0} y1={P3.bot} x2={P3.x1} y2={P3.bot} class="axis" />
		{#each MTICKS as m, i (m)}
			<text x={X3(m)} y={P3.tick} class="ax-t" text-anchor={narrow.on && i === MTICKS.length - 1 ? 'end' : 'middle'}>{m}</text>
		{/each}
		<text x={P3.x1} y={P3.title} class="ax-t" text-anchor="end">frequency (MHz)</text>
		<text x="6" y={narrow.on ? 22 : 16} class="ax-t">dB below your signal</text>
		{#if filter}
			<path d={lpfPath} class="lpf" />
			<text x={X3(31)} y={Y3(0) - (narrow.on ? 8 : 4)} class="lpf-t">low-pass filter</text>
		{/if}
		<line x1={X3(F0)} y1={P3.bot} x2={X3(F0)} y2={Y3(0)} class="tone" />
		<text x={X3(F0)} y={Y3(0) - (narrow.on ? 8 : 5)} class="tone-t" text-anchor="middle">you</text>
		{#each harm as h (h.n)}
			{#if h.shown > -80}
				<line x1={X3(h.f)} y1={P3.bot} x2={X3(h.f)} y2={Y3(h.shown)} class="prod" />
				<text x={X3(h.f)} y={Y3(h.shown) - 5} class="prod-t" text-anchor="middle">{ordinal(h.n)}</text>
			{:else}
				<!-- knocked down by the filter: say so just above the filter's curve -->
				<text x={X3(h.f)} y={Math.min(Y3(-lpfLoss(h.f)) - 7, P3.bot - (narrow.on ? 30 : 26))} class="gone-t" text-anchor="middle">{narrow.on ? 'gone' : `${ordinal(h.n)}: gone`}</text>
			{/if}
			<text x={X3(h.f)} y={P3.bot - 4} class="f-t" text-anchor="middle">{h.f}</text>
		{/each}
	</svg>
	<p class="tiny muted cap">
		Harmonic levels are typical teaching values for a rig with no extra filter. The 5th harmonic, 5 × 21.2 = 106.0 MHz, lands in the <Abbr t="FM" /> broadcast band.
	</p>

	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>

	{#if showQuestion || achieved.filter}
		<div class="quiz">
			<p class="small"><b>What does the filter clean up?</b></p>
			<div class="row" style="--gap: 0.4rem">
				<button class={['btn', 'small', answer === 'harm' && 'ok']} onclick={() => (answer = 'harm')}>The harmonics far above 30 MHz</button>
				<button class={['btn', 'small', answer === 'splat' && 'wrong']} onclick={() => (answer = 'splat')}>The splatter next to my signal</button>
			</div>
			{#if answer === 'harm'}
				<p class="small good" aria-live="polite">
					Right. The harmonics at 42.4 MHz and up are far above 30 MHz, so the filter knocks them down. Splatter is a different story: it sits right
					beside 21.2 MHz, well below 30 MHz, so the filter passes it just like your own signal. Only less drive cures splatter.
				</p>
			{:else if answer === 'splat'}
				<p class="small bad" aria-live="polite">
					Not quite. Splatter sits right beside 21.2 MHz, well below 30 MHz, so the filter lets it through just like your own signal. Switch the filter
					in and out and watch the bottom panel: what changes there?
				</p>
			{/if}
		</div>
	{/if}

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.setting {
		margin: 0 0 0.6rem;
		color: var(--ink-2);
	}
	.controls {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 1rem;
		align-items: end;
	}
	.controls label {
		display: flex;
		flex-direction: column;
	}
	.readouts {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.5rem;
		margin: 0.6rem 0 0.2rem;
	}
	.ro {
		display: flex;
		flex-direction: column;
		padding: 0.35rem 0.6rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}
	.ro.hot {
		background: var(--bad-soft);
	}
	.ro.hot b {
		color: var(--bad);
	}
	h4 {
		margin: 0.7rem 0 0.1rem;
	}
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0 auto;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.cap {
		margin: 0.2rem 0 0;
	}
	.axis {
		stroke: var(--line-strong);
		stroke-width: 1;
	}
	.ax-t {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.limit {
		stroke: var(--bad);
		stroke-width: 1.2;
		stroke-dasharray: 6 4;
	}
	.lim-t {
		font: 700 10px var(--font-sans);
		fill: var(--bad);
	}
	.rf {
		fill: none;
		stroke: var(--series);
		stroke-width: 1.4;
	}
	.clip {
		fill: none;
		stroke: var(--bad);
		stroke-width: 3.5;
		stroke-linecap: round;
	}
	.clip-t {
		font: 800 11px var(--font-sans);
		fill: var(--bad);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.nbr {
		fill: var(--surface-3);
		opacity: 0.55;
	}
	.mine {
		fill: var(--series-soft);
		opacity: 0.7;
	}
	.zone-t {
		font: 700 10px var(--font-sans);
		fill: var(--ink-2);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.clean-line {
		stroke: var(--ok);
		stroke-width: 1.2;
		stroke-dasharray: 5 4;
	}
	.clean-t {
		font: 800 10px var(--font-sans);
		fill: var(--ok);
	}
	.gone-t {
		font: 700 9.5px var(--font-sans);
		fill: var(--muted);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.tone {
		stroke: var(--series);
		stroke-width: 3;
	}
	.tone-t {
		font: 800 10.5px var(--font-sans);
		fill: var(--series);
	}
	.zone-halo {
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 5px;
	}
	.prod {
		stroke: var(--series-2);
		stroke-width: 2.5;
		stroke-dasharray: 4 3;
	}
	.prod-t {
		font: 700 10px var(--font-sans);
		fill: var(--series-2);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.bracket {
		fill: none;
		stroke: var(--bad);
		stroke-width: 1.5;
	}
	.br-t {
		font: 800 11px var(--font-sans);
		fill: var(--bad);
	}
	.svc {
		fill: var(--bad-soft);
	}
	.svc-t {
		font: 700 10px var(--font-sans);
		fill: var(--bad);
	}
	.svc-edge {
		stroke: var(--bad);
		stroke-width: 1;
		opacity: 0.6;
	}
	.ham,
	.hf {
		fill: var(--ok-soft);
	}
	.ham-t {
		font: 700 10px var(--font-sans);
		fill: var(--ok);
	}
	.f-t {
		font: 600 9px var(--font-mono);
		fill: var(--ink-2);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.lpf {
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.5;
		stroke-dasharray: 7 4;
	}
	.lpf-t {
		font: 700 10px var(--font-sans);
		fill: var(--ink);
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0.4rem;
	}
	.status.good,
	.good {
		background: var(--ok-soft);
	}
	.status.bad,
	.bad {
		background: var(--bad-soft);
	}
	.status.info {
		background: var(--info-soft);
	}
	.quiz {
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--line-strong);
		border-radius: var(--radius-sm);
	}
	.quiz p {
		margin: 0 0 0.4rem;
	}
	.quiz .row {
		flex-wrap: wrap;
	}
	/* the wrong answer, once picked */
	.btn.wrong {
		--b: var(--bad-soft);
		--c: var(--bad);
		--bd: var(--bad);
	}
	.quiz .good,
	.quiz .bad {
		margin: 0.5rem 0 0;
		padding: 0.4rem 0.6rem;
		border-radius: var(--radius-sm);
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
		.controls {
			grid-template-columns: 1fr;
		}
		.ro .note {
			display: none;
		}
		/* the panels are drawn at about half size on a phone */
		.ax-t {
			font-size: 19px;
		}
		.lim-t,
		.clip-t,
		.zone-t,
		.clean-t,
		.gone-t,
		.tone-t,
		.prod-t,
		.br-t,
		.svc-t,
		.ham-t,
		.lpf-t {
			font-size: 20px;
		}
		.f-t {
			font-size: 17px;
		}
		.prod-t,
		.gone-t,
		.clip-t,
		.f-t {
			stroke-width: 5px;
		}
	}
</style>
