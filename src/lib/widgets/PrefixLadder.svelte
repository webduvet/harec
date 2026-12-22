<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { parseNumber, sig } from '#lib/quiz/format';

	const w = useWidget();
	const LADDER = [
		{ p: 'G', name: 'giga', exp: 9 },
		{ p: 'M', name: 'mega', exp: 6 },
		{ p: 'k', name: 'kilo', exp: 3 },
		{ p: '', name: '(none)', exp: 0 },
		{ p: 'm', name: 'milli', exp: -3 },
		{ p: 'µ', name: 'micro', exp: -6 },
		{ p: 'n', name: 'nano', exp: -9 },
		{ p: 'p', name: 'pico', exp: -12 }
	];

	// ── explorer ─────────────────────────────────────────────
	const SAMPLES = [
		{ v: 14.2e6, u: 'Hz', what: 'a 20 m band frequency' },
		{ v: 0.0047, u: 'A', what: 'an LED current' },
		{ v: 4700, u: 'Ω', what: 'a resistor' },
		{ v: 100e-12, u: 'F', what: 'a small capacitor' },
		{ v: 400, u: 'W', what: 'a typical licence power limit' }
	];
	let sample = $state(0);
	const s = $derived(SAMPLES[sample]);
	const expressed = (v: number, exp: number) => {
		const x = v / Math.pow(10, exp);
		const r = sig(x, 6);
		return Math.abs(r) >= 1e7 || (Math.abs(r) < 1e-4 && r !== 0) ? r.toExponential(2) : String(r);
	};
	const nice = (v: number, exp: number) => {
		const x = Math.abs(v / Math.pow(10, exp));
		return x >= 1 && x < 1000;
	};

	// ── drill ────────────────────────────────────────────────
	// the first task is fixed so the server-rendered page and the browser agree; later tasks are random
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));
	const UNITS = ['Ω', 'A', 'V', 'Hz', 'F', 'W'];
	const MANT = [1, 1.5, 2.2, 3.3, 4.7, 6.8, 10, 15, 22, 33, 47, 68, 100, 150, 220, 330, 470, 680];
	function newTask(r: Rng = random()) {
		const from = r.int(1, 6); // index in LADDER, avoiding extremes
		let to = from + r.pick([-2, -1, 1, 2]);
		to = Math.max(0, Math.min(LADDER.length - 1, to));
		if (to === from) to = from === 0 ? 1 : from - 1;
		const v = r.pick(MANT);
		const u = r.pick(UNITS);
		const answer = sig(v * Math.pow(10, LADDER[from].exp - LADDER[to].exp), 6);
		return { v, from: LADDER[from], to: LADDER[to], u, answer };
	}
	let task = $state(newTask(makeRng(11)));
	let input = $state('');
	let streak = $state(0);
	let best = $state(0);
	let verdict = $state<null | { ok: boolean; text: string }>(null);

	function check(e: Event) {
		e.preventDefault();
		const val = parseNumber(input);
		if (val === null) return;
		const ok = Math.abs(val - task.answer) <= Math.abs(task.answer) * 1e-6;
		streak = ok ? streak + 1 : 0;
		best = Math.max(best, streak);
		verdict = ok
			? { ok, text: 'Correct!' }
			: { ok, text: `Not quite: ${task.v} ${task.from.p}${task.u} = ${task.answer} ${task.to.p}${task.u}` };
		if (streak >= 5) w.complete();
		task = newTask();
		input = '';
	}
</script>

<div class="wrap">
	<div class="explorer">
		<div class="row" style="--gap: 0.4rem">
			{#each SAMPLES as x, i (i)}
				<button class={['btn small', { primary: i === sample }]} onclick={() => (sample = i)}>{x.what}</button>
			{/each}
		</div>
		<p class="small muted">The same quantity written with every prefix. The highlighted row gives a number between 1 and 999: the “natural” prefix.</p>
		<table class="ladder">
			<tbody>
				{#each LADDER as step (step.p)}
					<tr class={{ nice: nice(s.v, step.exp) }}>
						<td class="mono pfx">{step.p || '–'}</td>
						<td class="small muted">{step.name} · 10<sup>{step.exp}</sup></td>
						<td class="mono num">{expressed(s.v, step.exp)} {step.p}{s.u}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="small">Each step on the ladder is a factor of <b>1000</b>. Going <b>down</b> to a smaller prefix makes the number <b>bigger</b>.</p>
	</div>

	<form class="drill" onsubmit={check}>
		<div class="eyebrow">Conversion drill · streak {streak} · best {best}</div>
		<div class="task">
			<span class="mono big">{task.v} {task.from.p}{task.u}</span>
			<span>=</span>
			<input type="text" inputmode="decimal" bind:value={input} aria-label="Answer" autocomplete="off" />
			<span class="mono big">{task.to.p}{task.u}</span>
		</div>
		<button class="btn small primary">Check</button>
		{#if verdict}<p class={['small', { ok: verdict.ok, bad: !verdict.ok }]}>{verdict.text}</p>{/if}
	</form>
</div>

<style>
	.wrap {
		display: grid;
		grid-template-columns: 1.3fr 1fr;
		gap: 1.25rem;
	}
	.ladder td {
		padding: 0.2rem 0.5rem;
	}
	.ladder tr.nice {
		background: var(--accent-soft);
		font-weight: 700;
	}
	.pfx {
		font-weight: 800;
		width: 2rem;
		text-align: center;
	}
	.num {
		text-align: right;
	}
	.drill {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 1rem;
		align-self: start;
	}
	.task {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0.75rem 0;
		flex-wrap: wrap;
	}
	.task input {
		width: 8rem;
		font-family: var(--font-mono);
	}
	.big {
		font-size: 1.15rem;
		font-weight: 700;
	}
	.ok {
		color: var(--ok);
		font-weight: 700;
	}
	.bad {
		color: var(--bad);
	}
	@media (max-width: 720px) {
		.wrap {
			grid-template-columns: 1fr;
		}
	}
</style>
