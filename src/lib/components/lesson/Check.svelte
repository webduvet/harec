<script lang="ts">
	import QuestionView from '#lib/components/quiz/QuestionView.svelte';
	import { api, student } from '#lib/state.svelte';
	import type { Graded, PublicQuestion, Response } from '#lib/quiz/types';

	/** Inline "check yourself" question from the bank. A fresh variant every time. */
	let { qid, label = 'Quick check' }: { qid: string; label?: string } = $props();

	let attempt = $state<{ id: string; questions: PublicQuestion[] } | null>(null);
	let response = $state<Response>(null);
	let feedback = $state<(Graded & { block?: string }) | null>(null);
	let busy = $state(false);

	async function start() {
		busy = true;
		try {
			attempt = await api('/api/quiz/check', { qid });
			response = null;
			feedback = null;
		} catch (e) {
			student.toast((e as Error).message);
		} finally {
			busy = false;
		}
	}

	async function check() {
		if (!attempt || response === null) return;
		busy = true;
		try {
			const r = await api<Graded & { xp: number; totalXp: number }>(`/api/quiz/${attempt.id}/answer`, { idx: 0, response });
			feedback = { ...r, block: undefined };
			student.gain(r.xp, r.totalXp);
		} catch (e) {
			student.toast((e as Error).message);
		} finally {
			busy = false;
		}
	}
</script>

<div class="check">
	<div class="label">{label}</div>
	{#if !attempt}
		<button class="btn small" disabled={busy} onclick={start}>Try a question</button>
	{:else}
		<QuestionView question={attempt.questions[0]} bind:response {feedback} showMeta={false} onsubmit={check} />
		<div class="row" style="margin-top: 0.75rem">
			{#if !feedback}
				<button class="btn small primary" disabled={busy || response === null} onclick={check}>Check</button>
			{:else}
				<button class="btn small" disabled={busy} onclick={start}>Another one</button>
			{/if}
		</div>
	{/if}
</div>

<style>
	.check {
		border: 2px dashed var(--line-strong);
		border-radius: var(--radius);
		padding: 1rem 1.1rem;
		margin: 1.25rem 0;
		background: var(--surface);
	}
	.label {
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--accent-ink);
		margin-bottom: 0.5rem;
	}
</style>
