<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { readNumber } from '#lib/quiz/format';
	import NumberNote from '#lib/components/NumberNote.svelte';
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
	/** what to do about an empty or wrong box */
	let notes = $state<Partial<Record<Key, string>>>({});

	const units = $derived({ period: scaled(s.period, 's'), f: scaled(s.f, 'Hz'), peak: { value: s.peak, unit: 'V', factor: 1 } });
	const done = (k: Key) => status[k] === 'ok' || status[k] === 'shown';
	// the guides label both the period and the peak, so they wait until neither is still a question
	const svg = $derived(scopeSvg(s, { guides: done('period') && done('peak') }));
	const allDone = $derived((['period', 'f', 'peak'] as Key[]).every(done));

	const FIELDS: { key: Key; label: string; hint: () => string }[] = [
		{ key: 'period', label: 'Period (one full cycle)', hint: () => `${s.periodDivs} divisions × ${scaledText(s.tDiv, 's')}` },
		{ key: 'f', label: 'Frequency', hint: () => `1 ÷ ${scaledText(s.period, 's')}` },
		{ key: 'peak', label: 'Peak voltage', hint: () => `${s.peakDivs} division${s.peakDivs === 1 ? '' : 's'} × ${scaledText(s.vDiv, 'V')}` }
	];

	/** `r` is typed ÷ correct: name the usual slips */
	function hint(key: Key, r: number) {
		const near = (x: number) => Math.abs(r - x) <= x * 0.02;
		const unit = units[key].unit;
		if (key === 'peak' && near(2)) return 'That is peak-to-peak. Peak runs from the centre line to the top only.';
		if (key === 'period' && near(0.5)) return 'That is only half a cycle. A full cycle ends where the wave is heading the same way again.';
		if ([1e-6, 1e-3, 1e3, 1e6].some(near))
			return key === 'f'
				? `Right digits, wrong size. Turn the period into seconds before you divide, then give the answer in ${unit}.`
				: `Right digits, wrong size: this box wants ${unit}.`;
		if (key === 'f') return 'Not quite. f = 1 ÷ period, with the period in seconds.';
		return 'Not quite. Count the divisions again.';
	}
	function check(e: Event) {
		e.preventDefault();
		if (allDone) return;
		for (const f of FIELDS) {
			if (done(f.key)) continue;
			const truth = units[f.key].value;
			const read = readNumber(inputs[f.key], units[f.key].unit);
			if (read.value === null) {
				delete status[f.key];
				// if there is text, NumberNote under the box already says why it can't be read
				notes[f.key] = read.problem ? '' : 'Type your answer in this box.';
				continue;
			}
			const ok = Math.abs(read.value - truth) <= truth * 0.02;
			status[f.key] = ok ? 'ok' : 'bad';
			notes[f.key] = ok ? '' : hint(f.key, read.value / truth);
		}
		if (allDone && !Object.values(status).includes('shown')) {
			solved++;
			if (solved >= GOAL) w.complete();
		}
	}
	/** an edited box is no longer the one that was marked */
	function edited(key: Key) {
		delete status[key];
		delete notes[key];
	}
	function show() {
		for (const f of FIELDS) if (!done(f.key)) status[f.key] = 'shown';
	}
	function next() {
		s = scopeSignal(random());
		inputs = { period: '', f: '', peak: '' };
		status = {};
		notes = {};
	}
	const summary = $derived(
		!allDone
			? ''
			: Object.values(status).includes('shown')
				? 'Only signals you measure without “Show me” count. Try a new one.'
				: solved >= GOAL
					? 'All three correct. Challenge complete!'
					: 'All three correct. Try the next signal.'
	);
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
							<input class="mono" bind:value={inputs[f.key]} oninput={() => edited(f.key)} inputmode="text" autocomplete="off" aria-label="{f.label} in {units[f.key].unit}" />
							<span class="mono">{units[f.key].unit}</span>
						</span>
						<NumberNote text={inputs[f.key]} unit={units[f.key].unit} />
						{#if notes[f.key]}<span class="tiny bad" aria-live="polite">{notes[f.key]}</span>{/if}
					{/if}
				</label>
			{/each}
			<p class="small summary" aria-live="polite">{summary}</p>
			<div class="row" style="--gap: 0.4rem">
				{#if !allDone}
					<button class="btn small primary">Check</button>
					<button type="button" class="btn small ghost" onclick={show}>Show me</button>
				{:else}
					<button type="button" class="btn small primary" onclick={next}>New signal →</button>
				{/if}
			</div>
			<p class="tiny muted">Measured on your own: {Math.min(solved, GOAL)}/{GOAL}</p>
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
	.summary {
		font-weight: 600;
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
