import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { setProgress } from '#lib/server/student';
import { totalXp } from '#lib/server/student';

export const POST: RequestHandler = async ({ request, locals }) => {
	const body = await request.json().catch(() => null);
	const { module, kind, item, state } = body ?? {};
	if (typeof module !== 'string' || typeof item !== 'string') error(400, 'module and item required');
	if (kind !== 'block' && kind !== 'widget') error(400, 'bad kind');
	if (!['done', 'skipped', 'clear'].includes(state)) error(400, 'bad state');
	try {
		const { xp } = await setProgress(locals.user.id, module, kind, item, state);
		return json({ xp, totalXp: await totalXp(locals.user.id) });
	} catch (e) {
		error(400, (e as Error).message);
	}
};
