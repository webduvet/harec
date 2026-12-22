/**
 * Decibel arithmetic the way the exam does it: whole decibels built from 3s (×2) and 10s (×10).
 * Used by the decibels lesson, its widgets and its question bank.
 */

/** The decibel table every radio amateur learns: dB, the ratio the exam uses, and the true ratio. */
export const DB_TABLE: { db: number; ratio: number; exact: number; recipe: string }[] = [
	{ db: 30, ratio: 1000, exact: 1000, recipe: '10 + 10 + 10' },
	{ db: 20, ratio: 100, exact: 100, recipe: '10 + 10' },
	{ db: 10, ratio: 10, exact: 10, recipe: '10' },
	{ db: 9, ratio: 8, exact: 7.943, recipe: '3 + 3 + 3' },
	{ db: 6, ratio: 4, exact: 3.981, recipe: '3 + 3' },
	{ db: 3, ratio: 2, exact: 1.995, recipe: '3' },
	{ db: 0, ratio: 1, exact: 1, recipe: 'nothing' },
	{ db: -3, ratio: 0.5, exact: 0.501, recipe: '−3' },
	{ db: -6, ratio: 0.25, exact: 0.251, recipe: '−3 − 3' },
	{ db: -10, ratio: 0.1, exact: 0.1, recipe: '−10' },
	{ db: -20, ratio: 0.01, exact: 0.01, recipe: '−10 − 10' }
];

/** Power in dBW and in watts as the regulations round them (12 dBW is really 15.8 W, 32 dBW 1585 W). */
export const DBW_TABLE: [dbw: number, watts: number][] = [
	[10, 10],
	[12, 15],
	[14, 25],
	[17, 50],
	[20, 100],
	[26, 400],
	[30, 1000],
	[32, 1500]
];

/** True power ratio for any number of decibels: 10^(dB/10). */
export const exactRatio = (db: number) => 10 ** (db / 10);

/** True decibels for any power ratio: 10 × log10(ratio). */
export const exactDb = (ratio: number) => 10 * Math.log10(ratio);

/**
 * Split a whole number of dB into tens and threes with the fewest hops: 13 → 1 ten + 1 three, 7 → 1 ten − 1 three.
 * Every whole number can be written this way.
 */
export function hops(db: number): { tens: number; threes: number } {
	let best = { tens: 0, threes: 0 };
	let cost = Infinity;
	for (let tens = -9; tens <= 9; tens++) {
		const rest = db - 10 * tens;
		if (rest % 3 !== 0) continue;
		const threes = rest / 3;
		const c = Math.abs(tens) + Math.abs(threes);
		if (c < cost) {
			cost = c;
			best = { tens, threes };
		}
	}
	return best;
}

/** Clean up float noise: 0.30000000000000004 → 0.3. */
const tidy = (v: number) => Number(v.toPrecision(10));

/** The exam's power ratio for a whole number of dB, from 3s (×2) and 10s (×10): 13 → 20, 7 → 5, −6 → 0.25. */
export function ratioOf(db: number): number {
	if (!Number.isInteger(db)) return exactRatio(db);
	const { tens, threes } = hops(db);
	return tidy(10 ** tens * 2 ** threes);
}

/**
 * Whole decibels for a ratio made only of 2s and 10s (and so 5s): 20 → 13, 400 → 26, 0.25 → −6, 5 → 7.
 * Returns null for ratios that are not (3 has no tidy dB value).
 */
export function dbOf(ratio: number): number | null {
	if (!(ratio > 0)) return null;
	for (let tens = -9; tens <= 9; tens++) {
		const twos = Math.log2(ratio / 10 ** tens);
		const b = Math.round(twos);
		if (Math.abs(twos - b) < 1e-9 && Math.abs(b) <= 16) {
			// 10^tens × 2^b = 2^(tens+b) × 5^tens: the split is unique, so the first match is the only one
			return 10 * tens + 3 * b;
		}
	}
	return null;
}

const DBW_TO_W = new Map(DBW_TABLE);
const W_TO_DBW = new Map(DBW_TABLE.map(([d, w]) => [w, d]));

