import type { PageServerLoad } from './$types';
import { BANK } from '#lib/quiz/bank';
import { examEligible } from '#lib/quiz/select';
import { BLUEPRINT } from '#lib/content/modules';
import { finishedAttempts } from '#lib/server/quiz';
import type { Section } from '#lib/quiz/types';

export const load: PageServerLoad = async ({ locals }) => {
	const available = Object.fromEntries(
		(Object.keys(BLUEPRINT) as Section[]).map((s) => [s, Math.min(BLUEPRINT[s].count, BANK.filter((q) => q.section === s && examEligible(q)).length)])
	) as Record<Section, number>;
	const exams = (await finishedAttempts(locals.user.id))
		.filter((a) => a.kind === 'exam')
		.map((a) => ({ id: a.id, at: a.finishedAt!.getTime(), partA: a.summary?.partA, partB: a.summary?.partB, passed: a.summary?.passed ?? false }))
		.reverse();
	return { available, exams };
};
