<script lang="ts">
	import { onDestroy } from 'svelte';
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { R_SCALE, R_SHORT, ME, describeReport, formatReport, readabilityMask, type Mode } from '#lib/content/data/operating';
	import Tagged from './Tagged.svelte';

	const w = useWidget();

	interface Mission {
		mode: Mode;
		r: number;
		s: number;
		over?: number;
		/** a rough (hummy) note: any T below 9 is right */
		rough?: boolean;
		from: string;
		setting: string;
		text: string;
	}
	const MISSIONS: Mission[] = [
		{
			mode: 'phone',
			r: 5,
			s: 9,
			over: 20,
			from: 'DL7XQ',
			setting: 'A big signal on 20 m.',
			text: `${ME} from DL7XQ. Good evening, Conor! My name is Jens, and I am in Hamburg. How do you copy me? Over.`
		},
		{
			mode: 'phone',
			r: 5,
			s: 3,
			from: 'OM3TKX',
			setting: 'A quiet band. Weak, but listen to every word.',
			text: `${ME} from OM3TKX. Thanks for keeping our sked. Only ten watts here tonight, into a wire antenna. What is my report? Over.`
		},
		{
			mode: 'cw',
			r: 4,
			s: 8,
			from: 'JA1QZV',
			setting: 'Morse from Japan on 15 m, with a little fading.',
			text: `${ME} DE JA1QZV NAME KEN QTH TOKYO TX 100 WATTS UR RST? KN`
		},
		{
			mode: 'cw',
			r: 2,
			s: 3,
			from: 'K2WQV',
			setting: 'Morse from New York through heavy static.',
			text: `${ME} DE K2WQV NAME DAVE QTH NEW YORK WX COLD AND SNOWY UR RST? KN`
		},
		{
			mode: 'cw',
			r: 5,
			s: 7,
			rough: true,
			from: 'F4GZT',
			setting: 'Morse from a brand-new home-built transmitter. Listen to the note.',
			text: `${ME} DE F4GZT NAME LUC QTH LYON TX HOME MADE FIRST QSO UR RST? KN`
		},
		{
			mode: 'phone',
			r: 3,
			s: 9,
			from: 'SP6RKB',
			setting: 'A strong signal, but a nearby station is splattering all over it.',
			text: `${ME} from SP6RKB. Thank you for the call. My name is Marek and the QTH is Wroclaw. Please give me a report. Over.`
		}
	];

	let idx = $state(0);
	let solved = $state<boolean[]>(MISSIONS.map(() => false));
	let r = $state<number | null>(null);
	let s = $state<number | null>(null);
	let over = $state(0);
	let t = $state<number | null>(null);
	let feedback = $state<{ ok: boolean; lines: string[] } | null>(null);
	/** what was sent in each solved mission, so going back shows it again */
	let sent: { r: number; s: number; over: number; t: number | null; lines: string[] }[] = [];
	const locked = $derived(solved[idx]);

	const M = $derived(MISSIONS[idx]);
	const words = $derived(readabilityMask(M.text, M.r, idx + 1));
	const lostCount = $derived(words.filter((x) => x.lost).length);
	const smudged = $derived(words.filter((x) => x.blurred).length);
	/** how much got through, in the same words as the key under the widget */
	const copied = $derived(
		lostCount === 0 && smudged === 0
			? 'every word came through clean'
			: lostCount === 0
				? `${smudged} words have one smudged letter, but you can still guess them easily`
				: `${lostCount} of ${words.length} words were lost`
	);
	const readout = $derived(`${r ?? '–'}${s ?? '–'}${M.mode === 'cw' ? (t ?? '–') : ''}${s === 9 && over ? `+${over}` : ''}`);
	const complete = $derived(r !== null && s !== null && (M.mode === 'phone' || t !== null));
	const nextOpen = $derived(solved.findIndex((x) => !x));

	function go(i: number) {
		idx = i;
		const done = solved[i] ? sent[i] : undefined;
		r = done?.r ?? null;
		s = done?.s ?? null;
		t = done?.t ?? null;
		over = done?.over ?? 0;
		feedback = done ? { ok: true, lines: done.lines } : null;
	}
	function setS(v: number) {
		s = v;
		if (v !== 9) over = 0;
		feedback = null;
	}
	function send() {
		if (!complete) return;
		const lines: string[] = [];
		if (r !== M.r)
			lines.push(
				`Check R: readability is about how much of the message you can copy, not how loud it is. Here ${copied}. Use the key below: a smudged letter or two is R4, about a third lost is R3, only a few words left is R2.`
			);
		if (s !== M.s) lines.push(`Strength is what the meter shows: S${M.s}, not S${s}.`);
		else if (M.s === 9 && over !== (M.over ?? 0))
			lines.push(M.over ? `The needle is in the red part: add the ${M.over} dB over S9.` : 'No extra dB here: the needle stops right at S9.');
		if (M.mode === 'cw') {
			if (M.rough && t === 9) lines.push('Listen to the note, or look at its spectrum: it has hum on it, so it isn’t a perfect T9.');
			if (!M.rough && t !== 9) lines.push('The note is clean and pure: that is T9. Anything lower tells them their transmitter has a problem.');
		}
		if (!lines.length) {
			solved[idx] = true;
			const rep = { r: r!, s: s!, over: over || undefined, t: t ?? undefined };
			lines.push(
				M.rough
					? `${formatReport(rep, 'cw')}: the exact T matters less than “not 9”. It tells Luc to check his transmitter.`
					: `${formatReport(rep, M.mode)}: ${describeReport(rep, M.mode)}.`
			);
			feedback = { ok: true, lines };
			sent[idx] = { r: r!, s: s!, over, t, lines };
			if (solved.every(Boolean)) w.complete();
		} else feedback = { ok: false, lines };
	}

	// ── the S-meter ──
	const CX = 160;
	const CY = 165;
	const ang = (d: number) => -58 + ((d + 54) * 116) / 94;
	const pt = (deg: number, rad: number) => {
		const a = (deg * Math.PI) / 180;
		return { x: CX + rad * Math.sin(a), y: CY - rad * Math.cos(a) };
	};
	const arc = (d0: number, d1: number, rad: number) => {
		const p = pt(ang(d0), rad);
		const q = pt(ang(d1), rad);
		return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} A ${rad} ${rad} 0 0 1 ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
	};
	const TICKS = [
		...Array.from({ length: 9 }, (_, i) => ({ d: -48 + i * 6, label: i % 2 === 0 ? String(i + 1) : '', red: false })),
		...[10, 20, 30, 40].map((d) => ({ d, label: `+${d}`, red: true }))
	].map((k) => ({ ...k, a: pt(ang(k.d), 120), b: pt(ang(k.d), k.label ? 108 : 113), l: pt(ang(k.d), k.red ? 138 : 134) }));
	const needleDb = $derived(M.s === 9 ? (M.over ?? 0) : (M.s - 9) * 6);
	const needle = $derived(pt(ang(needleDb), 112));
	const meterText = $derived(`S${M.s}${M.over ? ` plus ${M.over} dB` : ''}`);

	// ── the note (CW): spectrum and sound ──
	const SX = (hz: number) => 20 + ((hz - 500) / 400) * 260;
	let ctx: AudioContext | null = null;
	let playing = $state(false);
	function play() {
		if (playing) return;
		ctx ??= new AudioContext();
		const now = ctx.currentTime;
		const osc = ctx.createOscillator();
		osc.frequency.value = 700;
		const amp = ctx.createGain();
		const env = ctx.createGain();
		amp.gain.value = M.rough ? 0.55 : 1;
		if (M.rough) {
			const hum = ctx.createOscillator();
			hum.frequency.value = 100;
			const depth = ctx.createGain();
			depth.gain.value = 0.45;
			hum.connect(depth).connect(amp.gain);
			hum.start(now);
			hum.stop(now + 1.6);
		}
		env.gain.setValueAtTime(0, now);
		env.gain.linearRampToValueAtTime(0.18, now + 0.02);
		env.gain.setValueAtTime(0.18, now + 1.45);
		env.gain.linearRampToValueAtTime(0, now + 1.5);
		osc.connect(amp).connect(env).connect(ctx.destination);
		osc.start(now);
		osc.stop(now + 1.55);
		playing = true;
		osc.onended = () => (playing = false);
	}
	onDestroy(() => ctx?.close());
