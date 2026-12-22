<script lang="ts">
	import { onDestroy } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { CORE_QCODES, type QCode } from '#lib/content/data/qcodes';
	import { makeRng, randomSeed } from '#lib/quiz/rng';

	const w = useWidget();
	const GOAL = 10;
	const ROUND_S = 60;
	/** long enough that clicking at random does not reach the goal */
	const PENALTY_S = 5;
	const rng = makeRng(randomSeed());
	const pool = CORE_QCODES.filter((q) => q.group !== 'distress');

	let playing = $state(false);
	let left = $state(ROUND_S);
	let score = $state(0);
	let best = $state(0);
	let target = $state<QCode>(pool[0]);
	let options = $state<string[]>([]);
	let flash = $state<'ok' | 'bad' | null>(null);
	let ended = $state(false);
	/** what the last pick did */
	let said = $state('');
	let timer: ReturnType<typeof setInterval> | undefined;
	let flashTimer: ReturnType<typeof setTimeout> | undefined;

	function next() {
		target = rng.pick(pool);
		const wrong = rng.sample(pool.filter((q) => q.code !== target.code), 3).map((q) => q.code);
		options = rng.shuffle([target.code, ...wrong]);
	}

	function start() {
		score = 0;
		left = ROUND_S;
		said = '';
		ended = false;
		playing = true;
		next();
		clearInterval(timer);
		timer = setInterval(() => {
			left = Math.max(0, left - 1);
			if (left === 0) stop();
		}, 1000);
	}

	function stop() {
		clearInterval(timer);
		playing = false;
		ended = true;
		best = Math.max(best, score);
		if (score >= GOAL) w.complete();
	}

	function pick(code: string) {
		if (!playing) return;
		if (code === target.code) {
			score++;
			flash = 'ok';
			said = `✓ Yes, ${code}.`;
		} else {
			left = Math.max(0, left - PENALTY_S);
			flash = 'bad';
			said = `✗ Not ${code}: that was ${target.code}. −${PENALTY_S} s`;
		}
		clearTimeout(flashTimer);
		flashTimer = setTimeout(() => (flash = null), 250);
		if (left === 0) stop();
		else next();
	}

	onDestroy(() => {
		clearInterval(timer);
		clearTimeout(flashTimer);
	});
</script>

<div class={['sm', { ok: flash === 'ok', bad: flash === 'bad' }]}>
	<div class="spread">
		<span class={['mono time', { low: left <= 10 }]}>⏱ {left}s</span>
		<span class="mono">score {score} · best {best}</span>
	</div>
	{#if playing}
		<p class="prompt">“{target.answer}”</p>
		<div class="opts">
			{#each options as o (o)}
				<button class="btn opt mono" onclick={() => pick(o)}>{o}</button>
			{/each}
		</div>
		<p class="tiny muted center">A wrong answer costs {PENALTY_S} seconds.</p>
	{:else}
		<p class="center">
			{#if ended}
				Round over: <b>{score}</b> correct.
				{score >= GOAL ? 'You beat the challenge!' : `The challenge needs ${GOAL}: have another go.`}
			{:else}
				Match as many meanings to Q-codes as you can in {ROUND_S} seconds.
			{/if}
		</p>
		<div class="center"><button class="btn primary" onclick={start}>{ended ? 'Play again' : 'Start'}</button></div>
	{/if}
	<p class={['said small center', { good: said.startsWith('✓') }]} aria-live="polite"><AbbrText text={said} /></p>
</div>

<style>
	.sm {
		padding: 0.5rem;
		border-radius: var(--radius-sm);
		transition: background 0.2s;
	}
	.sm.ok {
		background: var(--ok-soft);
	}
	.sm.bad {
		background: var(--bad-soft);
	}
	.said {
		min-height: 1.6em;
		font-weight: 600;
		color: var(--bad);
		margin: 0.5rem 0 0;
	}
	.said.good {
		color: var(--ok);
	}
	.time {
		font-weight: 800;
		font-size: 1.1rem;
	}
	.time.low {
		color: var(--bad);
	}
	.prompt {
		font-family: var(--font-serif);
		font-size: 1.3rem;
		text-align: center;
		margin: 1rem 0;
		min-height: 3.5rem;
	}
	.opts {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.6rem;
	}
	.opt {
		font-size: 1.2rem;
		padding: 0.8rem 0;
		border-radius: var(--radius-sm);
	}
	@media (max-width: 520px) {
		.opts {
			grid-template-columns: repeat(2, 1fr);
		}
	}
</style>
