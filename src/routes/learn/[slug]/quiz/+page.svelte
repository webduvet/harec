<script lang="ts">
	import { goto } from '$app/navigation';
	import { api } from '#lib/state.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let busy = $state(false);
	let error = $state('');

	async function start() {
		busy = true;
		error = '';
		try {
			const a = await api<{ id: string }>('/api/quiz', { kind: 'chapter', module: data.meta.slug });
			await goto(`/quiz/${a.id}`);
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Quiz: {data.meta.title} · QRV</title></svelte:head>

<div class="narrow page">
	<a class="small back" href="/learn/{data.meta.slug}">← {data.meta.title}</a>
	<h1>Chapter quiz</h1>

		<div class="card intro">
			<p>
				About <b>12 questions</b> on <b>{data.meta.title}</b>, easiest first. You get instant feedback and an explanation
				after each answer. Calculation questions use fresh numbers every time.
			</p>
			{#if data.mix.length}
				<p>
					Roughly a third of the questions may come from modules you have already studied:
					{#each data.mix as m, i (m.slug)}{i ? ', ' : ''}<b>{m.title}</b>{m.prereq ? ' (prerequisite)' : ''}{/each}.
					That is how the knowledge sticks.
				</p>
			{:else}
				<p class="muted small">As you study more modules, their questions will start appearing here too.</p>
			{/if}
			{#if error}<p class="error">{error}</p>{/if}
			<button class="btn primary" disabled={busy} onclick={start}>Start the quiz</button>
		</div>

		{#if data.history.length}
			<h3 class="hist-title">Previous attempts</h3>
			<ul class="history">
				{#each data.history as h (h.id)}
					<li>
						<a href="/quiz/{h.id}">{new Date(h.at).toLocaleString()}</a>
						<span class="chip {h.score / h.total >= 0.6 ? 'ok' : 'bad'}">{h.score}/{h.total}</span>
					</li>
				{/each}
			</ul>
		{/if}
</div>

<style>
	.page {
		padding-top: 1.75rem;
	}
	.back {
		text-decoration: none;
		color: var(--muted);
	}
	h1 {
		margin-top: 0.5rem;
	}
	.intro {
		padding: 1.5rem;
	}
	.error {
		color: var(--bad);
	}
	.hist-title {
		margin-top: 2rem;
	}
	.history {
		list-style: none;
		padding: 0;
	}
	.history li {
		display: flex;
		justify-content: space-between;
		padding: 0.4rem 0;
		border-bottom: 1px solid var(--line);
	}
</style>
