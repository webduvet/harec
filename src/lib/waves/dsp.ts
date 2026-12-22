/** Small, honest DSP helpers for the teaching widgets (sizes are tiny, so plain O(N²) maths is fine). */

/** Magnitude spectrum of real samples: bin k ↔ k × (sampleRate / N). Amplitudes are scaled so a sine of amplitude A shows as A. */
export function spectrum(x: number[]): number[] {
	const N = x.length;
	const out: number[] = [];
	for (let k = 0; k <= N / 2; k++) {
		let re = 0;
		let im = 0;
		for (let n = 0; n < N; n++) {
			const a = (2 * Math.PI * k * n) / N;
			re += x[n] * Math.cos(a);
			im -= x[n] * Math.sin(a);
		}
		const mag = Math.hypot(re, im) / N;
		out.push(k === 0 || k === N / 2 ? mag : 2 * mag);
	}
	return out;
}

/** The frequency you actually get when a tone f is sampled at fs (folding around multiples of fs). */
export function aliasOf(f: number, fs: number): number {
	const r = ((f % fs) + fs) % fs;
	return Math.min(r, fs - r);
}

/** Round x (in −1…1) to the nearest of 2^bits levels spread evenly over −1…1; values outside clip. */
export function quantise(x: number, bits: number): number {
	const levels = 2 ** bits;
	const step = 2 / (levels - 1);
	const c = Math.max(-1, Math.min(1, x));
	return -1 + Math.round((c + 1) / step) * step;
}

/** Cosine similarity of two equally long sampled waveforms: 1 = same shape (whatever the size). */
export function shapeMatch(a: number[], b: number[]): number {
	let ab = 0;
	let aa = 0;
	let bb = 0;
	for (let i = 0; i < a.length; i++) {
		ab += a[i] * b[i];
		aa += a[i] * a[i];
		bb += b[i] * b[i];
	}
	return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}

/** One period of a named waveform at phase u ∈ [0, 1). */
export const SHAPES = {
	sine: (u: number) => Math.sin(2 * Math.PI * u),
	square: (u: number) => (((u % 1) + 1) % 1 < 0.5 ? 1 : -1),
	triangle: (u: number) => {
		const p = (((u % 1) + 1) % 1);
		return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4;
	},
	sawtooth: (u: number) => {
		const p = (((u % 1) + 1) % 1);
		return p < 0.5 ? 2 * p : 2 * p - 2;
	}
};
export type ShapeName = keyof typeof SHAPES;

/** Sum of harmonics: amps[0] is the fundamental, amps[1] the 2nd harmonic, … */
export const additive = (amps: number[]) => (u: number) => amps.reduce((s, a, i) => s + a * Math.sin(2 * Math.PI * (i + 1) * u), 0);

/** Fourier recipe for the shapes (harmonics 1…n). */
export function recipe(shape: ShapeName, n: number): number[] {
	return Array.from({ length: n }, (_, i) => {
		const h = i + 1;
		if (shape === 'sine') return h === 1 ? 1 : 0;
		if (shape === 'square') return h % 2 ? 1 / h : 0;
		if (shape === 'sawtooth') return (h % 2 ? 1 : -1) / h;
		return h % 2 ? ((((h - 1) / 2) % 2 ? -1 : 1) * 1) / (h * h) : 0; // triangle
	});
}

export const sampleFn = (f: (u: number) => number, n = 256) => Array.from({ length: n }, (_, i) => f(i / n));
