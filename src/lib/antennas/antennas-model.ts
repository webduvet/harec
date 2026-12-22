/**
 * Antenna maths for the Antennas module: lengths, field zones, the half-wave standing wave,
 * radiation patterns (dipole, vertical, 3-element Yagi, ground plane), dipole feed impedance
 * and the dB chain for EIRP and ERP. Pure functions, shared by widgets, figures and the bank.
 */

const RAD = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// ── lengths ────────────────────────────────────────────────────────────

/** Free-space wavelength in metres for a frequency in MHz (λ = 300 / f). */
export const lambdaOf = (fMHz: number) => 300 / fMHz;
/** Half a wavelength in free space, metres (150 / f). */
export const halfWaveFree = (fMHz: number) => 150 / fMHz;
/** Length to cut a half-wave wire: about 5 % shorter than free space. */
export const halfWaveCut = (fMHz: number) => (0.95 * 150) / fMHz;
/** Length to cut a quarter-wave vertical element: about 5 % shorter than free space. */
export const quarterWaveCut = (fMHz: number) => (0.95 * 75) / fMHz;

// ── decibels ───────────────────────────────────────────────────────────

/** Gain of a half-wave dipole in free space over the isotropic antenna. */
export const DIPOLE_DBI = 2.15;
export const toDb = (ratio: number) => 10 * Math.log10(ratio);
export const fromDb = (db: number) => 10 ** (db / 10);
export const dbiFromDbd = (dbd: number) => dbd + DIPOLE_DBI;
export const dbdFromDbi = (dbi: number) => dbi - DIPOLE_DBI;

/** The dBW values the exam expects you to know (Table 9-B style), in watts. */
export const DBW_TABLE: [number, number][] = [
	[10, 10],
	[12, 15],
	[14, 25],
	[17, 50],
	[20, 100],
	[26, 400],
	[30, 1000],
	[32, 1500]
];

/** Watts for a dBW figure, using the exam's rounded table values when it is one of them. */
export function wattsOf(dbw: number): number {
	const hit = DBW_TABLE.find(([d]) => Math.abs(d - dbw) < 1e-9);
	return hit ? hit[1] : fromDb(dbw);
}

/** dBW for a power in watts, using the table values when it is one of them. */
export function dbwOf(watts: number): number {
	const hit = DBW_TABLE.find(([, w]) => Math.abs(w - watts) < 1e-9);
	return hit ? hit[0] : toDb(watts);
}

export interface Chain {
	/** transmitter output, dBW */
	tx: number;
	/** amplifier gain, dB */
	amp: number;
	/** feeder and other losses, dB (a positive number) */
	loss: number;
	/** antenna gain, dBi */
	gainDbi: number;
}

/** EIRP and ERP in dBW for a station chain. */
export function effectivePower(c: Chain) {
	const atAntenna = c.tx + c.amp - c.loss;
	const eirp = atAntenna + c.gainDbi;
	return { atAntenna, eirp, erp: eirp - DIPOLE_DBI };
}

// ── field zones (rule of thumb for a half-wave dipole on its own band) ─

export type Zone = 'reactive' | 'reactive-edge' | 'radiating' | 'far';

/**
 * Which region a point at distance d (m) from a half-wave dipole is in.
 * Reactive near field to between λ/4 and λ/2; radiating near field to about λ; far field beyond.
 */
export function zoneAt(d: number, lambda: number): Zone {
	if (d < lambda / 4) return 'reactive';
	if (d < lambda / 2) return 'reactive-edge';
	if (d < lambda) return 'radiating';
	return 'far';
}

export const ZONE_NAMES: Record<Zone, string> = {
	reactive: 'Reactive near field',
	'reactive-edge': 'Edge of the reactive near field',
	radiating: 'Radiating near field',
	far: 'Far field'
};

/**
 * Relative strengths of the travelling (radiated) field, which falls as 1/d, and the parked
 * (reactive) field, which falls as 1/d² (or faster). Both are 1 at d = λ/2π, where they are equal.
 */
export function fieldLevels(d: number, lambda: number) {
	const k = lambda / (2 * Math.PI) / d;
	return { travelling: k, parked: k * k };
}

// ── voltage and current along a half-wave wire ─────────────────────────

/**
 * Standing wave on a resonant half-wave wire at position p (0 = one end, 1 = the other end).
 * current and voltage are fractions of their maximum; impedance is the feed impedance (Ω) you
 * would see if you fed the wire at that point (73 Ω at the centre, a few kΩ at the ends).
 */
