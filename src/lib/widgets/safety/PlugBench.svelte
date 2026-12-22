<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { makeRng, randomSeed } from '#lib/quiz/rng';
	import {
		FIRST_SET,
		MAINS_POOL,
		DC_POOL,
		ratingsFor,
		rightFuse,
		faultAmps,
		fmtA,
		fmtW,
		ampsFor,
		MAINS_V,
		DC_V,
		WIRE,
		wireVars,
		type Appliance
	} from '#lib/content/data/safety-fuses';

	const w = useWidget();
	const BROWN = WIRE.live;
	const BLUE = WIRE.neutral;

	// ── stage A: wire the plug ─────────────────────────────────────────
	type Wire = 'brown' | 'blue' | 'greenyellow';
	type Term = 'E' | 'L' | 'N';
	const WIRES: { id: Wire; name: string; goes: Term; job: string }[] = [
		{ id: 'brown', name: 'Brown', goes: 'L', job: 'Brown is the live' },
		{ id: 'blue', name: 'Blue', goes: 'N', job: 'Blue is the neutral' },
		{ id: 'greenyellow', name: 'Green/yellow', goes: 'E', job: 'Green/yellow is the earth' }
	];
	const TERMS: { id: Term; name: string }[] = [
		{ id: 'E', name: 'E: top, big pin' },
		{ id: 'L', name: 'L: right, by the fuse' },
		{ id: 'N', name: 'N: left' }
	];
	let held = $state<Wire | null>(null);
	let placed = $state<Partial<Record<Wire, Term>>>({});
	let plugMsg = $state('Pick up a wire, then choose the terminal it belongs on.');
	const wired = $derived(WIRES.every((x) => placed[x.id] === x.goes));

	function connect(t: Term) {
		if (!held) {
			plugMsg = 'Pick up a wire first.';
			return;
		}
		const wire = WIRES.find((x) => x.id === held)!;
		if (wire.goes === t) {
			placed[wire.id] = t;
			plugMsg = `${wire.name} on ${t}. ${wire.job}.${WIRES.every((x) => placed[x.id] === x.goes) ? ' All three right: the fuse sits in the live, next to the brown wire.' : ''}`;
		} else {
			plugMsg = `Not there. ${wire.job}, so it goes on ${wire.goes}.`;
		}
		held = null;
	}

	// ── stage B: choose fuses ──────────────────────────────────────────
	let set = $state<Appliance[]>(FIRST_SET);
	let round = $state(0);
	let ticks = $state<boolean[]>([false, false, false, false, false]);
	let pick = $state<number | null>(null);
	let phase = $state<'pick' | 'popped' | 'running' | 'protected' | 'smoke' | 'placement'>('pick');
	let shownCalc = $state(false);
	let placeAnswer = $state<number | null>(null);

	const a = $derived(set[round]);
	const right = $derived(rightFuse(a));
	const ratings = $derived(ratingsFor(a));
	const fault = $derived(faultAmps(a));
	const allTicked = $derived(ticks.every(Boolean));

	const PLACES = [
		{ text: 'In both the + and − leads, close to the power supply', ok: true },
		{ text: 'Only in the − lead, at the radio end', ok: false },
		{ text: 'Only in the + lead, at the radio end', ok: false },
		{ text: 'No fuse needed: 13.8 V can’t hurt anyone', ok: false }
	];

	function choose(r: number) {
		pick = r;
		phase = 'pick';
		shownCalc = true;
		placeAnswer = null;
	}
	function switchOn() {
		if (pick === null) return;
		phase = pick < a.amps ? 'popped' : 'running';
	}
	function simulateFault() {
		if (pick === null) return;
		if (pick === right) {
			if (a.kind === 'dc') phase = 'placement';
			else {
				phase = 'protected';
				ticks[round] = true;
			}
		} else phase = 'smoke';
	}
	function place(i: number) {
		placeAnswer = i;
		if (PLACES[i].ok) ticks[round] = true;
	}
	function goto(i: number) {
		round = i;
		pick = null;
		phase = 'pick';
		shownCalc = false;
		placeAnswer = null;
	}
	function next() {
		const n = ticks.findIndex((t) => !t);
		round = n === -1 ? round : n;
		pick = null;
		phase = 'pick';
		shownCalc = false;
		placeAnswer = null;
	}
	function newSet() {
		const r = makeRng(randomSeed());
		set = [...r.sample(MAINS_POOL, 4), r.pick(DC_POOL)];
		ticks = [false, false, false, false, false];
		round = 0;
		next();
	}
	$effect(() => {
		if (wired && allTicked) w.complete();
	});

	const outcome = $derived.by(() => {
		if (pick === null)
			return ticks[round]
				? { kind: 'good', text: `Done: ${right} A is the right fuse for this one.` }
				: { kind: 'info', text: 'Choose a fuse from the rack.' };
		if (phase === 'pick') return { kind: 'info', text: `${pick} A fuse fitted. Now switch on.` };
		if (phase === 'popped')
			return { kind: 'bad', text: `Pop! The ${pick} A fuse blew: the device needs ${fmtA(a.amps)} A just to run normally. Too small: pick again.` };
		if (phase === 'running')
			return { kind: 'info', text: `Running: ${fmtA(a.amps)} A flows, under the ${pick} A rating. Now see what happens when something goes wrong inside.` };
		if (phase === 'protected')
			return {
				kind: 'good',
				text: `A fault inside made ${fmtA(fault)} A flow, twice the fuse’s rating. The ${pick} A fuse blew within seconds and cut the power before the thin lead could get hot. Right fuse!`
			};
		if (phase === 'placement')
			return { kind: 'good', text: `A fault inside made ${fmtA(fault)} A flow, twice the fuse’s rating, and the ${pick} A fuse blew within seconds. One more question about DC leads:` };
		return {
			kind: 'bad',
			text:
				pick >= fault
					? `A fault inside makes ${fmtA(fault)} A flow, but a ${pick} A fuse never blows at that. The thin lead, chosen for a device that draws only about ${fmtA(a.amps)} A, overheats and starts to smoke. Too big: pick the lowest rating that still runs the device.`
					: `A fault inside makes ${fmtA(fault)} A flow: less than twice the ${pick} A rating. A fuse only blows fast on a big overload, so this one may hold for a long time, and meanwhile the thin lead, chosen for a device that draws only about ${fmtA(a.amps)} A, overheats. Too big: pick the lowest rating that still runs the device.`
		};
	});

	const leadHot = $derived(phase === 'smoke');
	const fuseBlown = $derived(phase === 'popped' || phase === 'protected' || phase === 'placement');
	const runningLamp = $derived(phase === 'running');
	/** split a name over at most two short lines for the drawing */
	function wrap(name: string, max = 17): string[] {
		const words = name.split(' ');
		const lines = [''];
		for (const word of words) {
			const cur = lines[lines.length - 1];
			if (!cur || (cur + ' ' + word).length <= max) lines[lines.length - 1] = cur ? cur + ' ' + word : word;
			else if (lines.length < 2) lines.push(word);
			else lines[1] += ' ' + word;
		}
		return lines;
	}
	const plugLabel = $derived(
		`Plug wiring: ${WIRES.map((x) => `${x.name} ${placed[x.id] ? `on ${placed[x.id]}` : 'not connected'}`).join(', ')}.`
	);
