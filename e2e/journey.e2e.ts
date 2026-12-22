import { test, expect, type Page } from '@playwright/test';

/** Collects uncaught page errors and console errors so every test can assert a clean run. */
function watchErrors(page: Page) {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	page.on('console', (m) => {
		if (m.type() === 'error') errors.push(m.text());
	});
	return errors;
}

test('a new student can onboard, study, play a widget and finish a chapter quiz', async ({ page }) => {
	const errors = watchErrors(page);

	await page.goto('/welcome');
	await page.fill('input[name=nickname]', 'Smoke');
	await page.getByRole('button', { name: /QRV/ }).click();
	await expect(page).toHaveURL('/');
	await expect(page.locator('h1').first()).toContainText('Smoke');

	// lesson: mark a topic done and earn XP
	await page.goto('/learn/propagation');
	await page.locator('section.block').first().getByRole('button', { name: '✓ Got it' }).click();
	await expect(page.locator('header.top')).toContainText('10 XP');

	// widget: complete the ionosphere missions
	const iono = page.locator('.widget').filter({ hasText: 'Ionosphere explorer' });
	const [elev, solar] = [iono.locator('input[type=range]').nth(0), iono.locator('input[type=range]').nth(1)];
	await iono.getByRole('radio', { name: '160 m' }).click();
	await elev.fill('20');
	await iono.getByRole('button', { name: '☾ Night' }).click();
	await iono.getByRole('radio', { name: '80 m' }).click();
	await elev.fill('45');
	await iono.getByRole('button', { name: '☀ Day' }).click();
	await iono.getByRole('radio', { name: '10 m' }).click();
	await solar.fill('1');
	await elev.fill('4');
	await expect(iono.locator('.missions li.done')).toHaveCount(3);
	await expect(iono).toHaveClass(/done/);

	// chapter quiz: answer everything (correctness does not matter here)
	await page.goto('/learn/propagation/quiz');
	await page.getByRole('button', { name: 'Start the quiz' }).click();
	await expect(page).toHaveURL(/\/quiz\//);
	const runner = page.locator('.runner');
	const summary = page.getByText(/\d+ \/ 12/);
	for (let i = 0; i < 20; i++) {
		const checkBtn = runner.getByRole('button', { name: 'Check answer' });
		await expect(checkBtn.or(summary)).toBeVisible();
		if (await summary.isVisible()) break;
		const choices = runner.locator('.choice');
		const num = runner.locator('form.numeric input');
		if (await choices.count()) await choices.first().click();
		else if (await num.count()) await num.fill('1');
		else {
			const selects = runner.locator('select');
			for (let k = 0; k < (await selects.count()); k++) await selects.nth(k).selectOption({ index: 1 });
		}
		await checkBtn.click();
		await runner.getByRole('button', { name: /Next question|See results|Finish quiz/ }).click();
	}
	await expect(summary).toBeVisible();

	// the attempt shows up in progress and the logbook
	await page.goto('/progress');
	await expect(page.getByText('First QSO')).toBeVisible();
	await page.goto('/journal');
	await expect(page.getByText(/Chapter quiz: Propagation/)).toBeVisible();

	expect(errors).toEqual([]);
});

test('a mock exam can be started and handed in', async ({ page }) => {
	const errors = watchErrors(page);
	await page.goto('/exam');
	await page.getByRole('button', { name: 'Start the mock exam' }).click();
	await expect(page).toHaveURL(/\/quiz\//);
	await page.locator('.choice').first().click();
	await page.getByRole('button', { name: 'Hand in paper' }).click();
	await page.getByRole('button', { name: 'Hand in anyway' }).click();
	await expect(page.getByText(/Part A/).first()).toBeVisible();
	expect(errors).toEqual([]);
});

test('every lesson renders with its outline', async ({ page }) => {
	const errors = watchErrors(page);
	for (const slug of ['electricity', 'propagation', 'qcodes']) {
		await page.goto(`/learn/${slug}`);
		await expect(page.locator('section.block').first()).toBeVisible();
		await expect(page.locator('.widget').first()).toBeVisible();
	}
	expect(errors).toEqual([]);
});
