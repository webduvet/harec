import { SECTIONS, type Section } from './types';

export interface AnswerLite {
	section: string;
	module: string;
	correct: boolean;
	/** ms epoch */
	at: number;
}

export interface Mastery {
	/** 0..1 estimate of answering a fresh question correctly */
	p: number;
	/** answers the estimate is based on */
	n: number;
}

/**
 * Recency-weighted accuracy with a weak prior towards 50 %.
 * The last ~30 answers count; each older answer weighs a bit less.
 */
export function estimate(answers: AnswerLite[]): Mastery {
	const recent = [...answers].sort((a, b) => b.at - a.at).slice(0, 30);
	let w = 0;
	let c = 0;
	recent.forEach((a, i) => {
		const weight = Math.pow(0.93, i);
		w += weight;
		if (a.correct) c += weight;
	});
	return { p: (c + 1) / (w + 2), n: recent.length };
}

export function masteryBy(answers: AnswerLite[], key: 'section' | 'module'): Map<string, Mastery> {
	const groups = new Map<string, AnswerLite[]>();
	for (const a of answers) {
		const k = a[key];
		if (!groups.has(k)) groups.set(k, []);
		groups.get(k)!.push(a);
	}
	const out = new Map<string, Mastery>();
	for (const [k, list] of groups) out.set(k, estimate(list));
	return out;
}

/** Signal-strength style label for a mastery value. */
export function sMeter(m: Mastery | undefined): { label: string; units: number } {
	if (!m || m.n === 0) return { label: 'S0', units: 0 };
	const units = Math.max(1, Math.min(9, Math.round(m.p * 9)));
	if (m.p >= 0.95 && m.n >= 8) return { label: 'S9+20', units: 11 };
	if (m.p >= 0.88 && m.n >= 5) return { label: 'S9+10', units: 10 };
	return { label: `S${units}`, units };
}

/** Probability of guessing right on a 4-option question: the baseline for unstudied sections. */
const GUESS = 0.25;

function normalCdf(x: number): number {
	// Abramowitz–Stegun 7.1.26
	const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
	const y =
		1 -
		((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
			t *
			Math.exp(-(x * x) / 2);
	return x >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}

export interface PartReadiness {
	expected: number;
	/** standard deviation of the predicted score */
	sd: number;
	passChance: number;
	/** sections with no answers yet */
	unknown: Section[];
}

export interface Readiness {
	A: PartReadiness;
	B: PartReadiness;
	passChance: number;
	/** share of the exam's sections with at least a few answers */
	coverage: number;
}

/** Expected exam score per part and a rough pass probability (normal approximation). */
export function readiness(
	bySection: Map<string, Mastery>,
	blueprint: Record<Section, { count: number }>,
	passMark = 18
): Readiness {
	const part = (prefix: 'A' | 'B'): PartReadiness => {
		let mean = 0;
		let variance = 0;
		const unknown: Section[] = [];
		for (const s of SECTIONS.filter((s) => s.startsWith(prefix))) {
			const m = bySection.get(s);
			const p = m && m.n >= 3 ? m.p : m && m.n > 0 ? (m.p * m.n + GUESS * (3 - m.n)) / 3 : GUESS;
			if (!m || m.n === 0) unknown.push(s);
			const n = blueprint[s].count;
			mean += n * p;
			variance += n * p * (1 - p);
		}
		const sd = Math.sqrt(Math.max(variance, 1e-6));
		return { expected: mean, sd, passChance: 1 - normalCdf((passMark - 0.5 - mean) / sd), unknown };
	};
	const A = part('A');
	const B = part('B');
	const known = SECTIONS.filter((s) => (bySection.get(s)?.n ?? 0) >= 3).length;
	return { A, B, passChance: A.passChance * B.passChance, coverage: known / SECTIONS.length };
}
