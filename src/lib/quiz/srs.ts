/** Leitner-style spaced repetition. Box 0 = new; higher boxes come back less often. */
const HOUR = 3_600_000;
export const BOX_INTERVALS_H = [0, 6, 24, 72, 168, 384, 840];
export const MAX_BOX = BOX_INTERVALS_H.length - 1;

export interface QStat {
	box: number;
	seen: number;
	correct: number;
	lastAt: number;
	dueAt: number;
}

export function nextStat(prev: QStat | undefined, correct: boolean, now: number): QStat {
	const base: QStat = prev ?? { box: 0, seen: 0, correct: 0, lastAt: now, dueAt: now };
	const box = correct ? Math.min(base.box + 1, MAX_BOX) : 1;
	const interval = correct ? BOX_INTERVALS_H[box] * HOUR : 10 * 60_000; // missed → see it again soon
	return {
		box,
		seen: base.seen + 1,
		correct: base.correct + (correct ? 1 : 0),
		lastAt: now,
		dueAt: now + interval
	};
}

export function isDue(s: QStat, now: number): boolean {
	return s.dueAt <= now;
}