</script>

<div class="pb" style={wireVars}>
	<section class="stage">
		<h4 class="stage-h">1 · Wire the plug {#if wired}<span class="chip ok">done ✓</span>{/if}</h4>
		<div class="plugrow">
			<svg viewBox="0 0 220 250" class="plug" role="img" aria-label={plugLabel}>
				<rect x="20" y="10" width="180" height="230" rx="26" class="shell" />
				<!-- pins and terminals -->
				<rect x="98" y="24" width="24" height="34" rx="3" class="pin" />
				<circle cx="110" cy="80" r="9" class={['screw', held && 'target']} />
				<text x="126" y="84" class="tl">E</text>
				<rect x="50" y="104" width="22" height="22" rx="3" class="pin" />
				<circle cx="61" cy="146" r="9" class={['screw', held && 'target']} />
				<text x="76" y="151" class="tl">N</text>
				<rect x="148" y="94" width="22" height="22" rx="3" class="pin" />
				<rect x="150" y="118" width="18" height="40" rx="6" class={['fuse', wired && 'lit']} />
				<text x="172" y="137" class="ft fuse-l">fuse</text>
				<circle cx="159" cy="170" r="9" class={['screw', held && 'target']} />
				<text x="176" y="174" class="tl">L</text>
				<!-- cord grip and cable -->
				<rect x="86" y="206" width="48" height="12" rx="3" class="grip" />
				<rect x="96" y="218" width="28" height="30" class="cable" />
				<!-- wires -->
				{#each WIRES as x, i (x.id)}
					{const t = $derived(placed[x.id])}
					{const end = $derived(t === 'E' ? [110, 80] : t === 'L' ? [159, 170] : t === 'N' ? [61, 146] : [100 + i * 10, 184])}
					{const col = $derived(x.id === 'brown' ? BROWN : x.id === 'blue' ? BLUE : WIRE.earth)}
					<path d="M{100 + i * 10} 210 Q {100 + i * 10} {t ? 190 : 196} {end[0]} {end[1]}" class="halo" />
					<path d="M{100 + i * 10} 210 Q {100 + i * 10} {t ? 190 : 196} {end[0]} {end[1]}" fill="none" stroke={col} stroke-width="5" stroke-linecap="round" />
					{#if x.id === 'greenyellow'}
						<path d="M{100 + i * 10} 210 Q {100 + i * 10} {t ? 190 : 196} {end[0]} {end[1]}" fill="none" stroke={WIRE.stripe} stroke-width="5" stroke-dasharray="5 5" stroke-linecap="butt" />
					{/if}
					{#if held === x.id}<circle cx={end[0]} cy={end[1]} r="6" class="held" />{/if}
				{/each}
			</svg>
			<div class="plugctl">
				<p class="small"><b>Pick up a wire:</b></p>
				<div class="opts">
					{#each WIRES as x (x.id)}
						<button
							class={['btn', 'small', 'wire', x.id, held === x.id && 'primary']}
							disabled={placed[x.id] === x.goes}
							aria-pressed={held === x.id}
							onclick={() => (held = x.id)}
						>
							<span class="sw" aria-hidden="true"></span>{x.name}{placed[x.id] === x.goes ? ' ✓' : ''}
						</button>
					{/each}
				</div>
				<p class="small"><b>Connect it to:</b></p>
				<div class="opts">
					{#each TERMS as t (t.id)}
						<button class="btn small" onclick={() => connect(t.id)} disabled={!held}>{t.name}</button>
					{/each}
				</div>
				<p class={['small', 'msg', wired ? 'good' : 'info']} aria-live="polite">{plugMsg}</p>
			</div>
		</div>
	</section>

	<section class={['stage', !wired && 'locked']}>
		<h4 class="stage-h">2 · Choose the fuse <span class="muted small">{ticks.filter(Boolean).length} of 5 done</span></h4>
		{#if !wired}
			<p class="small muted">Wire the plug first.</p>
		{:else}
			<ol class="rounds" aria-label="Rounds">
				{#each set as item, i (i)}
					<li class={[i === round && 'now', ticks[i] && 'done']}>
						<button class="rb" onclick={() => goto(i)} aria-current={i === round}>
							<span aria-hidden="true">{ticks[i] ? '✓' : i + 1}</span>
							<span class="sr-only">Round {i + 1}: {item.name}{ticks[i] ? ', done' : ''}</span>
						</button>
					</li>
				{/each}
			</ol>

			<div class="card flat plate">
				<p class="eyebrow">Rating plate</p>
				<p><b><AbbrText text={a.name} /></b> · <span class="mono"><AbbrText text={a.plate} /></span></p>
				{#if a.kind === 'mains'}
					<p class="mono small">
						I = P ÷ V = {fmtW(a.watts ?? 0)} W ÷ {MAINS_V} V = {#if shownCalc}<b>{fmtA(ampsFor(a.watts ?? 0))} A</b>{:else}<b>?</b>{/if}
					</p>
				{:else}
					<p class="mono small">The plate already gives the current: up to <b>{fmtA(a.amps)} A</b> on transmit.</p>
				{/if}
			</div>

			<svg
				viewBox="0 0 480 130"
				role="img"
				aria-label="{a.kind === 'mains' ? 'Plug with a' : 'Power supply with two'} {pick ?? 'missing'} amp {a.kind === 'mains' ? 'fuse' : 'fuses, one in each lead'}, a lead, and the {a.name}. {outcome.text}"
			>
				{#if a.kind === 'mains'}
					<rect x="14" y="34" width="76" height="62" rx="12" class="shell" />
					<text x="52" y="28" class="tl2" text-anchor="middle">plug</text>
					<rect x="34" y="56" width="36" height="16" rx="5" class={['fuse', fuseBlown && 'blown']} />
					{#if fuseBlown}
						<path d="M38 64 h9 l3 -5 l3 10 l3 -5 h10" class="fw broken" />
					{:else if pick !== null}
						<line x1="38" y1="64" x2="66" y2="64" class="fw" />
					{/if}
					<text x="52" y="88" class="tl2" text-anchor="middle">{pick === null ? 'no fuse' : `${pick} A`}</text>
					<path d="M90 65 C 170 65, 200 100, 260 95 S 320 65, 340 65" class={['lead', leadHot && 'hot']} />
				{:else}
					<!-- DC: a fuse in each lead, at the supply end; one blowing is enough to cut the power -->
					<rect x="6" y="22" width="96" height="86" rx="6" class="shell" />
					<text x="54" y="16" class="tl2" text-anchor="middle">{DC_V} V supply</text>
					{#each [{ y: 36, sign: '+', blows: true }, { y: 78, sign: '−', blows: false }] as f (f.sign)}
						<text x="22" y={f.y + 13} class="tl2 sign" text-anchor="middle">{f.sign}</text>
						<rect x="34" y={f.y} width="36" height="16" rx="5" class={['fuse', f.blows && fuseBlown && 'blown']} />
						{#if f.blows && fuseBlown}
							<path d="M38 {f.y + 8} h9 l3 -5 l3 10 l3 -5 h10" class="fw broken" />
						{:else if pick !== null}
							<line x1="38" y1={f.y + 8} x2="66" y2={f.y + 8} class="fw" />
						{/if}
					{/each}
					<text x="52" y="69" class="tl2" text-anchor="middle">{pick === null ? 'no fuses' : `${pick} A each`}</text>
					<path d="M102 44 C 170 44, 200 88, 260 84 S 320 58, 340 58" class={['lead', leadHot && 'hot']} />
					<path d="M102 86 C 170 86, 200 106, 260 102 S 320 72, 340 72" class={['lead', leadHot && 'hot']} />
				{/if}
				<text x="225" y="118" class={['tl2', leadHot && 'badt']} text-anchor="middle">{leadHot ? 'lead overheating!' : 'thin lead'}</text>
				{#if leadHot}
					{#each [180, 225, 270] as x, i (x)}
						<circle cx={x} cy={84 - i * 2} r="7" class="smoke" style="animation-delay: {i * 0.35}s" />
						<circle cx={x + 6} cy={78 - i * 2} r="5" class="smoke" style="animation-delay: {i * 0.35 + 0.2}s" />
					{/each}
				{/if}
				<rect x="340" y="24" width="134" height="82" rx="8" class="dev" />
				{#each wrap(a.name.replace(/ \(.*\)$/, '')) as line, i (i)}
					<text x="407" y={46 + i * 17} class="tl2" text-anchor="middle">{line}</text>
				{/each}
				<circle cx="400" cy="86" r="7" class={['lamp', runningLamp && 'on']} />
				<text x="412" y="90" class="tl2">{runningLamp ? 'on' : 'off'}</text>
			</svg>

			<div class="rack">
				<span class="small"><b>Fuse rack:</b></span>
				{#each ratings as r (r)}
					<button class={['btn', 'small', 'mono', pick === r && 'primary']} aria-pressed={pick === r} onclick={() => choose(r)} disabled={ticks[round]}>{r} A</button>
				{/each}
			</div>
			<div class="row" style="--gap: 0.5rem">
				<button class="btn small" onclick={switchOn} disabled={pick === null || phase !== 'pick'}>Switch on</button>
				<button class="btn small" onclick={simulateFault} disabled={phase !== 'running'}>Simulate a fault</button>
				{#if ticks[round] && !allTicked}<button class="btn small primary" onclick={next}>Next appliance →</button>{/if}
				{#if allTicked}<button class="btn small" onclick={newSet}>New set of appliances</button>{/if}
			</div>
			<p class={['small', 'msg', outcome.kind]} aria-live="polite"><AbbrText text={outcome.text} /></p>
			{#if phase === 'placement'}
				<div class="place">
					<p class="small"><b><AbbrText text="Where should the fuses go on a DC power lead?" /></b></p>
					<div class="opts col">
						{#each PLACES as p, i (i)}
							<button
								class={['btn', 'small', placeAnswer === i && (p.ok ? 'ok' : 'primary')]}
								onclick={() => place(i)}
								disabled={ticks[round]}>{p.text}</button
							>
						{/each}
					</div>
					{#if placeAnswer !== null}
						<p class={['small', 'msg', PLACES[placeAnswer].ok ? 'good' : 'bad']} aria-live="polite">
							{PLACES[placeAnswer].ok
								? 'Yes: a fuse right at the supply protects the whole length of the lead, and fusing both leads covers a fault on either side.'
								: 'No. A fuse only protects the wire on the far side of it, so put it at the supply end, and fuse both leads. A battery or big supply can push hundreds of amps into a short: a fire risk.'}
						</p>
					{/if}
				</div>
			{/if}
			{#if allTicked}<p class="small good-t">All five fused correctly. Lowest rating that still runs the device: that is the rule.</p>{/if}
		{/if}
	</section>
</div>

<style>
	.stage {
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		padding: 0.7rem 0.85rem;
		margin-bottom: 0.75rem;
	}
	.stage.locked {
		opacity: 0.7;
	}
	.stage-h {
		margin: 0 0 0.5rem;
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}
	.plugrow {
		display: grid;
		grid-template-columns: 220px 1fr;
		gap: 1rem;
		align-items: start;
	}
	.plug {
		width: 100%;
		max-width: 220px;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.plugctl p {
		margin: 0.2rem 0;
	}
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin-bottom: 0.4rem;
	}
	.opts.col {
		flex-direction: column;
		align-items: flex-start;
	}
	.wire .sw {
		display: inline-block;
		width: 14px;
		height: 8px;
		border-radius: 3px;
		margin-right: 0.35rem;
		border: 1px solid var(--line-strong);
	}
	.wire.brown .sw {
		background: var(--wire-live);
	}
	.wire.blue .sw {
		background: var(--wire-neutral);
	}
	.wire.greenyellow .sw {
		background: repeating-linear-gradient(90deg, var(--wire-earth) 0 4px, var(--wire-stripe) 4px 8px);
	}
	.shell {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.pin {
		fill: #c9a227;
		stroke: var(--line-strong);
	}
	.screw {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.screw.target {
		stroke: var(--accent);
		stroke-width: 3;
	}
	.tl {
		font: 800 15px var(--font-sans);
		fill: var(--ink);
	}
	.ft.fuse-l {
		font-size: 10px;
	}
	.ft,
	.tl2 {
		font: 600 11px var(--font-sans);
		fill: var(--ink-2);
	}
	.tl2.sign {
		font-size: 16px;
		font-weight: 800;
	}
	.badt {
		fill: var(--bad);
		font-weight: 800;
	}
	.fuse {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.fuse.lit {
		fill: var(--accent-soft);
		stroke: var(--accent);
		stroke-width: 2.5;
	}
	.fuse.blown {
		fill: var(--bad-soft);
		stroke: var(--bad);
	}
	.fw {
		stroke: var(--ink);
		stroke-width: 1.5;
		fill: none;
	}
	.fw.broken {
		stroke: var(--bad);
		stroke-width: 2;
	}
	.grip {
		fill: var(--ink-2);
		opacity: 0.6;
	}
	.cable {
		fill: var(--surface-3);
		stroke: var(--line-strong);
	}
	.halo {
		fill: none;
		stroke: var(--line-strong);
		stroke-width: 7;
		stroke-linecap: round;
	}
	.held {
		fill: none;
		stroke: var(--accent);
		stroke-width: 2.5;
	}
	.msg {
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
		margin: 0.4rem 0;
		background: var(--surface-2);
	}
	.msg.info {
		background: var(--info-soft);
	}
	.msg.good {
		background: var(--ok-soft);
	}
	.msg.bad {
		background: var(--bad-soft);
	}
	.good-t {
		color: var(--ok);
		font-weight: 600;
	}
	.rounds {
		list-style: none;
		display: flex;
		gap: 0.35rem;
		padding: 0;
		margin: 0 0 0.5rem;
	}
	.rounds li {
		margin: 0;
	}
	.rb {
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		font: 700 0.85rem var(--font-sans);
		cursor: pointer;
	}
	.rounds li.now .rb {
		border-color: var(--accent);
		box-shadow: 0 0 0 2px var(--accent-soft);
	}
	.rounds li.done .rb {
		background: var(--ok-soft);
		color: var(--ok);
		border-color: transparent;
	}
	.plate {
		padding: 0.5rem 0.8rem;
		margin-bottom: 0.5rem;
	}
	.plate p {
		margin: 0 0 0.2rem;
	}
	svg:not(.plug) {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		margin: 0.4rem 0;
	}
	.lead {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 5;
		stroke-linecap: round;
	}
	.lead.hot {
		stroke: var(--bad);
		stroke-width: 6;
	}
	.smoke {
		fill: var(--muted);
		opacity: 0;
		animation: smoke 1.6s ease-out infinite;
	}
	@keyframes smoke {
		0% {
			opacity: 0.6;
			transform: translateY(0);
		}
		100% {
			opacity: 0;
			transform: translateY(-40px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.smoke {
			animation: none;
			opacity: 0.45;
		}
	}
	.dev {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.lamp {
		fill: var(--surface-3);
		stroke: var(--line-strong);
	}
	.lamp.on {
		fill: var(--ok);
	}
	.rack {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		align-items: center;
		margin: 0.4rem 0;
	}
	.place {
		margin-top: 0.4rem;
	}
	.place .btn {
		white-space: normal;
		text-align: left;
	}
	@media (max-width: 640px) {
		.plugrow {
			grid-template-columns: 1fr;
		}
		.plug {
			max-width: 200px;
			margin: 0 auto;
			display: block;
		}
		.tl2 {
			font-size: 14px;
		}
	}
</style>
