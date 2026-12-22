<script lang="ts">
	import type { Snippet } from 'svelte';
	import { getLesson, setWidget } from './context.svelte';
	import AbbrText from './AbbrText.svelte';

	let {
		id,
		title,
		challenge,
		children
	}: { id: string; title: string; challenge?: string; children: Snippet } = $props();

	const lesson = getLesson();
	let localDone = $state(false);
	/** Bumping this remounts the gadget, so every slider and switch goes back to its starting value. */
	let resetKey = $state(0);
	const done = $derived(lesson ? !!lesson.widgets[id] : localDone);

	setWidget({
		get done() {
			return done;
		},
		complete: () => {
			if (done) return;
			if (lesson) lesson.completeWidget(id);
			else localDone = true;
		}
	});
</script>

<div class="widget" class:done>
	<div class="bar">
		<span class="kind">Interactive</span>
		<span class="title"><AbbrText text={title} interactive={false} /></span>
		<button class="reset" type="button" onclick={() => resetKey++} title="Put everything back to how it started">↺ Reset</button>
	</div>
	{#if challenge}
		<div class="challenge" class:done>
			<span class="flag" aria-hidden="true">{done ? '✓' : '◎'}</span>
			<span><b>{done ? 'Challenge complete:' : 'Challenge:'}</b> <AbbrText text={challenge} /></span>
		</div>
	{/if}
	<div class="stage">
		{#key resetKey}
			{@render children()}
		{/key}
	</div>
</div>

<style>
	.widget {
		border: 1px solid var(--line-strong);
		border-radius: var(--radius);
		margin: 1.25rem 0;
		overflow: hidden;
		background: var(--surface);
		box-shadow: var(--shadow);
	}
	.bar {
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
		padding: 0.55rem 1rem;
		background: var(--night);
		color: var(--night-ink);
	}
	.kind {
		font-size: 0.68rem;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--glow);
	}
	.title {
		font-weight: 700;
	}
	.reset {
		flex: none;
		white-space: nowrap;
		margin-left: auto;
		align-self: center;
		font: 600 0.78rem var(--font-sans);
		color: var(--night-ink);
		background: #ffffff14;
		border: 1px solid #ffffff2e;
		border-radius: 999px;
		padding: 0.2rem 0.7rem;
		cursor: pointer;
	}
	.reset:hover,
	.reset:focus-visible {
		background: #ffffff2b;
		outline: none;
	}
	.challenge {
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
		padding: 0.55rem 1rem;
		background: var(--accent-soft);
		font-size: 0.93rem;
	}
	.challenge.done {
		background: var(--ok-soft);
	}
	.flag {
		font-weight: 800;
		color: var(--accent-ink);
	}
	.challenge.done .flag {
		color: var(--ok);
	}
	.stage {
		padding: 1rem;
	}
</style>
