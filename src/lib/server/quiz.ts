import { and, eq, isNotNull } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import { db } from './db';
import { answers, attempts, progress, questionStats } from './db/schema';
import { BANK, BANK_BY_ID } from '#lib/quiz/bank';
import { instantiate, toPublic, grade } from '#lib/quiz/instantiate';
import { makeRng, randomSeed } from '#lib/quiz/rng';
import { selectChapterQuiz, selectExam, selectReview, type SelectContext } from '#lib/quiz/select';
import { masteryBy, type AnswerLite } from '#lib/quiz/mastery';
import { nextStat, type QStat } from '#lib/quiz/srs';
import { XP } from '#lib/quiz/xp';
import { BLUEPRINT, EXAM, MODULE_BY_SLUG, prerequisites } from '#lib/content/modules';
import type {
	AttemptItem,
	AttemptSummary,
	Graded,
	PublicQuestion,
	QuizMode,
	Response,
	Section,
	SectionScore
} from '#lib/quiz/types';
import { autoJournal, awardXp } from './student';

export type AttemptKind = 'chapter' | 'review' | 'exam' | 'check';

const modeFor = (kind: AttemptKind): QuizMode => (kind === 'exam' ? 'exam' : 'practice');

// ── loading student state ───────────────────────────────────────────────

export async function loadStats(userId: string): Promise<Map<string, QStat>> {
	const rows = await db.select().from(questionStats).where(eq(questionStats.userId, userId));
	return new Map(
		rows.map((r) => [
			r.qid,
			{ box: r.box, seen: r.seen, correct: r.correct, lastAt: r.lastAt.getTime(), dueAt: r.dueAt.getTime() }
		])
	);
}

export async function loadAnswers(userId: string): Promise<AnswerLite[]> {
	const rows = await db
		.select({ section: answers.section, module: answers.module, correct: answers.correct, at: answers.answeredAt })
		.from(answers)
		.where(eq(answers.userId, userId));
	return rows.map((r) => ({ ...r, at: r.at.getTime() }));
}

/** Modules the student has touched: read a block, finished a widget, or answered a question. */
export async function studiedModules(userId: string): Promise<Set<string>> {
	const [p, a] = await Promise.all([
		db.selectDistinct({ module: progress.module }).from(progress).where(eq(progress.userId, userId)),
		db.selectDistinct({ module: answers.module }).from(answers).where(eq(answers.userId, userId))
	]);
	return new Set([...p, ...a].map((r) => r.module));
}

async function selectContext(userId: string): Promise<SelectContext> {
	const [stats, ans] = await Promise.all([loadStats(userId), loadAnswers(userId)]);
	const m = masteryBy(ans, 'section');
	return {
		now: Date.now(),
		rng: makeRng(randomSeed()),
		stats,
		mastery: new Map([...m].map(([k, v]) => [k as Section, v.p]))
	};
}

// ── creating attempts ───────────────────────────────────────────────────

export interface AttemptView {
	id: string;
	kind: AttemptKind;
	module: string | null;
	mode: QuizMode;
	questions: PublicQuestion[];
	/** modules whose earlier material was mixed in */
	mixedFrom: string[];
	missing?: Partial<Record<Section, number>>;
	startedAt: number;
	minutes?: number;
}

export async function createAttempt(userId: string, kind: AttemptKind, module?: string | null): Promise<AttemptView> {
	const ctx = await selectContext(userId);
	const studied = await studiedModules(userId);
	let defs = [] as typeof BANK;
	let missing: Partial<Record<Section, number>> | undefined;

	if (kind === 'chapter') {
		if (!module || !MODULE_BY_SLUG.get(module)?.ready) error(404, 'No quiz for this module yet');
		const prereqs = new Set(prerequisites(module));
		const prior = new Map<string, number>();
		for (const s of studied) if (s !== module) prior.set(s, prereqs.has(s) ? 2 : 1);
		defs = selectChapterQuiz(BANK, module, prior, ctx);
	} else if (kind === 'review') {
		defs = selectReview(BANK, studied, ctx, 10);
		if (!defs.length) error(400, 'Nothing to review yet: take a chapter quiz first.');
	} else if (kind === 'exam') {
		const picked = selectExam(BANK, BLUEPRINT, ctx.rng);
		defs = picked.questions;
		missing = picked.missing;
		if (!defs.length) error(400, 'No exam questions available yet.');
	} else {
		error(400, 'Unknown quiz kind');
	}

	const items: AttemptItem[] = defs.map((d) => ({ qid: d.id, seed: ctx.rng.int(1, 2 ** 31 - 1) }));
	const [row] = await db
		.insert(attempts)
		.values({ userId, kind, module: module ?? null, items, total: items.length, summary: missing ? { bySection: {}, byModule: {}, missing } : null })
		.returning({ id: attempts.id, startedAt: attempts.startedAt });

	return {
		id: row.id,
		kind,
		module: module ?? null,
		mode: modeFor(kind),
		questions: publicQuestions(items, modeFor(kind)),
		mixedFrom: [...new Set(defs.map((d) => d.module))].filter((m) => m !== module),
		missing,
		startedAt: row.startedAt.getTime(),
		minutes: kind === 'exam' ? Math.round((EXAM.minutes * items.length) / (EXAM.questionsPerPart * 2)) : undefined
	};
}

