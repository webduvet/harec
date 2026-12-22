<script lang="ts">
	import { onDestroy } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { CORE_QCODES, type QCode } from '#lib/content/data/qcodes';
	import { makeRng, randomSeed } from '#lib/quiz/rng';

	const w = useWidget();
	const GOAL = 10;
	const ROUND_S = 60;
	const rng = makeRng(randomSeed());
	const pool = CORE_QCODES.filter((q) => q.group !== 'distress');

	let playing = $state(false);
	let left = $state(ROUND_S);
	let score = $state(0);
	let best = $state(0);
	let target = $state<QCode>(pool[0]);
	let options = $state<string[]>([]);
	let flash = $state<'ok' | 'bad' | null>(null);
	let timer: ReturnType<typeof setInterval> | undefined;

	function next() {
		target = rng.pick(pool);
		const wrong = rng.sample(pool.filter((q) => q.code !== target.code), 3).map((q) => q.code);
		options = rng.shuffle([target.code, ...wrong]);
	}

	function start() {
		score = 0;
		left = ROUND_S;
		playing = true;
		next();
		clearInterval(timer);
		timer = setInterval(() => {
			left--;
			if (left <= 0) stop();
		}, 1000);
	}

	function stop() {
		clearInterval(timer);
		playing = false;
		best = Math.max(best, score);
		if (score >= GOAL) w.complete();
	}

	function pick(code: string) {
		if (!playing) return;
		if (code === target.code) {
			score++;
			flash = 'ok';
		} else {
			left = Math.max(0, left - 3);
			flash = 'bad';
		}
		setTimeout(() => (flash = null), 250);
		next();
	}

	onDestroy(() => clearInterval(timer));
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
		<p class="tiny muted center">A wrong answer costs 3 seconds.</p>
	{:else}
		<p class="center">
			{#if best > 0}Round over: <b>{score}</b> correct.{/if}
			Match as many meanings to Q-codes as you can in {ROUND_S} seconds.
		</p>
		<div class="center"><button class="btn primary" onclick={start}>{best ? 'Play again' : 'Start'}</button></div>
	{/if}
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
