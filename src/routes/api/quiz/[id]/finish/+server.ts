import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { finishAttempt } from '#lib/server/quiz';
import { totalXp } from '#lib/server/student';

export const POST: RequestHandler = async ({ request, params, locals }) => {
	const body = await request.json().catch(() => ({}));
	const result = await finishAttempt(locals.user.id, params.id, body?.responses);
	return json({ ...result, totalXp: await totalXp(locals.user.id) });
};
