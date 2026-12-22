<script lang="ts">
	import { goto } from '$app/navigation';
	import { api } from '#lib/state.svelte';
	import { BLUEPRINT, EXAM } from '#lib/content/modules';
	import { SECTIONS } from '#lib/quiz/types';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let busy = $state(false);
	let error = $state('');
	const total = $derived(Object.values(data.available).reduce((s, n) => s + n, 0));
	const full = $derived(total === EXAM.questionsPerPart * 2);

	async function start() {
		busy = true;
		error = '';
		try {
			const a = await api<{ id: string }>('/api/quiz', { kind: 'exam' });
			await goto(`/quiz/${a.id}`);
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Mock exam · QRV</title></svelte:head>

<div class="container page">
	<div class="narrow">
			<h1>Mock exam</h1>
			<div class="card intro">
				<p>
					A paper in the style of the real HAREC exam: <b>{EXAM.questionsPerPart * 2} multiple-choice questions</b> drawn to match the
					official number per section, <b>{EXAM.minutes / 60} hours</b>, and you need <b>{EXAM.passPerPart}/30 in each part</b>. No
					feedback until you hand in. Calculations become multiple choice, as in the exam.
				</p>
				{#if !full}
					<p class="warn small">
						Some modules are still being written, so this paper will have <b>{total}</b> of 60 questions and a shorter time limit.
						Sections without questions yet are greyed out below.
					</p>
				{/if}
				<div class="sections">
					{#each SECTIONS as s (s)}
						<span class="sec" class:empty={data.available[s] === 0} title="{BLUEPRINT[s].title}: {data.available[s]}/{BLUEPRINT[s].count}">
							<span class="mono">{s}</span>
							<span class="tiny">{data.available[s]}/{BLUEPRINT[s].count}</span>
						</span>
					{/each}
				</div>
				{#if error}<p class="error">{error}</p>{/if}
				<button class="btn primary" disabled={busy || total === 0} onclick={start}>Start the mock exam</button>
			</div>

			{#if data.exams.length}
				<h3 class="hist">Previous papers</h3>
				<ul class="history">
					{#each data.exams as e (e.id)}
						<li>
							<a href="/quiz/{e.id}">{new Date(e.at).toLocaleString()}</a>
							<span class="row" style="--gap: 0.4rem">
								{#if e.partA}<span class="chip a">A {e.partA.correct}/{e.partA.total}</span>{/if}
								{#if e.partB}<span class="chip b">B {e.partB.correct}/{e.partB.total}</span>{/if}
								<span class="chip {e.passed ? 'ok' : 'bad'}">{e.passed ? 'PASS' : 'not yet'}</span>
							</span>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
</div>

<style>
	.page {
		padding-top: 2rem;
	}
	.intro {
		padding: 1.5rem;
	}
	.warn {
		background: var(--accent-soft);
		padding: 0.6rem 0.8rem;
		border-radius: var(--radius-sm);
	}
	.sections {
		display: grid;
		grid-template-columns: repeat(9, 1fr);
		gap: 0.35rem;
		margin: 1rem 0 1.25rem;
	}
	.sec {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0.3rem 0;
		border-radius: 8px;
		background: var(--ok-soft);
		color: var(--ok);
		font-weight: 700;
	}
	.sec.empty {
		background: var(--surface-2);
		color: var(--muted);
		font-weight: 400;
	}
	.error {
		color: var(--bad);
	}
	.hist {
		margin-top: 2rem;
	}
	.history {
		list-style: none;
		padding: 0;
	}
	.history li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.45rem 0;
		border-bottom: 1px solid var(--line);
	}
	@media (max-width: 640px) {
		.sections {
			grid-template-columns: repeat(6, 1fr);
		}
	}
</style>