/** Watts for a whole number of dBW: the regulations’ table first (12 dBW → 15 W), otherwise 3s and 10s. */
export function wattsOf(dbw: number): number {
	return DBW_TO_W.get(dbw) ?? ratioOf(dbw);
}

/** dBW for a tidy power in watts (the inverse of wattsOf), or null if it has no whole-dB value. */
export function dbwOf(watts: number): number | null {
	return W_TO_DBW.get(watts) ?? dbOf(watts);
}

const MINUS = '−';
/** Plain number with a true minus sign and no float noise. */
export function signed(v: number, plus = true): string {
	const t = String(tidy(Math.abs(v)));
	return v < 0 ? MINUS + t : plus && v > 0 ? '+' + t : t;
}

/** "+13 dB", "−3 dB", "0 dB" (or another unit such as dBi). */
export function dbText(db: number, unit = 'dB'): string {
	return `${signed(db)} ${unit}`;
}

/** "17 dBW", "−3 dBW" (no plus sign: it is a level, not a change). */
export function levelText(dbw: number, unit = 'dBW'): string {
	return `${signed(dbw, false)} ${unit}`;
}

const FRACTIONS: Record<string, string> = { '0.5': '½', '0.25': '¼', '0.125': '⅛' };

/** "×400", "×2.5", "×½", "×¼", "×1/5", "×1/100". */
export function ratioText(r: number): string {
	if (r >= 1) return `×${tidy(r)}`;
	const f = FRACTIONS[String(tidy(r))];
	if (f) return `×${f}`;
	const inv = tidy(1 / r);
	return Number.isInteger(inv) ? `×1/${inv}` : `×${tidy(r)}`;
}

/** A ratio in words for prompts: "4 times", "a quarter", "one tenth". */
export function ratioWords(r: number): string {
	const words: Record<string, string> = { '0.5': 'half', '0.25': 'a quarter', '0.125': 'an eighth', '0.1': 'one tenth', '0.01': 'one hundredth' };
	return words[String(tidy(r))] ?? (r >= 1 ? `${tidy(r)} times` : `1/${tidy(1 / r)}`);
}

/** "1.5 kW", "400 W", "0.5 W", "10 mW". */
export function wattsText(w: number): string {
	if (w >= 1000) return `${tidy(w / 1000)} kW`;
	if (w >= 0.1) return `${tidy(w)} W`;
	return `${tidy(w * 1000)} mW`;
}

/**
 * The hops that build a whole number of dB, tens first:
 * 26 → { dbs: '10 + 10 + 3 + 3', times: '×10 ×10 ×2 ×2' }, 7 → { dbs: '10 − 3', times: '×10 ÷2' }.
 */
export function recipe(db: number): { dbs: string; times: string } {
	const { tens, threes } = hops(db);
	const list: number[] = [
		...Array<number>(Math.abs(tens)).fill(tens > 0 ? 10 : -10),
		...Array<number>(Math.abs(threes)).fill(threes > 0 ? 3 : -3)
	];
	if (!list.length) return { dbs: '0', times: '×1' };
	const dbs = list.map((d, i) => (i === 0 ? signed(d, false) : d > 0 ? `+ ${d}` : `${MINUS} ${-d}`)).join(' ');
	const times = list.map((d) => (d === 10 ? '×10' : d === 3 ? '×2' : d === -3 ? '÷2' : '÷10')).join(' ');
	return { dbs, times };
}

/** Levels along a chain: the start, then the level after each stage. */
export function chainLevels(start: number, changes: number[]): number[] {
	const out = [start];
	for (const c of changes) out.push(out[out.length - 1] + c);
	return out;
}

/** One S-unit is 6 dB: four times the power. */
export const S_UNIT_DB = 6;

/**
 * An S-meter reading for a signal `dbOverS9` decibels above (positive) or below (negative) S9.
 * Below S9 it counts S-units of 6 dB; above S9 the meter reads in dB over S9.
 */
export function sReading(dbOverS9: number): { s: number; over: number; text: string } {
	if (dbOverS9 > 0) return { s: 9, over: dbOverS9, text: `S9 + ${tidy(dbOverS9)} dB` };
	const s = Math.max(0, 9 + dbOverS9 / S_UNIT_DB);
	const r = Math.round(s * 10) / 10;
	return { s, over: 0, text: `S${r}` };
}
