import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createCheck } from '#lib/server/quiz';

export const POST: RequestHandler = async ({ request, locals }) => {
	const body = await request.json().catch(() => null);
	if (typeof body?.qid !== 'string') error(400, 'qid required');
	return json(await createCheck(locals.user.id, body.qid));
};
