<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { plain, readNumber, sci, sig } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const LADDER = [
		{ p: 'G', name: 'giga', exp: 9 },
		{ p: 'M', name: 'mega', exp: 6 },
		{ p: 'k', name: 'kilo', exp: 3 },
		{ p: '', name: 'no prefix', exp: 0 },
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
	/** plain digits while they stay readable, otherwise scientific notation (1.42 × 10⁻²) */
	const tidy = (x: number) => (Math.abs(x) >= 1e7 || (Math.abs(x) < 1e-4 && x !== 0) ? sci(x, 6) : plain(x));
	const expressed = (v: number, exp: number) => tidy(sig(v / Math.pow(10, exp), 6));
	const nice = (v: number, exp: number) => {
		const x = Math.abs(v / Math.pow(10, exp));
		return x >= 1 && x < 1000;
	};

	// ── drill ────────────────────────────────────────────────
	// the first task is fixed so the server-rendered page and the browser agree; later tasks are random
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));
	/** the prefixes (indices into LADDER) that people really use with each unit: nobody says "nanohertz" here */
	const RANGES: Record<string, [number, number]> = {
		'Ω': [1, 4],
		A: [3, 6],
		V: [2, 5],
		Hz: [0, 3],
		F: [4, 7],
		W: [1, 5]
	};
	const UNITS = Object.keys(RANGES);
	const MANT = [1, 1.5, 2.2, 3.3, 4.7, 6.8, 10, 15, 22, 33, 47, 68, 100, 150, 220, 330, 470, 680];
	function newTask(r: Rng = random()) {
		const u = r.pick(UNITS);
		const [lo, hi] = RANGES[u];
		const from = r.int(lo, hi);
		const to = r.pick([from - 2, from - 1, from + 1, from + 2].filter((i) => i >= lo && i <= hi));
		const v = r.pick(MANT);
		const answer = sig(v * Math.pow(10, LADDER[from].exp - LADDER[to].exp), 6);
		return { v, from: LADDER[from], to: LADDER[to], u, answer };
	}
	type Task = ReturnType<typeof newTask>;
	let task = $state(newTask(makeRng(11)));
	let input = $state('');
	let streak = $state(0);
	let best = $state(0);
	let verdict = $state<null | { ok: boolean; text: string }>(null);
	/** the current task was answered wrongly once (or revealed), so it no longer counts for the streak */
	let missed = $state(false);
	let shown = $state(false);
	/** the last Check could not read the box: that notice goes away as soon as the answer is edited */
	let unread = $state(false);

	const power = (exp: number) => `10${String(exp).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}`;
	/** "4.7 mA = 4.7 × 10³ µA = 4700 µA" */
	const worked = (t: Task) => {
		const shift = t.from.exp - t.to.exp;
		const step = `${t.v} × ${power(shift)} ${t.to.p}${t.u}`;
		const result = `${tidy(t.answer)} ${t.to.p}${t.u}`;
		// a very small result is itself written as a power of ten: do not print the same thing twice
		return [`${t.v} ${t.from.p}${t.u}`, step, ...(result === step ? [] : [result])].join(' = ');
	};

	function nextTask() {
		task = newTask();
		input = '';
		missed = false;
		shown = false;
	}

	function check(e: Event) {
		e.preventDefault();
		if (shown) {
			verdict = null;
			return nextTask();
		}
		const read = readNumber(input, task.to.p + task.u);
		if (read.value === null) {
			// the note under the box already says why something typed cannot be read
			const noted = input.trim() !== '' && !/^\s*[+\-−]\s*$/.test(input);
			unread = true;
			verdict = { ok: false, text: noted ? 'Not checked yet: put the number right, then press Check.' : 'Type your answer in the box first.' };
			return;
		}
		unread = false;
		if (Math.abs(read.value - task.answer) <= Math.abs(task.answer) * 1e-6) {
			if (!missed) streak++;
			best = Math.max(best, streak);
			verdict = { ok: true, text: `Correct: ${worked(task)}${missed ? ' (Not your first try, so it does not count towards the streak.)' : ''}` };
			if (streak >= 5) w.complete();
			return nextTask();
		}
		streak = 0;
		missed = true;
		const off = Math.log10(Math.abs(read.value / task.answer));
		const steps = Math.round(off / 3);
		const slipped = read.value !== 0 && steps !== 0 && Math.abs(off - steps * 3) < 1e-6;
		verdict = {
			ok: false,
			text: slipped
				? `Right digits, wrong size: your number is ${Math.abs(off) > 3.5 ? `${power(Math.abs(steps) * 3)} times` : '1000 times'} too ${steps > 0 ? 'big' : 'small'}. A smaller prefix needs a bigger number. Try again.`
				: `Not quite. Count the steps from ${task.from.name} to ${task.to.name} on the ladder: each one is a factor of 1000. Try again.`
		};
	}

	function reveal() {
		streak = 0;
		missed = true;
		shown = true;
		verdict = { ok: false, text: worked(task) };
	}
</script>

<div class="wrap">
	<div class="explorer">
		<div class="row" style="--gap: 0.4rem">
			{#each SAMPLES as x, i (i)}
				<button class={['btn small', { primary: i === sample }]} onclick={() => (sample = i)}><span><AbbrText text={x.what} interactive={false} /></span></button>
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
			<input
				type="text"
				bind:value={input}
				oninput={() => {
					if (unread) verdict = null;
					unread = false;
				}}
				aria-label="Answer in {task.to.p}{task.u}"
				autocomplete="off"
				readonly={shown}
			/>
			<span class="mono big">{task.to.p}{task.u}</span>
			<NumberNote text={input} unit={task.to.p + task.u} />
		</div>
		<p class="tiny muted">Scientific notation is fine: 4.7e-3 or 4.7×10^-3.</p>
		<div class="row" style="--gap: 0.4rem">
			<button class="btn small primary">{shown ? 'Next' : 'Check'}</button>
			{#if !shown}<button type="button" class="btn small ghost" onclick={reveal}>Show me</button>{/if}
		</div>
		<p class={['small', { ok: verdict?.ok, bad: verdict && !verdict.ok }]} aria-live="polite">{verdict?.text ?? ''}</p>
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
		white-space: nowrap;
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
	@media (max-width: 480px) {
		/* keep "47 kHz = [ ] MHz" on one line, and the table inside the screen */
		.task input {
			width: 5.5rem;
		}
		.ladder td {
			padding: 0.2rem 0.25rem;
		}
		.num {
			font-size: 0.85rem;
		}
	}
</style>