export function halfWaveAt(p: number) {
	const kx = Math.PI * (clamp(p, 0, 1) - 0.5);
	const c = Math.cos(kx);
	// a little current always flows into the end insulators, and the wire's resistance means the voltage is never quite zero
	const current = 0.03 + 0.97 * Math.abs(c);
	const voltage = 0.03 + 0.97 * Math.abs(Math.sin(kx));
	const impedance = (73 * 1.02) / (c * c + 0.02);
	return { current, voltage, impedance, sign: kx < 0 ? -1 : 1 };
}

// ── radiation patterns ─────────────────────────────────────────────────
// All return a field strength (not power), unnormalised. Angles in degrees.
// Elevation el: 0 = horizon, 90 = straight up. Azimuth is measured as stated per function.

/** Far field of a half-wave dipole, given the cosine of the angle from the wire's axis. */
export function dipoleElement(cosPsi: number): number {
	const s = Math.sqrt(Math.max(1 - cosPsi * cosPsi, 1e-12));
	return Math.abs(Math.cos((Math.PI / 2) * cosPsi) / s);
}

/**
 * Horizontal half-wave dipole at height h (in wavelengths) over perfect ground.
 * az is measured from the wire's direction (90 = broadside).
 */
export function horizontalDipole(el: number, az: number, h: number): number {
	const cosPsi = Math.cos(el * RAD) * Math.cos(az * RAD);
	return dipoleElement(cosPsi) * Math.abs(2 * Math.sin(2 * Math.PI * h * Math.sin(el * RAD)));
}

/** Vertical half-wave dipole with its lower end at the ground, over perfect ground. Same in every compass direction. */
export function verticalDipole(el: number): number {
	const s = Math.sin(el * RAD);
	return dipoleElement(s) * Math.abs(2 * Math.cos((Math.PI / 2) * s));
}

/** Three-element Yagi: director at +0.10 λ, driven element at 0, reflector at −0.15 λ (positions along the boom). */
const YAGI_POS = [0.1, 0, -0.15];
const YAGI_I: [number, number][] = [
	[0.7 * Math.cos(-160 * RAD), 0.7 * Math.sin(-160 * RAD)],
	[1, 0],
	[0.35 * Math.cos(160 * RAD), 0.35 * Math.sin(160 * RAD)]
];

/** 3-element Yagi in free space. az from the boom's front (0 = towards the director, 180 = behind). */
export function yagiFreeSpace(el: number, az: number): number {
	const ce = Math.cos(el * RAD);
	const ux = ce * Math.cos(az * RAD);
	const uy = ce * Math.sin(az * RAD);
	let re = 0;
	let im = 0;
	for (let k = 0; k < 3; k++) {
		const p = 2 * Math.PI * YAGI_POS[k] * ux;
		const [a, b] = YAGI_I[k];
		re += a * Math.cos(p) - b * Math.sin(p);
		im += a * Math.sin(p) + b * Math.cos(p);
	}
	return dipoleElement(uy) * Math.hypot(re, im);
}

/** 3-element Yagi at height h (wavelengths) over perfect ground. */
export function yagiOverGround(el: number, az: number, h: number): number {
	return yagiFreeSpace(el, az) * Math.abs(2 * Math.sin(2 * Math.PI * h * Math.sin(el * RAD)));
}

/** Free-space horizontal pattern of the Yagi in dB, relative to the front. */
export function yagiDb(az: number): number {
	return 20 * Math.log10(Math.max(yagiFreeSpace(0, az) / yagiFreeSpace(0, 0), 1e-6));
}

/**
 * Quarter-wave vertical over very good real ground (relative permittivity 50, conductivity 0.1 S/m, 14 MHz).
 * Real ground swallows the lowest angles, so the strongest radiation leaves at about 20°.
 */
