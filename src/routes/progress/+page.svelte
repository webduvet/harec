<script lang="ts">
	import SMeter from '#lib/components/SMeter.svelte';
	import ScoreHistory from '#lib/components/charts/ScoreHistory.svelte';
	import { BLUEPRINT, EXAM, MODULES } from '#lib/content/modules';
	import { SECTIONS, type Section } from '#lib/quiz/types';
	import type { Mastery } from '#lib/quiz/mastery';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const o = $derived(data.overview);
	const r = $derived(o.readiness);
	const sections = $derived(o.sections as Record<string, Mastery>);
	const statusOf = (slug: string) => o.modules.find((m) => m.slug === slug)!;
	const parts = $derived([
		{ key: 'A' as const, label: 'Part A · Technical', p: r.A },
		{ key: 'B' as const, label: 'Part B · Rules & operating', p: r.B }
	]);
	const pct = (v: number) => `${Math.round(v * 100)} %`;
	const scale = (v: number) => `${(Math.max(0, Math.min(30, v)) / 30) * 100}%`;
</script>

<svelte:head><title>Progress · QRV</title></svelte:head>

<div class="container page">
	<h1>Progress</h1>
	<p class="muted lead">
		<b>Coverage</b> is how much you have seen. <b>Mastery</b> estimates how likely you are to get a fresh question right, weighted
		towards your recent answers.
	</p>

	<section class="card readiness">
		<div class="spread">
			<div>
				<div class="eyebrow">Exam readiness</div>
				<h2>{r.coverage < 0.25 ? 'Not enough data yet' : `${pct(r.passChance)} estimated chance to pass`}</h2>
			</div>
			<a class="btn" href="/exam">Sit a mock exam</a>
		</div>
		<p class="small muted">
			Prediction for a 60-question paper. Sections you have not practised count as guessing (25 %), so studying a new section raises
			the estimate fastest. The band shows the likely range (±1 standard deviation).
		</p>
		{#each parts as part (part.key)}
			<div class="part">
				<div class="part-label">
					<span class="small"><b>{part.label}</b></span>
					<span class="small mono">≈ {part.p.expected.toFixed(1)} / 30 · pass chance {pct(part.p.passChance)}</span>
				</div>
				<div class="scale" role="img" aria-label="{part.label}: expected {part.p.expected.toFixed(1)} of 30, pass mark {EXAM.passPerPart}">
					<span class="band" style:left={scale(part.p.expected - part.p.sd)} style:width="calc({scale(part.p.expected + part.p.sd)} - {scale(part.p.expected - part.p.sd)})"></span>
					<span class="mark" style:left={scale(part.p.expected)}></span>
					<span class="pass" style:left={scale(EXAM.passPerPart)}><span class="tiny">pass {EXAM.passPerPart}</span></span>
				</div>
				<div class="ticks tiny muted"><span>0</span><span>10</span><span>20</span><span>30</span></div>
				{#if part.p.unknown.length}
					<div class="tiny muted">Not practised yet: {part.p.unknown.join(', ')}</div>
				{/if}
			</div>
		{/each}
	</section>

	<section class="card">
		<h2>Exam sections</h2>
		<div class="table-wrap">
			<table>
				<thead>
					<tr>
						<th>Section</th>
						<th class="num">In exam</th>
						<th>Coverage</th>
						<th>Mastery</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each SECTIONS as s (s)}
						{@const m = sections[s] as Mastery | undefined}
						{@const c = data.coverage[s]}
						<tr>
							<td><span class="chip {s.startsWith('A') ? 'a' : 'b'}">{s}</span> {BLUEPRINT[s as Section].title}</td>
							<td class="num mono">{BLUEPRINT[s as Section].count}</td>
							<td class="small">
								{#if c.total}
									<span class="cov" title="{c.seen} of {c.total} questions seen">
										<span class="bar"><span style:width="{(c.seen / c.total) * 100}%"></span></span>
										<span class="mono">{c.seen}/{c.total}</span>
									</span>
								{:else}
									<span class="muted">no questions yet</span>
								{/if}
							</td>
							<td>
								{#if m}
									<span class="mast" title="{pct(m.p)} from {m.n} answers">
										<span class="bar"><span style:width="{m.p * 100}%"></span></span>
										<span class="mono small">{pct(m.p)}</span>
									</span>
								{:else}<span class="muted small">–</span>{/if}
							</td>
							<td><SMeter mastery={m} compact /></td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="card">
		<h2>Quiz history</h2>
		{#if o.history.length}
			<ScoreHistory points={o.history} />
		{:else}
			<p class="muted">No quizzes yet. Your scores will be plotted here.</p>
		{/if}
	</section>

	<div class="two">
		<section class="card">
			<h2>Modules</h2>
			<ul class="mods">
				{#each MODULES.filter((m) => m.ready) as m (m.slug)}
					{@const st = statusOf(m.slug)}
					<li>
						<a href="/learn/{m.slug}">{m.title}</a>
						<span class="small muted">
							{st.blocksDone + st.blocksSkipped}/{st.blocks} topics · {st.widgetsDone}/{st.widgets} challenges
							{#if st.bestQuiz !== null}· best quiz {pct(st.bestQuiz)}{/if}
						</span>
						<SMeter mastery={st.mastery} compact />
					</li>
				{/each}
			</ul>
			<p class="tiny muted">{MODULES.filter((m) => !m.ready).length} more modules are in preparation.</p>
		</section>

		<section class="card">
			<h2>Awards</h2>
			<div class="badges">
				{#each o.badges as b (b.id)}
					<div class="badge" class:earned={b.earned} title={b.desc}>
						<span class="medal" aria-hidden="true">{b.earned ? '★' : '☆'}</span>
						<span>
							<b>{b.title}</b>
							<span class="tiny muted">{b.desc}</span>
						</span>
						<span class="sr-only">{b.earned ? 'earned' : 'not yet earned'}</span>
					</div>
				{/each}
			</div>
		</section>
	</div>
</div>

<style>
	.page {
		padding-top: 2rem;
	}
	.lead {
		max-width: 46rem;
	}
	section.card {
		margin-bottom: 1.25rem;
	}
	.part {
		margin-top: 1.1rem;
	}
	.part-label {
		display: flex;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 0.3rem;
	}
	.scale {
		position: relative;
		height: 18px;
		background: var(--surface-2);
		border-radius: 4px;
		border: 1px solid var(--line);
	}
	.band {
		position: absolute;
		top: 2px;
		bottom: 2px;
		background: var(--series-soft);
		border-radius: 3px;
	}
	.mark {
		position: absolute;
		top: -3px;
		bottom: -3px;
		width: 4px;
		margin-left: -2px;
		border-radius: 2px;
		background: var(--series);
	}
	.pass {
		position: absolute;
		top: -6px;
		bottom: -6px;
		border-left: 2px dashed var(--ink-2);
	}
	.pass span {
		position: absolute;
		left: 4px;
		top: -14px;
		white-space: nowrap;
		color: var(--ink-2);
	}
	.ticks {
		display: flex;
		justify-content: space-between;
		margin-top: 2px;
	}
	.table-wrap {
		overflow-x: auto;
	}
	.num {
		text-align: right;
		width: 5rem;
	}
	.cov,
	.mast {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}
	.bar {
		display: inline-block;
		width: 110px;
		height: 8px;
		background: var(--surface-3);
		border-radius: 4px;
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--series);
		border-radius: 0 4px 4px 0;
	}
	.cov .bar span {
		background: var(--ink-2);
		opacity: 0.45;
	}
	.two {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.25rem;
	}
	.mods {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.mods li {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0.1rem 1rem;
		padding: 0.5rem 0;
		border-bottom: 1px solid var(--line);
	}
	.mods li .small {
		grid-column: 1;
	}
	.mods li :global(.meter) {
		grid-row: 1 / 3;
		grid-column: 2;
		align-self: center;
	}
	.badges {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
	}
	.badge {
		display: flex;
		gap: 0.6rem;
		align-items: flex-start;
		padding: 0.6rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		opacity: 0.55;
	}
	.badge span {
		display: flex;
		flex-direction: column;
	}
	.badge.earned {
		opacity: 1;
		background: var(--accent-soft);
	}
	.medal {
		font-size: 1.4rem;
		line-height: 1;
		color: var(--accent);
	}
	@media (max-width: 860px) {
		.two,
		.badges {
			grid-template-columns: 1fr;
		}
	}
</style>
