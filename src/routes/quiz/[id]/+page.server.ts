import type { PageServerLoad } from './$types';
import { attemptReview, attemptView } from '#lib/server/quiz';

export const load: PageServerLoad = async ({ params, locals }) => {
	const review = await attemptReview(locals.user.id, params.id);
	if (review) return { state: 'finished' as const, review, view: null };
	return { state: 'running' as const, review: null, view: await attemptView(locals.user.id, params.id) };
};
