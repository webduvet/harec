<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { khz, ssbSpan, SSB_FAR } from '#lib/content/data/bandplans';

	const w = useWidget();
	const uid = $props.id();
	type Sb = 'LSB' | 'USB';
	interface Mission {
		band: string;
		task: string;
		/** window shown, kHz */
		lo: number;
		hi: number;
		/** where voice is allowed, kHz */
		allowLo: number;
		allowHi: number;
		/** the line the mission is about */
		edge: number;
		edgeText: string;
		/** label for the hatched area, as two lines (one line on a wide screen) */
		forbidden: [string, string];
		/** another line worth showing, e.g. the licence edge just beyond a band-plan line */
		extra?: { f: number; text: string };
		want: Sb;
		why: string;
		/** the band edges in the licence: voice past these is illegal, past any other line it only breaks the band plan */
		legal: [number, number];
		start: number;
		startSb: Sb;
	}
	const MISSIONS: Mission[] = [
		{
			band: '80 m',
			task: `On 80 m, the band plan allows voice from ${khz(3600)} kHz up. Park your voice as LOW as the plan allows.`,
			lo: 3592,
			hi: 3617,
			allowLo: 3600,
			allowHi: 3800,
			edge: 3600,
			edgeText: `${khz(3600)} kHz: voice from here up`,
			forbidden: ['no voice', `below ${khz(3600)}`],
			want: 'LSB',
			why: 'Below 10 MHz, voice uses LSB.',
			legal: [3500, 3800],
			start: 3598,
			startSb: 'USB'
		},
		{
			band: '20 m',
			task: `The 20 m band ends at ${khz(14350)} kHz. Park your voice as HIGH as it can legally go.`,
			lo: 14333,
			hi: 14358,
			allowLo: 14000,
			allowHi: 14350,
			edge: 14350,
			edgeText: `${khz(14350)} kHz: top of the 20 m band`,
			forbidden: ['outside', 'the band'],
			want: 'USB',
			why: 'Above 10 MHz, voice uses USB.',
			legal: [14000, 14350],
			start: 14352,
			startSb: 'LSB'
		},
		{
			band: '60 m',
			task: `The 60 m band runs from ${khz(5351.5, 1)} to ${khz(5366.5, 1)} kHz, but the band plan keeps its top half kilohertz for very narrow signals: voice stays below ${khz(5366)} kHz. Park your voice as HIGH as the plan allows. Which sideband?`,
			lo: 5354,
			hi: 5370,
			allowLo: 5351.5,
			allowHi: 5366,
			edge: 5366,
			edgeText: `${khz(5366)} kHz: voice up to here`,
			forbidden: ['no voice', 'up here'],
			extra: { f: 5366.5, text: 'band edge' },
			want: 'USB',
			why: '60 m is the exception below 10 MHz: it uses USB.',
			legal: [5351.5, 5366.5],
			start: 5360,
			startSb: 'LSB'
		}
	];

	const SBS: Sb[] = ['LSB', 'USB'];
	let mi = $state(0);
	const m = $derived(MISSIONS[Math.min(mi, MISSIONS.length - 1)]);
	let sb = $state<Sb>(MISSIONS[0].startSb);
	/** dial frequency in tenths of a kHz, so 0.1 kHz steps stay exact */
	let d10 = $state(MISSIONS[0].start * 10);
	let feedback = $state<{ ok: boolean; text: string } | null>(null);
	let solved = $state(0);
	const finished = $derived(solved >= MISSIONS.length);
	/** this mission is parked: it must not count twice */
	const parked = $derived(solved > mi);

	const dial = $derived(d10 / 10);
	/** speech from about 0.3 to 3 kHz lands 0.3 to 3 kHz from the dial: 2.7 kHz wide, far edge 3 kHz away */
	const voice = $derived(ssbSpan(dial, sb));
	/** the far edge of the voice, 3 kHz from the dial */
	const far = $derived(sb === 'LSB' ? voice[0] : voice[1]);
	const over = $derived(Math.max(0, m.allowLo - voice[0], voice[1] - m.allowHi));
	const spare = $derived(m.edge === m.allowLo ? voice[0] - m.allowLo : m.allowHi - voice[1]);
	const r1 = (v: number) => (Math.round(v * 10) / 10).toFixed(1);

	const status = $derived(
		over > 1e-9
			? `Your voice reaches ${r1(over)} kHz past the line.`
			: `Your voice fills ${khz(voice[0], 1)}–${khz(voice[1], 1)} kHz: inside, with ${r1(spare)} kHz to spare.`
	);

	const nudge = (dv: number) => {
		d10 = Math.max(m.lo * 10, Math.min(m.hi * 10, d10 + dv));
		feedback = null;
	};

	function transmit() {
		if (finished || parked) return;
		if (over > 1e-9) {
			// say which way to go from the side the voice sticks out on: on 60 m it can also fall off the bottom
			const low = voice[0] < m.allowLo - 1e-9;
			const illegal = voice[0] < m.legal[0] - 1e-9 || voice[1] > m.legal[1] + 1e-9;
			feedback = { ok: false, text: `${illegal ? 'Not legal' : 'Outside the band plan'}: ${status} Move the dial ${low ? 'up' : 'down'}.` };
		} else if (sb !== m.want) {
			feedback = { ok: false, text: `Inside the line, but on ${m.band} everyone listens on ${m.want}. ${m.why} Switch sideband.` };
		} else if (spare > 1 + 1e-9) {
			feedback = { ok: false, text: `Inside the line, but you could park closer: ${r1(spare)} kHz to spare. Aim for 1 kHz or less.` };
		} else {
			solved++;
			feedback = {
				ok: true,
				text: `Parked! Dial ${khz(dial, 1)} kHz on ${sb}: your voice fills ${khz(voice[0], 1)}–${khz(voice[1], 1)} kHz, and its far edge, ${SSB_FAR} kHz from the dial, stays inside the ${khz(m.edge, m.edge % 1 ? 1 : 0)} kHz line.`
			};
			if (solved >= MISSIONS.length) w.complete();
		}
	}
	function nextMission() {
		if (!parked || finished) return;
		mi++;
		sb = MISSIONS[mi].startSb;
		d10 = MISSIONS[mi].start * 10;
		feedback = null;
	}

	// ── drawing: a narrower viewBox on a phone, so the labels keep a readable size ──
	let wrapW = $state(640);
	const compact = $derived(wrapW < 560);
	const VW = $derived(compact ? 400 : 640);
	const X = (k: number) => 20 + ((k - m.lo) / (m.hi - m.lo)) * (VW - 40);
	const AX = 142;
	const ticks = $derived(Array.from({ length: m.hi - m.lo + 1 }, (_, i) => m.lo + i));
	const voicePath = $derived.by(() => {
		const [a, b] = voice.map(X);
		return sb === 'LSB'
			? `M${a} ${AX} L${a} ${AX - 34} L${X(dial - 0.9)} ${AX - 56} Q${X(dial - 0.5)} ${AX - 60} ${b} ${AX - 56} L${b} ${AX} Z`
			: `M${a} ${AX} L${a} ${AX - 56} Q${X(dial + 0.5)} ${AX - 60} ${X(dial + 0.9)} ${AX - 56} L${b} ${AX - 34} L${b} ${AX} Z`;
	});
	const forbid = $derived(
		[
			m.allowLo > m.lo ? [m.lo, m.allowLo] : null,
			m.allowHi < m.hi ? [m.allowHi, m.hi] : null
		].filter((x): x is number[] => !!x)
	);
	const dx = $derived(X(dial));
	/** the hatched-area label sits on the outer side; it is left out while the voice covers that spot */
	const forbidLabel = $derived.by(() => {
		const lines = compact ? m.forbidden : [m.forbidden.join(' ')];
		const w = Math.max(...lines.map((l) => l.length)) * 6.4;
		return forbid
			.filter(([a, b]) => X(b) - X(a) > w + 10 && (a === m.edge || b === m.edge))
			.map(([a, b]) => {
				const atLo = a === m.lo;
				const x = atLo ? X(a) + 6 : X(b) - 6;
				const [l, r] = atLo ? [x, x + w] : [x - w, x];
				const hidden = X(voice[1]) > l - 4 && X(voice[0]) < r + 4;
				return { x, atLo, lines, hidden };
			})
			.filter((f) => !f.hidden);
	});
	/** dial label on the side away from the voice, but never off the picture */
	const labelEnd = $derived(dx > VW - 120 ? true : dx < 120 ? false : sb === 'USB');
