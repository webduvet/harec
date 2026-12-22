<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import QuestionView from './QuestionView.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import { api, student } from '#lib/state.svelte';
	import type { PublicQuestion, Response } from '#lib/quiz/types';

	let {
		attempt
	}: { attempt: { id: string; questions: PublicQuestion[]; startedAt: number; minutes?: number } } = $props();

	// svelte-ignore state_referenced_locally
	const KEY = `qrv-exam-${attempt.id}`;
	let responses = $state<Response[]>([]);
	let flags = $state<boolean[]>([]);
	let current = $state(0);
	let now = $state(Date.now());
	let sheet = $state(false);
	let confirming = $state(false);
	let busy = $state(false);

	// svelte-ignore state_referenced_locally
	const deadline = attempt.startedAt + (attempt.minutes ?? 120) * 60_000;
	const left = $derived(Math.max(0, deadline - now));
	const mm = $derived(Math.floor(left / 60000));
	const ss = $derived(Math.floor((left % 60000) / 1000));
	const answered = $derived(responses.filter((r) => r !== null && r !== undefined).length);
	const q = $derived(attempt.questions[current]);
	const partA = $derived(attempt.questions.filter((x) => x.section.startsWith('A')));
	const partB = $derived(attempt.questions.filter((x) => x.section.startsWith('B')));

	onMount(() => {
		const saved = localStorage.getItem(KEY);
		const n = attempt.questions.length;
		if (saved) {
			const s = JSON.parse(saved);
			responses = s.responses ?? Array(n).fill(null);
			flags = s.flags ?? Array(n).fill(false);
		} else {
			responses = Array(n).fill(null);
			flags = Array(n).fill(false);
		}
		const t = setInterval(() => {
			now = Date.now();
			if (now >= deadline && !busy) submit(true);
		}, 1000);
		return () => clearInterval(t);
	});

	$effect(() => {
		if (responses.length) localStorage.setItem(KEY, JSON.stringify({ responses, flags }));
	});

	async function submit(force = false) {
		if (!force && answered < attempt.questions.length && !confirming) {
			confirming = true;
			return;
		}
		busy = true;
		try {
			const r = await api<{ totalXp: number; xp: number }>(`/api/quiz/${attempt.id}/finish`, {
				responses: responses.map((x) => x ?? null)
			});
			localStorage.removeItem(KEY);
			student.gain(r.xp, r.totalXp);
			await goto(`/quiz/${attempt.id}`);
		} catch (e) {
			student.toast((e as Error).message);
			busy = false;
		}
	}
</script>

