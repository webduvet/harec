/**
 * Measurements module: SWR and power maths, the cross-needle SWR meter drawing, the antenna-analyser sweep model,
 * and meter loading. Shared by the lesson's widgets and the question bank.
 */

// ── SWR from forward and reflected power ─────────────────────────────────────────

/** SWR from forward and reflected power. Everything coming back (or more) is an infinite SWR. */
export function swrFromPowers(pf: number, pr: number): number {
	if (pf <= 0 || pr >= pf) return Infinity;
	const rho = Math.sqrt(Math.max(0, pr) / pf);
	return (1 + rho) / (1 - rho);
}

/** Reflected power that gives this SWR at this forward power. */
export function reflectedFor(pf: number, swr: number): number {
	if (!Number.isFinite(swr)) return pf;
	const rho = (swr - 1) / (swr + 1);
	return pf * rho * rho;
}

/** SWR as people write it: 1.5, 2, ∞. */
export const swrText = (s: number) => (Number.isFinite(s) ? String(+s.toFixed(1)) : '∞');

// ── the cross-needle meter ───────────────────────────────────────────────────────

/** Full-scale forward and reflected power (W). */
export const FWD_FS = 100;
export const REF_FS = 20;
const W = 520;
const H = 378;
const PL = { x: 70, y: 340 };
const PR = { x: 450, y: 340 };
/** needle angles from straight up: forward turns clockwise, reflected anticlockwise */
const A0 = 30;
const A1 = 75;
const B0 = 40;
const B1 = 70;
const RF = 345;
const RR = 330;
const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Like most real meters, the needle swing follows the RF voltage (the square root of the power). So the power scales are
 * spread out at the low end and crowded together at the high end: 0–5 W takes a fifth of the forward swing.
 */
const fwdAngle = (pf: number) => A0 + (A1 - A0) * Math.sqrt(Math.min(Math.max(pf, 0), FWD_FS * 1.02) / FWD_FS);
const refAngle = (pr: number) => B0 + (B1 - B0) * Math.sqrt(Math.min(Math.max(pr, 0), REF_FS * 1.02) / REF_FS);
const FWD_LABELS = [0, 5, 10, 20, 40, 60, 80, 100];
const REF_LABELS = [0, 2, 5, 10, 15, 20];
const onFwd = (deg: number, r: number) => ({ x: PL.x + r * Math.sin(rad(deg)), y: PL.y - r * Math.cos(rad(deg)) });
const onRef = (deg: number, r: number) => ({ x: PR.x - r * Math.sin(rad(deg)), y: PR.y - r * Math.cos(rad(deg)) });

/** Where the two needles cross (SVG units), and how far that is from each pivot. */
export function needleCrossing(pf: number, pr: number) {
	const a = rad(fwdAngle(pf));
	const b = rad(refAngle(pr));
	const t = (PR.x - PL.x) / (Math.sin(a) + Math.cos(a) * Math.tan(b));
	const s = (t * Math.cos(a)) / Math.cos(b);
	return { x: PL.x + t * Math.sin(a), y: PL.y - t * Math.cos(a), fromFwd: t, fromRef: s };
}

/** The needle-crossing region the meter is designed for (the SWR curves live here). */
export const CROSS_BOX = { x0: 120, x1: 420, y0: 80, y1: 300, fwdLen: RF - 6, refLen: RR - 6 };

const f1 = (n: number) => n.toFixed(1);
const arcPath = (pts: { x: number; y: number }[]) => 'M' + pts.map((p) => `${f1(p.x)},${f1(p.y)}`).join(' L');

export const SWR_CURVES = [1, 1.5, 2, 3, 5, Infinity];
const CURVE_TOP = 112;
const HALO = 'paint-order="stroke" stroke="var(--surface, #fff)" stroke-width="4" stroke-linejoin="round"';

export interface CrossNeedleOptions {
	/** ring the crossing point and label the reading */
	showCrossing?: boolean;
	maxWidth?: number;
	/** accessible description; default states the needle positions in words */
	label?: string;
}

