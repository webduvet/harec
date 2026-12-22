import type { PageServerLoad } from './$types';
import { overview } from '#lib/server/stats';

export const load: PageServerLoad = async ({ locals }) => {
	return { overview: await overview(locals.user.id) };
};
