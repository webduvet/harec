import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { db } from '#lib/server/db';
import { users } from '#lib/server/db/schema';
import { autoJournal } from '#lib/server/student';

export const load: PageServerLoad = async ({ locals }) => ({ user: locals.user });

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const form = await request.formData();
		const nickname = String(form.get('nickname') ?? '').trim().slice(0, 40);
		const callsign = String(form.get('callsign') ?? '')
			.trim()
			.toUpperCase()
			.replace(/[^A-Z0-9/]/g, '')
			.slice(0, 12);
		if (!nickname) return fail(400, { error: 'Pick a name for your logbook (a nickname is fine).', nickname, callsign });
		await db
			.update(users)
			.set({ nickname, callsign: callsign || null, onboarded: true })
			.where(eq(users.id, locals.user.id));
		await autoJournal(locals.user.id, 'welcome', {
			title: 'Logbook opened',
			body: `Welcome aboard, ${nickname}${callsign ? ` (dreaming of ${callsign})` : ''}. First entry in your study log. 73!`,
			link: '/'
		});
		redirect(303, '/');
	}
};
