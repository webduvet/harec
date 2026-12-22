<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { drawNetwork } from '#lib/circuits/network';
	import { mixedCircuit, type MixedCircuit } from '#lib/circuits/generate';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { readNumber, sig } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';

	const w = useWidget();
	// The first circuit is fixed so the server-rendered page and the browser draw the same thing
	// (raw SVG is not patched during hydration); every "New circuit" after that is random.
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));

	type Field = { key: keyof MixedCircuit; label: string; unit: string };
	type Step = { title: string; how: (c: MixedCircuit) => string; fields: Field[] };

	const n = (v: number) => String(sig(v, 4));
	const STEPS: Step[] = [
		{
			title: 'Combine the parallel pair',
			how: (c) => `R2 ∥ R3 = (R2 × R3) ÷ (R2 + R3) = (${c.R2} × ${c.R3}) ÷ (${c.R2} + ${c.R3})`,
			fields: [{ key: 'Rp', label: 'R2 ∥ R3', unit: 'Ω' }]
		},
		{
			title: 'Add the series resistor',
			how: (c) => `R total = R1 + (R2 ∥ R3) = ${c.R1} + ${n(c.Rp)}`,
			fields: [{ key: 'Rt', label: 'R total', unit: 'Ω' }]
		},
		{
			title: 'Total current from the battery (Ohm’s law)',
			how: (c) => `I = V ÷ R total = ${n(c.V)} ÷ ${n(c.Rt)}`,
			fields: [{ key: 'I', label: 'I', unit: 'A' }]
		},
		{
			title: 'Voltage across each part',
			how: (c) => `V1 = I × R1 = ${n(c.I)} × ${c.R1}. The pair gets the rest: V − V1, or I × (R2 ∥ R3)`,
			fields: [
				{ key: 'V1', label: 'V1 (across R1)', unit: 'V' },
				{ key: 'Vp', label: 'V across R2 and R3', unit: 'V' }
			]
		},
		{
			title: 'Current in each branch',
			how: (c) => `I2 = V(pair) ÷ R2 = ${n(c.Vp)} ÷ ${c.R2}, and I3 = V(pair) ÷ R3 = ${n(c.Vp)} ÷ ${c.R3}`,
			fields: [
				{ key: 'I2', label: 'I2 (through R2)', unit: 'A' },
				{ key: 'I3', label: 'I3 (through R3)', unit: 'A' }
			]
		},
		{
			title: 'Heat in each resistor',
			how: () => `P = V × I for each one (or I² × R)`,
			fields: [
				{ key: 'P1', label: 'P1', unit: 'W' },
				{ key: 'P2', label: 'P2', unit: 'W' },
				{ key: 'P3', label: 'P3', unit: 'W' }
			]
		}
	];

	let c = $state(mixedCircuit(makeRng(31)));
	let inputs = $state<Record<string, string>>({});
	let status = $state<Record<string, 'ok' | 'bad' | 'shown'>>({});
	let hints = $state<Record<string, string>>({});
	let ownSolved = $state(0);

	const svg = $derived(drawNetwork(c.net, { battery: c.V, label: `R1 in series with R2 and R3 in parallel, ${c.V} volt battery` }));
	const fieldDone = (k: string) => status[k] === 'ok' || status[k] === 'shown';
	const stepDone = (s: Step) => s.fields.every((f) => fieldDone(f.key));
	const current = $derived(STEPS.findIndex((s) => !stepDone(s)));
	const finished = $derived(current === -1);
	const usedShow = $derived(Object.values(status).includes('shown'));

	function check(s: Step) {
		for (const f of s.fields) {
			if (fieldDone(f.key)) continue;
			const typed = inputs[f.key] ?? '';
			const read = readNumber(typed, f.unit);
			const v = read.value;
			const truth = c[f.key] as number;
			if (v === null) {
				status[f.key] = 'bad';
				// an unreadable entry is already explained by the note under the box
				hints[f.key] = !typed.trim() ? 'Type a number.' : read.problem && !/^\s*[+\-−]\s*$/.test(typed) ? '' : 'Type a number.';
			} else if (Math.abs(v - truth) <= Math.abs(truth) * 0.01 + 1e-9) {
				status[f.key] = 'ok';
			} else {
				status[f.key] = 'bad';
				hints[f.key] =
					f.unit === 'A' && Math.abs(v / 1000 - truth) <= truth * 0.01
						? 'Looks like milliamps: give the answer in amps.'
						: f.key === 'Rp' && v > Math.min(c.R2, c.R3)
							? 'In parallel, the total must be smaller than the smaller resistor.'
							: Math.abs(v - truth) <= Math.abs(truth) * 0.05
								? 'Very close, but not close enough: keep at least three digits (0.167, not 0.17) and check your arithmetic.'
								: 'Not quite: check the working shown for this step.';
			}
		}
		if (STEPS.every(stepDone) && !usedShow) {
			ownSolved++;
			w.complete();
		}
	}
	function show(s: Step) {
		for (const f of s.fields) if (!fieldDone(f.key)) status[f.key] = 'shown';
	}
	function fresh() {
		c = mixedCircuit(random());
		inputs = {};
		status = {};
		hints = {};
	}