/** A one-question attempt used by the inline "check yourself" questions in lessons. */
export async function createCheck(userId: string, qid: string): Promise<AttemptView> {
	const def = BANK_BY_ID.get(qid);
	if (!def) error(404, 'Unknown question');
	const items: AttemptItem[] = [{ qid, seed: randomSeed() }];
	const [row] = await db
		.insert(attempts)
		.values({ userId, kind: 'check', module: def.module, items, total: 1 })
		.returning({ id: attempts.id, startedAt: attempts.startedAt });
	return {
		id: row.id,
		kind: 'check',
		module: def.module,
		mode: 'practice',
		questions: publicQuestions(items, 'practice'),
		mixedFrom: [],
		startedAt: row.startedAt.getTime()
	};
}

function publicQuestions(items: AttemptItem[], mode: QuizMode): PublicQuestion[] {
	return items.map((it, i) => {
		const def = BANK_BY_ID.get(it.qid)!;
		return toPublic(def, instantiate(def, it.seed, mode), i);
	});
}

async function ownAttempt(userId: string, id: string) {
	const [a] = await db
		.select()
		.from(attempts)
		.where(and(eq(attempts.id, id), eq(attempts.userId, userId)))
		.limit(1);
	if (!a) error(404, 'Quiz not found');
	return a;
}

/** Re-open an unfinished attempt (e.g. after a page reload). */
export async function attemptView(userId: string, id: string): Promise<AttemptView & { answered: Record<number, Graded & { response: Response }> }> {
	const a = await ownAttempt(userId, id);
	const kind = a.kind as AttemptKind;
	const rows = await db.select().from(answers).where(eq(answers.attemptId, id));
	const answered: Record<number, Graded & { response: Response }> = {};
	if (kind !== 'exam') {
		for (const r of rows) {
			const it = a.items[r.idx];
			const def = BANK_BY_ID.get(it.qid);
			if (!def) continue;
			answered[r.idx] = { ...grade(instantiate(def, it.seed, 'practice'), r.response as Response), response: r.response as Response };
		}
	}
	return {
		id: a.id,
		kind,
		module: a.module,
		mode: modeFor(kind),
		questions: publicQuestions(a.items.filter((it) => BANK_BY_ID.has(it.qid)), modeFor(kind)),
		mixedFrom: [...new Set(a.items.map((it) => BANK_BY_ID.get(it.qid)?.module).filter(Boolean) as string[])].filter((m) => m !== a.module),
		missing: a.summary?.missing,
		startedAt: a.startedAt.getTime(),
		minutes: kind === 'exam' ? Math.round((EXAM.minutes * a.items.length) / (EXAM.questionsPerPart * 2)) : undefined,
		answered
	};
}

// ── answering ───────────────────────────────────────────────────────────

async function recordAnswer(
	userId: string,
	attemptId: string,
	idx: number,
	item: AttemptItem,
	response: Response,
	mode: QuizMode,
	now: Date
) {
	const def = BANK_BY_ID.get(item.qid);
	if (!def) error(410, 'This question no longer exists');
	const g = grade(instantiate(def, item.seed, mode), response);
	const inserted = await db
		.insert(answers)
		.values({ attemptId, userId, idx, qid: def.id, module: def.module, section: def.section, correct: g.correct, response, answeredAt: now })
		.onConflictDoNothing()
		.returning({ id: answers.id });
	if (inserted.length) {
		const [prev] = await db
			.select()
			.from(questionStats)
			.where(and(eq(questionStats.userId, userId), eq(questionStats.qid, def.id)));
		const s = nextStat(
			prev ? { box: prev.box, seen: prev.seen, correct: prev.correct, lastAt: prev.lastAt.getTime(), dueAt: prev.dueAt.getTime() } : undefined,
			g.correct,
			now.getTime()
		);
		const values = { box: s.box, seen: s.seen, correct: s.correct, lastAt: new Date(s.lastAt), dueAt: new Date(s.dueAt) };
		await db
			.insert(questionStats)
			.values({ userId, qid: def.id, ...values })
			.onConflictDoUpdate({ target: [questionStats.userId, questionStats.qid], set: values });
	}
	return { def, graded: g, fresh: inserted.length > 0 };
}

