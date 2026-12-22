<script lang="ts">
	import QuestionView from './QuestionView.svelte';
	import QuizSummary from './QuizSummary.svelte';
	import { api, student } from '#lib/state.svelte';
	import type { Graded, Response, AttemptSummary, PublicQuestion } from '#lib/quiz/types';

	interface Attempt {
		id: string;
		kind: string;
		module: string | null;
		questions: PublicQuestion[];
		mixedFrom: string[];
		answered?: Record<number, Graded & { response: Response }>;
	}
	interface Result {
		id: string;
		score: number;
		total: number;
		xp: number;
		summary: AttemptSummary | null;
	}

	let { attempt, onrestart }: { attempt: Attempt; onrestart?: () => void } = $props();

	// svelte-ignore state_referenced_locally
	const initial = attempt.answered ?? {};
	let feedback = $state<Record<number, Graded & { block?: string }>>(
		Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, v]))
	);
	let responses = $state<Record<number, Response>>(
		Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, v.response]))
	);
	let current = $state(firstUnanswered());
	let busy = $state(false);
	let error = $state('');
	let result = $state<Result | null>(null);

	function firstUnanswered() {
		const i = attempt.questions.findIndex((q) => !(q.idx in initial));
		return i === -1 ? attempt.questions.length - 1 : i;
	}

	const q = $derived(attempt.questions[current]);
	const fb = $derived(feedback[q.idx] ?? null);
	const answeredCount = $derived(Object.keys(feedback).length);
	const isLast = $derived(current === attempt.questions.length - 1);

	async function check() {
		const response = responses[q.idx] ?? null;
		if (response === null || busy) return;
		busy = true;
		error = '';
		try {
			const r = await api<Graded & { xp: number; totalXp: number; block?: string }>(`/api/quiz/${attempt.id}/answer`, {
				idx: q.idx,
				response
			});
			feedback[q.idx] = r;
			student.gain(r.xp, r.totalXp);
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = false;
		}
	}

	async function finish() {
		busy = true;
		try {
			const before = student.xp;
			const r = await api<Result & { totalXp: number }>(`/api/quiz/${attempt.id}/finish`, {});
			// per-answer XP was already shown; toast only the completion bonus
			student.gain(r.totalXp - before, r.totalXp);
			result = r;
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = false;
		}
	}

	function next() {
		if (isLast) finish();
		else current++;
	}

	function onkey(e: KeyboardEvent) {
		if (e.key !== 'Enter' || result) return;
		const tag = (e.target as HTMLElement)?.tagName;
		if (tag === 'TEXTAREA' || tag === 'BUTTON') return;
		e.preventDefault();
		if (fb) next();
		else check();
	}
</script>

<svelte:window onkeydown={onkey} />

{#if result}
	<QuizSummary {result} kind={attempt.kind} module={attempt.module} {onrestart} />
{:else}
	<div class="runner card">
		<div class="progress">
			<span class="small muted">Question {current + 1} of {attempt.questions.length}</span>
			<div class="dots" aria-hidden="true">
				{#each attempt.questions as qq, i (qq.idx)}
					<button
						class="dot"
						class:now={i === current}
						class:ok={feedback[qq.idx]?.correct}
						class:bad={feedback[qq.idx] && !feedback[qq.idx].correct}
						tabindex="-1"
						onclick={() => (current = i)}
						aria-label="Question {i + 1}"
					></button>
				{/each}
			</div>
		</div>

		<QuestionView question={q} bind:response={responses[q.idx]} feedback={fb} onsubmit={check} />

		{#if error}<p class="error small">{error}</p>{/if}

		<div class="actions">
			{#if !fb}
				<button class="btn primary" disabled={busy || responses[q.idx] == null} onclick={check}>Check answer</button>
				<span class="tiny muted hint">Tip: keys 1–4 pick an option, Enter checks</span>
			{:else}
				<button class="btn primary" disabled={busy} onclick={next}>
					{isLast ? (answeredCount === attempt.questions.length ? 'See results' : 'Finish quiz') : 'Next question →'}
				</button>
			{/if}
		</div>
	</div>
{/if}

<style>
	.runner {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
		padding: 1.5rem;
	}
	.progress {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	.dots {
		display: flex;
		gap: 4px;
		flex-wrap: wrap;
	}
	.dot {
		width: 22px;
		height: 6px;
		border-radius: 3px;
		border: 0;
		padding: 0;
		background: var(--surface-3);
		cursor: pointer;
	}
	.dot.now {
		background: var(--accent);
	}
	.dot.ok {
		background: var(--ok);
	}
	.dot.bad {
		background: var(--bad);
	}
	.dot.now.ok,
	.dot.now.bad {
		outline: 2px solid var(--ink-2);
		outline-offset: 1px;
	}
	.actions {
		display: flex;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
	}
	.error {
		color: var(--bad);
	}
	@media (max-width: 640px) {
		.hint {
			display: none;
		}
	}
</style>
