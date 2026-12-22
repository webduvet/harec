<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { useNarrow } from './narrow.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();

	/*
	 * A simplified model of a 100 W transceiver sending one FT8 tone at 800 Hz on USB.
	 * Up to the ALC threshold (level 72) the RF output grows with the square of the audio level. Past it the ALC holds
	 * the output at 100 W, but the over-driven audio stages distort: copies of the tone appear at 2 × and 3 × its audio
	 * frequency (dial + 1600 Hz and dial + 2400 Hz), and the signal itself spreads. Both copies are inside the SSB filter's
	 * passband, so they really go out on the air, in the middle of the FT8 sub-band. (A tone above about 1500 Hz would put
	 * its copies above the filter, which is why FT8 operators often prefer higher tones; this one is low on purpose.)
	 * A speech processor squashes the tone's waveform too, so it adds the same kind of mess even at a sensible level.
	 */
	const THR = 72;
	const TONE = 800;
	let level = $state(30);
	let proc = $state(false);

	const over = $derived(Math.max(0, level - THR) / (100 - THR)); // 0…1
	const watts = $derived(level <= THR ? 100 * (level / THR) ** 2 : 100);
	const alc = $derived(Math.round(over * 100));
	const sigDb = $derived(watts > 0 ? 10 * Math.log10(watts / 100) : -90);
	/** the processor's mess sits about 30 dB under the signal, so with no signal there is none */
	const ghost2 = $derived(Math.max(level > THR ? -45 + 25 * over : -90, proc ? sigDb - 30 : -90));
	const ghost3 = $derived(ghost2 - 8);
	const ghosts = $derived(ghost2 > -55);
	/** extra width (Hz, each side) of the distorted signal's skirt */
	const skirt = $derived(over * 260 + (proc ? 120 : 0));

	const MISSIONS = [
		{ id: 'clean', text: 'Get at least 90 W out with zero ALC.', test: () => watts >= 90 && alc === 0 && !proc },
		{ id: 'ghosts', text: 'Turn the audio up too far (80 or more) and find the ghosts.', test: () => level >= 80 },
		{ id: 'proc', text: 'At a sensible level (at least 50 W, zero ALC), switch the speech processor on. What does it do to data?', test: () => proc && watts >= 50 && level <= THR }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});

	const status = $derived.by(() => {
		const wt = Math.round(watts);
		if (level === 0) return { kind: 'info', text: 'No audio, so no signal at all: an SSB transmitter sends nothing without audio. Turn the audio up.' };
		if (proc && level > THR)
			return {
				kind: 'bad',
				text: `Two faults at once: too much audio (${wt} W, ALC ${alc} %) and the speech processor on. Switch the processor off and turn the audio down until the ALC reads zero.`
			};
		if (proc && watts < 50)
			return {
				kind: 'info',
				text: `Speech processor on, but only ${wt < 1 ? 'under 1' : wt} W out. Turn the audio up to a sensible level (at least 50 W, ALC still zero), then judge what the processor does.`
			};
		if (proc)
			return {
				kind: 'bad',
				text: `Speech processor on: it squashes the tone like a loud voice, so ghosts appear at ${2 * TONE} and ${3 * TONE} Hz, where other stations are calling, even though the ALC reads ${alc} %. Processing is for voice only: switch it off for data.`
			};
		if (level > THR)
			return {
				kind: 'bad',
				text: `${wt} W, ALC ${alc} %. More audio gave no more power, only distortion: ghosts at 2 × and 3 × ${TONE} Hz (${2 * TONE} and ${3 * TONE} Hz), right in the FT8 sub-band where other stations are calling, and a wider signal. Turn the audio down until the ALC reads zero.`
			};
		if (wt >= 90) return { kind: 'good', text: `${wt} W, no ALC: clean. This is the sweet spot for data.` };
		return { kind: 'info', text: `${wt} W, no ALC: clean, but there is more power available. Turn the audio up gently.` };
	});

	// ── spectrum ──
	const nar = useNarrow();
	/** a narrower viewBox on phones keeps the text readable */
	const VW = $derived(nar.on ? 380 : 600);
	const L = $derived(nar.on ? 52 : 48);
	const R = $derived(VW - (nar.on ? 14 : 12));
	/** room above the plot for the key row and the "your signal" label */
	const T = $derived(nar.on ? 44 : 34);
	const B = 156;
	const HZ = 3200;
	const X = $derived((hz: number) => L + (hz / HZ) * (R - L));
	const Y = $derived((db: number) => T + (Math.min(0, Math.max(-60, db)) / -60) * (B - T));
	/** other stations calling in the FT8 sub-band, with clear gaps where the ghosts land so both stay easy to see */
	const OTHERS = [330, 520, 1180, 1340, 1850, 1990, 2140, 2700, 2880];
	const OTHER_DB = [-24, -30, -21, -27, -25, -33, -26, -22, -31];
	/** a narrow signal bump about 50 Hz wide, with an optional distortion skirt */
	function bump(centre: number, top: number, extra = 0): string {
		const pts: string[] = [];
		const half = 60 + extra;
		for (let i = 0; i <= 60; i++) {
			const hz = centre - half + (2 * half * i) / 60;
			const d = Math.abs(hz - centre);
			const core = top - (d / 25) ** 2 * 6;
			const sk = extra > 0 ? top - 26 - (d / (extra + 30)) * 22 : -90;
			pts.push(`${X(hz).toFixed(1)} ${Y(Math.max(core, sk, -60)).toFixed(1)}`);
		}
		return `M${X(centre - half).toFixed(1)} ${Y(-60)}L${pts.join('L')}L${X(centre + half).toFixed(1)} ${Y(-60)}Z`;
	}
