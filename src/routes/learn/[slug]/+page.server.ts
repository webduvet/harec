import { error } from '@sveltejs/kit';
import { and, eq, isNotNull } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { MODULE_BY_SLUG } from '#lib/content/modules';
import { lessonInfo } from '#lib/server/lessons';
import { listJournal, moduleProgress } from '#lib/server/student';
import { loadAnswers } from '#lib/server/quiz';
import { estimate } from '#lib/quiz/mastery';
import { db } from '#lib/server/db';
import { attempts } from '#lib/server/db/schema';

export const load: PageServerLoad = async ({ params, locals }) => {
	const meta = MODULE_BY_SLUG.get(params.slug);
	if (!meta) error(404, 'No such module');
	const lesson = meta.ready ? lessonInfo(params.slug) : undefined;
	if (!lesson) return { meta, lesson: null, progress: null, notes: [], quizzes: [], mastery: null };

	const [progress, notes, answers, quizzes] = await Promise.all([
		moduleProgress(locals.user.id, params.slug),
		listJournal(locals.user.id, { module: params.slug }),
		loadAnswers(locals.user.id),
		db
			.select({ id: attempts.id, score: attempts.score, total: attempts.total, finishedAt: attempts.finishedAt })
			.from(attempts)
			.where(
				and(
					eq(attempts.userId, locals.user.id),
					eq(attempts.module, params.slug),
					eq(attempts.kind, 'chapter'),
					isNotNull(attempts.finishedAt)
				)
			)
	]);
	const mine = answers.filter((a) => a.module === params.slug);
	return {
		meta,
		lesson,
		progress,
		notes: notes.filter((n) => n.kind === 'note').map((n) => ({ id: n.id, block: n.block, body: n.body, createdAt: n.createdAt })),
		quizzes,
		mastery: mine.length ? estimate(mine) : null
	};
};
