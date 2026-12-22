<script lang="ts">
	import { plotPath } from '#lib/waves/wave';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	type Mode = 'carrier' | 'cw' | 'am' | 'fm';
	const MODES: { id: Mode; name: string; msg: string; text: string }[] = [
		{
			id: 'carrier',
			name: 'Plain carrier',
			msg: 'nothing',
			text: 'A pure sine wave, the same forever. A receiver can tell that someone is transmitting, but that is all: no words, no call sign, no data.'
		},
		{
			id: 'cw',
			name: 'On / off (Morse)',
			msg: 'a key: on, off, on',
			text: 'Switch the carrier on and off in a pattern. The simplest way to send information, and the oldest: Morse code is sent like this, as CW.'
		},
		{
			id: 'am',
			name: 'Change its strength (AM)',
			msg: 'a sound wave',
			text: 'Make the carrier bigger and smaller in step with the sound. The outline of the signal traces out the sound itself. This is amplitude modulation.'
		},
		{
			id: 'fm',
			name: 'Change its frequency (FM)',
			msg: 'a sound wave',
			text: 'Keep the strength the same but squeeze the cycles closer together and further apart in step with the sound. This is frequency modulation.'
		}
	];
	let mode = $state<Mode>('carrier');
	const current = $derived(MODES.find((m) => m.id === mode)!);

	const X0 = 20;
	const X1 = 580;
	const X = (u: number) => X0 + (X1 - X0) * u; // u: 0..1 across the plot
	const CYC = 24; // carrier cycles across the plot
	const tone = (u: number) => Math.sin(2 * Math.PI * 2 * u);
	const key = (u: number) => {
		const on = (a: number, b: number) => Math.min(1, Math.max(0, Math.min((u - a) * 60, (b - u) * 60)));
		return Math.max(on(0.05, 0.4), on(0.55, 0.7));
	};
	const msg = $derived.by(() => {
		if (mode === 'carrier') return (_u: number) => 0;
		if (mode === 'cw') return (u: number) => key(u) * 2 - 1;
		return tone;
	});
	const rf = $derived.by(() => {
		const c = (u: number) => Math.sin(2 * Math.PI * CYC * u);
		if (mode === 'carrier') return c;
		if (mode === 'cw') return (u: number) => key(u) * c(u);
		if (mode === 'am') return (u: number) => (1 + 0.7 * tone(u)) * 0.58 * c(u);
		// frequency swings ±40 % so the squeezing is easy to see (real FM is far subtler)
		return (u: number) => Math.sin(2 * Math.PI * CYC * u - 4.8 * Math.cos(2 * Math.PI * 2 * u));
	});
	const msgPath = $derived(plotPath(msg, 0, 1, X, (v) => 40 - v * 22, 300));
	const rfPath = $derived(plotPath(rf, 0, 1, X, (v) => 135 - v * 42, 1200));
</script>

<div class="cp">
	<div class="seg" role="group" aria-label="What to do to the carrier">
		{#each MODES as m (m.id)}
			<button class={{ on: mode === m.id }} onclick={() => (mode = m.id)}><AbbrText text={m.name} interactive={false} /></button>
		{/each}
	</div>
	<svg viewBox="0 0 600 190" role="img" aria-label="Top: the information, {current.msg}. Bottom: the radio signal that carries it.">
		<text x={X0} y="12" class="lbl">information: {current.msg}</text>
		<line x1={X0} y1="40" x2={X1} y2="40" class="zero" />
		<path d={msgPath} class="msg" />
		<text x={X0} y="86" class="lbl">radio signal sent from the antenna</text>
		<line x1={X0} y1="135" x2={X1} y2="135" class="zero" />
		<path d={rfPath} class="rf" />
	</svg>
	<p class="small"><AbbrText text={current.text} /></p>
</div>

<style>
	.seg {
		display: inline-flex;
		flex-wrap: wrap;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
		gap: 2px;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.88rem;
		font-weight: 700;
		padding: 0.35rem 0.75rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	svg {
		width: 100%;
		max-width: 640px;
		display: block;
		margin: 0.75rem auto 0.25rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.zero {
		stroke: var(--line-strong);
	}
	.msg {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2.5;
	}
	.rf {
		fill: none;
		stroke: var(--series);
		stroke-width: 1.6;
	}
	.lbl {
		font: 700 11px var(--font-sans);
		fill: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
</style>