</script>

<div class="dl">
	<p class="small scen">
		<Abbr t="FT8" /> on 20 m: your software sends an <b>800 Hz</b> tone and the radio is on <b>upper sideband at 14.074 MHz</b>, so your signal goes out at
		14.0748 MHz. Set the computer’s audio level.
	</p>

	<div class="controls">
		<div class="lvl">
			<span class="small">Audio level from the computer <b class="mono">{level}</b></span>
			<span class="row" style="--gap: 0.35rem">
				<button class="btn small ghost" onclick={() => (level = Math.max(0, level - 1))} aria-label="Audio level down 1">−1</button>
				<input type="range" min="0" max="100" step="1" bind:value={level} aria-label="Audio level from the computer, 0 to 100" />
				<button class="btn small ghost" onclick={() => (level = Math.min(100, level + 1))} aria-label="Audio level up 1">+1</button>
			</span>
		</div>
		<div class="row" style="--gap: 0.3rem" role="group" aria-label="Speech processor">
			<span class="small">Speech processor</span>
			<button class={['btn', 'small', !proc && 'primary']} aria-pressed={!proc} onclick={() => (proc = false)}>off</button>
			<button class={['btn', 'small', proc && 'primary']} aria-pressed={proc} onclick={() => (proc = true)}>on</button>
		</div>
	</div>

	<div class="screen">
		<svg
			viewBox="0 0 {VW} 198"
			class={[nar.on && 'nar']}
			role="img"
			aria-label="Spectrum from 0 to {HZ} hertz above 14.074 megahertz, with other stations calling in the FT8 sub-band. Your signal at {TONE} hertz, {Math.round(
				watts
			)} watts.{ghosts ? ` Ghost copies at ${2 * TONE} and ${3 * TONE} hertz, in the FT8 sub-band among the other stations.` : ' No ghosts.'}"
		>
			<!-- key for the two things that can't be labelled one by one -->
			<rect x={L} y="6" width="14" height="9" rx="2" class="other" />
			<text x={L + 19} y="14.5" class="note">other stations</text>
			<rect x={R - 14} y="6" width="14" height="9" class="band key" />
			<text x={R - 19} y="14.5" class="note" text-anchor="end">FT8 sub-band</text>
			<rect x={X(200)} y={T} width={X(3000) - X(200)} height={B - T} class="band" />
			{#each [0, -20, -40, -60] as db (db)}
				<line x1={L} y1={Y(db)} x2={R} y2={Y(db)} class="grid" />
				<text x={L - 6} y={Y(db) + 3.5} class="tick" text-anchor="end">{db}</text>
			{/each}
			{#each [0, 500, 1000, 1500, 2000, 2500, 3000] as hz (hz)}
				<text x={X(hz)} y={B + 15} class="tick" text-anchor="middle">{hz}</text>
			{/each}
			<text x={(L + R) / 2} y="192" class="axl" text-anchor="middle">audio offset above 14.074 MHz (Hz)</text>
			<text x="12" y={(T + B) / 2} class="axl" text-anchor="middle" transform="rotate(-90 12 {(T + B) / 2})">level (dB)</text>
			{#each OTHERS as hz, i (hz)}
				<path d={bump(hz, OTHER_DB[i])} class="other" />
			{/each}
			{#if watts > 0}
				<path d={bump(TONE, sigDb, skirt)} class="mine" />
				<text x={X(TONE)} y={Y(sigDb) - 7} class="lab mine-l" text-anchor="middle">your signal</text>
			{/if}
			{#if ghosts}
				{#each [{ n: 2, db: ghost2 }, { n: 3, db: ghost3 }] as gh (gh.n)}
					<path d={bump(gh.n * TONE, gh.db)} class="ghost" />
					<text x={X(gh.n * TONE)} y={Y(gh.db) - 22} class="lab bad-l" text-anchor="middle">ghost</text>
					<text x={X(gh.n * TONE)} y={Y(gh.db) - 8} class="lab bad-l small-l" text-anchor="middle">{gh.n} × {TONE}{nar.on ? '' : ' Hz'}</text>
				{/each}
			{/if}
		</svg>
	</div>

	<div class="meters">
		<div class="meter">
			<span class="small"><Abbr t="RF" /> output <b class="mono">{Math.round(watts)} W</b></span>
			<div class="bar" role="img" aria-label="RF output {Math.round(watts)} watts of a rated 100">
				<span class="fill" style:width="{(watts / 120) * 100}%"></span>
				<span class="mark" style:left="{(100 / 120) * 100}%"></span>
			</div>
			<span class="tiny muted scale"><span>0</span><span style:left="{(100 / 120) * 100}%">rated 100 W</span><span class="end">120 W</span></span>
		</div>
		<div class="meter">
			<span class="small"><Abbr t="ALC" /> <b class="mono">{alc} %</b> <span class="tiny muted">keep at 0 for data</span></span>
			<div class="bar" role="img" aria-label="ALC {alc} percent">
				<span class={['fill', 'alc', alc > 0 && 'on', alc > 40 && 'hi']} style:width="{alc}%"></span>
			</div>
			<span class="tiny muted scale"><span>0</span><span class="end">100 %</span></span>
		</div>
	</div>

	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={[achieved[m.id] && 'done']}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.scen {
		margin: 0 0 0.5rem;
		background: var(--surface-2);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.6rem 1.4rem;
	}
	.lvl {
		display: flex;
		flex-direction: column;
		flex: 1 1 280px;
	}
	.lvl input {
		flex: 1;
		min-width: 0;
	}
	.screen {
		background: var(--night);
		border-radius: var(--radius-sm);
		padding: 0.3rem;
		margin-top: 0.75rem;
	}
	.screen svg {
		width: 100%;
		display: block;
	}
	.band {
		fill: var(--series);
		fill-opacity: 0.12;
	}
	.band.key {
		fill-opacity: 0.35;
	}
	.grid {
		stroke: var(--night-ink);
		stroke-opacity: 0.12;
	}
	.tick {
		font: 600 10px var(--font-mono);
		fill: var(--night-ink);
		fill-opacity: 0.7;
	}
	.axl {
		font: 600 11px var(--font-sans);
		fill: var(--night-ink);
		fill-opacity: 0.75;
	}
	.note {
		font: 600 11px var(--font-sans);
		fill: var(--night-ink);
		fill-opacity: 0.7;
	}
	.other {
		fill: var(--night-ink);
		fill-opacity: 0.35;
	}
	.mine {
		fill: var(--series);
		fill-opacity: 0.55;
		stroke: var(--series);
		stroke-width: 2;
	}
	.ghost {
		fill: var(--bad);
		fill-opacity: 0.25;
		stroke: var(--bad);
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}
	.lab {
		font: 700 12px var(--font-sans);
		paint-order: stroke;
		stroke: var(--night);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.mine-l {
		fill: var(--series);
	}
	.bad-l {
		fill: var(--bad);
	}
	.small-l {
		font-size: 10.5px;
		font-weight: 600;
	}
	.meters {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem 1.2rem;
		margin-top: 0.75rem;
	}
	.meter {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.bar {
		position: relative;
		height: 14px;
		background: var(--surface-3);
		border-radius: 7px;
		overflow: hidden;
	}
	.fill {
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		background: var(--series);
		border-radius: 7px;
		transition: width 0.15s;
	}
	.fill.alc.on {
		background: var(--series-2);
	}
	.fill.alc.hi {
		background: var(--bad);
	}
	.mark {
		position: absolute;
		top: -2px;
		bottom: -2px;
		border-left: 2px solid var(--ink);
	}
	.scale {
		position: relative;
		height: 1rem;
	}
	.scale span {
		position: absolute;
		white-space: nowrap;
	}
	.scale span:first-child {
		left: 0;
	}
	.scale span[style] {
		transform: translateX(-100%);
		padding-right: 4px;
	}
	.scale .end {
		right: 0;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.6rem 0 0.4rem;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.status.info {
		background: var(--info-soft);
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
	@media (max-width: 640px) {
		.meters {
			grid-template-columns: 1fr;
		}
	}
	.nar .tick,
	.nar .axl,
	.nar .note {
		font-size: 12.5px;
	}
	.nar .lab {
		font-size: 13px;
	}
	.nar .small-l {
		font-size: 11.5px;
	}
</style>