export async function answerQuestion(userId: string, attemptId: string, idx: number, response: Response) {
	const a = await ownAttempt(userId, attemptId);
	if (a.kind === 'exam') error(400, 'Exam answers are submitted at the end');
	if (a.finishedAt) error(400, 'This quiz is already finished');
	const item = a.items[idx];
	if (!item) error(400, 'No such question');

	const existing = await db
		.select()
		.from(answers)
		.where(and(eq(answers.attemptId, attemptId), eq(answers.idx, idx)))
		.limit(1);
	if (existing.length) {
		const def = BANK_BY_ID.get(item.qid)!;
		return { ...grade(instantiate(def, item.seed, 'practice'), existing[0].response as Response), xp: 0, block: def.block };
	}

	const { def, graded, fresh } = await recordAnswer(userId, attemptId, idx, item, response, 'practice', new Date());
	let xp = 0;
	if (fresh && graded.correct) {
		xp =
			a.kind === 'check'
				? await awardXp(userId, XP.checkFirstCorrect, 'check', def.id)
				: await awardXp(userId, XP.answer(def.difficulty), 'answer', `${attemptId}:${idx}`);
	}
	if (a.kind === 'check') {
		await db.update(attempts).set({ finishedAt: new Date(), score: graded.correct ? 1 : 0, xp }).where(eq(attempts.id, attemptId));
	}
	return { ...graded, xp, block: def.block };
}

// ── finishing ───────────────────────────────────────────────────────────

function tally(rows: { section: string; module: string; correct: boolean }[]): Pick<AttemptSummary, 'bySection' | 'byModule'> {
	const bySection: Partial<Record<Section, SectionScore>> = {};
	const byModule: Record<string, SectionScore> = {};
	for (const r of rows) {
		const s = (bySection[r.section as Section] ??= { correct: 0, total: 0 });
		const m = (byModule[r.module] ??= { correct: 0, total: 0 });
		s.total++;
		m.total++;
		if (r.correct) {
			s.correct++;
			m.correct++;
		}
	}
	return { bySection, byModule };
}

