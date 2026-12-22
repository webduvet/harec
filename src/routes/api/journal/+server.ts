import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { addNote, listJournal } from '#lib/server/student';
import { MODULE_BY_SLUG } from '#lib/content/modules';

export const GET: RequestHandler = async ({ url, locals }) => {
	const module = url.searchParams.get('module') ?? undefined;
	const block = url.searchParams.get('block') ?? undefined;
	return json(await listJournal(locals.user.id, { module, block, limit: 50 }));
};

export const POST: RequestHandler = async ({ request, locals }) => {
	const body = await request.json().catch(() => null);
	const text = typeof body?.body === 'string' ? body.body.trim().slice(0, 5000) : '';
	if (!text) error(400, 'Empty note');
	const module = typeof body?.module === 'string' && MODULE_BY_SLUG.has(body.module) ? body.module : null;
	const block = module && typeof body?.block === 'string' ? body.block.slice(0, 100) : null;
	const title =
		typeof body?.title === 'string' && body.title.trim()
			? body.title.trim().slice(0, 200)
			: module
				? `Note: ${MODULE_BY_SLUG.get(module)!.title}`
				: 'Note';
	return json(await addNote(locals.user.id, { title, body: text, module, block }));
};
