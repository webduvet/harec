import type { PageServerLoad } from './$types';
import { loadStats, studiedModules } from '#lib/server/quiz';
import { BANK } from '#lib/quiz/bank';
import { countDue } from '#lib/quiz/select';

export const load: PageServerLoad = async ({ locals }) => {
	const [stats, studied] = await Promise.all([loadStats(locals.user.id), studiedModules(locals.user.id)]);
	const seen = BANK.filter((q) => stats.has(q.id) && studied.has(q.module)).length;
	return { due: countDue(BANK, studied, stats, Date.now()), seen };
};
