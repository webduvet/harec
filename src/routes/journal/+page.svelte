<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { api, student } from '#lib/state.svelte';
	import { MODULES, MODULE_BY_SLUG } from '#lib/content/modules';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let filter = $state<'all' | 'note' | 'auto'>('all');
	let moduleFilter = $state('');
	let draft = $state('');
	let draftModule = $state('');
	let busy = $state(false);

	const entries = $derived(
		data.entries.filter((e) => (filter === 'all' || e.kind === filter) && (!moduleFilter || e.module === moduleFilter))
	);
	const utc = (t: number) => {
		const d = new Date(t);
		return { date: d.toISOString().slice(0, 10), time: d.toISOString().slice(11, 16) + 'Z' };
	};

	async function addNote() {
		if (!draft.trim()) return;
		busy = true;
		try {
			await api('/api/journal', { body: draft.trim(), module: draftModule || null });
			draft = '';
			student.toast('Logged');
			await invalidateAll();
		} finally {
			busy = false;
		}
	}
	async function remove(id: number) {
		await api(`/api/journal/${id}`, undefined, 'DELETE');
		await invalidateAll();
	}
</script>

<svelte:head><title>Logbook · QRV</title></svelte:head>

<div class="narrow page">
	<h1>Logbook</h1>
	<p class="muted">
		Every radio station keeps a log. This one is your study log: milestones are logged automatically, and you can add notes. Write things
		in your own words. That is one of the best ways to remember them.
	</p>

	<div class="card new">
		<textarea bind:value={draft} placeholder="What did you learn today? What is still fuzzy?"></textarea>
		<div class="row">
			<select bind:value={draftModule} aria-label="Module (optional)">
				<option value="">General note</option>
				{#each MODULES.filter((m) => m.ready) as m (m.slug)}<option value={m.slug}>{m.title}</option>{/each}
			</select>
			<button class="btn primary" disabled={busy || !draft.trim()} onclick={addNote}>Log it</button>
		</div>
	</div>

	<div class="filters row">
		<div class="seg" role="group" aria-label="Entry type">
			<button class:on={filter === 'all'} onclick={() => (filter = 'all')}>All</button>
			<button class:on={filter === 'note'} onclick={() => (filter = 'note')}>My notes</button>
			<button class:on={filter === 'auto'} onclick={() => (filter = 'auto')}>Milestones</button>
		</div>
		<select bind:value={moduleFilter} aria-label="Filter by module" class="mod-filter">
			<option value="">All modules</option>
			{#each MODULES.filter((m) => m.ready) as m (m.slug)}<option value={m.slug}>{m.title}</option>{/each}
		</select>
	</div>

	{#if entries.length}
		<ol class="log">
			{#each entries as e (e.id)}
				{@const t = utc(e.createdAt)}
				<li class={e.kind}>
					<div class="when mono">
						<span>{t.date}</span>
						<span class="muted">{t.time}</span>
					</div>
					<div class="what">
						<div class="title">
							{#if e.link}<a href={e.link}>{e.title}</a>{:else}{e.title}{/if}
						</div>
						{#if e.body}<p>{e.body}</p>{/if}
						<div class="tiny muted">
							{e.kind === 'note' ? 'Note' : 'Milestone'}{#if e.module} · <a href="/learn/{e.module}{e.block ? `#${e.block}` : ''}">{MODULE_BY_SLUG.get(e.module)?.title}</a>{/if}
						</div>
					</div>
					{#if e.kind === 'note'}
						<button class="btn ghost small" aria-label="Delete note" onclick={() => remove(e.id)}>✕</button>
					{/if}
				</li>
			{/each}
		</ol>
	{:else}
		<p class="muted center empty">The log is empty. Study a topic or take a quiz and it will start filling up.</p>
	{/if}
</div>

<style>
	.page {
		padding-top: 2rem;
	}
	.new {
		margin: 1.25rem 0;
	}
	.new textarea {
		margin-bottom: 0.6rem;
	}
	.new select {
		width: auto;
		flex: 1;
	}
	.filters {
		margin-bottom: 1rem;
	}
	.seg {
		display: flex;
		background: var(--surface-2);
		border-radius: 999px;
		padding: 3px;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.85rem;
		font-weight: 600;
		padding: 0.3rem 0.8rem;
		border-radius: 999px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--surface);
		color: var(--ink);
		box-shadow: var(--shadow);
	}
	.mod-filter {
		width: auto;
		margin-left: auto;
	}
	.log {
		list-style: none;
		padding: 0;
		margin: 0;
		border-top: 2px solid var(--ink);
	}
	.log li {
		display: grid;
		grid-template-columns: 6.5rem 1fr auto;
		gap: 1rem;
		padding: 0.8rem 0.25rem;
		border-bottom: 1px solid var(--line);
		background-image: linear-gradient(90deg, transparent 6.9rem, var(--line) 6.9rem, var(--line) calc(6.9rem + 1px), transparent calc(6.9rem + 1px));
	}
	.log li.note {
		background-color: color-mix(in srgb, var(--accent-soft) 45%, transparent);
	}
	.when {
		display: flex;
		flex-direction: column;
		font-size: 0.8rem;
	}
	.title {
		font-weight: 700;
	}
	.title a {
		color: inherit;
	}
	.what p {
		margin: 0.15rem 0 0.2rem;
		white-space: pre-wrap;
	}
	.empty {
		padding: 3rem 0;
	}
</style>
