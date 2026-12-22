<script lang="ts">
	import { untrack } from 'svelte';
	import type { PublicQuestion, Response, Graded } from '#lib/quiz/types';
	import { parseNumber } from '#lib/quiz/format';
	import { annotateAbbrHtml } from '#lib/content/glossary';
	import NumberNote from '../NumberNote.svelte';
	import { MODULE_BY_SLUG } from '#lib/content/modules';

	let {
		question,
		response = $bindable(),
		feedback = null,
		disabled = false,
		showMeta = true,
		onsubmit
	}: {
		question: PublicQuestion;
		response?: Response;
		feedback?: (Graded & { block?: string }) | null;
		disabled?: boolean;
		showMeta?: boolean;
		onsubmit?: () => void;
	} = $props();

	const locked = $derived(disabled || !!feedback);
	const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

	// numeric
	let text = $state('');
	// order: current arrangement of item indices
	let order = $state<number[]>([]);
	// match: chosen right index per left (-1 = none)
	let picks = $state<number[]>([]);

	$effect.pre(() => {
		// reset local inputs when (and only when) the question changes
		const q = question;
		void q.qid;
		void q.idx;
		untrack(() => {
			if (q.type === 'numeric') text = typeof response === 'number' ? String(response) : '';
			if (q.type === 'order') {
				order = Array.isArray(response) ? [...response] : q.items.map((_, i) => i);
				response = [...order];
			}
			if (q.type === 'match') picks = Array.isArray(response) ? [...response] : q.left.map(() => -1);
		});
	});

	function setNumeric(v: string) {
		text = v;
		response = parseNumber(v, question.type === 'numeric' ? question.unit : '');
	}

	function move(pos: number, dir: -1 | 1) {
		const j = pos + dir;
		if (j < 0 || j >= order.length) return;
		const next = [...order];
		[next[pos], next[j]] = [next[j], next[pos]];
		order = next;
		response = [...next];
	}

	function pickMatch(left: number, right: number) {
		const next = [...picks];
		next[left] = right;
		picks = next;
		response = next.every((p) => p >= 0) ? next : null;
	}

	function keydown(e: KeyboardEvent) {
		if (locked || question.type !== 'mc') return;
		const tag = (e.target as HTMLElement)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
		const n = Number(e.key);
		if (n >= 1 && n <= question.choices.length) response = n - 1;
		const letter = LETTERS.indexOf(e.key.toUpperCase());
		if (letter >= 0 && letter < question.choices.length) response = letter;
	}

	const correctAnswer = $derived(feedback?.solution.answer);
	/** <select> options and aria labels cannot hold markup */
	const plainText = (html: string) => html.replace(/<[^>]*>/g, '');
	/** Abbreviation tooltips appear once answered: before that they could give the answer away. */
	const tip = (html: string) => (feedback ? annotateAbbrHtml(html) : html);
	const meta = $derived(MODULE_BY_SLUG.get(question.module));
</script>

<svelte:window onkeydown={keydown} />

