import { rankFor } from '#lib/quiz/xp';

/** Client-side mirror of the student's XP, updated by API responses so the header stays live. */
class StudentState {
	xp = $state(0);
	rank = $derived(rankFor(this.xp));
	toasts = $state<{ id: number; text: string; kind: 'xp' | 'info' | 'rank' }[]>([]);
	#next = 1;

	setXp(total: number) {
		const before = rankFor(this.xp);
		const gained = total - this.xp;
		this.xp = total;
		const after = rankFor(total);
		if (after.index > before.index && gained > 0) this.toast(`Promoted to ${after.title}!`, 'rank');
	}

	gain(amount: number, total?: number) {
		if (amount > 0) this.toast(`+${amount} XP`, 'xp');
		if (typeof total === 'number') this.setXp(total);
	}

	toast(text: string, kind: 'xp' | 'info' | 'rank' = 'info') {
		const id = this.#next++;
		this.toasts.push({ id, text, kind });
		setTimeout(() => (this.toasts = this.toasts.filter((t) => t.id !== id)), kind === 'rank' ? 4500 : 2200);
	}
}

export const student = new StudentState();

export async function api<T = unknown>(url: string, body?: unknown, method = 'POST'): Promise<T> {
	const res = await fetch(url, {
		method,
		headers: body === undefined ? undefined : { 'content-type': 'application/json' },
		body: body === undefined ? undefined : JSON.stringify(body)
	});
	if (!res.ok) {
		const msg = await res
			.json()
			.then((j) => j.message)
			.catch(() => res.statusText);
		throw new Error(msg || `Request failed (${res.status})`);
	}
	return res.json();
}
