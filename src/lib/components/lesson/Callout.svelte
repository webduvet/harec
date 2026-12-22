<script lang="ts">
	import type { Snippet } from 'svelte';
	import AbbrText from './AbbrText.svelte';

	type Kind = 'ireland' | 'exam' | 'tip' | 'warn' | 'analogy' | 'memory';
	let { kind = 'tip', title, children }: { kind?: Kind; title?: string; children: Snippet } = $props();

	const DEFAULTS: Record<Kind, string> = {
		ireland: 'In Ireland',
		exam: 'Exam tip',
		tip: 'Tip',
		warn: 'Careful',
		analogy: 'Think of it like…',
		memory: 'Memory hook'
	};
</script>

<aside class="callout {kind}">
	<div class="label"><AbbrText text={title ?? DEFAULTS[kind]} /></div>
	<div class="content">{@render children()}</div>
</aside>

<style>
	.callout {
		--c: var(--info);
		--bg: var(--info-soft);
		background: var(--bg);
		border-radius: var(--radius-sm);
		padding: 0.75rem 1rem;
		margin: 1rem 0;
		border: 1px solid color-mix(in srgb, var(--c) 25%, transparent);
	}
	.callout :global(p:last-child) {
		margin-bottom: 0;
	}
	.label {
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--c);
		margin-bottom: 0.25rem;
	}
	.ireland {
		--c: var(--ok);
		--bg: var(--ok-soft);
	}
	.exam {
		--c: var(--accent-ink);
		--bg: var(--accent-soft);
	}
	.warn {
		--c: var(--bad);
		--bg: var(--bad-soft);
	}
	.analogy {
		--c: var(--part-a);
		--bg: var(--part-a-soft);
	}
	.memory {
		--c: var(--part-b);
		--bg: var(--part-b-soft);
	}
</style>
