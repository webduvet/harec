import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createAttempt } from '#lib/server/quiz';

export const POST: RequestHandler = async ({ request, locals }) => {
	const body = await request.json().catch(() => null);
	const kind = body?.kind;
	if (!['chapter', 'review', 'exam'].includes(kind)) error(400, 'bad kind');
	return json(await createAttempt(locals.user.id, kind, body?.module ?? null));
};