/** A cross-needle SWR/power meter face with the needles at pf (W forward) and pr (W reflected). */
export function crossNeedleSvg(pf: number, pr: number, opts: CrossNeedleOptions = {}): string {
	const o: string[] = [];
	const ink = 'var(--ink, #1b2232)';
	const fwdC = 'var(--series, #257de0)';
	const refC = 'var(--series-2, #f47230)';
	const swrC = 'var(--bad, #c03a28)';
	const txt = (x: number, y: number, s: string, extra = '') =>
		`<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" dominant-baseline="middle" ${extra}>${s}</text>`;
	o.push(`<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="18" fill="var(--surface, #fff)" stroke="var(--line-strong, #cbc2ad)" stroke-width="2"/>`);

	// SWR curves: every crossing for one SWR (labels drawn last, over the needles)
	const curveLabels: string[] = [];
	for (const s of SWR_CURVES) {
		const pts: { x: number; y: number }[] = [];
		for (let pf = 2; pf <= FWD_FS + 0.01; pf += 0.5) {
			const pr = reflectedFor(pf, s);
			if (pr > REF_FS + 0.01) break;
			const c = needleCrossing(pf, pr);
			// leave the crowded top, where every curve meets at zero power
			if (c.y >= CURVE_TOP) pts.push(c);
		}
		if (pts.length < 2) continue;
		const end = pts[pts.length - 1];
		o.push(`<path d="${arcPath(pts)}" fill="none" stroke="${swrC}" stroke-width="${s === 1 ? 1.2 : 1.6}" stroke-opacity="${s === 1 ? 0.6 : 0.85}"/>`);
		const lab = Number.isFinite(s) ? String(s) : '∞';
		// the label sits just below the end of its curve; the SWR 1 "curve" lies along the reflected needle's rest
		// position, so its label goes beside that needle instead of on it
		const at = s === 1 ? { x: end.x + 17, y: end.y + 4 } : { x: end.x - 2, y: end.y + 16 };
		curveLabels.push(txt(at.x, at.y, lab, `font-size="17" font-weight="700" fill="${swrC}" font-family="var(--font-mono, monospace)" ${HALO}`));
	}
	o.push(txt(262, 322, 'SWR', `font-size="15" font-weight="800" letter-spacing="1" fill="${swrC}"`));

	// forward scale (outer, sweeping right from the top centre)
	const fwdArc: { x: number; y: number }[] = [];
	for (let d = A0; d <= A1 + 0.01; d += 1) fwdArc.push(onFwd(d, RF));
	o.push(`<path d="${arcPath(fwdArc)}" fill="none" stroke="${fwdC}" stroke-width="2"/>`);
	for (let p = 0; p <= FWD_FS; p += p < 10 ? 1 : 5) {
		const d = fwdAngle(p);
		const big = FWD_LABELS.includes(p);
		const a = onFwd(d, RF);
		const b = onFwd(d, RF + (big ? 14 : 8));
		o.push(`<line x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" stroke="${fwdC}" stroke-width="${big ? 2.2 : 1.3}"/>`);
		if (big) {
			const t = onFwd(d, RF + 27);
			o.push(txt(t.x, t.y, String(p), `font-size="17" font-weight="700" fill="${ink}" font-family="var(--font-mono, monospace)"`));
		}
	}
	o.push(txt(466, 34, 'FWD', `font-size="16" font-weight="800" fill="${fwdC}"`));
	o.push(txt(466, 54, 'watts', `font-size="14" font-weight="600" fill="${fwdC}"`));

	// reflected scale (inner, sweeping left)
	const refArc: { x: number; y: number }[] = [];
	for (let d = B0; d <= B1 + 0.01; d += 1) refArc.push(onRef(d, RR));
	o.push(`<path d="${arcPath(refArc)}" fill="none" stroke="${refC}" stroke-width="2"/>`);
	for (let p = 0; p <= REF_FS; p += p < 2 ? 0.5 : 1) {
		const d = refAngle(p);
		const big = REF_LABELS.includes(p);
		const a = onRef(d, RR);
		const b = onRef(d, RR + (big ? 14 : 8));
		o.push(`<line x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}" stroke="${refC}" stroke-width="${big ? 2.2 : 1.3}"/>`);
		if (big) {
			const t = onRef(d, RR + 27);
			o.push(txt(t.x, t.y, String(p), `font-size="17" font-weight="700" fill="${ink}" font-family="var(--font-mono, monospace)"`));
		}
	}
	// mirror of the FWD title, top left, where no needle ever goes
	o.push(txt(W - 466, 34, 'REF', `font-size="16" font-weight="800" fill="${refC}"`));
	o.push(txt(W - 466, 54, 'watts', `font-size="14" font-weight="600" fill="${refC}"`));

	// needles
	const fa = fwdAngle(pf);
	const ra = refAngle(pr);
	const fTip = onFwd(fa, RF - 6);
	const rTip = onRef(ra, RR - 6);
	o.push(`<line x1="${PL.x}" y1="${PL.y}" x2="${f1(fTip.x)}" y2="${f1(fTip.y)}" stroke="${fwdC}" stroke-width="2.6" stroke-linecap="round"/>`);
	o.push(`<line x1="${PR.x}" y1="${PR.y}" x2="${f1(rTip.x)}" y2="${f1(rTip.y)}" stroke="${refC}" stroke-width="2.6" stroke-dasharray="10 5" stroke-linecap="round"/>`);
	for (const [p, c, lab, dx] of [
		[PL, fwdC, 'FWD', 36],
		[PR, refC, 'REF', -36]
	] as const) {
		o.push(`<circle cx="${p.x}" cy="${p.y}" r="9" fill="${c}"/><circle cx="${p.x}" cy="${p.y}" r="3.5" fill="var(--surface, #fff)"/>`);
		o.push(txt(p.x + dx, p.y + 2, lab, `font-size="16" font-weight="800" fill="${c}"`));
	}
	o.push(...curveLabels);
	if (opts.showCrossing) {
		const c = needleCrossing(pf, pr);
		o.push(`<circle cx="${f1(c.x)}" cy="${f1(c.y)}" r="11" fill="none" stroke="${ink}" stroke-width="2.2"/>`);
	}
	const label =
		opts.label ??
		`Cross-needle SWR meter. The forward needle points at ${+pf.toFixed(1)} watts on the FWD scale; the reflected needle points at ${+pr.toFixed(1)} watts on the REF scale.`;
	return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${opts.maxWidth ?? 520}px;display:block;margin:0 auto" role="img" aria-label="${label}" font-family="var(--font-sans, sans-serif)">${o.join('')}</svg>`;
}