export async function finishAttempt(userId: string, attemptId: string, responses?: Response[]) {
	const a = await ownAttempt(userId, attemptId);
	if (a.finishedAt) return { id: a.id, score: a.score ?? 0, total: a.total, xp: a.xp, summary: a.summary };
	const now = new Date();

	if (a.kind === 'exam') {
		if (!responses || responses.length !== a.items.length) error(400, 'Missing exam answers');
		for (let i = 0; i < a.items.length; i++) {
			await recordAnswer(userId, attemptId, i, a.items[i], responses[i] ?? null, 'exam', now);
		}
	}

	const rows = await db
		.select({ section: answers.section, module: answers.module, correct: answers.correct, idx: answers.idx })
		.from(answers)
		.where(eq(answers.attemptId, attemptId));
	// unanswered questions count as wrong
	const answeredIdx = new Set(rows.map((r) => r.idx));
	const unanswered = a.items
		.map((it, idx) => ({ it, idx }))
		.filter(({ idx }) => !answeredIdx.has(idx))
		.map(({ it }) => {
			const def = BANK_BY_ID.get(it.qid);
			return { section: def?.section ?? 'A3', module: def?.module ?? 'unknown', correct: false };
		});
	const all = [...rows, ...unanswered];
	const score = rows.filter((r) => r.correct).length;
	const summary: AttemptSummary = { ...tally(all), missing: a.summary?.missing };

	let xp = 0;
	const pct = a.total ? score / a.total : 0;
	if (a.kind === 'exam') {
		const part = (p: 'A' | 'B'): SectionScore => {
			const list = all.filter((r) => r.section.startsWith(p));
			return { correct: list.filter((r) => r.correct).length, total: list.length };
		};
		summary.partA = part('A');
		summary.partB = part('B');
		const complete = !summary.missing || Object.keys(summary.missing).length === 0;
		summary.passed =
			complete &&
			summary.partA.correct >= EXAM.passPerPart &&
			summary.partB.correct >= EXAM.passPerPart;
		xp += await awardXp(userId, score * XP.examCorrect, 'exam', attemptId);
		if (summary.passed) xp += await awardXp(userId, XP.examPass, 'exam-pass', attemptId);
	} else if (a.kind === 'chapter' || a.kind === 'review') {
		const bonus = pct === 1 ? XP.quizPerfect : pct >= 0.8 ? XP.quizGood : 0;
		xp += await awardXp(userId, bonus, 'quiz-bonus', attemptId);
	}
	const answerXp = a.kind === 'exam' ? 0 : await attemptAnswerXp(userId, attemptId);

	await db
		.update(attempts)
		.set({ finishedAt: now, score, summary, xp: xp + answerXp })
		.where(eq(attempts.id, attemptId));

	const meta = a.module ? MODULE_BY_SLUG.get(a.module) : undefined;
	const pctText = `${score}/${a.total} (${Math.round(pct * 100)} %)`;
	if (a.kind === 'chapter') {
		await autoJournal(userId, `attempt:${a.id}`, {
			title: `Chapter quiz: ${meta?.title ?? a.module}: ${pctText}`,
			body: weakText(summary),
			module: a.module ?? undefined,
			link: `/quiz/${a.id}`
		});
	} else if (a.kind === 'review') {
		await autoJournal(userId, `attempt:${a.id}`, { title: `Review session: ${pctText}`, body: weakText(summary), link: `/quiz/${a.id}` });
	} else if (a.kind === 'exam') {
		const missingCount = Object.values(summary.missing ?? {}).reduce((s, n) => s + (n ?? 0), 0);
		await autoJournal(userId, `attempt:${a.id}`, {
			title: `Mock exam: A ${summary.partA!.correct}/${summary.partA!.total}, B ${summary.partB!.correct}/${summary.partB!.total}: ${summary.passed ? 'PASS' : missingCount ? 'partial paper' : 'not yet'}`,
			body: missingCount
				? `${missingCount} questions could not be set yet because some modules are still being written.`
				: summary.passed
					? 'Both sections above 60 %. Licence-ready on this paper!'
					: weakText(summary),
			link: `/quiz/${a.id}`
		});
	}

	return { id: a.id, score, total: a.total, xp: xp + answerXp, summary };
}

async function attemptAnswerXp(userId: string, attemptId: string): Promise<number> {
	const rows = await db
		.select({ correct: answers.correct, qid: answers.qid })
		.from(answers)
		.where(and(eq(answers.attemptId, attemptId), eq(answers.userId, userId)));
	return rows.filter((r) => r.correct).reduce((s, r) => s + XP.answer(BANK_BY_ID.get(r.qid)?.difficulty ?? 1), 0);
}

function weakText(summary: AttemptSummary): string {
	const weak = Object.entries(summary.bySection)
		.filter(([, s]) => s && s.total >= 2 && s.correct / s.total < 0.6)
		.map(([sec]) => `${sec} ${BLUEPRINT[sec as Section].title}`);
	return weak.length ? `Needs work: ${weak.join(', ')}.` : 'No weak spots in this one. Nice work.';
}

// ── reviewing a finished attempt ────────────────────────────────────────

export async function attemptReview(userId: string, id: string) {
	const a = await ownAttempt(userId, id);
	if (!a.finishedAt) return null;
	const mode = modeFor(a.kind as AttemptKind);
	const rows = await db.select().from(answers).where(eq(answers.attemptId, id));
	const byIdx = new Map(rows.map((r) => [r.idx, r]));
	const items = a.items
		.map((it, idx) => {
			const def = BANK_BY_ID.get(it.qid);
			if (!def) return null;
			const inst = instantiate(def, it.seed, mode);
			const r = byIdx.get(idx);
			const response = (r?.response ?? null) as Response;
			return { question: toPublic(def, inst, idx), response, ...grade(inst, response) };
		})
		.filter((x) => x !== null);
	return {
		id: a.id,
		kind: a.kind as AttemptKind,
		module: a.module,
		score: a.score ?? 0,
		total: a.total,
		xp: a.xp,
		summary: a.summary,
		startedAt: a.startedAt.getTime(),
		finishedAt: a.finishedAt.getTime(),
		items
	};
}

export async function finishedAttempts(userId: string) {
	return db
		.select({
			id: attempts.id,
			kind: attempts.kind,
			module: attempts.module,
			score: attempts.score,
			total: attempts.total,
			summary: attempts.summary,
			finishedAt: attempts.finishedAt
		})
		.from(attempts)
		.where(and(eq(attempts.userId, userId), isNotNull(attempts.finishedAt)))
		.orderBy(attempts.finishedAt);
}
