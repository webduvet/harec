import type { LayoutServerLoad } from './$types';
import { totalXp } from '#lib/server/student';
import { loadStats, studiedModules } from '#lib/server/quiz';
import { countDue } from '#lib/quiz/select';
import { BANK } from '#lib/quiz/bank';

export const load: LayoutServerLoad = async ({ locals }) => {
	const [xp, stats, studied] = await Promise.all([
		totalXp(locals.user.id),
		loadStats(locals.user.id),
		studiedModules(locals.user.id)
	]);
	return {
		user: locals.user,
		xp,
		due: countDue(BANK, studied, stats, Date.now())
	};
};
