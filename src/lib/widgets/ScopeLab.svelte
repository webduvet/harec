<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { parseNumber } from '#lib/quiz/format';
	import { makeSignal, scaled, scaledText, scopeSignal, scopeSvg, type ScopeSignal } from '#lib/waves/scope';

	const w = useWidget();
	const GOAL = 3;

	// first signal fixed so the server-rendered page matches the browser; random afterwards
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));

	// an easy first one: 4 divisions of 0.5 ms (2 ms → 500 Hz), 3 divisions of 2 V (6 V peak)
	let s = $state<ScopeSignal>(makeSignal(0.5e-3, 2, 4, 3));
	type Key = 'period' | 'f' | 'peak';
	let inputs = $state<Record<Key, string>>({ period: '', f: '', peak: '' });
	let status = $state<Partial<Record<Key, 'ok' | 'bad' | 'shown'>>>({});
	let solved = $state(0);

	const units = $derived({ period: scaled(s.period, 's'), f: scaled(s.f, 'Hz'), peak: { value: s.peak, unit: 'V', factor: 1 } });
	const guides = $derived(Object.values(status).some((x) => x === 'shown' || x === 'ok'));
	const svg = $derived(scopeSvg(s, { guides: guides && (status.period === 'ok' || status.period === 'shown') }));
	const done = (k: Key) => status[k] === 'ok' || status[k] === 'shown';
	const allDone = $derived((['period', 'f', 'peak'] as Key[]).every(done));

	const FIELDS: { key: Key; label: string; hint: () => string }[] = [
		{ key: 'period', label: 'Period (one full cycle)', hint: () => `${s.periodDivs} divisions × ${scaledText(s.tDiv, 's')}` },
		{ key: 'f', label: 'Frequency', hint: () => `1 ÷ ${scaledText(s.period, 's')}` },
		{ key: 'peak', label: 'Peak voltage', hint: () => `${s.peakDivs} division${s.peakDivs === 1 ? '' : 's'} × ${scaledText(s.vDiv, 'V')}` }
	];

	function check(e: Event) {
		e.preventDefault();
		for (const f of FIELDS) {
			if (done(f.key)) continue;
			const v = parseNumber(inputs[f.key]);
			if (v === null) continue;
			const truth = units[f.key].value;
			status[f.key] = Math.abs(v - truth) <= truth * 0.02 ? 'ok' : 'bad';
		}
		if (allDone && !Object.values(status).includes('shown')) {
			solved++;
			if (solved >= GOAL) w.complete();
		}
	}
	function show() {
		for (const f of FIELDS) if (!done(f.key)) status[f.key] = 'shown';
	}
	function next() {
		s = scopeSignal(random());
		inputs = { period: '', f: '', peak: '' };
		status = {};
	}
</script>

<div class="scope">
	<div class="layout">
		<div class="screen">{@html svg}</div>
		<form class="fields" onsubmit={check}>
			<p class="small muted">Read the screen. One cycle runs from where the trace starts on the left until it is back at the same point, heading the same way.</p>
			{#each FIELDS as f (f.key)}
				<label class={['field', status[f.key]]}>
					<span class="small"><b>{f.label}</b></span>
					{#if done(f.key)}
						<span class="mono val">{units[f.key].value} {units[f.key].unit} {status[f.key] === 'ok' ? '✓' : ''}</span>
						<span class="tiny muted mono">{f.hint()}</span>
					{:else}
						<span class="row" style="--gap: 0.35rem">
							<input class="mono" bind:value={inputs[f.key]} inputmode="decimal" autocomplete="off" aria-label="{f.label} in {units[f.key].unit}" />
							<span class="mono">{units[f.key].unit}</span>
						</span>
						{#if status[f.key] === 'bad'}<span class="tiny bad">Not quite. Count the divisions again.</span>{/if}
					{/if}
				</label>
			{/each}
			<div class="row" style="--gap: 0.4rem">
				{#if !allDone}
					<button class="btn small primary">Check</button>
					<button type="button" class="btn small ghost" onclick={show}>Show me</button>
				{:else}
					<button type="button" class="btn small primary" onclick={next}>New signal →</button>
				{/if}
			</div>
			<p class="tiny muted">Measured on your own: {solved}/{GOAL}</p>
		</form>
	</div>
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1.25fr) minmax(220px, 1fr);
		gap: 1.25rem;
		align-items: start;
	}
	.screen :global(svg) {
		margin: 0 auto;
	}
	.fields {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
	}
	.fields p {
		margin: 0;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.field input {
		width: 7.5rem;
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
	.bad {
		color: var(--bad);
	}
	@media (max-width: 680px) {
		.layout {
			grid-template-columns: 1fr;
		}
	}
</style>