/**
 * Meter readings used by the widget and the bank: tidy powers that sit exactly on a drawn SWR curve. (100 W / 4 W is left
 * out: its crossing is the very end of the 1.5 curve, right where that curve's label sits.)
 */
export const NEEDLE_POOL: { pf: number; pr: number; swr: number }[] = [
	[40, 0, 1],
	[70, 0, 1],
	[25, 0, 1],
	[50, 2, 1.5],
	[75, 3, 1.5],
	[25, 1, 1.5],
	[45, 5, 2],
	[90, 10, 2],
	[20, 5, 3],
	[40, 10, 3],
	[60, 15, 3],
	[80, 20, 3],
	[45, 20, 5],
	[5, 5, Infinity],
	[10, 10, Infinity],
	[15, 15, Infinity],
	[20, 20, Infinity]
].map(([pf, pr, swr]) => ({ pf, pr, swr }));

// ── antenna analyser: an 80 m dipole ─────────────────────────────────────────────

export const BAND_LO = 3500;
export const BAND_HI = 3800;
/** resistance of the dipole near resonance (Ω) */
export const DIPOLE_R = 60;
/** how fast the reactance grows away from resonance (Ω) */
const X_SLOPE = 1350;

/** Resonant frequency (kHz) of a dipole whose legs are each `leg` metres long. */
export const legToF0 = (leg: number) => 71500 / leg;

/** Impedance of the dipole at f (kHz) when it resonates at f0 (kHz). */
export function dipoleZ(f: number, f0: number) {
	return { R: DIPOLE_R, X: X_SLOPE * (f / f0 - f0 / f) };
}

/** SWR on a 50 Ω line for a load R + jX. */
export function swrOf(R: number, X: number, z0 = 50): number {
	const g = Math.sqrt(((R - z0) ** 2 + X * X) / ((R + z0) ** 2 + X * X));
	return g >= 1 ? Infinity : (1 + g) / (1 - g);
}

export const sweepSwr = (f: number, f0: number) => {
	const z = dipoleZ(f, f0);
	return swrOf(z.R, z.X);
};

/** The frequencies (kHz) either side of resonance where the SWR rises through 2. */
export function edges2to1(f0: number): { lo: number; hi: number } {
	const find = (a: number, b: number) => {
		// a is below 2, b above (or the other way round): bisect
		for (let i = 0; i < 60; i++) {
			const m = (a + b) / 2;
			if (sweepSwr(m, f0) < 2 === sweepSwr(a, f0) < 2) a = m;
			else b = m;
		}
		return (a + b) / 2;
	};
	return { lo: find(f0, f0 * 0.9), hi: find(f0, f0 * 1.1) };
}

export interface SweepOptions {
	maxWidth?: number;
	/** mark these frequencies on the axis with a small labelled tick */
	marks?: number[];
}

/** The top of the analyser's SWR scale: higher readings are drawn flat along the top, as "off the scale". */
export const SWEEP_TOP = 5;

/**
 * The sweep curve as polyline point lists, split into the parts on the scale and the parts clipped at SWEEP_TOP
 * (drawn differently, so a clipped stretch is never mistaken for a measured plateau).
 */
export function sweepRuns(f0: number, X: (f: number) => number, Y: (s: number) => number): { on: string[]; off: string[] } {
	const on: string[] = [];
	const off: string[] = [];
	let run: string[] = [];
	let clipped: boolean | null = null;
	for (let f = BAND_LO; f <= BAND_HI; f += 2) {
		const s = sweepSwr(f, f0);
		const c = s >= SWEEP_TOP;
		const pt = `${X(f).toFixed(1)},${Y(Math.min(s, SWEEP_TOP)).toFixed(1)}`;
		if (clipped !== null && c !== clipped) {
			// close the run at this point too, so the two styles join up
			run.push(pt);
			(clipped ? off : on).push(run.join(' '));
			run = [];
		}
		clipped = c;
		run.push(pt);
	}
	if (run.length > 1) (clipped ? off : on).push(run.join(' '));
	return { on, off };
}

