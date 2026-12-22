import { defineConfig } from '@playwright/test';

// Runs against a production build; needs the dev database (`make dev-db`) via DATABASE_URL in .env.
export default defineConfig({
	webServer: { command: 'npm run build && npm run preview', port: 4173, reuseExistingServer: !process.env.CI },
	use: { baseURL: 'http://localhost:4173' },
	testMatch: '**/*.e2e.{ts,js}'
});
