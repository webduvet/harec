import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { deleteNote } from '#lib/server/student';

export const DELETE: RequestHandler = async ({ params, locals }) => {
	const id = Number(params.id);
	if (!Number.isInteger(id)) error(400, 'bad id');
	await deleteNote(locals.user.id, id);
	return json({ ok: true });
};
