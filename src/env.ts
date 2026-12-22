import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_URL: { description: 'Postgres connection string, e.g. postgres://harec:harec@127.0.0.1:5491/harec' }
});