</script>

<div class="sr">
	<div class="head">
		<span class="eyebrow">Mission {idx + 1}/{MISSIONS.length}</span>
		<span class={['chip', M.mode === 'phone' ? 'info' : 'accent']}><Tagged text={M.mode === 'phone' ? 'Phone (SSB)' : 'Morse (CW)'} /></span>
		<span class="small">{M.setting}</span>
	</div>

	<div class="cols">
		<div class="rx">
			<p class="ph">Your receiver</p>
			<svg viewBox="0 0 320 172" class="meter" role="img" aria-label="S-meter reads {meterText}">
				<path d={arc(-54, 0, 120)} class="scale" />
				<path d={arc(0, 40, 120)} class="scale red" />
				{#each TICKS as k (k.d)}
					<line x1={k.a.x} y1={k.a.y} x2={k.b.x} y2={k.b.y} class={['tk', k.red && 'red']} />
					{#if k.label}<text x={k.l.x} y={k.l.y + 4} class={['tl', k.red && 'red']} text-anchor="middle">{k.label}</text>{/if}
				{/each}
				<text x="8" y="160" class="cap">S-units</text>
				<text x="312" y="160" class="cap red" text-anchor="end">dB over S9</text>
				<line x1={CX} y1={CY} x2={needle.x} y2={needle.y} class="needle" />
				<circle cx={CX} cy={CY} r="7" class="hub" />
			</svg>

			<p class="ph">What you hear · {M.from}</p>
			<p class="heard mono" aria-label="Received text: {copied}">
				{#each words as wd, i (i)}<span class={[wd.lost && 'lost', wd.blurred && 'blur']}><Tagged text={wd.text} /></span>{' '}{/each}
			</p>

			{#if M.mode === 'cw'}
				<p class="ph">The note · audio spectrum</p>
				<svg viewBox="0 0 318 84" class="spec" role="img" aria-label={M.rough ? 'Note at 700 hertz with hum sidebands at 600 and 800 hertz' : 'A single clean note at 700 hertz'}>
					<line x1="20" y1="60" x2="280" y2="60" class="axis" />
					{#each [500, 600, 700, 800, 900] as hz (hz)}
						<line x1={SX(hz)} y1="60" x2={SX(hz)} y2="64" class="axis" />
						<text x={SX(hz)} y="75" class="sl" text-anchor="middle">{hz}</text>
					{/each}
					<text x="298" y="75" class="sl">Hz</text>
					<line x1={SX(700)} y1="60" x2={SX(700)} y2="16" class="note" />
					<text x={SX(700)} y="11" class="sl strong" text-anchor="middle">note</text>
					{#if M.rough}
						{#each [600, 800] as hz (hz)}
							<line x1={SX(hz)} y1="60" x2={SX(hz)} y2="36" class="hum" />
							<text x={SX(hz)} y="31" class="sl humt" text-anchor="middle">hum</text>
						{/each}
					{/if}
				</svg>
				<button class="btn small play" onclick={play} disabled={playing}>{playing ? '♪ playing…' : '▶ Listen to the note'}</button>
			{/if}
		</div>

		<div class="rep">
			<p class="ph dark">Your report</p>
			<div class="grp">
				<span class="small"><b>R</b> · readability</span>
				<div class="rbtns">
					{#each [1, 2, 3, 4, 5] as v (v)}
						<button class={['rb', r === v && 'on']} aria-pressed={r === v} disabled={locked} onclick={() => ((r = v), (feedback = null))}>
							<b>{v}</b> <span>{R_SHORT[v]}</span>
						</button>
					{/each}
				</div>
			</div>
			<div class="grp">
				<span class="small"><b>S</b> · strength (from the meter)</span>
				<div class="row nine" style="--gap: 0.25rem">
					{#each [1, 2, 3, 4, 5, 6, 7, 8, 9] as v (v)}
						<button class={['nb', s === v && 'on']} aria-pressed={s === v} disabled={locked} onclick={() => setS(v)}>{v}</button>
					{/each}
				</div>
				<div class="row plus" style="--gap: 0.25rem">
					<span class="tiny muted"><Tagged text="dB over S9:" /></span>
					{#each [0, 10, 20, 30, 40] as v (v)}
						<button class={['nb', 'wide', over === v && s === 9 && 'on']} disabled={s !== 9 || locked} aria-pressed={over === v && s === 9} onclick={() => ((over = v), (feedback = null))}
							>{v ? `+${v}` : 'none'}</button
						>
					{/each}
				</div>
			</div>
			<div class="grp">
				<span class="small"><b>T</b> · tone</span>
				{#if M.mode === 'cw'}
					<div class="row nine" style="--gap: 0.25rem">
						{#each [1, 2, 3, 4, 5, 6, 7, 8, 9] as v (v)}
							<button class={['nb', t === v && 'on']} aria-pressed={t === v} disabled={locked} onclick={() => ((t = v), (feedback = null))}>{v}</button>
						{/each}
					</div>
					<span class="tiny muted">9 = perfect tone; anything lower = a problem</span>
				{:else}
					<span class="tiny muted notone">No T on phone: a phone report has just two digits.</span>
				{/if}
			</div>
			<div class="send">
				<span class="readout mono" aria-live="polite">{readout}</span>
				<button class="btn small primary" disabled={!complete || locked} onclick={send}>Send report</button>
			</div>
			{#if locked}
				<span class="tiny muted">Already sent. Reset starts all six again.</span>
			{:else if !complete}
				<span class="tiny muted">To send, pick {M.mode === 'cw' ? 'R, S and T' : 'R and S'}.</span>
			{/if}
		</div>
	</div>

	{#if feedback}
		<div class={['fb', 'small', feedback.ok ? 'good' : 'bad']} aria-live="polite">
			<b>{feedback.ok ? '✓ Good report.' : '✗ Not quite.'}</b>
			{#each feedback.lines as l, i (i)}<span class="ln"><Tagged text={l} /></span>{/each}
		</div>
	{/if}

	<div class="foot">
		{#each MISSIONS as _, i (i)}
			<button class={['pdot', solved[i] && 'done', i === idx && 'cur']} onclick={() => go(i)} aria-label="Mission {i + 1}{solved[i] ? ', done' : ''}" aria-current={i === idx}
				>{solved[i] ? '✓' : i + 1}</button
			>
		{/each}
		{#if solved[idx] && nextOpen >= 0}<button class="btn small primary" onclick={() => go(nextOpen)}>Next mission →</button>{/if}
		{#if nextOpen < 0}<span class="small alldone">All six reports sent!</span>{/if}
	</div>
	<p class="tiny muted rkey">
		<b>Judging R in this game:</b> every word clean → R5 · one or two smudged letters (▒), easy to guess → R4 · about a third of the words
		lost → R3 · only a few words get through → R2 · nothing at all → R1.
	</p>
	<p class="tiny muted rkey">R scale: {[1, 2, 3, 4, 5].map((v) => `R${v} ${R_SCALE[v].toLowerCase()}`).join(' · ')}</p>
</div>

<style>
	.head {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 0.6rem;
	}
	.head .eyebrow {
		margin: 0;
	}
	.chip.info {
		background: var(--info-soft);
		color: var(--info);
		border-color: transparent;
	}
	.cols {
		display: grid;
		grid-template-columns: 1.1fr 1fr;
		gap: 0.75rem;
	}
	.rx {
		background: radial-gradient(120% 140% at 0% 0%, var(--night-2), var(--night));
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.75rem;
	}
	.ph {
		margin: 0.2rem 0 0.25rem;
		font: 700 0.68rem var(--font-sans);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: #9aa3b5;
	}
	.ph.dark {
		color: var(--muted);
	}
	svg {
		width: 100%;
		display: block;
	}
	.meter {
		max-width: 340px;
		margin: 0 auto;
	}
	.scale {
		fill: none;
		stroke: var(--night-ink);
		stroke-width: 2;
	}
	.scale.red,
	.tk.red {
		stroke: #ff7a66;
	}
	.tk {
		stroke: var(--night-ink);
		stroke-width: 1.5;
	}
	.tl {
		font: 700 12px var(--font-mono);
		fill: var(--night-ink);
	}
	.tl.red,
	.cap.red {
		fill: #ff7a66;
	}
	.cap {
		font: 600 10px var(--font-sans);
		fill: #9aa3b5;
	}
	.needle {
		stroke: var(--glow);
		stroke-width: 2.5;
		stroke-linecap: round;
	}
	.hub {
		fill: var(--glow);
	}
	.heard {
		margin: 0 0 0.4rem;
		font-size: 0.82rem;
		line-height: 1.55;
		background: #ffffff0d;
		border-radius: 6px;
		padding: 0.4rem 0.55rem;
		word-break: break-word;
	}
	.lost {
		color: #6b7386;
	}
	.blur {
		color: #c8cfdb;
	}
	.spec {
		max-width: 320px;
	}
	.axis {
		stroke: #9aa3b5;
		stroke-width: 1;
	}
	.sl {
		font: 600 10px var(--font-mono);
		fill: #9aa3b5;
	}
	.sl.strong {
		fill: #8fc1f5;
	}
	.sl.humt {
		fill: #ffa06b;
	}
	.note {
		stroke: #8fc1f5;
		stroke-width: 3;
	}
	.hum {
		stroke: #ffa06b;
		stroke-width: 2.5;
		stroke-dasharray: 4 3;
	}
	.play {
		margin-top: 0.3rem;
	}
	.rep {
		display: grid;
		gap: 0.55rem;
		align-content: start;
	}
	.grp {
		display: grid;
		gap: 0.25rem;
	}
	.rbtns {
		display: grid;
		gap: 0.2rem;
	}
	.rb {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		text-align: left;
		font: inherit;
		font-size: 0.83rem;
		color: var(--ink);
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: 7px;
		padding: 0.2rem 0.5rem;
		cursor: pointer;
	}
	.rb b {
		font-family: var(--font-mono);
		min-width: 0.8em;
	}
	.nb {
		min-width: 2rem;
		font: 700 0.85rem var(--font-mono);
		color: var(--ink);
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: 7px;
		padding: 0.2rem 0.35rem;
		cursor: pointer;
	}
	.nb.wide {
		min-width: 2.6rem;
		font-size: 0.78rem;
	}
	.rb:disabled,
	.nb:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.rb.on,
	.nb.on {
		opacity: 1;
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	.plus {
		margin-top: 0.15rem;
	}
	.notone {
		font-style: italic;
	}
	.send {
		display: flex;
		gap: 0.75rem;
		align-items: center;
		justify-content: space-between;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.4rem 0.6rem;
	}
	.readout {
		font-size: 1.5rem;
		font-weight: 800;
		color: var(--accent-ink);
	}
	.fb {
		margin-top: 0.6rem;
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
	}
	.fb.good {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.ln {
		display: block;
	}
	.foot {
		display: flex;
		gap: 0.35rem;
		align-items: center;
		flex-wrap: wrap;
		margin-top: 0.6rem;
	}
	.pdot {
		width: 1.9rem;
		height: 1.9rem;
		border-radius: 50%;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink-2);
		font: 700 0.8rem var(--font-sans);
		cursor: pointer;
	}
	.pdot.done {
		background: var(--ok-soft);
		border-color: var(--ok);
		color: var(--ok);
	}
	.pdot.cur {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}
	.alldone {
		color: var(--ok);
		font-weight: 600;
	}
	.rkey {
		margin: 0.4rem 0 0;
	}
	.rkey + .rkey {
		margin-top: 0.15rem;
	}
	@media (max-width: 640px) {
		.cols {
			grid-template-columns: 1fr;
		}
		.nine {
			display: grid;
			grid-template-columns: repeat(9, minmax(0, 1fr));
			gap: 0.2rem;
		}
		.nb {
			min-width: 0;
			padding: 0.2rem 0;
		}
		.nb.wide {
			min-width: 2.3rem;
		}
	}
</style>
