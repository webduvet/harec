<script lang="ts">
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { quantise } from '#lib/waves/dsp';
	import { plotPath } from '#lib/waves/wave';

	const w = useWidget();
	const FS = 40; // samples per (pretend) second; anything above 20 Hz cannot be captured
	type Id = 'in' | 'aaf' | 'adc' | 'dsp' | 'dac' | 'rcf' | 'out';
	const STAGES: { id: Id; name: string; sub: string }[] = [
		{ id: 'in', name: 'Microphone', sub: 'analogue in' },
		{ id: 'aaf', name: 'Anti-alias', sub: 'low-pass filter' },
		{ id: 'adc', name: 'ADC', sub: 'sample + round' },
		{ id: 'dsp', name: 'DSP', sub: 'software' },
		{ id: 'dac', name: 'DAC', sub: 'numbers → volts' },
		{ id: 'rcf', name: 'Reconstruct', sub: 'low-pass filter' },
		{ id: 'out', name: 'Speaker', sub: 'analogue out' }
	];

	let sel = $state<Id>('in');
	let nr = $state(false);
	let skipAaf = $state(false);
	let skipRcf = $state(false);
	let visited = $state<Id[]>(['in']);

	const voice = (t: number) => 0.62 * Math.sin(2 * Math.PI * 3 * t) + 0.28 * Math.sin(2 * Math.PI * 7 * t + 1);
	const HISS = [11, 13, 15, 17, 19].map((k, i) => ({ k, p: i * 1.7 }));
	const hiss = (t: number) => HISS.reduce((s, h) => s + 0.06 * Math.sin(2 * Math.PI * h.k * t + h.p), 0);
	const whine = (t: number) => 0.3 * Math.sin(2 * Math.PI * 46 * t);
	const alias = (t: number) => 0.3 * Math.sin(2 * Math.PI * 6 * t); // what 46 Hz turns into at 40 samples/s

	const afterAaf = $derived((t: number) => voice(t) + hiss(t) + (skipAaf ? whine(t) : 0));
	const samples = $derived(Array.from({ length: FS }, (_, n) => ({ t: n / FS, v: quantise(afterAaf(n / FS), 6) })));
	const processed = $derived(samples.map((s) => ({ t: s.t, v: nr ? quantise(voice(s.t) + (skipAaf ? alias(s.t) : 0), 6) : s.v })));
	const smooth = $derived((t: number) => voice(t) + (nr ? 0 : hiss(t)) + (skipAaf ? alias(t) : 0));

	const X0 = 20;
	const X1 = 580;
	const X = (t: number) => X0 + (X1 - X0) * t;
	const Y = (v: number) => 80 - v * 58;
	const stairs = (pts: { t: number; v: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)} ${Y(p.v).toFixed(1)} H${X(p.t + 1 / FS).toFixed(1)}`).join('');

	type View = { kind: 'line'; d: string } | { kind: 'dots'; pts: { t: number; v: number }[] } | { kind: 'stairs'; d: string };
	const view = $derived.by((): View => {
		switch (sel) {
			case 'in':
				return { kind: 'line', d: plotPath((t) => voice(t) + hiss(t) + whine(t), 0, 1, X, Y, 900) };
			case 'aaf':
				return { kind: 'line', d: plotPath(afterAaf, 0, 1, X, Y, 900) };
			case 'adc':
				return { kind: 'dots', pts: samples };
			case 'dsp':
				return { kind: 'dots', pts: processed };
			case 'dac':
				return { kind: 'stairs', d: stairs(processed) };
			default:
				return skipRcf ? { kind: 'stairs', d: stairs(processed) } : { kind: 'line', d: plotPath(smooth, 0, 1, X, Y, 600) };
		}
	});

	const sound = $derived.by(() => {
		const bits: string[] = [nr ? 'clean voice' : 'voice with a background hiss'];
		if (skipAaf) bits.push('plus a false low growl: the whine came back as an alias, and nothing can remove it now');
		const heard = bits.join(', ');
		return skipRcf ? `${heard}. It all sounds harsh and buzzy, because the staircase steps are themselves high-pitched noise` : heard;
	});

	const TEXT: Record<Id, () => string> = {
		in: () => 'The microphone’s voltage: the voice (slow wiggles), a little hiss, and a fast whine from a nearby gadget. That whine is faster than this system can sample.',
		aaf: () =>
			skipAaf
				? 'Bypassed! The fast whine goes straight on to the ADC, which is sampling too slowly for it.'
				: 'A low-pass filter removes everything above half the sample rate, so the fast whine is gone before sampling. The hiss is slower, so it stays.',
		adc: () => `The ADC measures the voltage ${FS} times a second (sampling) and rounds each measurement to a 6-bit number (quantisation). From here on, the signal is just a list of numbers.`,
		dsp: () =>
			nr
				? 'Noise reduction is on: the software spots the steady hiss and subtracts it.' + (skipAaf ? ' But the alias looks exactly like a real low tone, so DSP cannot remove it.' : '')
				: 'Software can do anything to these numbers: filter them, demodulate a radio signal, remove noise. Try switching on noise reduction.',
		dac: () => 'The DAC turns each number back into a voltage and holds it until the next one: a staircase.',
		rcf: () =>
			skipRcf
				? 'Bypassed! The sharp steps of the staircase go straight to the speaker.'
				: 'Another low-pass filter smooths the staircase into a continuous wave.',
		out: () => `What you hear: ${sound}.`
	};

	function pick(id: Id) {
		sel = id;
		if (!visited.includes(id)) visited = [...visited, id];
	}

	const MISSIONS = [
		{ id: 'tour', text: 'Follow the signal: click every stage from the microphone to the speaker.', test: () => visited.length === STAGES.length },
		{ id: 'nr', text: 'Switch on noise reduction, then listen at the speaker.', test: () => nr && sel === 'out' },
		{ id: 'skip', text: 'Bypass one of the filters and find out what reaches the speaker.', test: () => (skipAaf || skipRcf) && sel === 'out' }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
</script>

<div class="dc">
	<div class="chain" role="tablist" aria-label="Stages of a digital audio chain">
		{#each STAGES as s, i (s.id)}
			{#if i}<span class="arrow" aria-hidden="true">→</span>{/if}
			<button
				role="tab"
				aria-selected={sel === s.id}
				class={['stage', sel === s.id && 'on', ((s.id === 'aaf' && skipAaf) || (s.id === 'rcf' && skipRcf)) && 'skipped', (s.id === 'adc' || s.id === 'dsp' || s.id === 'dac') && 'digital']}
				onclick={() => pick(s.id)}
			>
				<b><AbbrText text={s.name} interactive={false} /></b><span>{(s.id === 'aaf' && skipAaf) || (s.id === 'rcf' && skipRcf) ? 'bypassed' : s.sub}</span>
			</button>
		{/each}
	</div>
	<p class="tiny muted zones"><span class="z a">analogue</span><span class="z d">digital: just numbers</span><span class="z a">analogue</span></p>
	<p class="tiny muted zones-narrow">Blue boxes are digital (just numbers). The others are analogue.</p>

	<svg viewBox="0 0 600 160" role="img" aria-label="Signal at the {STAGES.find((s) => s.id === sel)?.name} stage">
		<line x1={X0} y1="80" x2={X1} y2="80" class="zero" />
		{#if view.kind === 'dots'}
			{#each view.pts as p, i (i)}
				<line x1={X(p.t)} y1="80" x2={X(p.t)} y2={Y(p.v)} class="stem" />
				<circle cx={X(p.t)} cy={Y(p.v)} r="3.5" class="dot" />
			{/each}
		{:else}
			<path d={view.d} class={['sig', view.kind === 'stairs' && 'steps']} />
		{/if}
	</svg>
	<p class="small explain" aria-live="polite"><AbbrText text={TEXT[sel]()} /></p>

	<div class="row toggles" style="--gap: 1.25rem">
		<label class="row" style="--gap: 0.4rem"><input type="checkbox" bind:checked={nr} /> <span class="small"><AbbrText text="Noise reduction (DSP)" interactive={false} /></span></label>
		<label class="row" style="--gap: 0.4rem"><input type="checkbox" bind:checked={skipAaf} /> <span class="small">Bypass the anti-aliasing filter</span></label>
		<label class="row" style="--gap: 0.4rem"><input type="checkbox" bind:checked={skipRcf} /> <span class="small">Bypass the reconstruction filter</span></label>
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
</div>

<style>
	.chain {
		display: flex;
		align-items: stretch;
		gap: 0.25rem;
		overflow-x: auto;
		padding-bottom: 0.25rem;
	}
	.arrow {
		align-self: center;
		color: var(--muted);
		font-weight: 700;
	}
	.stage {
		flex: 1;
		min-width: 74px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.1rem;
		padding: 0.45rem 0.3rem;
		border: 1.5px solid var(--line-strong);
		border-radius: 8px;
		background: var(--surface);
		cursor: pointer;
		font: inherit;
		color: var(--ink);
		text-align: center;
	}
	.stage b {
		font-size: 0.82rem;
	}
	.stage span {
		font-size: 0.68rem;
		color: var(--muted);
	}
	.stage.digital {
		background: var(--info-soft);
	}
	.stage.on {
		border-color: var(--accent);
		box-shadow: 0 0 0 2px var(--accent-soft);
	}
	.stage.skipped {
		border-style: dashed;
		opacity: 0.6;
	}
	.zones {
		display: grid;
		grid-template-columns: 2fr 3fr 2fr;
		text-align: center;
		margin: 0.2rem 0 0;
	}
	.z.d {
		color: var(--info);
		font-weight: 600;
	}
	.zones-narrow {
		display: none;
		margin: 0.2rem 0 0;
	}
	/* on a phone the stages wrap onto several rows, where a label row underneath would point at the wrong boxes */
	@media (max-width: 640px) {
		.chain {
			flex-wrap: wrap;
		}
		.stage {
			min-width: 92px;
		}
		.zones {
			display: none;
		}
		.zones-narrow {
			display: block;
		}
	}
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0.6rem auto 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.zero {
		stroke: var(--line-strong);
	}
	.sig {
		fill: none;
		stroke: var(--series);
		stroke-width: 2;
	}
	.sig.steps {
		stroke-width: 2.5;
	}
	.stem {
		stroke: var(--ink-2);
	}
	.dot {
		fill: var(--series);
	}
	.explain {
		background: var(--surface-2);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0;
	}
	.toggles {
		flex-wrap: wrap;
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.75rem 0 0.25rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
</style>
