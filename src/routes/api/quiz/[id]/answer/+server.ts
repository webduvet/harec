import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { answerQuestion } from '#lib/server/quiz';
import { totalXp } from '#lib/server/student';

export const POST: RequestHandler = async ({ request, params, locals }) => {
	const body = await request.json().catch(() => null);
	if (!Number.isInteger(body?.idx)) error(400, 'idx required');
	const result = await answerQuestion(locals.user.id, params.id, body.idx, body.response ?? null);
	return json({ ...result, totalXp: await totalXp(locals.user.id) });
};
