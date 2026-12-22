<script lang="ts">
	import { goto } from '$app/navigation';
	import QuizRunner from '#lib/components/quiz/QuizRunner.svelte';
	import ExamRunner from '#lib/components/quiz/ExamRunner.svelte';
	import QuizSummary from '#lib/components/quiz/QuizSummary.svelte';
	import QuestionView from '#lib/components/quiz/QuestionView.svelte';
	import { api, student } from '#lib/state.svelte';
	import { BLUEPRINT, EXAM, MODULE_BY_SLUG } from '#lib/content/modules';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let onlyWrong = $state(false);

	const kindLabel: Record<string, string> = {
		chapter: 'Chapter quiz',
		review: 'Review round',
		exam: 'Mock exam',
		check: 'Quick check'
	};
	const info = $derived(data.review ?? data.view!);
	const meta = $derived(info.module ? MODULE_BY_SLUG.get(info.module) : null);
	const items = $derived((data.review?.items ?? []).filter((it) => !onlyWrong || !it.correct));

	async function restart() {
		try {
			const a = await api<{ id: string }>('/api/quiz', { kind: info.kind, module: info.module });
			await goto(`/quiz/${a.id}`);
		} catch (e) {
			student.toast((e as Error).message);
		}
	}
</script>

<svelte:head><title>{kindLabel[info.kind]} · QRV</title></svelte:head>

<div class="container page" class:narrow-page={info.kind !== 'exam' || data.state === 'finished'}>
	<a class="small back" href={meta ? `/learn/${meta.slug}` : info.kind === 'exam' ? '/exam' : '/review'}>
		← {meta?.title ?? (info.kind === 'exam' ? 'Mock exam' : 'Review')}
	</a>
	<h1>{kindLabel[info.kind]}{meta ? `: ${meta.title}` : ''}</h1>

	{#if data.state === 'running' && data.view}
		{#if data.view.kind === 'exam'}
			<ExamRunner attempt={data.view} />
		{:else}
			<QuizRunner attempt={data.view} onrestart={restart} />
		{/if}
	{:else if data.review}
		{@const r = data.review}
		{#if r.kind === 'exam' && r.summary}
			{@const s = r.summary}
			<div class="card verdict" class:pass={s.passed}>
				<div class="eyebrow">Result</div>
				<h2>{s.passed ? 'PASS: you would have passed this paper!' : 'Not a pass yet'}</h2>
				<div class="parts">
					{#each [{ label: 'Part A · Technical', p: s.partA }, { label: 'Part B · Rules', p: s.partB }] as part (part.label)}
						{#if part.p}
							<div class="part">
								<div class="small muted">{part.label}</div>
								<div class="score" class:ok={part.p.correct >= EXAM.passPerPart}>
									{part.p.correct}<span>/{part.p.total}</span>
								</div>
								<div class="tiny muted">need {EXAM.passPerPart}</div>
							</div>
						{/if}
					{/each}
				</div>
				{#if s.missing && Object.keys(s.missing).length}
					<p class="small muted">
						Partial paper: {Object.values(s.missing).reduce((a, n) => a + (n ?? 0), 0)} questions from sections without content yet were
						left out, so a pass cannot be declared.
					</p>
				{/if}
				<p class="row"><span class="chip accent">+{r.xp} XP</span></p>
				<div class="sections">
					{#each Object.entries(s.bySection) as [sec, v] (sec)}
						{#if v}
							<div class="sec" class:weak={v.correct / v.total < 0.6} title={BLUEPRINT[sec as keyof typeof BLUEPRINT].title}>
								<span class="mono">{sec}</span>
								<span class="tiny">{v.correct}/{v.total}</span>
							</div>
						{/if}
					{/each}
				</div>
				<div class="row">
					<button class="btn primary" onclick={restart}>Sit another paper</button>
					<a class="btn" href="/progress">See progress</a>
				</div>
			</div>
		{:else}
			<QuizSummary result={r} kind={r.kind} module={r.module} onrestart={r.kind === 'check' ? undefined : restart} />
		{/if}

		<div class="spread review-head">
			<h2>Answers</h2>
			<label class="small"><input type="checkbox" bind:checked={onlyWrong} /> Only show mistakes</label>
		</div>
		{#each items as it (it.question.idx)}
			<div class="card item" class:good={it.correct}>
				<div class="tiny muted">Question {it.question.idx + 1}</div>
				<QuestionView question={it.question} response={it.response} feedback={{ ...it, block: it.question.block }} disabled />
			</div>
		{:else}
			<p class="muted">No mistakes to show. Clean sheet!</p>
		{/each}
	{/if}
</div>

<style>
	.page {
		padding-top: 1.75rem;
	}
	.narrow-page {
		width: min(820px, 100% - 2rem);
	}
	.back {
		text-decoration: none;
		color: var(--muted);
	}
	h1 {
		margin-top: 0.5rem;
	}
	.verdict {
		padding: 1.5rem;
		border-top: 5px solid var(--bad);
	}
	.verdict.pass {
		border-top-color: var(--ok);
	}
	.parts {
		display: flex;
		gap: 2.5rem;
		margin: 0.75rem 0 1rem;
	}
	.score {
		font-family: var(--font-serif);
		font-size: 2.4rem;
		font-weight: 700;
		color: var(--bad);
		line-height: 1.1;
	}
	.score.ok {
		color: var(--ok);
	}
	.score span {
		font-size: 1.1rem;
		color: var(--muted);
	}
	.sections {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin: 0.5rem 0 1rem;
	}
	.sec {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0.25rem 0.5rem;
		border-radius: 8px;
		background: var(--ok-soft);
		color: var(--ok);
		font-weight: 700;
		min-width: 3.2rem;
	}
	.sec.weak {
		background: var(--bad-soft);
		color: var(--bad);
	}
	.review-head {
		margin-top: 2rem;
	}
	.item {
		margin-bottom: 1rem;
		border-left: 4px solid var(--bad);
	}
	.item.good {
		border-left-color: var(--ok);
	}
</style>