</script>

<div class="cs">
	<div class="top">
		<div class="drawing">{@html svg}</div>
		<div class="given small">
			<p class="eyebrow">Given</p>
			<p class="mono">V = {n(c.V)} V<br />R1 = {c.R1} Ω<br />R2 = {c.R2} Ω<br />R3 = {c.R3} Ω</p>
			<button class="btn small" onclick={fresh}>New circuit</button>
		</div>
	</div>

	<ol class="steps">
		{#each STEPS as s, i (s.title)}
			<li class={[i === current && 'now', stepDone(s) && 'done', current !== -1 && i > current && 'later']}>
				<div class="st"><b>{s.title}</b></div>
				{#if current === -1 || i <= current}
					<div class="how small muted mono">{s.how(c)}</div>
					<form
						class="fields"
						onsubmit={(e) => {
							e.preventDefault();
							check(s);
						}}
					>
						{#each s.fields as f (f.key)}
							<label class={['field', status[f.key]]}>
								<span class="small">{f.label}</span>
								{#if fieldDone(f.key)}
									<span class="mono val">{n(c[f.key] as number)} {f.unit} {status[f.key] === 'ok' ? '✓' : '(shown)'}</span>
								{:else}
									<span class="row" style="--gap: 0.3rem">
										<input
											class="mono"
											bind:value={inputs[f.key]}
											oninput={() => status[f.key] === 'bad' && delete status[f.key]}
											autocomplete="off"
											aria-label="{f.label}, in {f.unit}"
										/>
										<span class="mono">{f.unit}</span>
									</span>
									<span class="note"><NumberNote text={inputs[f.key] ?? ''} unit={f.unit} /></span>
									<span class="tiny hint" aria-live="polite">{status[f.key] === 'bad' ? hints[f.key] : ''}</span>
								{/if}
							</label>
						{/each}
						{#if !stepDone(s)}
							<span class="row" style="--gap: 0.4rem">
								<button class="btn small primary">Check</button>
								<button type="button" class="btn small ghost" onclick={() => show(s)}>Show me</button>
							</span>
						{/if}
					</form>
				{/if}
			</li>
		{/each}
	</ol>

	{#if finished}
		<div class="checks">
			<p><b>Sanity checks:</b> a fully solved circuit always balances.</p>
			<ul class="small mono">
				<li>Currents: I2 + I3 = {n(c.I2)} + {n(c.I3)} = {n(c.I2 + c.I3)} A = I ✓ (what flows into a junction flows out)</li>
				<li>Voltages: V1 + V(pair) = {n(c.V1)} + {n(c.Vp)} = {n(c.V1 + c.Vp)} V = battery ✓</li>
				<li>Power: P1 + P2 + P3 = {n(c.P1 + c.P2 + c.P3)} W = V × I = {n(c.V * c.I)} W ✓</li>
			</ul>
			<p class="small">
				{usedShow ? 'You used “Show me” this time. Try a new circuit on your own!' : 'Solved completely on your own. Excellent!'}
				<button class="btn small primary" onclick={fresh}>New circuit</button>
			</p>
		</div>
	{/if}
	{#if ownSolved > 0}<p class="tiny muted">Circuits solved on your own: {ownSolved}</p>{/if}
</div>

<style>
	.top {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 1rem;
		align-items: center;
	}
	.drawing {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
		display: flex;
		justify-content: center;
	}
	.given p {
		margin: 0 0 0.5rem;
	}
	.steps {
		list-style: none;
		padding: 0;
		margin: 1rem 0 0;
		counter-reset: step;
		display: grid;
		gap: 0.5rem;
	}
	.steps li {
		counter-increment: step;
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.8rem;
	}
	.steps li.now {
		border-color: var(--accent);
		background: var(--accent-soft);
	}
	.steps li.done {
		background: var(--ok-soft);
		border-color: transparent;
	}
	.steps li.later {
		opacity: 0.5;
	}
	.st::before {
		content: counter(step) '. ';
		font-weight: 800;
		color: var(--accent-ink);
	}
	.how {
		margin: 0.2rem 0 0.4rem;
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1.2rem;
		align-items: flex-end;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.field input {
		width: 7rem;
	}
	.field.bad input {
		border-color: var(--bad);
	}
	.val {
		font-weight: 700;
	}
	.field.ok .val {
		color: var(--ok);
	}
	.hint,
	.note {
		max-width: 14rem;
	}
	.hint {
		color: var(--bad);
	}
	.checks {
		margin-top: 0.9rem;
		padding: 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}
	.checks p {
		margin: 0 0 0.4rem;
	}
	@media (max-width: 640px) {
		.top {
			grid-template-columns: 1fr;
		}
	}
</style>
