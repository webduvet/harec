<script lang="ts">
	import type { Snippet } from 'svelte';
	import { getLesson } from './context.svelte';
	import AbbrText from './AbbrText.svelte';

	let {
		id,
		title,
		gist,
		ref,
		children
	}: { id: string; title: string; gist: string; ref?: string; children: Snippet } = $props();

	const lesson = getLesson()!;
	const status = $derived(lesson.blocks[id]);
	const open = $derived(lesson.isOpen(id));
	const notes = $derived(lesson.notes.filter((n) => n.block === id));

	let writing = $state(false);
	let draft = $state('');
	let saving = $state(false);

	async function save() {
		if (!draft.trim()) return;
		saving = true;
		try {
			await lesson.addNote(id, draft.trim());
			draft = '';
			writing = false;
		} finally {
			saving = false;
		}
	}
</script>

<section {id} class="block" class:done={status === 'done'} class:skipped={status === 'skipped'} class:open>
	<button class="head" aria-expanded={open} onclick={() => lesson.toggle(id)}>
		<span class="status" aria-hidden="true">
			{#if status === 'done'}✓{:else if status === 'skipped'}»{:else}{/if}
		</span>
		<span class="titles">
			<span class="title"><AbbrText text={title} interactive={false} /></span>
			<span class="gist"><AbbrText text={gist} interactive={false} /></span>
		</span>
		<span class="meta">
			{#if status === 'done'}<span class="chip ok">studied</span>{:else if status === 'skipped'}<span class="chip">skipped</span>{/if}
			{#if notes.length}<span class="chip accent" title="Your notes">✎ {notes.length}</span>{/if}
			<span class="caret" aria-hidden="true">▾</span>
		</span>
	</button>

	{#if !open && !status}
		<div class="quick">
			<button class="btn small" onclick={() => lesson.toggle(id)}>Open</button>
			<button class="btn small ghost" onclick={() => lesson.setBlock(id, 'skipped')} title="You already know this: mark it and move on">
				I know this: skip
			</button>
		</div>
	{/if}

	{#if open}
		<div class="body prose">
			{@render children()}
		</div>

		{#if notes.length}
			<div class="notes">
				<div class="eyebrow">Your notes</div>
				{#each notes as n (n.id)}
					<div class="note">
						<p>{n.body}</p>
						<button class="btn ghost small" onclick={() => lesson.deleteNote(n.id)} aria-label="Delete note">✕</button>
					</div>
				{/each}
			</div>
		{/if}

		{#if writing}
			<div class="editor">
				<textarea bind:value={draft} placeholder="Write it in your own words: what clicked, what's still fuzzy, a memory trick…"></textarea>
				<div class="row">
					<button class="btn small primary" disabled={saving || !draft.trim()} onclick={save}>Save to logbook</button>
					<button class="btn small ghost" onclick={() => (writing = false)}>Cancel</button>
				</div>
			</div>
		{/if}

		<footer class="actions">
			{#if status !== 'done'}
				<button class="btn ok small" onclick={() => lesson.setBlock(id, 'done')}>✓ Got it</button>
			{:else}
				<button class="btn small ghost" onclick={() => lesson.setBlock(id, 'clear')}>Mark as not studied</button>
			{/if}
			{#if !status}
				<button class="btn small ghost" onclick={() => lesson.setBlock(id, 'skipped')}>Skip</button>
			{/if}
			{#if !writing}<button class="btn small ghost" onclick={() => (writing = true)}>✎ Add note</button>{/if}
			{#if ref}<span class="ref tiny muted">Guide {ref}</span>{/if}
		</footer>
	{/if}
</section>

<style>
	.block {
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		margin-bottom: 1rem;
		box-shadow: var(--shadow);
		scroll-margin-top: 84px;
		transition: border-color 0.2s;
	}
	.block.open {
		border-color: var(--line-strong);
	}
	.head {
		all: unset;
		box-sizing: border-box;
		display: flex;
		align-items: flex-start;
		gap: 0.9rem;
		width: 100%;
		padding: 1.1rem 1.25rem;
		cursor: pointer;
	}
	.head:focus-visible {
		outline: 3px solid var(--accent);
		border-radius: var(--radius);
	}
	.status {
		flex: none;
		width: 1.6rem;
		height: 1.6rem;
		border-radius: 50%;
		border: 2px solid var(--line-strong);
		display: grid;
		place-items: center;
		font-weight: 800;
		font-size: 0.85rem;
		margin-top: 0.15rem;
	}
	.done .status {
		background: var(--ok);
		border-color: var(--ok);
		color: #fff;
	}
	.skipped .status {
		border-style: dashed;
		color: var(--muted);
	}
	.titles {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.title {
		font-family: var(--font-serif);
		font-weight: 700;
		font-size: 1.25rem;
		line-height: 1.25;
	}
	.gist {
		color: var(--ink-2);
		font-size: 0.95rem;
	}
	.meta {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		flex: none;
	}
	.caret {
		color: var(--muted);
		transition: transform 0.2s;
	}
	.open .caret {
		transform: rotate(180deg);
	}
	.quick {
		display: flex;
		gap: 0.5rem;
		padding: 0 1.25rem 1rem 3.75rem;
	}
	.body {
		padding: 0.25rem 1.25rem 0.5rem 3.75rem;
	}
	.actions {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		flex-wrap: wrap;
		padding: 0.75rem 1.25rem 1.1rem 3.75rem;
		border-top: 1px dashed var(--line);
	}
	.ref {
		margin-left: auto;
	}
	.notes,
	.editor {
		margin: 0 1.25rem 1rem 3.75rem;
		padding: 0.75rem 1rem;
		background: var(--accent-soft);
		border-radius: var(--radius-sm);
	}
	.note {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		border-top: 1px solid color-mix(in srgb, var(--accent) 25%, transparent);
		padding-top: 0.4rem;
		margin-top: 0.4rem;
	}
	.note p {
		margin: 0;
		white-space: pre-wrap;
	}
	.editor textarea {
		margin-bottom: 0.5rem;
	}
	@media (max-width: 640px) {
		.body,
		.actions,
		.quick {
			padding-left: 1.25rem;
		}
		.notes,
		.editor {
			margin-left: 1.25rem;
		}
		.title {
			font-size: 1.1rem;
		}
	}
</style>