export function groundPlaneRealGround(el: number): number {
	const er = 50;
	const sigma = 0.1;
	const lam = 300 / 14;
	const s = Math.sin(el * RAD);
	const c = Math.cos(el * RAD);
	// complex permittivity εr − j60λσ, Fresnel reflection for vertical polarisation
	const eRe = er;
	const eIm = -60 * lam * sigma;
	// root = sqrt(ε − cos²)
	const aRe = eRe - c * c;
	const aIm = eIm;
	const mod = Math.hypot(aRe, aIm);
	const ang = Math.atan2(aIm, aRe) / 2;
	const rRe = Math.sqrt(mod) * Math.cos(ang);
	const rIm = Math.sqrt(mod) * Math.sin(ang);
	// num = ε·s − root, den = ε·s + root
	const nRe = eRe * s - rRe;
	const nIm = eIm * s - rIm;
	const dRe = eRe * s + rRe;
	const dIm = eIm * s + rIm;
	const dd = dRe * dRe + dIm * dIm;
	const gRe = (nRe * dRe + nIm * dIm) / dd;
	const gIm = (nIm * dRe - nRe * dIm) / dd;
	const element = Math.cos((Math.PI / 2) * s) / Math.max(c, 1e-9);
	return element * Math.hypot(1 + gRe, gIm);
}

/** Largest value of f over a grid, with where it happened. */
export function peakOf(f: (x: number) => number, lo: number, hi: number, step = 0.25) {
	let best = -Infinity;
	let at = lo;
	for (let x = lo; x <= hi + 1e-9; x += step) {
		const v = f(x);
		if (v > best) {
			best = v;
			at = x;
		}
	}
	return { value: best, at };
}

/** Field ratio → dB, floored. */
export const fieldDb = (v: number, max: number, floor = -40) => (v <= 0 ? floor : Math.max(floor, 20 * Math.log10(v / max)));

/** Directivity (dBi) of a pattern f(el, az) defined over the whole sphere (el −90…90). */
export function directivityDbi(f: (el: number, az: number) => number, upperOnly = false, n = 90, m = 180): number {
	let total = 0;
	let max = 0;
	const elLo = upperOnly ? 0 : -90;
	const dEl = (90 - elLo) / n;
	for (let i = 0; i < n; i++) {
		const el = elLo + (i + 0.5) * dEl;
		const w = Math.cos(el * RAD) * dEl * RAD * ((2 * Math.PI) / m);
		for (let j = 0; j < m; j++) {
			const az = ((j + 0.5) * 360) / m;
			const u = f(el, az) ** 2;
			total += u * w;
			if (u > max) max = u;
		}
	}
	return toDb((4 * Math.PI * max) / total);
}

// ── feed impedance of a centre-fed wire (antenna analyser model) ───────

const EULER = 0.5772156649015329;

function simpson(f: (t: number) => number, a: number, b: number, n: number): number {
	if (n % 2) n++;
	const h = (b - a) / n;
	let s = f(a) + f(b);
	for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
	return (s * h) / 3;
}

/** Sine integral Si(x). */
export function Si(x: number): number {
	if (x === 0) return 0;
	return simpson((t) => (t === 0 ? 1 : Math.sin(t) / t), 0, x, 40 + Math.ceil(Math.abs(x) * 24));
}

/** Cosine integral Ci(x), x > 0. */
export function Ci(x: number): number {
	return EULER + Math.log(x) + simpson((t) => (t === 0 ? 0 : (Math.cos(t) - 1) / t), 0, x, 40 + Math.ceil(x * 24));
}

/** Wire radius in wavelengths for the analyser model (a 1 mm wire on 20 m). */
const WIRE_A = 0.001 / (300 / 14.2);

/**
 * Input impedance of a thin centre-fed wire of total length L (in wavelengths), by the induced-EMF
 * method with sinusoidal current. Beyond half a wave, a small term keeps the result finite near each
 * whole wavelength; short wires use the plain formula, so they stay strongly capacitive.
 */
export function wireZ(L: number): { r: number; x: number } {
	const k = 2 * Math.PI;
	const kl = k * L;
	const rr =
		60 *
		(EULER +
			Math.log(kl) -
			Ci(kl) +
			0.5 * Math.sin(kl) * (Si(2 * kl) - 2 * Si(kl)) +
			0.5 * Math.cos(kl) * (EULER + Math.log(kl / 2) + Ci(2 * kl) - 2 * Ci(kl)));
	const xm =
		30 *
		(2 * Si(kl) +
			Math.cos(kl) * (2 * Si(kl) - Si(2 * kl)) -
			Math.sin(kl) * (2 * Ci(kl) - Ci(2 * kl) - Ci((2 * k * WIRE_A * WIRE_A) / L)));
	const s = Math.sin(kl / 2) ** 2;
	// s = 1 at L = 0.5, so the two branches meet smoothly there
	const den = L < 0.5 ? s : s + 0.05 * (1 - s);
	return { r: rr / den, x: xm / den };
}