/** An analyser screen: SWR (1 to 5) against frequency across the 80 m band. */
export function sweepSvg(f0: number, opts: SweepOptions = {}): string {
	const w = 560;
	const h = 300;
	const X = (f: number) => 56 + ((f - BAND_LO) / (BAND_HI - BAND_LO)) * 480;
	const Y = (s: number) => 30 + ((SWEEP_TOP - Math.min(s, SWEEP_TOP)) / 4) * 220;
	const o: string[] = [];
	const ink = 'var(--ink, #1b2232)';
	const muted = 'var(--muted, #6f778a)';
	const blue = 'var(--series, #257de0)';
	o.push(`<rect x="56" y="30" width="480" height="220" fill="var(--surface, #fff)" stroke="var(--line-strong, #cbc2ad)"/>`);
	for (const s of [1.5, 2, 3, 4]) {
		o.push(`<line x1="56" y1="${Y(s)}" x2="536" y2="${Y(s)}" ${s === 2 ? 'stroke="var(--ink-2, #475166)" stroke-width="1.5" stroke-dasharray="6 4"' : 'stroke="var(--line, #e0d9c9)"'}/>`);
	}
	for (const s of [1, 1.5, 2, 3, 4, 5]) o.push(`<text x="48" y="${Y(s) + 4}" text-anchor="end" font-size="12" fill="${muted}" font-family="var(--font-mono, monospace)">${s}</text>`);
	for (let f = BAND_LO; f <= BAND_HI; f += 50) {
		o.push(`<line x1="${X(f)}" y1="250" x2="${X(f)}" y2="256" stroke="${muted}"/>`);
		o.push(`<text x="${X(f)}" y="270" text-anchor="middle" font-size="12" fill="${muted}" font-family="var(--font-mono, monospace)">${f}</text>`);
	}
	o.push(`<text x="536" y="292" text-anchor="end" font-size="12" fill="${muted}">frequency (kHz)</text>`);
	o.push(`<text x="14" y="140" text-anchor="middle" font-size="12" fill="${muted}" transform="rotate(-90 14 140)">SWR</text>`);
	// the 2:1 label goes on the side of the chart away from the dip, so the curve never runs through it
	const right = f0 < (BAND_LO + BAND_HI) / 2;
	o.push(`<text x="${right ? 530 : 62}" y="${Y(2) - 5}" text-anchor="${right ? 'end' : 'start'}" font-size="12" font-weight="700" fill="var(--ink-2, #475166)">2:1</text>`);
	const runs = sweepRuns(f0, X, Y);
	for (const r of runs.off) o.push(`<polyline points="${r}" fill="none" stroke="${blue}" stroke-width="2" stroke-dasharray="2 5" stroke-opacity="0.6"/>`);
	for (const r of runs.on) o.push(`<polyline points="${r}" fill="none" stroke="${blue}" stroke-width="2.5"/>`);
	if (runs.off.length) {
		// a small key in the bottom-left corner: dotted along the top = off the scale
		o.push(`<line x1="56" y1="288" x2="78" y2="288" stroke="${blue}" stroke-width="2" stroke-dasharray="2 5" stroke-opacity="0.6"/>`);
		o.push(`<text x="84" y="292" font-size="12" fill="${muted}">above 5: off the scale</text>`);
	}
	for (const m of opts.marks ?? []) o.push(`<line x1="${X(m)}" y1="250" x2="${X(m)}" y2="244" stroke="${ink}" stroke-width="2"/>`);
	return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${opts.maxWidth ?? 520}px;display:block" role="img" aria-label="Antenna analyser sweep: SWR from 1 to 5 up the side, frequency from ${BAND_LO} to ${BAND_HI} kilohertz along the bottom." font-family="var(--font-sans, sans-serif)">${o.join('')}</svg>`;
}

// ── meter loading ────────────────────────────────────────────────────────────────

/** Two equal resistors R across vs volts; a voltmeter of resistance rm across the bottom one. */
export function voltmeterLoaded(vs: number, r: number, rm: number) {
	const par = (r * rm) / (r + rm);
	const shown = (vs * par) / (r + par);
	const truth = vs / 2;
	return { truth, shown, error: shown / truth - 1, par, iMeter: shown / rm, iTotal: (vs - shown) / r };
}

/** A load r across v volts; an ammeter of resistance rm in series. */
export function ammeterLoaded(v: number, r: number, rm: number) {
	const truth = v / r;
	const shown = v / (r + rm);
	return { truth, shown, error: shown / truth - 1, meterDrop: shown * rm };
}
