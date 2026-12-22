import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import * as schema from './schema';
import { DATABASE_URL } from '$app/env/private';

if (!DATABASE_URL) throw new Error('DATABASE_URL is not set');

const client = postgres(DATABASE_URL, { max: 10, onnotice: () => {} });

export const db = drizzle(client, { schema });
export type DB = typeof db;

let migrated: Promise<void> | null = null;

/** Connection refused, DNS not ready, "the database system is starting up", "cannot connect now". */
const RETRYABLE = new Set(['ECONNREFUSED', 'ENOTFOUND', 'ECONNRESET', '57P03', 'CONNECTION_CLOSED']);

/** Drizzle wraps driver errors (DrizzleQueryError), so look down the `cause` chain for the code. */
function errorCode(err: unknown): string | undefined {
	for (let e = err as { code?: unknown; cause?: unknown } | undefined, depth = 0; e && depth < 5; e = e.cause as typeof e, depth++) {
		if (typeof e.code === 'string') return e.code;
	}
	return undefined;
}

/** Apply pending SQL migrations from ./drizzle (once per process). Retries while the DB starts up. */
export function runMigrations(): Promise<void> {
	migrated ??= (async () => {
		for (let attempt = 1; ; attempt++) {
			try {
				await migrate(db, { migrationsFolder: process.env.MIGRATIONS_DIR ?? 'drizzle' });
				return;
			} catch (err) {
				const code = errorCode(err);
				const retryable = code !== undefined && RETRYABLE.has(code);
				if (!retryable || attempt >= 30) throw err;
				console.log(`[db] waiting for database (${code}), attempt ${attempt}…`);
				await new Promise((r) => setTimeout(r, 1000));
			}
		}
	})();
	return migrated;
}
