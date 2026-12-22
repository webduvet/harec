import type { PageServerLoad } from './$types';
import { listJournal } from '#lib/server/student';

export const load: PageServerLoad = async ({ locals }) => {
	const entries = await listJournal(locals.user.id);
	return {
		entries: entries.map((e) => ({ ...e, createdAt: e.createdAt.getTime() }))
	};
};
