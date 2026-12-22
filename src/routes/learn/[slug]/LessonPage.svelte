<script lang="ts">
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import { LessonState, setLesson } from '#lib/components/lesson/context.svelte';
	import ModuleIcon from '#lib/components/ModuleIcon.svelte';
	import SMeter from '#lib/components/SMeter.svelte';
	import { BLUEPRINT, MODULE_BY_SLUG } from '#lib/content/modules';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	// svelte-ignore state_referenced_locally
	const lesson = new LessonState(data.meta.slug, {
		blocks: data.progress?.blocks ?? {},
		widgets: data.progress?.widgets ?? {},
		notes: data.notes
	});
	setLesson(lesson);

	const blocks = $derived(data.lesson?.blocks ?? []);
	const widgets = $derived(data.lesson?.widgets ?? []);
	const doneCount = $derived(blocks.filter((b) => lesson.blocks[b.id]).length);
	const widgetDone = $derived(widgets.filter((w) => lesson.widgets[w.id]).length);
	const best = $derived(
		data.quizzes.reduce<number | null>((b, q) => {
			const p = q.total ? (q.score ?? 0) / q.total : 0;
			return b === null || p > b ? p : b;
		}, null)
	);

	async function goTo(id: string) {
		if (!lesson.isOpen(id)) lesson.toggle(id);
		await tick();
		document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		history.replaceState(history.state, '', `#${id}`);
	}

	// Opening a deep link (#block) expands that block.
	$effect(() => {
		const id = page.url.hash.slice(1);
		if (id && blocks.some((b) => b.id === id) && !lesson.isOpen(id)) {
			lesson.toggle(id);
			tick().then(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
		}
	});
</script>

<svelte:head><title>{data.meta.title} · QRV</title></svelte:head>

<div class="container">
	<header class="mod-head {data.meta.part === 'A' ? 'pa' : 'pb'}">
		<a class="back small" href="/#journey">← Journey</a>
		<div class="title-row">
			<span class="icon"><ModuleIcon name={data.meta.icon} size={30} /></span>
			<div>
				<div class="eyebrow">
					Part {data.meta.part} · Guide chapter {data.meta.chapters} ·
					{#each data.meta.sections as s, i (s)}{i ? ', ' : ''}{s} {BLUEPRINT[s].title} ({BLUEPRINT[s].count} exam Qs){/each}
				</div>
				<h1>{data.meta.title}</h1>
			</div>
		</div>
		<p class="lead">{data.meta.blurb}</p>
		{#if data.meta.buildsOn.length}
			<p class="small muted">
				Builds on:
				{#each data.meta.buildsOn as b, i (b)}{i ? ', ' : ''}<a href="/learn/{b}">{MODULE_BY_SLUG.get(b)?.title}</a>{/each}
			</p>
		{/if}
	</header>

	{#if !data.Lesson}
		<div class="card soon">
			<h2>This module is in preparation</h2>
			<p>It will cover:</p>
			<ul>
				{#each data.meta.topics as t (t)}<li>{t}</li>{/each}
			</ul>
			<p class="muted small">Meanwhile, read chapter {data.meta.chapters} of the IRTS HAREC Study Guide, or try a module that is ready.</p>
			<a class="btn" href="/#journey">Back to the journey</a>
		</div>
	{:else}
		<div class="layout">
			<aside class="outline">
				<div class="card flat sticky">
					<div class="spread">
						<span class="eyebrow">Topics</span>
						<span class="tiny muted">{doneCount}/{blocks.length}</span>
					</div>
					<div class="track"><span style:width="{blocks.length ? (doneCount / blocks.length) * 100 : 0}%"></span></div>
					<div class="modes" role="group" aria-label="Reading mode">
						<button class:on={lesson.mode === 'study'} onclick={() => ((lesson.mode = 'study'), (lesson.openOverride = {}))}>Study</button>
						<button class:on={lesson.mode === 'skim'} onclick={() => ((lesson.mode = 'skim'), (lesson.openOverride = {}))}>Skim gists</button>
					</div>
					<ol class="toc">
						{#each blocks as b (b.id)}
							<li>
								<button class:done={lesson.blocks[b.id] === 'done'} class:skipped={lesson.blocks[b.id] === 'skipped'} onclick={() => goTo(b.id)}>
									<span class="dot" aria-hidden="true">{lesson.blocks[b.id] === 'done' ? '✓' : lesson.blocks[b.id] === 'skipped' ? '»' : ''}</span>
									<span>{b.title}</span>
								</button>
							</li>
						{/each}
					</ol>
					{#if widgets.length}
						<div class="tiny muted widgets">Challenges: {widgetDone}/{widgets.length} complete</div>
					{/if}
					<div class="quizbox">
						<div class="spread">
							<span class="eyebrow">Mastery</span>
							<SMeter mastery={data.mastery} compact />
						</div>
						{#if best !== null}<div class="tiny muted">Best chapter quiz: {Math.round(best * 100)} % ({data.quizzes.length} taken)</div>{/if}
						<a class="btn primary small" href="/learn/{data.meta.slug}/quiz">Chapter quiz →</a>
					</div>
				</div>
			</aside>

			<article class="content">
				{#if lesson.mode === 'skim'}
					<p class="small muted skim-note">Skim mode: only the gists are shown. Open any topic that looks unfamiliar.</p>
				{/if}
				<data.Lesson />

				<section class="end card">
					<div>
						<div class="eyebrow">End of module</div>
						<h2>Ready to test yourself?</h2>
						<p>
							The chapter quiz has about 12 questions. Some may come from modules you studied before, because knowledge builds up.
							Every attempt is different.
						</p>
					</div>
					<a class="btn primary" href="/learn/{data.meta.slug}/quiz">Take the chapter quiz</a>
				</section>
			</article>
		</div>
	{/if}
</div>

<style>
	.mod-head {
		padding: 1.75rem 0 1rem;
		--c: var(--part-a);
		--cs: var(--part-a-soft);
	}
	.mod-head.pb {
		--c: var(--part-b);
		--cs: var(--part-b-soft);
	}
	.back {
		text-decoration: none;
		color: var(--muted);
	}
	.title-row {
		display: flex;
		gap: 1rem;
		align-items: center;
		margin-top: 0.75rem;
	}
	.title-row h1 {
		margin: 0.15rem 0 0;
	}
	.icon {
		width: 56px;
		height: 56px;
		flex: none;
		border-radius: 14px;
		display: grid;
		place-items: center;
		background: var(--cs);
		color: var(--c);
	}
	.lead {
		font-size: 1.12rem;
		color: var(--ink-2);
		max-width: 48rem;
		margin-top: 0.75rem;
	}
	.layout {
		display: grid;
		grid-template-columns: 270px minmax(0, 1fr);
		gap: 1.75rem;
		align-items: start;
	}
	/* the aside must span the full column height, or its sticky card has no room to stick */
	.outline {
		align-self: stretch;
	}
	.sticky {
		position: sticky;
		top: 80px;
		max-height: calc(100vh - 100px);
		overflow-y: auto;
		padding: 1rem;
	}
	.track {
		height: 5px;
		background: var(--surface-3);
		border-radius: 3px;
		overflow: hidden;
		margin: 0.4rem 0 0.75rem;
	}
	.track span {
		display: block;
		height: 100%;
		background: var(--ok);
		transition: width 0.3s;
	}
	.modes {
		display: flex;
		background: var(--surface-2);
		border-radius: 999px;
		padding: 3px;
		margin-bottom: 0.75rem;
	}
	.modes button {
		flex: 1;
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.82rem;
		font-weight: 600;
		padding: 0.3rem;
		border-radius: 999px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.modes button.on {
		background: var(--surface);
		color: var(--ink);
		box-shadow: var(--shadow);
	}
	.toc {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.toc button {
		all: unset;
		box-sizing: border-box;
		display: flex;
		gap: 0.5rem;
		align-items: flex-start;
		width: 100%;
		padding: 0.3rem 0.35rem;
		border-radius: 6px;
		font-size: 0.88rem;
		cursor: pointer;
		line-height: 1.35;
	}
	.toc button:hover {
		background: var(--surface-2);
	}
	.toc button:focus-visible {
		outline: 2px solid var(--accent);
	}
	.dot {
		flex: none;
		width: 1.05rem;
		height: 1.05rem;
		margin-top: 0.1rem;
		border-radius: 50%;
		border: 1.5px solid var(--line-strong);
		font-size: 0.62rem;
		font-weight: 800;
		display: grid;
		place-items: center;
	}
	.done .dot {
		background: var(--ok);
		border-color: var(--ok);
		color: #fff;
	}
	.skipped .dot {
		border-style: dashed;
		color: var(--muted);
	}
	.skipped {
		color: var(--muted);
	}
	.widgets {
		margin-top: 0.6rem;
	}
	.quizbox {
		margin-top: 0.9rem;
		padding-top: 0.9rem;
		border-top: 1px solid var(--line);
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.end {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1.5rem;
		flex-wrap: wrap;
		margin-top: 2rem;
		border-top: 4px solid var(--accent);
	}
	.end p {
		margin: 0;
		max-width: 36rem;
	}
	.soon {
		max-width: 46rem;
	}
	.skim-note {
		margin-top: 0;
	}
	@media (max-width: 900px) {
		.layout {
			/* minmax(0, …): a wide widget scrolls inside its own box instead of widening the whole page */
			grid-template-columns: minmax(0, 1fr);
		}
		.sticky {
			position: static;
			max-height: none;
		}
	}
</style>