<div class="q">
	{#if showMeta}
		<div class="meta row">
			<span class="chip {question.section.startsWith('A') ? 'a' : 'b'}">{question.section}</span>
			{#if meta}<span class="tiny muted">{meta.title}</span>{/if}
			<span class="tiny muted diff" title="Difficulty">{'●'.repeat(question.difficulty)}{'○'.repeat(3 - question.difficulty)}</span>
		</div>
	{/if}
	<div class="prompt">{@html tip(question.prompt)}</div>
	{#if 'figure' in question && question.figure}<div class="figure">{@html question.figure}</div>{/if}

	{#if question.type === 'mc'}
		<div class="choices" role="radiogroup" aria-label="Answer options">
			{#each question.choices as choice, i (i)}
				{@const isCorrect = feedback && correctAnswer === i}
				{@const isWrongPick = feedback && !feedback.correct && response === i}
				<button
					class="choice"
					class:selected={response === i}
					class:correct={isCorrect}
					class:wrong={isWrongPick}
					role="radio"
					aria-checked={response === i}
					disabled={locked}
					onclick={() => (response = i)}
				>
					<span class="letter mono">{LETTERS[i]}</span>
					<span class="text">{@html tip(choice)}</span>
					{#if isCorrect}<span class="mark">✓</span>{:else if isWrongPick}<span class="mark">✕</span>{/if}
				</button>
			{/each}
		</div>
	{:else if question.type === 'numeric'}
		<form
			class="numeric"
			onsubmit={(e) => {
				e.preventDefault();
				onsubmit?.();
			}}
		>
			<input
				type="text"
				inputmode="text"
				autocomplete="off"
				aria-label="Your answer"
				placeholder="Your answer"
				value={text}
				oninput={(e) => setNumeric(e.currentTarget.value)}
				disabled={locked}
				class:correct={feedback?.correct}
				class:wrong={feedback && !feedback.correct}
			/>
			{#if question.unit}<span class="unit mono">{question.unit}</span>{/if}
			{#if !locked}<NumberNote {text} unit={question.unit} />{/if}
		</form>
		{#if feedback && !feedback.correct}
			<p class="small">Correct answer: <b>{@html tip(feedback.solution.display)}</b></p>
		{/if}
	{:else if question.type === 'order'}
		<ol class="order">
			{#each order as itemIdx, pos (itemIdx)}
				{@const ok = feedback && Array.isArray(correctAnswer) && correctAnswer[pos] === itemIdx}
				<li class:correct={feedback && ok} class:wrong={feedback && !ok}>
					<span class="pos mono">{pos + 1}</span>
					<span class="text">{@html tip(question.items[itemIdx])}</span>
					{#if !locked}
						<span class="moves">
							<button class="btn ghost small" aria-label="Move up" disabled={pos === 0} onclick={() => move(pos, -1)}>↑</button>
							<button class="btn ghost small" aria-label="Move down" disabled={pos === order.length - 1} onclick={() => move(pos, 1)}>↓</button>
						</span>
					{/if}
				</li>
			{/each}
		</ol>
		{#if feedback && !feedback.correct}
			<p class="small">Correct order: <b>{@html tip(feedback.solution.display)}</b></p>
		{/if}
	{:else if question.type === 'match'}
		<div class="match">
			{#each question.left as left, li (li)}
				{@const ok = feedback && Array.isArray(correctAnswer) && correctAnswer[li] === picks[li]}
				<div class="pair" class:correct={feedback && ok} class:wrong={feedback && !ok}>
					<span class="left">{@html tip(left)}</span>
					<select
						aria-label="Match for {plainText(left)}"
						disabled={locked}
						value={picks[li]}
						onchange={(e) => pickMatch(li, Number(e.currentTarget.value))}
					>
						<option value={-1}>Choose…</option>
						{#each question.right as right, ri (ri)}
							<option value={ri}>{plainText(right)}</option>
						{/each}
					</select>
					{#if feedback && !ok && Array.isArray(correctAnswer)}
						<span class="fix small">→ {@html tip(question.right[correctAnswer[li]])}</span>
					{/if}
				</div>
			{/each}
		</div>
	{/if}

	{#if feedback}
		<div class="feedback" class:good={feedback.correct}>
			<div class="verdict">{feedback.correct ? 'Correct!' : 'Not quite.'}</div>
			<div class="explain">{@html annotateAbbrHtml(feedback.explain)}</div>
			{#if feedback.block && meta?.ready}
				<a class="small" href="/learn/{question.module}#{feedback.block}">Review this topic →</a>
			{/if}
		</div>
	{/if}
</div>

<style>
	.q {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}
	.meta {
		--gap: 0.5rem;
	}
	.diff {
		margin-left: auto;
		letter-spacing: 0.15em;
		color: var(--accent);
	}
	.prompt {
		font-size: 1.12rem;
		font-weight: 500;
		line-height: 1.5;
	}
	.figure {
		display: flex;
		justify-content: center;
	}
	.choices {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.choice {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		text-align: left;
		font: inherit;
		color: inherit;
		padding: 0.7rem 0.9rem;
		border-radius: var(--radius-sm);
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		cursor: pointer;
		transition:
			border-color 0.12s,
			background 0.12s;
	}
	.choice:hover:not(:disabled) {
		border-color: var(--ink-2);
	}
	.choice:disabled {
		cursor: default;
	}
	.choice.selected {
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.choice.correct {
		border-color: var(--ok);
		background: var(--ok-soft);
	}
	.choice.wrong {
		border-color: var(--bad);
		background: var(--bad-soft);
	}
	.letter {
		flex: none;
		width: 1.7rem;
		height: 1.7rem;
		border-radius: 6px;
		display: grid;
		place-items: center;
		background: var(--surface-2);
		font-weight: 700;
		font-size: 0.85rem;
	}
	.selected .letter {
		background: var(--accent);
		color: #fff;
	}
	.correct .letter {
		background: var(--ok);
		color: #fff;
	}
	.wrong .letter {
		background: var(--bad);
		color: #fff;
	}
	.text {
		flex: 1;
	}
	.mark {
		font-weight: 800;
	}
	.numeric {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
		max-width: 22rem;
	}
	.numeric input {
		flex: 1;
		min-width: 0;
		font-size: 1.15rem;
		font-family: var(--font-mono);
	}
	input.correct {
		border-color: var(--ok);
		background: var(--ok-soft);
	}
	input.wrong {
		border-color: var(--bad);
		background: var(--bad-soft);
	}
	.unit {
		font-weight: 700;
		font-size: 1.05rem;
	}
	.order {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}
	.order li,
	.pair {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.45rem 0.6rem;
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		background: var(--surface);
	}
	.order li.correct,
	.pair.correct {
		border-color: var(--ok);
		background: var(--ok-soft);
	}
	.order li.wrong,
	.pair.wrong {
		border-color: var(--bad);
		background: var(--bad-soft);
	}
	.pos {
		width: 1.5rem;
		text-align: center;
		font-weight: 700;
		color: var(--muted);
	}
	.moves {
		display: flex;
		gap: 0.1rem;
	}
	.match {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
	}
	.pair {
		flex-wrap: wrap;
	}
	.left {
		flex: 0 0 11rem;
		font-weight: 600;
	}
	.pair select {
		flex: 1;
		min-width: 12rem;
		width: auto;
	}
	.fix {
		flex-basis: 100%;
		color: var(--ok);
		font-weight: 600;
		padding-left: 11.6rem;
	}
	.feedback {
		border-radius: var(--radius-sm);
		padding: 0.8rem 1rem;
		background: var(--bad-soft);
		border-left: 4px solid var(--bad);
	}
	.feedback.good {
		background: var(--ok-soft);
		border-left-color: var(--ok);
	}
	.verdict {
		font-weight: 800;
		margin-bottom: 0.2rem;
	}
	.explain {
		margin-bottom: 0.3rem;
	}
	@media (max-width: 640px) {
		.left {
			flex-basis: 100%;
		}
		.fix {
			padding-left: 0;
		}
	}
</style>
