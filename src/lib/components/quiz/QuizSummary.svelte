<script lang="ts">
	import { BLUEPRINT, MODULE_BY_SLUG } from '#lib/content/modules';
	import type { AttemptSummary, Section } from '#lib/quiz/types';

	let {
		result,
		kind,
		module,
		onrestart
	}: {
		result: { id: string; score: number; total: number; xp: number; summary: AttemptSummary | null };
		kind: string;
		module: string | null;
		onrestart?: () => void;
	} = $props();

	const pct = $derived(result.total ? result.score / result.total : 0);
	const verdict = $derived(
		pct === 1
			? { title: 'Perfect copy: 5 by 9!', text: 'Every question right. Your signal is booming in.' }
			: pct >= 0.8
				? { title: 'Good copy', text: 'Solid work. Review the misses and you will own this topic.' }
				: pct >= 0.6
					? { title: 'Readable, with some QRM', text: 'You are above the exam pass mark, but there are gaps to close.' }
					: { title: 'Weak signal: lots of QRN', text: 'Below the 60 % pass mark. Revisit the lesson, then try again: each quiz is different.' }
	);
	const sections = $derived(
		Object.entries(result.summary?.bySection ?? {}) as [Section, { correct: number; total: number }][]
	);
	const modules = $derived(Object.entries(result.summary?.byModule ?? {}));
	const R = 52;
	const C = 2 * Math.PI * R;
</script>

<div class="summary card">
	<div class="top">
		<svg viewBox="0 0 120 120" width="130" height="130" class="ring" role="img" aria-label="{result.score} of {result.total} correct">
			<circle cx="60" cy="60" r={R} class="track" />
			<circle
				cx="60"
				cy="60"
				r={R}
				class="val"
				class:pass={pct >= 0.6}
				stroke-dasharray="{C * pct} {C}"
				transform="rotate(-90 60 60)"
			/>
			<text x="60" y="58" class="big">{Math.round(pct * 100)}%</text>
			<text x="60" y="78" class="sub">{result.score} / {result.total}</text>
		</svg>
		<div>
			<h2>{verdict.title}</h2>
			<p>{verdict.text}</p>
			<p class="row"><span class="chip accent">+{result.xp} XP</span><span class="small muted">Logged in your logbook.</span></p>
		</div>
	</div>

	{#if sections.length}
		<h3>By exam section</h3>
		<div class="bars">
			{#each sections as [sec, s] (sec)}
				<div class="bar-row">
					<span class="chip {sec.startsWith('A') ? 'a' : 'b'}">{sec}</span>
					<span class="name small">{BLUEPRINT[sec].title}</span>
					<span class="track-h"><span class="fill" class:pass={s.correct / s.total >= 0.6} style:width="{(s.correct / s.total) * 100}%"></span></span>
					<span class="mono small">{s.correct}/{s.total}</span>
				</div>
			{/each}
		</div>
	{/if}

	{#if modules.length > 1}
		<p class="small muted">
			Mixed in from earlier modules:
			{#each modules.filter(([m]) => m !== module) as [m, s], i (m)}
				{i ? ', ' : ''}{MODULE_BY_SLUG.get(m)?.title ?? m} ({s.correct}/{s.total})
			{/each}
		</p>
	{/if}

	<div class="row actions">
		<a class="btn" href="/quiz/{result.id}">Review answers</a>
		{#if onrestart}<button class="btn primary" onclick={onrestart}>{kind === 'review' ? 'Another review round' : 'New quiz (different questions)'}</button>{/if}
		{#if module}<a class="btn ghost" href="/learn/{module}">Back to the lesson</a>{/if}
		<a class="btn ghost" href="/">Journey</a>
	</div>
</div>

<style>
	.summary {
		padding: 1.75rem;
	}
	.top {
		display: flex;
		gap: 1.5rem;
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 1rem;
	}
	.ring .track {
		fill: none;
		stroke: var(--surface-3);
		stroke-width: 10;
	}
	.ring .val {
		fill: none;
		stroke: var(--bad);
		stroke-width: 10;
		stroke-linecap: round;
		transition: stroke-dasharray 0.8s ease;
	}
	.ring .val.pass {
		stroke: var(--ok);
	}
	.big {
		font: 800 26px var(--font-sans);
		fill: var(--ink);
		text-anchor: middle;
	}
	.sub {
		font: 600 12px var(--font-mono);
		fill: var(--muted);
		text-anchor: middle;
	}
	.bars {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		margin-bottom: 1rem;
	}
	.bar-row {
		display: grid;
		grid-template-columns: 3.2rem minmax(8rem, 15rem) 1fr 3rem;
		gap: 0.6rem;
		align-items: center;
	}
	.track-h {
		height: 8px;
		background: var(--surface-3);
		border-radius: 4px;
		overflow: hidden;
	}
	.fill {
		display: block;
		height: 100%;
		background: var(--bad);
	}
	.fill.pass {
		background: var(--ok);
	}
	.actions {
		margin-top: 1rem;
	}
	@media (max-width: 640px) {
		.bar-row {
			grid-template-columns: 3.2rem 1fr 3rem;
		}
		.name {
			display: none;
		}
	}
</style>
