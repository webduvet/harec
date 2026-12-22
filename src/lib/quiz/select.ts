import type { QuestionDef, Section } from './types';
import { makeRng, type Rng } from './rng';
import type { QStat } from './srs';

export interface SelectContext {
	now: number;
	rng: Rng;
	stats: Map<string, QStat>;
	/** 0..1 per section, absent = unknown */
	mastery: Map<Section, number>;
}

/** How much a question deserves to be asked now. Higher = more likely. */
export function priority(def: QuestionDef, ctx: SelectContext): number {
	const s = ctx.stats.get(def.id);
	let base: number;
	if (!s) base = 1; // never seen
	else if (s.dueAt <= ctx.now) base = 1.4 + (1 - s.correct / Math.max(s.seen, 1)); // due, more so if often missed
	else base = 0.2; // answered well recently
	const weakness = 1 - (ctx.mastery.get(def.section) ?? 0.5);
	return base * (0.6 + weakness);
}

/** Weighted sampling without replacement (Efraimidis–Spirakis). */
export function weightedSample<T>(items: T[], weight: (t: T) => number, n: number, rng: Rng): T[] {
	return items
		.map((item) => ({ item, key: Math.pow(rng.next() || 1e-9, 1 / Math.max(weight(item), 1e-6)) }))
		.sort((a, b) => b.key - a.key)
		.slice(0, n)
		.map((x) => x.item);
}

/** Gentle difficulty ramp: easier first, random within the same difficulty. */
function ramp(defs: QuestionDef[], rng: Rng): QuestionDef[] {
	return rng
		.shuffle(defs)
		.map((d) => ({ d, k: d.difficulty + rng.next() * 1.2 }))
		.sort((a, b) => a.k - b.k)
		.map((x) => x.d);
}

export interface ChapterQuizOptions {
	size?: number;
	/** share of questions taken from earlier modules */
	priorShare?: number;
}

/**
 * Chapter quiz: mostly this module, plus a slice of earlier material.
 * `prior` maps module slug → weight (2 for direct prerequisites, 1 for other studied modules).
 */
export function selectChapterQuiz(
	bank: QuestionDef[],
	module: string,
	prior: Map<string, number>,
	ctx: SelectContext,
	opts: ChapterQuizOptions = {}
): QuestionDef[] {
	const size = opts.size ?? 12;
	const current = bank.filter((q) => q.module === module);
	const earlier = bank.filter((q) => q.module !== module && prior.has(q.module));

	let nPrior = earlier.length ? Math.min(Math.round(size * (opts.priorShare ?? 0.3)), earlier.length) : 0;
	const nCurrent = Math.min(size - nPrior, current.length);
	if (nCurrent + nPrior < size) nPrior = Math.min(size - nCurrent, earlier.length);

	const picked = [
		...weightedSample(current, (q) => priority(q, ctx), nCurrent, ctx.rng),
		...weightedSample(earlier, (q) => priority(q, ctx) * (prior.get(q.module) ?? 1), nPrior, ctx.rng)
	];
	return ramp(picked, ctx.rng);
}

/** Review session: due questions first, then the weakest, only from modules already studied. */
export function selectReview(
	bank: QuestionDef[],
	studied: Set<string>,
	ctx: SelectContext,
	size = 10
): QuestionDef[] {
	const pool = bank.filter((q) => studied.has(q.module) && ctx.stats.has(q.id));
	const due = pool.filter((q) => ctx.stats.get(q.id)!.dueAt <= ctx.now);
	const rest = pool.filter((q) => ctx.stats.get(q.id)!.dueAt > ctx.now);
	const picked = weightedSample(due, (q) => priority(q, ctx), size, ctx.rng);
	if (picked.length < size) {
		const weakFirst = (q: QuestionDef) => {
			const s = ctx.stats.get(q.id)!;
			return 0.2 + (1 - s.correct / Math.max(s.seen, 1)) + (1 - (ctx.mastery.get(q.section) ?? 0.5));
		};
		picked.push(...weightedSample(rest, weakFirst, size - picked.length, ctx.rng));
	}
	return ctx.rng.shuffle(picked);
}

export function countDue(bank: QuestionDef[], studied: Set<string>, stats: Map<string, QStat>, now: number): number {
	let n = 0;
	for (const q of bank) {
		const s = stats.get(q.id);
		if (s && studied.has(q.module) && s.dueAt <= now) n++;
	}
	return n;
}

const eligibility = new WeakMap<QuestionDef, boolean>();

/** The real exam is 4-option multiple choice: only questions that can be shown that way qualify. */
export function examEligible(def: QuestionDef): boolean {
	let ok = eligibility.get(def);
	if (ok === undefined) {
		const type = def.type === 'gen' ? def.generate(makeRng(1)).type : def.type;
		ok = type === 'mc' || type === 'numeric';
		eligibility.set(def, ok);
	}
	return ok;
}

/**
 * Mock exam: the official number of questions per section, drawn uniformly (no adaptivity,
 * so the score is an honest estimate). Returns which sections lacked content.
 */
export function selectExam(
	bank: QuestionDef[],
	blueprint: Record<Section, { count: number }>,
	rng: Rng
): { questions: QuestionDef[]; missing: Partial<Record<Section, number>> } {
	const questions: QuestionDef[] = [];
	const missing: Partial<Record<Section, number>> = {};
	for (const [section, { count }] of Object.entries(blueprint) as [Section, { count: number }][]) {
		const pool = bank.filter((q) => q.section === section && examEligible(q));
		const picked = rng.sample(pool, count);
		questions.push(...picked);
		if (picked.length < count) missing[section] = count - picked.length;
	}
	return { questions, missing };
}