<div class="exam">
	<div class="bar card flat">
		<span class="timer mono" class:low={left < 10 * 60_000}>{mm}:{String(ss).padStart(2, '0')}</span>
		<span class="small muted">{answered}/{attempt.questions.length} answered</span>
		<button class="btn small ghost" onclick={() => (sheet = !sheet)}>{sheet ? 'Hide' : 'Show'} reference sheet</button>
		<button class="btn small primary submit" disabled={busy} onclick={() => submit()}>Hand in paper</button>
	</div>

	{#if confirming}
		<div class="confirm card">
			<p>
				You have <b>{attempt.questions.length - answered}</b> unanswered question{attempt.questions.length - answered === 1 ? '' : 's'}.
				Wrong answers cost nothing, so guess anyway!
			</p>
			<div class="row">
				<button class="btn" onclick={() => (confirming = false)}>Keep working</button>
				<button class="btn primary" disabled={busy} onclick={() => submit(true)}>Hand in anyway</button>
			</div>
		</div>
	{/if}

	{#if sheet}
		<div class="sheet card flat">
			<div class="eyebrow">Reference sheet (practice aid: check whether your exam provides one)</div>
			<div class="formulas">
				<Formula tex={'V = I \\times R'} />
				<Formula tex={'P = V \\times I = I^2R = \\dfrac{V^2}{R}'} />
				<Formula tex={'\\lambda\\,[\\text{m}] = \\dfrac{300}{f\\,[\\text{MHz}]}'} />
				<Formula tex={'\\text{dB} = 10\\log_{10}\\dfrac{P_2}{P_1}'} />
				<Formula tex={'d\\,[\\text{km}] \\approx 4.12\\,(\\sqrt{h_1}+\\sqrt{h_2})'} />
				<Formula tex={'\\text{MUF} \\approx 3\\,f_{c}(\\text{F2})'} />
			</div>
		</div>
	{/if}

	<div class="body">
		<nav class="nav card flat" aria-label="Questions">
			{#each [{ label: 'Part A', list: partA }, { label: 'Part B', list: partB }] as part (part.label)}
				{#if part.list.length}
					<div class="eyebrow">{part.label}</div>
					<div class="cells">
						{#each part.list as item (item.idx)}
							<button
								class="cell mono"
								class:now={item.idx === current}
								class:ans={responses[item.idx] !== null && responses[item.idx] !== undefined}
								class:flag={flags[item.idx]}
								onclick={() => (current = item.idx)}
								title="{item.section}{flags[item.idx] ? ' · flagged' : ''}"
							>
								{item.idx + 1}
							</button>
						{/each}
					</div>
				{/if}
			{/each}
			<div class="legend tiny muted">
				<span><i class="sw ans"></i>answered</span><span><i class="sw flag"></i>flagged</span>
			</div>
		</nav>

		<div class="card qcard">
			{#if q && responses.length}
				<QuestionView question={q} bind:response={responses[q.idx]} />
				<div class="spread nav-btns">
					<button class="btn" disabled={current === 0} onclick={() => current--}>← Previous</button>
					<label class="small flagbox"><input type="checkbox" bind:checked={flags[q.idx]} /> Flag for later</label>
					<button class="btn" disabled={current === attempt.questions.length - 1} onclick={() => current++}>Next →</button>
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	.bar {
		position: sticky;
		top: 72px;
		z-index: 10;
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.6rem 1rem;
		margin-bottom: 1rem;
		flex-wrap: wrap;
	}
	.timer {
		font-size: 1.3rem;
		font-weight: 800;
	}
	.timer.low {
		color: var(--bad);
	}
	.submit {
		margin-left: auto;
	}
	.confirm {
		border-left: 4px solid var(--accent);
		margin-bottom: 1rem;
	}
	.sheet {
		margin-bottom: 1rem;
	}
	.formulas {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 2rem;
		margin-top: 0.5rem;
	}
	.body {
		display: grid;
		grid-template-columns: 250px 1fr;
		gap: 1rem;
		align-items: start;
	}
	.nav {
		padding: 0.9rem;
		position: sticky;
		top: 140px;
	}
	.cells {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 4px;
		margin: 0.35rem 0 0.9rem;
	}
	.cell {
		font-size: 0.72rem;
		padding: 0.3rem 0;
		border-radius: 5px;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink-2);
		cursor: pointer;
		position: relative;
	}
	.cell.ans {
		background: var(--part-a-soft);
		border-color: var(--part-a);
		color: var(--part-a);
		font-weight: 700;
	}
	.cell.now {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}
	.cell.flag::after {
		content: '';
		position: absolute;
		top: 2px;
		right: 2px;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--accent);
	}
	.legend {
		display: flex;
		gap: 1rem;
	}
	.sw {
		display: inline-block;
		width: 10px;
		height: 10px;
		border-radius: 3px;
		margin-right: 4px;
		vertical-align: -1px;
	}
	.sw.ans {
		background: var(--part-a);
	}
	.sw.flag {
		background: var(--accent);
		border-radius: 50%;
	}
	.qcard {
		padding: 1.5rem;
	}
	.nav-btns {
		margin-top: 1.5rem;
	}
	.flagbox {
		display: flex;
		gap: 0.4rem;
		align-items: center;
		font-weight: 500;
	}
	@media (max-width: 860px) {
		.body {
			grid-template-columns: 1fr;
		}
		.nav {
			position: static;
		}
		.cells {
			grid-template-columns: repeat(10, 1fr);
		}
	}
</style>
