<script lang="ts">
	import type { Snippet } from 'svelte';
	import AbbrText from './AbbrText.svelte';

	/** Optional extra depth inside a block. Closed by default so students choose their own depth. */
	let {
		title,
		level = 'deeper',
		children
	}: { title: string; level?: 'deeper' | 'rabbit'; children: Snippet } = $props();
</script>

<details class="drill {level}">
	<summary>
		<span class="tag">{level === 'deeper' ? 'Dig deeper' : 'Rabbit hole · optional'}</span>
		<span class="t"><AbbrText text={title} interactive={false} /></span>
	</summary>
	<div class="inner">
		{@render children()}
	</div>
</details>

<style>
	.drill {
		border: 1px solid var(--line);
		border-left: 4px solid var(--info);
		border-radius: var(--radius-sm);
		margin: 1rem 0;
		background: var(--info-soft);
	}
	.drill.rabbit {
		border-left-color: var(--part-b);
		background: var(--part-b-soft);
	}
	summary {
		cursor: pointer;
		padding: 0.6rem 0.9rem;
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
		flex-wrap: wrap;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary::before {
		content: '+';
		font-weight: 800;
		color: var(--info);
		width: 1ch;
	}
	.rabbit summary::before {
		color: var(--part-b);
	}
	details[open] > summary::before {
		content: '–';
	}
	.tag {
		font-size: 0.7rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--info);
	}
	.rabbit .tag {
		color: var(--part-b);
	}
	.t {
		font-weight: 600;
	}
	.inner {
		padding: 0 1rem 0.5rem 1.9rem;
	}
</style>
