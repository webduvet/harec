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
			const a = await api<{ id: string }>('/api/quiz', { kind: 'review' });
			await goto(`/quiz/${a.id}`);
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Review · QRV</title></svelte:head>

<div class="narrow page">
	<h1>Review</h1>
		<div class="card intro">
			<p>
				Spaced repetition brings back the questions you missed, and refreshes the ones you knew, just before you would forget them.
				Each round is 10 questions from modules you have studied. Weak exam sections come first.
			</p>
			<p class="due">
				<span class="big">{data.due}</span> question{data.due === 1 ? '' : 's'} due now
				<span class="muted small">· {data.seen} seen so far</span>
			</p>
			{#if error}<p class="error">{error}</p>{/if}
			{#if data.seen}
				<button class="btn primary" disabled={busy} onclick={start}>{data.due ? 'Start a review round' : 'Practise anyway'}</button>
			{:else}
				<p class="muted">Nothing to review yet. Take a chapter quiz first. <a href="/#journey">Pick a module →</a></p>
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
	.big {
		font-family: var(--font-serif);
		font-size: 2.2rem;
		font-weight: 700;
		color: var(--accent-ink);
	}
	.error {
		color: var(--bad);
	}
</style>
