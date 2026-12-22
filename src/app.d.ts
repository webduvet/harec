// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface Locals {
			user: {
				id: string;
				nickname: string | null;
				callsign: string | null;
				onboarded: boolean;
			};
		}
	}
}

export {};