/**
 * The analyser model maps a real wire's length (in free-space wavelengths) onto the theory's length so that
 * resonances fall where the guide puts them: 0.95 × λ/2 for the fundamental, and 2×, 3×, 4×, 5× that frequency.
 * The anchors solve wireZ(L).x = 0 near 0.5 λ, 1 λ, 1.5 λ, 2 λ and 2.5 λ.
 */
const MAP_PHYS = [0, 0.475, 0.95, 1.425, 1.9, 2.375];
let MAP_MODEL: number[] | null = null;

function zeroX(lo: number, hi: number): number {
	let a = lo;
	let b = hi;
	const fa = wireZ(a).x;
	for (let i = 0; i < 50; i++) {
		const m = (a + b) / 2;
		if (Math.sign(wireZ(m).x) === Math.sign(fa)) a = m;
		else b = m;
	}
	return (a + b) / 2;
}

function modelAnchors(): number[] {
	if (!MAP_MODEL) {
		const r1 = zeroX(0.4, 0.5);
		const r2 = zeroX(1.0, 1.1);
		const r3 = zeroX(1.42, 1.55);
		const r4 = zeroX(2.0, 2.1);
		const r5 = zeroX(2.45, 2.55);
		MAP_MODEL = [0, r1, r2, r3, r4, r5];
	}
	return MAP_MODEL;
}

/** Smooth, monotone map (cubic Hermite through the anchors) from physical to model length. */
export function modelLength(phys: number): number {
	const xs = MAP_PHYS;
	const ys = modelAnchors();
	const n = xs.length;
	if (phys >= xs[n - 1]) return ys[n - 1] + (phys - xs[n - 1]) * ((ys[n - 1] - ys[n - 2]) / (xs[n - 1] - xs[n - 2]));
	let i = 0;
	while (phys > xs[i + 1]) i++;
	const sec = (j: number) => (ys[j + 1] - ys[j]) / (xs[j + 1] - xs[j]);
	const slope = (j: number) => (j === 0 ? sec(0) : j === n - 1 ? sec(n - 2) : (sec(j - 1) + sec(j)) / 2);
	const h = xs[i + 1] - xs[i];
	const t = (phys - xs[i]) / h;
	const t2 = t * t;
	const t3 = t2 * t;
	return (
		(2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * slope(i) + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * slope(i + 1)
	);
}

/** Scale so a resonant half-wave in free space reads about 73 Ω, the textbook figure. */
let R_SCALE: number | null = null;

/** Feed impedance (Ω) of a centre-fed wire `lengthM` metres long, measured at `fMHz`, in free space. */
export function dipoleImpedance(lengthM: number, fMHz: number): { r: number; x: number } {
	if (R_SCALE === null) R_SCALE = 73 / wireZ(modelAnchors()[1]).r;
	const L = modelLength(lengthM / lambdaOf(fMHz));
	const z = wireZ(Math.max(L, 0.02));
	return { r: z.r * R_SCALE, x: z.x * R_SCALE };
}

/**
 * About how many whole wavelengths long the wire is, electrically, at this frequency (0.95 × λ each, the same
 * shortening as the half-wave rule). Near 1, 2, 3 … the feed point is a high-resistance anti-resonance.
 */
export function wholeWaves(lengthM: number, fMHz: number): number {
	return lengthM / (0.95 * lambdaOf(fMHz));
}

/**
 * True where the usual rule (inductive = too long, capacitive = too short) turns round. That only happens
 * near a whole number of wavelengths, where reactance falls as the frequency rises.
 */
export function reactanceFlipped(lengthM: number, fMHz: number): boolean {
	const n = wholeWaves(lengthM, fMHz);
	const near = Math.round(n) >= 1 && Math.abs(n - Math.round(n)) < 0.3;
	return near && dipoleImpedance(lengthM, fMHz * 1.002).x < dipoleImpedance(lengthM, fMHz * 0.998).x;
}

/** SWR on a line of impedance z0 for a load R + jX. */
export function swrOf(r: number, x: number, z0 = 50): number {
	const nr = r - z0;
	const dr = r + z0;
	const g = Math.sqrt((nr * nr + x * x) / (dr * dr + x * x));
	return g >= 0.999999 ? Infinity : (1 + g) / (1 - g);
}

/** Words for a reactance. */
export function reactanceKind(x: number, tol = 10): 'resonant' | 'inductive' | 'capacitive' {
	if (Math.abs(x) < tol) return 'resonant';
	return x > 0 ? 'inductive' : 'capacitive';
}
