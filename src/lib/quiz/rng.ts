/** Small seeded PRNG (mulberry32) so a question variant can be rebuilt from (qid, seed). */
export interface Rng {
	/** float in [0, 1) */
	next(): number;
	/** integer in [min, max] inclusive */
	int(min: number, max: number): number;
	pick<T>(items: readonly T[]): T;
	/** n distinct items */
	sample<T>(items: readonly T[], n: number): T[];
	shuffle<T>(items: readonly T[]): T[];
	chance(p: number): boolean;
}

export function hashString(s: string): number {
	let h = 2166136261;
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}

export function makeRng(seed: number): Rng {
	let a = seed >>> 0;
	const next = () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	const shuffle = <T>(items: readonly T[]): T[] => {
		const out = items.slice();
		for (let i = out.length - 1; i > 0; i--) {
			const j = Math.floor(next() * (i + 1));
			[out[i], out[j]] = [out[j], out[i]];
		}
		return out;
	};
	return {
		next,
		int: (min, max) => min + Math.floor(next() * (max - min + 1)),
		pick: (items) => items[Math.floor(next() * items.length)],
		sample: (items, n) => shuffle(items).slice(0, n),
		shuffle,
		chance: (p) => next() < p
	};
}

export function randomSeed(): number {
	return Math.floor(Math.random() * 2 ** 31);
}
