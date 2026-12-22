import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from './db';
import { progress, xpEvents } from './db/schema';
import { LESSONS } from './lessons';
import { finishedAttempts, loadAnswers, loadStats, studiedModules } from './quiz';
import { totalXp } from './student';
import { BANK } from '#lib/quiz/bank';
import { countDue } from '#lib/quiz/select';
import { masteryBy, readiness, type Mastery } from '#lib/quiz/mastery';
import { rankFor, streak } from '#lib/quiz/xp';
import { BLUEPRINT, JOURNEY, MODULES } from '#lib/content/modules';

export interface ModuleStatus {
	slug: string;
	ready: boolean;
	blocks: number;
	blocksDone: number;
	blocksSkipped: number;
	widgets: number;
	widgetsDone: number;
	bestQuiz: number | null;
	quizzes: number;
	mastery: Mastery | null;
	lastActivity: number | null;
}

export interface Badge {
	id: string;
	title: string;
	desc: string;
	earned: boolean;
}

export async function overview(userId: string) {
	const [xp, answers, stats, studied, attemptsList, progRows, days] = await Promise.all([
		totalXp(userId),
		loadAnswers(userId),
		loadStats(userId),
		studiedModules(userId),
		finishedAttempts(userId),
		db.select().from(progress).where(eq(progress.userId, userId)),
		db
			.selectDistinct({ day: sql<string>`to_char(${xpEvents.createdAt} at time zone 'UTC', 'YYYY-MM-DD')` })
			.from(xpEvents)
			.where(eq(xpEvents.userId, userId))
	]);

	const bySection = masteryBy(answers, 'section');
	const byModule = masteryBy(answers, 'module');
	const now = Date.now();
	const today = new Date().toISOString().slice(0, 10);

	const modules: ModuleStatus[] = MODULES.map((m) => {
		const lesson = LESSONS.get(m.slug);
		const rows = progRows.filter((r) => r.module === m.slug);
		const quizzes = attemptsList.filter((a) => a.kind === 'chapter' && a.module === m.slug);
		const best = quizzes.reduce<number | null>((b, a) => {
			const pct = a.total ? (a.score ?? 0) / a.total : 0;
			return b === null || pct > b ? pct : b;
		}, null);
		const last = Math.max(0, ...rows.map((r) => r.updatedAt.getTime()), ...quizzes.map((q) => q.finishedAt?.getTime() ?? 0));
		return {
			slug: m.slug,
			ready: m.ready && !!lesson,
			blocks: lesson?.blocks.length ?? 0,
			blocksDone: rows.filter((r) => r.kind === 'block' && r.state === 'done').length,
			blocksSkipped: rows.filter((r) => r.kind === 'block' && r.state === 'skipped').length,
			widgets: lesson?.widgets.length ?? 0,
			widgetsDone: rows.filter((r) => r.kind === 'widget').length,
			bestQuiz: best,
			quizzes: quizzes.length,
			mastery: byModule.get(m.slug) ?? null,
			lastActivity: last || null
		};
	});

	// Where to continue: the most recent module that still has unread blocks, else the next on the journey.
	const statusBy = new Map(modules.map((s) => [s.slug, s]));
	const inProgress = modules
		.filter((s) => s.ready && s.lastActivity && s.blocksDone + s.blocksSkipped < s.blocks)
		.sort((a, b) => (b.lastActivity ?? 0) - (a.lastActivity ?? 0))[0];
	const nextUp =
		inProgress ??
		JOURNEY.map((m) => statusBy.get(m.slug)!).find((s) => s.ready && (s.blocksDone + s.blocksSkipped < s.blocks || s.bestQuiz === null));
	let continueBlock: { id: string; title: string } | null = null;
	if (nextUp) {
		const lesson = LESSONS.get(nextUp.slug)!;
		const seen = new Set(progRows.filter((r) => r.module === nextUp.slug && r.kind === 'block').map((r) => r.item));
		const b = lesson.blocks.find((b) => !seen.has(b.id));
		continueBlock = b ? { id: b.id, title: b.title } : null;
	}

	const weakSections = [...bySection.entries()]
		.filter(([, m]) => m.n >= 3)
		.sort((a, b) => a[1].p - b[1].p)
		.slice(0, 4)
		.filter(([, m]) => m.p < 0.75)
		.map(([s, m]) => ({ section: s, title: BLUEPRINT[s as keyof typeof BLUEPRINT].title, mastery: m }));

	const chapterQuizzes = attemptsList.filter((a) => a.kind === 'chapter');
	const exams = attemptsList.filter((a) => a.kind === 'exam');
	const widgetsDone = progRows.filter((r) => r.kind === 'widget').length;
	const st = streak(days.map((d) => d.day), today);

	const badges: Badge[] = [
		{ id: 'first-qso', title: 'First QSO', desc: 'Finish your first chapter quiz', earned: chapterQuizzes.length > 0 },
		{
			id: 'perfect-copy',
			title: 'Perfect Copy',
			desc: 'Score 100 % on a chapter quiz',
			earned: chapterQuizzes.some((a) => a.total > 0 && a.score === a.total)
		},
		{ id: 'tinkerer', title: 'Tinkerer', desc: 'Complete 5 widget challenges', earned: widgetsDone >= 5 },
		{ id: 'band-hopper', title: 'Band Hopper', desc: 'Study three different modules', earned: studied.size >= 3 },
		{ id: 'on-the-air', title: 'Daily Sked', desc: 'Study three days in a row', earned: st >= 3 },
		{ id: 'mock-survivor', title: 'Mock Survivor', desc: 'Finish a mock exam', earned: exams.length > 0 },
		{ id: 'licence-ready', title: 'Licence Ready', desc: 'Pass a full mock exam', earned: exams.some((e) => e.summary?.passed) }
	];

	return {
		xp,
		rank: rankFor(xp),
		streak: st,
		due: countDue(BANK, studied, stats, now),
		answered: answers.length,
		modules,
		continue: nextUp ? { slug: nextUp.slug, block: continueBlock } : null,
		sections: Object.fromEntries([...bySection]),
		readiness: readiness(bySection, BLUEPRINT),
		weakSections,
		history: attemptsList
			.filter((a) => a.kind !== 'check')
			.map((a) => ({
				id: a.id,
				kind: a.kind,
				module: a.module,
				pct: a.total ? (a.score ?? 0) / a.total : 0,
				score: a.score ?? 0,
				total: a.total,
				at: a.finishedAt!.getTime(),
				passed: a.summary?.passed ?? null
			})),
		badges
	};
}

export type Overview = Awaited<ReturnType<typeof overview>>;

/** Small header summary for every page. */
export async function headerStats(userId: string) {
	const xp = await totalXp(userId);
	return { xp, rank: rankFor(xp) };
}

export async function recentXp(userId: string, limit = 10) {
	return db
		.select()
		.from(xpEvents)
		.where(and(eq(xpEvents.userId, userId)))
		.orderBy(desc(xpEvents.createdAt))
		.limit(limit);
}
