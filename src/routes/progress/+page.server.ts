import type { PageServerLoad } from './$types';
import { overview } from '#lib/server/stats';
import { loadStats } from '#lib/server/quiz';
import { BANK } from '#lib/quiz/bank';
import { SECTIONS } from '#lib/quiz/types';

export const load: PageServerLoad = async ({ locals }) => {
	const [o, stats] = await Promise.all([overview(locals.user.id), loadStats(locals.user.id)]);
	// coverage: how much of each section's question bank the student has seen at least once
	const coverage = Object.fromEntries(
		SECTIONS.map((s) => {
			const pool = BANK.filter((q) => q.section === s);
			return [s, { seen: pool.filter((q) => stats.has(q.id)).length, total: pool.length }];
		})
	);
	return { overview: o, coverage };
};
