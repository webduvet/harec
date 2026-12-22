import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { MODULE_BY_SLUG, prerequisites } from '#lib/content/modules';
import { finishedAttempts, studiedModules } from '#lib/server/quiz';

export const load: PageServerLoad = async ({ params, locals }) => {
	const meta = MODULE_BY_SLUG.get(params.slug);
	if (!meta) error(404, 'No such module');
	if (!meta.ready) error(404, 'This module has no quiz yet');
	const [studied, done] = await Promise.all([studiedModules(locals.user.id), finishedAttempts(locals.user.id)]);
	const prereqs = new Set(prerequisites(params.slug));
	const mix = [...studied]
		.filter((s) => s !== params.slug && MODULE_BY_SLUG.get(s)?.ready)
		.sort((a, b) => Number(prereqs.has(b)) - Number(prereqs.has(a)));
	return {
		meta,
		mix: mix.map((s) => ({ slug: s, title: MODULE_BY_SLUG.get(s)!.title, prereq: prereqs.has(s) })),
		history: done
			.filter((a) => a.kind === 'chapter' && a.module === params.slug)
			.map((a) => ({ id: a.id, score: a.score ?? 0, total: a.total, at: a.finishedAt!.getTime() }))
			.reverse()
	};
};
