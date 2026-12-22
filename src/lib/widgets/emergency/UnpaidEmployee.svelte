<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { DUTY_CARDS, BADGES, type BadgeId } from '#lib/content/data/emergency-stories';

	const w = useWidget();
	let idx = $state(0);
	let wrong = $state<number[]>([]);
	let solved = $state<number | null>(null);
	let lit = $state<BadgeId[]>([]);
	let results = $state<('first' | 'retry')[]>([]);

	const card = $derived(DUTY_CARDS[idx]);
	const over = $derived(results.length === DUTY_CARDS.length);
	const firstTry = $derived(results.filter((r) => r === 'first').length);
	const badgeName = (id: BadgeId) => BADGES.find((b) => b.id === id)!.label;
	const shown = $derived(solved !== null ? card.options[solved] : wrong.length ? card.options[wrong.at(-1)!] : null);

	function choose(i: number) {
		if (solved !== null || wrong.includes(i)) return;
		if (card.options[i].ok) {
			solved = i;
			results = [...results, wrong.length ? 'retry' : 'first'];
			if (!lit.includes(card.badge)) lit = [...lit, card.badge];
			if (results.length === DUTY_CARDS.length && lit.length === BADGES.length) w.complete();
		} else wrong = [...wrong, i];
	}
	function next() {
		idx++;
		wrong = [];
		solved = null;
	}
</script>

<div class="ue">
	<div class="badge-card">
		<div class="lanyard" aria-hidden="true"></div>
		<div class="id">
			<p class="role">Volunteer · Communications</p>
			<p class="small muted">Unpaid, but on the team. Situation {Math.min(idx + 1, DUTY_CARDS.length)} of {DUTY_CARDS.length}</p>
		</div>
		<ul class="badges" aria-label="Principles shown: {lit.length} of {BADGES.length}">
			{#each BADGES as b (b.id)}
				{const on = $derived(lit.includes(b.id))}
				<li class={['bd', on && 'on']}>
					<span aria-hidden="true">{on ? '✓' : '○'}</span>
					{b.label}<span class="sr-only">{on ? ' (shown)' : ''}</span>
				</li>
			{/each}
		</ul>
	</div>

	<div class="card">
		<p class="text">{card.text}</p>
	</div>
	<div class="opts" role="group" aria-label="What do you do?">
		{#each card.options as o, i (i)}
			{const isWrong = $derived(wrong.includes(i))}
			{const isRight = $derived(solved === i)}
			<button class={['opt', isWrong && 'no', isRight && 'yes']} disabled={isWrong || (solved !== null && !isRight)} onclick={() => choose(i)}>
				<span class="mk" aria-hidden="true">{isRight ? '✓' : isWrong ? '✗' : ''}</span>{o.text}
			</button>
		{/each}
	</div>
	<div aria-live="polite">
		{#if shown}
			<p class={['fb', solved !== null ? 'good' : 'bad']}>
				<b>{solved !== null ? `✓ ${badgeName(card.badge)}.` : '✗ Not that.'}</b>
				{shown.why}{solved === null ? ' Try again.' : ''}
			</p>
		{/if}
		{#if over}
			<p class="fb end"><b>Shift complete: {firstTry} of {DUTY_CARDS.length} right first time.</b> Not first, not the boss, not everything: just the message, by any means.</p>
		{/if}
	</div>
	{#if solved !== null && !over}<button class="btn small primary" onclick={next}>Next situation →</button>{/if}
	<p class="tiny muted status">Situations handled: {results.length}/{DUTY_CARDS.length} · badges lit: {lit.length}/{BADGES.length}</p>
</div>

<style>
	.badge-card {
		position: relative;
		background: var(--surface-2);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.7rem 0.9rem 0.6rem;
		margin-bottom: 0.6rem;
	}
	.lanyard {
		position: absolute;
		top: -1px;
		left: 50%;
		width: 3.2rem;
		height: 0.45rem;
		margin-left: -1.6rem;
		background: var(--accent);
		border-radius: 0 0 6px 6px;
	}
	.role {
		margin: 0.1rem 0 0;
		font: 800 0.95rem var(--font-sans);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}
	.id p.small {
		margin: 0 0 0.45rem;
	}
	.badges {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.bd {
		display: inline-flex;
		gap: 0.3rem;
		align-items: center;
		font: 600 0.78rem var(--font-sans);
		padding: 0.15rem 0.55rem;
		border-radius: 999px;
		border: 1.5px dashed var(--line-strong);
		color: var(--muted);
		background: var(--surface);
	}
	.bd.on {
		border: 1.5px solid var(--ok);
		background: var(--ok-soft);
		color: var(--ink);
	}
	.bd.on span {
		color: var(--ok);
		font-weight: 800;
	}
	.card {
		background: var(--surface);
		border-left: 4px solid var(--accent);
		padding: 0.3rem 0 0.3rem 0.8rem;
		margin-bottom: 0.6rem;
	}
	.text {
		margin: 0;
		font-size: 1rem;
	}
	.opts {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.45rem;
		margin-bottom: 0.5rem;
	}
	.opt {
		display: flex;
		gap: 0.4rem;
		align-items: flex-start;
		text-align: left;
		font: inherit;
		font-size: 0.92rem;
		line-height: 1.35;
		color: var(--ink);
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.7rem;
		cursor: pointer;
	}
	.opt:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.opt:disabled {
		cursor: default;
	}
	.opt:disabled:not(.no):not(.yes) {
		opacity: 0.55;
	}
	.opt .mk {
		font-weight: 800;
		flex: none;
	}
	.opt.no {
		border-color: var(--bad);
		background: var(--bad-soft);
		color: var(--ink-2);
	}
	.opt.no .mk {
		color: var(--bad);
	}
	.opt.yes {
		border-color: var(--ok);
		background: var(--ok-soft);
		font-weight: 600;
	}
	.opt.yes .mk {
		color: var(--ok);
	}
	.fb {
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		margin: 0 0 0.5rem;
		font-size: 0.92rem;
	}
	.fb.good {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.fb.end {
		background: var(--info-soft);
	}
	.status {
		margin: 0.5rem 0 0;
	}
	@media (max-width: 640px) {
		.opts {
			grid-template-columns: 1fr;
		}
	}
</style>
