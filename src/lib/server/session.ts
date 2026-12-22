import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt } from 'drizzle-orm';
import type { RequestEvent } from '@sveltejs/kit';
import { db } from './db';
import { sessions, users } from './db/schema';

export const SESSION_COOKIE = 'qrv_session';
const YEAR_S = 365 * 24 * 3600;

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/**
 * Every visitor is a student. For now that is an anonymous profile tied to a cookie.
 * Later, an OAuth login will create the same kind of session for a linked user.
 */
export async function resolveUser(event: RequestEvent): Promise<App.Locals['user']> {
	const token = event.cookies.get(SESSION_COOKIE);
	if (token) {
		const [row] = await db
			.select({ id: users.id, nickname: users.nickname, callsign: users.callsign, onboarded: users.onboarded })
			.from(sessions)
			.innerJoin(users, eq(users.id, sessions.userId))
			.where(and(eq(sessions.id, hash(token)), gt(sessions.expiresAt, new Date())))
			.limit(1);
		if (row) return row;
	}

	// Unknown or expired cookie (e.g. the database container was reset): start a fresh profile.
	const [user] = await db
		.insert(users)
		.values({})
		.returning({ id: users.id, nickname: users.nickname, callsign: users.callsign, onboarded: users.onboarded });
	const fresh = randomBytes(32).toString('base64url');
	await db.insert(sessions).values({
		id: hash(fresh),
		userId: user.id,
		expiresAt: new Date(Date.now() + YEAR_S * 1000)
	});
	event.cookies.set(SESSION_COOKIE, fresh, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: event.url.protocol === 'https:',
		maxAge: YEAR_S
	});
	return user;
}
