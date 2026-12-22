import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { runMigrations } from '#lib/server/db';
import { resolveUser } from '#lib/server/session';

export const init: ServerInit = async () => {
	await runMigrations();
};

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = await resolveUser(event);
	return resolve(event);
};