</script>

<div class="ed" bind:clientWidth={wrapW}>
	{#if !finished}
		<p class="mission"><span class="eyebrow">Mission {mi + 1} of {MISSIONS.length} · <span class="unit">{m.band}</span></span><AbbrText text={m.task} /></p>
	{:else}
		<p class="mission done">All three parked: you know where the edge of a voice signal is.</p>
	{/if}

	<svg viewBox="0 0 {VW} 178" role="img" aria-label="Close-up of {m.band} from {khz(m.lo)} to {khz(m.hi)} kilohertz. Dial at {khz(dial, 1)} kilohertz on {sb}. {status}">
		<defs>
			<pattern id="{uid}-x" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
				<line x1="0" y1="0" x2="0" y2="7" stroke="var(--bad)" stroke-width="1.3" stroke-opacity="0.45" />
			</pattern>
		</defs>
		{#each forbid as [a, b] (a)}
			<rect x={X(a)} y="30" width={X(b) - X(a)} height={AX - 30} fill="var(--bad-soft)" />
			<rect x={X(a)} y="30" width={X(b) - X(a)} height={AX - 30} fill="url(#{uid}-x)" />
		{/each}
		{#each [m.allowLo, m.allowHi].filter((e) => e > m.lo && e < m.hi) as e (e)}
			<line x1={X(e)} y1="22" x2={X(e)} y2={AX} class="edge" />
		{/each}
		<text x={X(m.edge) + (m.edge === m.allowLo ? 5 : -5)} y="18" text-anchor={m.edge === m.allowLo ? 'start' : 'end'} class="el halo">{m.edgeText}</text>
		{#each [m.allowLo, m.allowHi].filter((e) => e !== m.edge && e > m.lo && e < m.hi) as e (e)}
			<text x={X(e) + 5} y="18" class="el">{khz(e, 1)}</text>
		{/each}
		{#if m.extra}
			<line x1={X(m.extra.f)} y1="30" x2={X(m.extra.f)} y2={AX} class="extra" />
			<text x={X(m.extra.f) + 4} y="40" class="xl halo">{m.extra.text}</text>
			<text x={X(m.extra.f) + 4} y="52" class="xl halo">{khz(m.extra.f, 1)}</text>
		{/if}
		<line x1="20" y1={AX} x2={VW - 20} y2={AX} class="axis" />
		<path d={voicePath} class={['voice', over > 1e-9 && 'over']} />
		<!-- dimension: from the dial to the far edge of the voice is 3 kHz -->
		<path d="M{dx} {AX - 66} H{X(far)} M{dx} {AX - 71} V{AX - 61} M{X(far)} {AX - 71} V{AX - 61}" class={['dim', over > 1e-9 && 'over']} />
		<text x={(dx + X(far)) / 2} y={AX - 72} text-anchor="middle" class="zl halo">{SSB_FAR} kHz</text>
		<line x1={dx} y1="40" x2={dx} y2={AX} class="dial" />
		<path d="M{dx - 6} 34 L{dx + 6} 34 L{dx} 42 Z" class="dialhead" />
		{#each forbidLabel as f (f.x)}
			{#each f.lines as line, i (i)}
				<text x={f.x} y={AX - 8 - (f.lines.length - 1 - i) * 13} text-anchor={f.atLo ? 'start' : 'end'} class="fl halo">{line}</text>
			{/each}
		{/each}
		<text x={dx + (labelEnd ? -8 : 8)} y="52" text-anchor={labelEnd ? 'end' : 'start'} class="dl halo">dial {khz(dial, 1)}</text>
		{#each ticks as k (k)}
			<line x1={X(k)} y1={AX} x2={X(k)} y2={AX + (k % 5 === 0 ? 7 : 4)} class="tk" />
			{#if k % 5 === 0}<text x={X(k)} y={AX + 19} text-anchor="middle" class="tl">{khz(k)}</text>{/if}
		{/each}
		<text x={VW - 20} y={AX + 33} text-anchor="end" class="tl">kHz</text>
	</svg>

	<div class="ctl">
		<div class="row sbs" style="--gap: 0.3rem" role="group" aria-label="Sideband">
			{#each SBS as s (s)}
				<button class={['btn', 'small', sb === s && 'primary']} aria-pressed={sb === s} onclick={() => ((sb = s), (feedback = null))}><AbbrText text={s} interactive={false} /></button>
			{/each}
		</div>
		<div class="row" style="--gap: 0.3rem">
			<button class="btn small" onclick={() => nudge(-10)} aria-label="Dial down 1 kHz">−1</button>
			<button class="btn small" onclick={() => nudge(-1)} aria-label="Dial down 0.1 kHz">−0.1</button>
			<input
				type="range"
				min={m.lo * 10}
				max={m.hi * 10}
				step="1"
				value={d10}
				oninput={(e) => ((d10 = +e.currentTarget.value), (feedback = null))}
				aria-label="Dial frequency, in tenths of a kHz"
			/>
			<button class="btn small" onclick={() => nudge(1)} aria-label="Dial up 0.1 kHz">+0.1</button>
			<button class="btn small" onclick={() => nudge(10)} aria-label="Dial up 1 kHz">+1</button>
		</div>
	</div>
	<p class="small mono readout">Dial <b>{khz(dial, 1)} kHz</b> · <AbbrText text={sb} /> · voice {khz(voice[0], 1)}–{khz(voice[1], 1)} kHz</p>
	<p class={['small', 'status', over > 1e-9 ? 'bad' : 'good']} aria-live="polite">{status}</p>

	<div class="row" style="--gap: 0.6rem">
		{#if parked && !finished}
			<button class="btn small primary" onclick={nextMission}>Next mission →</button>
		{:else}
			<button class="btn small primary" onclick={transmit} disabled={finished}>Transmit here</button>
		{/if}
		{#if feedback}<span class={['small', feedback.ok ? 'okt' : 'badt']} aria-live="polite">{feedback.ok ? '✓' : '✗'} <AbbrText text={feedback.text} /></span>{/if}
	</div>

	<ul class="missions">
		{#each MISSIONS as x, i (i)}
			<li class={{ done: i < solved }}><span aria-hidden="true">{i < solved ? '✓' : '○'}</span> {x.band}: {x.want === 'LSB' ? 'lowest' : 'highest'} voice dial inside the line</li>
		{/each}
	</ul>
</div>

<style>
	.mission {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		margin: 0 0 0.5rem;
		font-weight: 600;
	}
	.mission .eyebrow {
		display: block;
	}
	/* "80 m" in capitals reads as 80 mega-something */
	.mission .unit {
		text-transform: none;
	}
	.mission.done {
		background: var(--ok-soft);
		color: var(--ok);
	}
	svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.halo {
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 4px;
		stroke-linejoin: round;
	}
	.fl {
		font: 700 11px var(--font-sans);
		fill: var(--bad);
	}
	.edge {
		stroke: var(--bad);
		stroke-width: 2;
		stroke-dasharray: 6 3;
	}
	.el {
		font: 700 11.5px var(--font-sans);
		fill: var(--bad);
	}
	.axis {
		stroke: var(--line-strong);
	}
	.voice {
		fill: var(--series);
		fill-opacity: 0.8;
	}
	.voice.over {
		fill: var(--bad);
	}
	.dim {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.3;
	}
	.dim.over {
		stroke: var(--bad);
	}
	.extra {
		stroke: var(--ink-2);
		stroke-width: 1.5;
		stroke-dasharray: 2 3;
	}
	.xl {
		font: 600 10.5px var(--font-sans);
		fill: var(--ink-2);
	}
	.zl {
		font: 600 10px var(--font-mono);
		fill: var(--ink-2);
	}
	.dial {
		stroke: var(--series-2);
		stroke-width: 2.5;
	}
	.dialhead {
		fill: var(--series-2);
	}
	.dl {
		font: 700 11px var(--font-mono);
		fill: var(--ink);
	}
	.tk {
		stroke: var(--line-strong);
	}
	.tl {
		font: 600 10px var(--font-mono);
		fill: var(--muted);
	}
	.ctl {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.2rem;
		align-items: center;
		margin: 0.6rem 0 0.3rem;
	}
	.ctl input[type='range'] {
		width: 170px;
	}
	.readout {
		margin: 0.2rem 0;
	}
	.status {
		padding: 0.45rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.3rem 0 0.5rem;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.okt {
		color: var(--ok);
		font-weight: 600;
	}
	.badt {
		color: var(--bad);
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
