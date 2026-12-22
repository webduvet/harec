<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { dipoleImpedance, swrOf, halfWaveFree, reactanceFlipped, wholeWaves } from '#lib/antennas/antennas-model';
	import { readNumber } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';

	const w = useWidget();

	const CHIPS = [3.6, 7.1, 14.2, 21.3, 28.4];
	const MIN_L = 2;
	const MAX_L = 42;
	const MIN_F = 1;
	const MAX_F = 30;
	/** what the analyser is measuring: always the last length and frequency that made sense */
	let lUse = $state(10.56);
	let fUse = $state(14.2);
	/** what is in the two boxes, which may be half typed or out of range */
	let lenText = $state('10.56');
	let fText = $state('14.2');

	const setLen = (v: number) => {
		lUse = v;
		lenText = String(v);
	};
	const setF = (v: number) => {
		fUse = v;
		fText = String(v);
	};
	/** the typed number, if it can be read and is within range */
	const typed = (text: string, unit: string, min: number, max: number) => {
		const v = readNumber(text, unit).value;
		return v !== null && v >= min && v <= max ? v : null;
	};
	/** why the box and the analyser disagree (NumberNote explains text that can't be read at all) */
	const rangeNote = (text: string, unit: string, min: number, max: number, what: string, shown: number) => {
		const v = readNumber(text, unit).value;
		if (typed(text, unit, min, max) !== null) return '';
		const still = `The analyser still shows ${shown} ${unit}.`;
		if (v !== null || !text.trim()) return `Type a ${what} from ${min} to ${max} ${unit}. ${still}`;
		return still;
	};
	const lenNote = $derived(rangeNote(lenText, 'm', MIN_L, MAX_L, 'length', lUse));
	const fNote = $derived(rangeNote(fText, 'MHz', MIN_F, MAX_F, 'frequency', fUse));
	const z = $derived(dipoleImpedance(lUse, fUse));
	const swr = $derived(swrOf(z.r, z.x));
	const kind = $derived(Math.abs(z.x) < 10 ? 'resonant' : z.x > 0 ? 'inductive' : 'capacitive');
	const nudge = (d: number) => setLen(Math.round(Math.min(MAX_L, Math.max(MIN_L, lUse + d)) * 100) / 100);

	const ohm = (v: number) => {
		const a = Math.abs(v);
		return a >= 1000 ? `${(Math.round(a / 10) * 10).toLocaleString('en-GB').replace(',', ' ')}` : `${Math.round(a)}`;
	};
	/** resistance: a decimal place when it is tiny, so a very short wire doesn't read 0 Ω */
	const ohmR = (v: number) => (v < 9.95 ? v.toFixed(1) : ohm(v));
	const xText = $derived(ohm(z.x) === '0' ? '0 Ω' : `${z.x >= 0 ? '+' : '−'}${ohm(z.x)} Ω`);
	/** Normally reactance rises with frequency. Near a whole number of wavelengths it falls, and too long / too short swap over. */
	const flipped = $derived(reactanceFlipped(lUse, fUse));
	const waves = $derived(Math.max(1, Math.round(wholeWaves(lUse, fUse))));
	const swrText = $derived(!Number.isFinite(swr) || swr > 20 ? 'over 20' : swr.toFixed(1));
	const advice = $derived.by(() => {
		if (z.r > 1000)
			return `Thousands of ohms of resistance: at this frequency the wire is about ${waves === 1 ? 'one whole wavelength' : `${waves} whole wavelengths`} long (${2 * waves} half-waves, an even number). Very hard to match.`;
		if (kind === 'resonant') return 'Resonant: almost pure resistance, no reactance. Easy to match.';
		if (flipped)
			return kind === 'inductive'
				? 'Inductive reactance. Near a whole wavelength the rule flips: here it means the wire is a little too short.'
				: 'Capacitive reactance. Near a whole wavelength the rule flips: here it means the wire is a little too long.';
		if (kind === 'inductive') return 'Inductive reactance: the wire is too long for this frequency. Shorten it.';
		return 'Capacitive reactance: the wire is too short for this frequency. Lengthen it.';
	});

	// sweep chart: reactance across ±10 % of the set frequency
	// a narrower drawing on phones keeps the labels readable
	let cw = $state(0);
	const narrow = $derived(cw > 0 && cw < 560);
	const VW = $derived(narrow ? 380 : 600);
	const CX0 = 64;
	const CX1 = $derived(VW - 16);
	const CY0 = 20;
	const CY1 = 190;
	const XMAX = 500;
	const sweep = $derived.by(() => {
		const lo = fUse * 0.9;
		const hi = fUse * 1.1;
		const pts: { f: number; x: number }[] = [];
		for (let i = 0; i <= 80; i++) {
			const ff = lo + ((hi - lo) * i) / 80;
			pts.push({ f: ff, x: dipoleImpedance(lUse, ff).x });
		}
		const crossings: number[] = [];
		for (let i = 1; i < pts.length; i++) {
			const a = pts[i - 1];
			const b = pts[i];
			if (Math.sign(a.x) !== Math.sign(b.x)) crossings.push(a.f + ((b.f - a.f) * (0 - a.x)) / (b.x - a.x));
		}
		return { lo, hi, pts, crossings };
	});
	const SX = (ff: number) => CX0 + ((CX1 - CX0) * (ff - sweep.lo)) / (sweep.hi - sweep.lo);
	const SY = (x: number) => (CY0 + CY1) / 2 - (Math.max(-XMAX, Math.min(XMAX, x)) / XMAX) * ((CY1 - CY0) / 2);
	const sweepPath = $derived(sweep.pts.map((p, i) => `${i ? 'L' : 'M'}${SX(p.f).toFixed(1)} ${SY(p.x).toFixed(1)}`).join(''));
	const fTicks = $derived.by(() => {
		const span = sweep.hi - sweep.lo;
		const step = span > 4 ? 1 : span > 2 ? 0.5 : span > 1 ? 0.2 : 0.1;
		const out: number[] = [];
		for (let t = Math.ceil(sweep.lo / step) * step; t <= sweep.hi + 1e-9; t += step) out.push(Math.round(t * 100) / 100);
		return out;
	});
	const offScale = $derived(Math.abs(z.x) > XMAX);

	// region labels go in whichever corner the curve leaves free; on phones they wrap onto two lines
	const regionLines = $derived.by(() => {
		const ind = flipped ? '(here: too short)' : '(too long)';
		const cap = flipped ? '(here: too long)' : '(too short)';
		return narrow ? { ind: ['inductive', ind], cap: ['capacitive', cap] } : { ind: [`inductive ${ind}`], cap: [`capacitive ${cap}`] };
	});
	const LINE_H = 14;
	const indY = CY0 + 16;
	const capY = $derived(CY1 - 8 - (regionLines.cap.length - 1) * LINE_H);
	const curveHits = (x0: number, x1: number, y0: number, y1: number) => {
		let hits = 0;
		const p = sweep.pts;
		for (let i = 1; i < p.length; i++)
			for (let k = 0; k <= 4; k++) {
				const ff = p[i - 1].f + ((p[i].f - p[i - 1].f) * k) / 4;
				const xx = p[i - 1].x + ((p[i].x - p[i - 1].x) * k) / 4;
				const sx = SX(ff);
				const sy = SY(xx);
				if (sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1) hits++;
			}
		return hits;
	};
	/** the "off the scale" note sits well clear of the region-label rows */
	const offY = $derived(SY(z.x) + (z.x > 0 ? 30 : -24));
	const offBox = $derived({ x0: SX(fUse) + 6, x1: SX(fUse) + 96, y0: offY - 11, y1: offY + 3 });
	const overlaps = (b: { x0: number; x1: number; y0: number; y1: number }, x0: number, x1: number, y0: number, y1: number) =>
		b.x0 < x1 && b.x1 > x0 && b.y0 < y1 && b.y1 > y0;
	const placeRegion = (lines: string[], y: number) => {
		const wText = Math.max(...lines.map((t) => t.length)) * 6.8;
		const score = (x0: number, x1: number) => {
			const y0 = y - 11;
			const y1 = y + (lines.length - 1) * LINE_H + 3;
			const dot = { x0: SX(fUse) - 7, x1: SX(fUse) + 7, y0: SY(z.x) - 7, y1: SY(z.x) + 7 };
			const note = offScale && overlaps(offBox, x0, x1, y0, y1) ? 1000 : 0;
			return curveHits(x0, x1, y0, y1) + note + (overlaps(dot, x0, x1, y0, y1) ? 1000 : 0);
		};
		const left = score(CX0 + 2, CX0 + 14 + wText);
		const right = score(CX1 - 14 - wText, CX1 - 2);
		return right < left ? { x: CX1 - 8, anchor: 'end' as const } : { x: CX0 + 8, anchor: 'start' as const };
	};
	const indPos = $derived(placeRegion(regionLines.ind, indY));
	const capPos = $derived(placeRegion(regionLines.cap, capY));

	// wire to scale against free-space half wavelength
	const half = $derived(halfWaveFree(fUse));
	const scaleMax = $derived(Math.max(half, lUse) * 1.05);
	const WX = (m: number) => 30 + ((VW - 60) * m) / scaleMax;
	/** the free-space label sits left of the line's end, unless that would run off the left edge */
	const halfLabelLeft = $derived(WX(half) >= 190);

	// the gauge: −200 … +200 Ω
	const gauge = $derived(50 + (Math.max(-200, Math.min(200, z.x)) / 200) * 50);

	const MISSIONS = [
		{ id: 'r14', text: 'Cut a dipole that is resonant on 14.2 MHz.' },
		{ id: 'r7', text: 'Now cut one for 7.1 MHz.' },
		{ id: 'odd', text: 'Keep that 7.1 MHz wire and try it on 21.3 MHz, three times the frequency. Is it easy to match?' },
		{ id: 'even', text: 'Same wire on 14.2 MHz, twice the frequency. How big is the resistance now?' }
	];
	let achieved = $state<Record<string, boolean>>({});
	let lastAha = $state('');
	$effect(() => {
		// a half-wave, not a longer wire that also happens to resonate
		const halfWave = lUse < 1.5 * half;
		const cutFor7 = lUse < 1.5 * halfWaveFree(7.1) && Math.abs(dipoleImpedance(lUse, 7.1).x) < 10;
		const t: Record<string, boolean> = {
			r14: Math.abs(fUse - 14.2) < 0.051 && kind === 'resonant' && halfWave,
			r7: Math.abs(fUse - 7.1) < 0.051 && kind === 'resonant' && halfWave,
			odd: cutFor7 && fUse >= 21 && fUse <= 21.45 && z.r < 150,
			even: cutFor7 && fUse >= 14 && fUse <= 14.35 && z.r > 1000
		};
		const AHA: Record<string, string> = {
			r14: `Resonant at ${lUse.toFixed(2)} m: that is about 5 % shorter than the free-space half wavelength (${half.toFixed(2)} m).`,
			r7: `${lUse.toFixed(2)} m for 7.1 MHz: a “40 m” dipole is about 20 m long.`,
			odd: 'Three times the frequency: the wire is three half-waves long, resonant again with a low resistance. Odd harmonics are easy.',
			even: 'Twice the frequency: the wire is a whole wavelength. It is resonant, but the resistance is thousands of ohms: very hard to match.'
		};
		// count only once the wire and frequency stay put, so sweeping or typing past a length does not tick it off
		const settle = setTimeout(() => {
			for (const k of Object.keys(t))
				if (t[k] && !achieved[k]) {
					achieved[k] = true;
					lastAha = AHA[k];
				}
			if (MISSIONS.every((m) => achieved[m.id])) w.complete();
		}, 450);
		return () => clearTimeout(settle);
	});
