import type { Difficulty } from './types';

export const XP = {
	blockDone: 10,
	blockSkipped: 3,
	widget: 20,
	answer: (d: Difficulty) => 5 + 5 * d,
	checkFirstCorrect: 5,
	quizGood: 20, // ≥ 80 %
	quizPerfect: 40, // 100 %
	examCorrect: 3,
	examPass: 100
} as const;

/** Ranks borrow from the ham's progression from listener to Elmer (mentor). */
export const RANKS = [
	{ xp: 0, title: 'Short-wave Listener', short: 'SWL' },
	{ xp: 100, title: 'Tuner', short: 'Tuner' },
	{ xp: 300, title: 'Operator', short: 'Op' },
	{ xp: 700, title: 'Rag-chewer', short: 'Rag-chewer' },
	{ xp: 1200, title: 'DXer', short: 'DXer' },
	{ xp: 2000, title: 'Contester', short: 'Contester' },
	{ xp: 3200, title: 'Elmer', short: 'Elmer' }
] as const;

export function rankFor(xp: number) {
	let i = 0;
	while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++;
	const current = RANKS[i];
	const next = RANKS[i + 1];
	return {
		index: i,
		title: current.title,
		short: current.short,
		next: next?.title ?? null,
		/** 0..1 progress towards the next rank */
		progress: next ? (xp - current.xp) / (next.xp - current.xp) : 1,
		toNext: next ? next.xp - xp : 0
	};
}

/** Consecutive UTC days with activity, ending today or yesterday. */
export function streak(activeDays: string[], today: string): number {
	const days = new Set(activeDays);
	const d = new Date(today + 'T00:00:00Z');
	if (!days.has(today)) d.setUTCDate(d.getUTCDate() - 1);
	let n = 0;
	while (days.has(d.toISOString().slice(0, 10))) {
		n++;
		d.setUTCDate(d.getUTCDate() - 1);
	}
	return n;
}