</script>

<div class="wc" bind:clientWidth={cw}>
	<div class="controls">
		<div class="ctl">
			<label for="wc-len" class="small"><b>Total wire length</b> (both legs together)</label>
			<div class="row" style="--gap: .35rem">
				<input
					id="wc-len"
					class="num mono"
					inputmode="decimal"
					autocomplete="off"
					value={lenText}
					oninput={(e) => {
						lenText = e.currentTarget.value;
						lUse = typed(lenText, 'm', MIN_L, MAX_L) ?? lUse;
					}}
					aria-invalid={lenNote !== ''}
					aria-label="Wire length in metres"
				/>
				<span class="small">m</span>
				<button class="btn small" onclick={() => nudge(-0.1)}>−10 cm</button>
				<button class="btn small" onclick={() => nudge(-0.01)}>−1 cm</button>
				<button class="btn small" onclick={() => nudge(0.01)}>+1 cm</button>
				<button class="btn small" onclick={() => nudge(0.1)}>+10 cm</button>
				<NumberNote text={lenText} unit="m" />
				{#if lenNote}<span class="tiny bad-note" aria-live="polite">{lenNote}</span>{/if}
			</div>
			<input type="range" min={MIN_L} max={MAX_L} step="0.01" value={lUse} oninput={(e) => setLen(Number(e.currentTarget.value))} aria-label="Wire length slider in metres" />
		</div>
		<div class="ctl">
			<label for="wc-f" class="small"><b>Analyser frequency</b></label>
			<div class="row" style="--gap: .35rem">
				<input
					id="wc-f"
					class="num mono"
					inputmode="decimal"
					autocomplete="off"
					value={fText}
					oninput={(e) => {
						fText = e.currentTarget.value;
						fUse = typed(fText, 'MHz', MIN_F, MAX_F) ?? fUse;
					}}
					aria-invalid={fNote !== ''}
					aria-label="Analyser frequency in megahertz"
				/>
				<span class="small">MHz</span>
				<NumberNote text={fText} unit="MHz" />
				{#if fNote}<span class="tiny bad-note" aria-live="polite">{fNote}</span>{/if}
			</div>
			<div class="row chips" style="--gap: .3rem">
				{#each CHIPS as c (c)}
					<button class={['btn', 'small', Math.abs(fUse - c) < 1e-6 && 'primary']} aria-pressed={Math.abs(fUse - c) < 1e-6} onclick={() => setF(c)}>{c}</button>
				{/each}
			</div>
		</div>
	</div>

	<div class="lab">
		<div class="screen" aria-live="polite">
			<div class="srow"><span>f</span><b>{fUse.toFixed(fUse < 10 ? 3 : 2)} MHz</b></div>
			<div class="srow"><span>R</span><b>{ohmR(z.r)} Ω</b></div>
			<div class="srow"><span>X</span><b>{xText}</b><em>{kind}</em></div>
			<div class="srow"><span><Abbr t="SWR" /> on 50 Ω</span><b>{swrText}</b></div>
			<div class="gauge" aria-hidden="true">
				<div class="gtrack"><div class="gzero"></div><div class="needle" style="left: {gauge}%"></div></div>
				<div class="glab"><span>capacitive</span><span>0</span><span>inductive</span></div>
			</div>
		</div>
		<svg viewBox="0 0 {VW} 232" role="img" aria-label="Reactance against frequency from {sweep.lo.toFixed(2)} to {sweep.hi.toFixed(2)} megahertz. {sweep.crossings.length ? `Resonance (zero reactance) at ${sweep.crossings.map((c) => c.toFixed(2)).join(' and ')} megahertz.` : 'No resonance in this range.'}">
			<rect x={CX0} y={CY0} width={CX1 - CX0} height={(CY1 - CY0) / 2} class="ind" />
			<rect x={CX0} y={(CY0 + CY1) / 2} width={CX1 - CX0} height={(CY1 - CY0) / 2} class="cap" />
			<text x={indPos.x} y={indY} text-anchor={indPos.anchor} class="reg halo">
				{#each regionLines.ind as t, i (i)}<tspan x={indPos.x} dy={i ? LINE_H : 0}>{t}</tspan>{/each}
			</text>
			<text x={capPos.x} y={capY} text-anchor={capPos.anchor} class="reg halo">
				{#each regionLines.cap as t, i (i)}<tspan x={capPos.x} dy={i ? LINE_H : 0}>{t}</tspan>{/each}
			</text>
			<line x1={CX0} y1={(CY0 + CY1) / 2} x2={CX1} y2={(CY0 + CY1) / 2} class="zero" />
			<text x={CX1 - 4} y={(CY0 + CY1) / 2 - 6} text-anchor="end" class="reg b halo">X = 0: resonance</text>
			{#each [-500, -250, 250, 500] as v (v)}
				<text x={CX0 - 6} y={SY(v) + 4} text-anchor="end" class="tk">{v > 0 ? '+' : '−'}{Math.abs(v)}</text>
				<line x1={CX0 - 3} y1={SY(v)} x2={CX0} y2={SY(v)} class="zero" />
			{/each}
			<text x={CX0 - 6} y={SY(0) + 4} text-anchor="end" class="tk">0</text>
			<text x="14" y={(CY0 + CY1) / 2} class="tk" transform="rotate(-90 14 {(CY0 + CY1) / 2})" text-anchor="middle">reactance X (Ω)</text>
			<path d={sweepPath} class="sweep" />
			{#each sweep.crossings as c (c)}
				<line x1={SX(c)} y1={CY0} x2={SX(c)} y2={CY1} class="cross" />
				<text x={SX(c)} y={CY0 - 6} text-anchor="middle" class="tk b">{c.toFixed(2)} MHz</text>
			{/each}
			<circle cx={SX(fUse)} cy={SY(z.x)} r="6" class="dot" />
			{#if offScale}<text x={SX(fUse) + 10} y={offY} class="tk halo">off the scale {z.x > 0 ? '↑' : '↓'}</text>{/if}
			{#each fTicks as t (t)}
				<line x1={SX(t)} y1={CY1} x2={SX(t)} y2={CY1 + 5} class="zero" />
				<text x={SX(t)} y={CY1 + 19} text-anchor="middle" class="tk">{t}</text>
			{/each}
			<text x={(CX0 + CX1) / 2} y={CY1 + 38} text-anchor="middle" class="tk">frequency (MHz)</text>
		</svg>
	</div>

	<svg class="ruler" viewBox="0 0 {VW} 70" role="img" aria-label="Your wire is {lUse.toFixed(2)} metres; half a wavelength in free space at this frequency is {half.toFixed(2)} metres.">
		<line x1={WX(0)} y1="22" x2={WX(half)} y2="22" class="free" />
		<text x={halfLabelLeft ? WX(half) : WX(half) + 8} y="16" text-anchor={halfLabelLeft ? 'end' : 'start'} class="tk">λ/2 in free space: {half.toFixed(2)} m</text>
		<line x1={WX(0)} y1="44" x2={WX(lUse)} y2="44" class="wire" />
		<circle cx={WX(lUse / 2)} cy="44" r="4" class="feed" />
		<text x={WX(0)} y="64" class="tk b">your wire: {lUse.toFixed(2)} m</text>
	</svg>

	<p class="small advice">{advice}</p>
	<p class="tiny muted">
		An <b>antenna analyser</b> feeds a tiny test signal into the antenna and measures its resistance (R) and reactance (X) at the frequency you
		set. Model: a thin wire dipole in free space. Hint: start from 150 ÷ f, then trim about 5 %.
	</p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	{#if lastAha}<p class="small aha" aria-live="polite">{lastAha}</p>{/if}
</div>

<style>
	.controls {
		display: grid;
		grid-template-columns: 1.3fr 1fr;
		gap: 1rem;
	}
	.ctl {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.num {
		width: 6.5rem;
		font-size: 1rem;
		padding: 0.25rem 0.4rem;
		border: 1px solid var(--line-strong);
		border-radius: 6px;
		background: var(--surface);
		color: var(--ink);
	}
	.chips {
		flex-wrap: wrap;
	}
	.bad-note {
		flex-basis: 100%;
		color: var(--bad);
		font-weight: 600;
	}
	.lab {
		display: grid;
		grid-template-columns: 220px 1fr;
		gap: 0.75rem;
		margin-top: 0.75rem;
		align-items: start;
	}
	.screen {
		background: var(--night);
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.7rem 0.8rem;
		font-family: var(--font-mono);
		box-shadow: inset 0 0 0 2px var(--night-2);
	}
	.srow {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		margin: 0.15rem 0;
		flex-wrap: wrap;
	}
	.srow span {
		color: color-mix(in srgb, var(--night-ink) 65%, transparent);
		font-size: 0.8rem;
		min-width: 2rem;
	}
	.srow b {
		font-size: 1.15rem;
		color: var(--glow);
	}
	.srow em {
		font-style: normal;
		font-size: 0.8rem;
		font-weight: 700;
	}
	.gauge {
		margin-top: 0.5rem;
	}
	.gtrack {
		position: relative;
		height: 12px;
		background: color-mix(in srgb, var(--night-ink) 15%, transparent);
		border-radius: 6px;
	}
	.gzero {
		position: absolute;
		left: 50%;
		top: -3px;
		bottom: -3px;
		width: 2px;
		background: var(--night-ink);
	}
	.needle {
		position: absolute;
		top: -4px;
		width: 6px;
		height: 20px;
		margin-left: -3px;
		border-radius: 3px;
		background: var(--glow);
	}
	.glab {
		display: flex;
		justify-content: space-between;
		font-size: 0.7rem;
		margin-top: 0.2rem;
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.ind {
		fill: var(--series-soft);
		opacity: 0.45;
	}
	.cap {
		fill: var(--accent-soft);
		opacity: 0.6;
	}
	.reg {
		font: 600 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.tk.halo,
	.reg.halo {
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.reg.b {
		font-weight: 800;
		fill: var(--ink);
	}
	.zero {
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.tk {
		font: 600 11.5px var(--font-mono);
		fill: var(--muted);
	}
	.tk.b {
		fill: var(--ink);
		font-weight: 800;
	}
	.sweep {
		fill: none;
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.cross {
		stroke: var(--ok);
		stroke-width: 1.5;
		stroke-dasharray: 4 3;
	}
	.dot {
		fill: var(--accent);
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.ruler {
		margin-top: 0.6rem;
	}
	.free {
		stroke: var(--line-strong);
		stroke-width: 6;
		stroke-dasharray: 2 3;
	}
	.wire {
		stroke: var(--series-2);
		stroke-width: 5;
		stroke-linecap: round;
	}
	.feed {
		fill: var(--ink);
	}
	.advice {
		background: var(--info-soft);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0.3rem;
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
	.aha {
		background: var(--ok-soft);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0 0;
	}
	@media (max-width: 640px) {
		.controls,
		.lab {
			grid-template-columns: 1fr;
		}
	}
</style>
