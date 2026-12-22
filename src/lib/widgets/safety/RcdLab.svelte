<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { RCD_MA } from '#lib/content/data/safety-shock';
	import { WIRE, wireVars } from '#lib/content/data/safety-fuses';

	const w = useWidget();
	type Person = 'none' | 'case' | 'ln';

	let rcd = $state(true);
	let earthOk = $state(true);
	let fault = $state(false);
	let person = $state<Person>('none');
	let on = $state(false);
	let tested = $state(false);

	interface Outcome {
		/** the ammeter line: what flows now, or what the RCD saw just before it tripped */
		meter: string;
		rcd: 'none' | 'on' | 'tripped';
		fuse: 'ok' | 'blown';
		person: 'none' | 'safe' | 'cut' | 'jolt' | 'danger';
		caseLive: boolean;
		faultToEarth: boolean;
		leakCase: boolean;
		leakLN: boolean;
		msg: string;
	}

	/** Device draws 1.00 A. A person in the circuit carries about 50 mA (230 V through roughly 4 600 Ω). */
	function evaluate(): Outcome {
		if (tested && rcd)
			return {
				meter: 'Live 0 A · Neutral 0 A (tripped)',
				rcd: 'tripped',
				fuse: 'ok',
				person: person === 'none' ? 'none' : 'safe',
				caseLive: false,
				faultToEarth: false,
				leakCase: false,
				leakLN: false,
				msg: `The TEST button lets a small current (about ${RCD_MA} mA) bypass the RCD on purpose, so live and neutral no longer match. It tripped and the power is off: this RCD works. Do this at least twice a year.`
			};
		if (fault && earthOk)
			return {
				meter: 'Live: hundreds of amps to earth for an instant, then 0 A (fuse blown)',
				rcd: rcd ? 'tripped' : 'none',
				fuse: 'blown',
				person: person === 'none' ? 'none' : person === 'ln' ? 'cut' : 'safe',
				caseLive: false,
				faultToEarth: true,
				leakCase: false,
				leakLN: false,
				msg: `The earth wire gave the fault an easy path, so a huge current flowed and the fuse blew at once${rcd ? ' (the RCD tripped too)' : ''}. The case never became dangerous. This is the job of the earth wire and the fuse together.${person === 'ln' ? ' Hands on live and neutral could still get a shock in the instant before the power was cut: never touch live parts.' : ''}`
			};
		const leakEarth = fault && !earthOk && person === 'case' ? 50 : 0;
		const leakLN = person === 'ln' ? 50 : 0;
		const live = 1000 + leakEarth + leakLN;
		const neutral = 1000 + leakLN;
		const diff = live - neutral;
		const trips = rcd && diff >= RCD_MA;
		const amps = (mA: number) => `${(mA / 1000).toFixed(3)} A`;
		const reading = `Live ${amps(live)} · Neutral ${amps(neutral)} · Difference ${diff} mA`;
		const base = { meter: reading, fuse: 'ok' as const, faultToEarth: false };
		if (trips)
			return {
				...base,
				meter: `Just before it tripped: ${reading}. Now 0 A.`,
				rcd: 'tripped',
				person: 'jolt',
				caseLive: false,
				leakCase: true,
				leakLN: false,
				msg: '50 mA escaped through the person to earth, so live and neutral no longer matched. The RCD cut the power in a fraction of a second: a nasty jolt, but over before it could stop the heart.'
			};
		if (leakLN)
			return {
				...base,
				rcd: rcd ? 'on' : 'none',
				person: 'danger',
				caseLive: fault && !earthOk,
				leakCase: false,
				leakLN: true,
				msg: rcd
					? 'Current goes in on live, through the person, and back on neutral. Live and neutral still match, so the RCD sees nothing wrong: it can’t tell you from a lamp. The 13 A fuse doesn’t notice an extra 50 mA either. Only switching off protects you here.'
					: 'Current goes in on live, through the person and back on neutral. The 13 A fuse doesn’t notice an extra 50 mA. Only switching off protects you here.'
			};
		if (leakEarth)
			return {
				...base,
				rcd: 'none',
				person: 'danger',
				caseLive: true,
				leakCase: true,
				leakLN: false,
				msg: 'With the earth wire broken, the fault made the whole case live. 50 mA flows through the person to earth and keeps flowing: the 13 A fuse sees only 1.05 A and holds. Fuses protect cables, not people.'
			};
		const caseLive = fault && !earthOk;
		return {
			...base,
			rcd: rcd ? 'on' : 'none',
			person: person === 'none' ? 'none' : 'safe',
			caseLive,
			leakCase: false,
			leakLN: false,
			msg: caseLive
				? 'The case is now LIVE at 230 V, and nothing has noticed: no current is escaping yet. It is a trap waiting for the next person who touches it.'
				: !earthOk
					? `No fault yet, so the case is not live${person === 'case' ? ' and touching it does no harm, for now' : ' and the appliance works'}. But the earth wire is broken, and nothing tells you: the next fault would make the whole case live.`
					: person === 'case'
						? 'Nothing is wrong, so the case is at earth potential and safe to touch. The appliance just works.'
						: 'Everything normal: 1 A goes out on live and the same 1 A comes back on neutral.'
		};
	}

	const out = $derived(on ? evaluate() : null);
	const powered = $derived(!!out && out.rcd !== 'tripped' && out.fuse !== 'blown');

	function set(fn: () => void) {
		fn();
		on = false;
		tested = false;
	}
	function switchOn() {
		tested = false;
		on = true;
		check();
	}
	function test() {
		tested = true;
		check();
	}

	const MISSIONS = [
		{
			id: 'nofuse',
			text: 'Live wire touching the case, earth wire broken, no RCD, someone touches the case. Switch on: does the fuse save them?',
			test: (o: Outcome) => !rcd && fault && !earthOk && person === 'case' && o.person === 'danger'
		},
		{ id: 'rcd', text: 'Same fault, same person: now fit an RCD and switch on again.', test: (o: Outcome) => rcd && fault && !earthOk && person === 'case' && o.rcd === 'tripped' },
		{
			id: 'earth',
			text: 'No RCD, but mend the earth wire. Switch on with the fault: what clears it now?',
			test: (o: Outcome) => !rcd && fault && earthOk && o.fuse === 'blown'
		},
		{ id: 'blind', text: 'Find the shock that an RCD can’t see.', test: (o: Outcome) => rcd && person === 'ln' && o.rcd === 'on' && o.person === 'danger' },
		{ id: 'test', text: 'Press the RCD’s TEST button while the power is on.', test: (o: Outcome) => tested && rcd && o.rcd === 'tripped' }
	];
	let achieved = $state<Record<string, boolean>>({});
	function check() {
		const o = evaluate();
		for (const m of MISSIONS) if (!achieved[m.id] && m.test(o)) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	}

	const BROWN = WIRE.live;
	const BLUE = WIRE.neutral;
	const label = $derived(
		out
			? `Switched on. RCD ${out.rcd}, fuse ${out.fuse}, person ${out.person}. ${out.msg}`
			: `Circuit: supply, ${rcd ? 'RCD' : 'no RCD'}, 13 amp fuse, appliance with a metal case, earth wire ${earthOk ? 'connected' : 'broken'}${fault ? ', live wire touching the case' : ''}. Switched off.`
	);
</script>

<div class="rl" style={wireVars}>
	<div class="controls">
		<fieldset>
			<legend class="small"><Abbr t="RCD" /> in the fuse box</legend>
			<div class="opts">
				<button class={['btn', 'small', rcd && 'primary']} aria-pressed={rcd} onclick={() => set(() => (rcd = true))}>Fitted</button>
				<button class={['btn', 'small', !rcd && 'primary']} aria-pressed={!rcd} onclick={() => set(() => (rcd = false))}>None</button>
			</div>
		</fieldset>
		<fieldset>
			<legend class="small">Earth wire to the metal case</legend>
			<div class="opts">
				<button class={['btn', 'small', earthOk && 'primary']} aria-pressed={earthOk} onclick={() => set(() => (earthOk = true))}>Connected</button>
				<button class={['btn', 'small', !earthOk && 'primary']} aria-pressed={!earthOk} onclick={() => set(() => (earthOk = false))}>Broken</button>
			</div>
		</fieldset>
		<fieldset>
			<legend class="small">Fault</legend>
			<div class="opts">
				<button class={['btn', 'small', !fault && 'primary']} aria-pressed={!fault} onclick={() => set(() => (fault = false))}>None</button>
				<button class={['btn', 'small', fault && 'primary']} aria-pressed={fault} onclick={() => set(() => (fault = true))}>Live wire touches the case</button>
			</div>
		</fieldset>
		<fieldset>
			<legend class="small">A person</legend>
			<div class="opts">
				<button class={['btn', 'small', person === 'none' && 'primary']} aria-pressed={person === 'none'} onclick={() => set(() => (person = 'none'))}>Not touching</button>
				<button class={['btn', 'small', person === 'case' && 'primary']} aria-pressed={person === 'case'} onclick={() => set(() => (person = 'case'))}>Hand on the case, feet on the floor</button>
				<button class={['btn', 'small', person === 'ln' && 'primary']} aria-pressed={person === 'ln'} onclick={() => set(() => (person = 'ln'))}>One hand on live, one on neutral, standing on a rubber mat</button>
			</div>
		</fieldset>
		<div class="row" style="--gap: 0.5rem">
			<button class="btn primary" onclick={switchOn}>{on ? 'Switch on again' : 'Switch on'}</button>
			{#if rcd}<button class="btn small" onclick={test} disabled={!powered} title={powered ? 'Press the RCD’s test button' : 'Needs the power on'}><span><AbbrText text="Press TEST on the RCD" interactive={false} /></span></button>{/if}
		</div>
	</div>

	<svg viewBox="0 0 480 236" role="img" aria-label={label}>
		<!-- supply -->
		<rect x="6" y="24" width="44" height="122" rx="6" class="box" />
		<text x="28" y="80" class="lbl" text-anchor="middle">230 V</text>
		<text x="28" y="94" class="tiny-t" text-anchor="middle">supply</text>

		<!-- wires: live (brown) and neutral (blue), each with an outline so they read on any background -->
		<polyline points="50,46 300,46 300,66" class="halo" />
		<polyline points="300,104 300,124 50,124" class="halo" />
		<polyline points="50,46 300,46 300,66" fill="none" stroke={BROWN} stroke-width="3.5" />
		<polyline points="300,104 300,124 50,124" fill="none" stroke={BLUE} stroke-width="3.5" />
		<text x="56" y="40" class="wl" fill={BROWN}>L</text>
		<text x="146" y="64" class="wl" fill={BROWN}>live</text>
		<text x="56" y="140" class="wl" fill={BLUE}>N</text>
		<text x="146" y="140" class="wl" fill={BLUE}>neutral</text>

		<!-- RCD -->
		<rect x="74" y="20" width="66" height="130" rx="6" class={['box', 'rcd', !rcd && 'absent', out?.rcd === 'tripped' && 'tripped']} />
		{#if rcd}
			<text x="107" y="78" class="lbl" text-anchor="middle">RCD</text>
			<text x="107" y="92" class="tiny-t" text-anchor="middle">compares</text>
			<text x="107" y="103" class="tiny-t" text-anchor="middle">L and N</text>
			{#if out?.rcd === 'tripped'}<text x="107" y="118" class="bad-t" text-anchor="middle">TRIPPED</text>{/if}
		{:else}
			<text x="107" y="90" class="tiny-t" text-anchor="middle">no RCD</text>
		{/if}

		<!-- fuse -->
		<rect x="166" y="39" width="40" height="14" rx="3" class={['fuse', out?.fuse === 'blown' && 'blown']} />
		{#if out?.fuse === 'blown'}
			<path d="M172 46 h10 l3 -5 l3 10 l3 -5 h9" class="fuse-wire broken" />
			<text x="204" y="68" class="bad-t" text-anchor="middle">BLOWN</text>
		{:else}
			<line x1="170" y1="46" x2="202" y2="46" class="fuse-wire" />
		{/if}
		<text x="186" y="32" class="tiny-t" text-anchor="middle">13 A fuse</text>

		<!-- appliance -->
		<rect x="240" y="16" width="116" height="138" rx="8" class={['metal', out?.caseLive && 'live']} />
		<path d="M300 66 l-7 4 l14 6 l-14 6 l14 6 l-14 6 l14 6 l-7 4" class="load" />
		<text x="314" y="88" class="tiny-t">load</text>
		<text x="314" y="100" class="tiny-t">1 A</text>
		<text x="298" y="146" class="tiny-t" text-anchor="middle">metal case</text>
		{#if out?.caseLive}<text x="270" y="35" class="bad-t">case LIVE!</text>{/if}
		{#if fault}
			<path d="M262 46 l6 -8 l-8 -4 l8 -6 l-4 -12" class="fault" />
			<text x="240" y="10" class="bad-t">fault: live touches the case</text>
		{/if}

		<!-- earth wire (green/yellow) -->
		{#if earthOk}
			<polyline points="262,154 262,196 196,196" class="halo" />
			<polyline points="262,154 262,196 196,196" class="ew-g" />
			<polyline points="262,154 262,196 196,196" class="ew-y" />
		{:else}
			<polyline points="262,154 262,196 240,196" class="halo" />
			<polyline points="262,154 262,196 240,196" class="ew-g" />
			<polyline points="262,154 262,196 240,196" class="ew-y" />
			<polyline points="222,196 196,196" class="halo" />
			<polyline points="222,196 196,196" class="ew-g" />
			<polyline points="222,196 196,196" class="ew-y" />
			<text x="231" y="186" class="bad-t" text-anchor="middle">broken</text>
		{/if}
		<text x="268" y="176" class="tiny-t">earth wire</text>
		<line x1="196" y1="196" x2="196" y2="208" class="gnd" />
		<line x1="184" y1="208" x2="208" y2="208" class="gnd" />
		<line x1="188" y1="213" x2="204" y2="213" class="gnd" />
		<line x1="192" y1="218" x2="200" y2="218" class="gnd" />
		<text x="196" y="232" class="tiny-t" text-anchor="middle">earth</text>
		{#if out?.faultToEarth}
			<polyline points="262,46 262,30 250,30 250,154 262,154 262,196 196,196" class="flow fault-flow" />
			<text x="300" y="214" class="bad-t" text-anchor="middle">huge fault current</text>
		{/if}

		<!-- load current -->
		{#if powered}
			<polyline points="50,46 300,46 300,124 50,124" class="flow load-flow" />
		{/if}

		<!-- person -->
		{#if person !== 'none'}
			{#if person === 'ln'}
				<line x1="356" y1="46" x2="392" y2="46" stroke={BROWN} stroke-width="3.5" />
				<line x1="356" y1="124" x2="392" y2="124" stroke={BLUE} stroke-width="3.5" />
				<text x="372" y="40" class="tiny-t" text-anchor="middle">bare</text>
			{/if}
			<circle cx="440" cy="40" r="12" class="person" />
			<line x1="440" y1="52" x2="440" y2="130" class="limb" />
			<line x1="440" y1="130" x2="427" y2="196" class="limb" />
			<line x1="440" y1="130" x2="453" y2="196" class="limb" />
			{#if person === 'case'}
				<line x1="440" y1="70" x2="358" y2="92" class="limb" />
				<line x1="440" y1="70" x2="456" y2="112" class="limb" />
				<rect x="404" y="198" width="72" height="8" class="floor" />
				<text x="440" y="220" class="tiny-t" text-anchor="middle">floor (to earth)</text>
			{:else}
				<line x1="440" y1="66" x2="394" y2="46" class="limb" />
				<line x1="440" y1="72" x2="394" y2="124" class="limb" />
				<rect x="404" y="198" width="72" height="8" rx="2" class="mat" />
				<text x="440" y="220" class="tiny-t" text-anchor="middle">rubber mat</text>
			{/if}
			{#if out?.leakCase}
				<polyline points="358,92 440,70 440,130 427,196" class={['flow', 'leak', out.person === 'jolt' && 'brief']} />
			{/if}
			{#if out?.leakLN && powered}
				<polyline points="394,46 440,66 440,72 394,124" class="flow leak" />
			{/if}
			{#if out?.person === 'danger'}<text x="440" y="18" class="bad-t" text-anchor="middle">50 mA!</text>{/if}
		{:else}
			<text x="440" y="120" class="tiny-t" text-anchor="middle">nobody</text>
			<text x="440" y="132" class="tiny-t" text-anchor="middle">touching</text>
		{/if}
	</svg>

	<div class="status" aria-live="polite">
		{#if out}
			<div class="chips">
				<span class={['chip', out.rcd === 'tripped' ? 'accent' : '']}><Abbr t="RCD" />: {out.rcd === 'none' ? 'not fitted' : out.rcd === 'on' ? 'on' : 'TRIPPED in a fraction of a second'}</span>
				<span class={['chip', out.fuse === 'blown' ? 'accent' : '']}>Fuse: {out.fuse === 'ok' ? 'OK' : 'BLOWN'}</span>
				<span class={['chip', out.person === 'danger' ? 'bad' : out.person === 'jolt' || out.person === 'cut' ? 'accent' : 'ok']}>
					Person: {out.person === 'none' ? 'nobody touching' : out.person === 'safe' ? '0 mA, safe' : out.person === 'cut' ? '0 mA now: the power is cut' : out.person === 'jolt' ? '50 mA for a split second' : '50 mA and still flowing: DANGER'}
				</span>
			</div>
			<p class="mono small meter">{out.meter}</p>
			<p class={['small', 'msg', out.person === 'danger' || out.caseLive ? 'bad' : (earthOk || !powered) && 'good']}><AbbrText text={out.msg} /></p>
		{:else}
			<p class="small muted msg">Set up the situation, then press <b>Switch on</b>.</p>
		{/if}
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> <AbbrText text={m.text} /></li>
		{/each}
	</ul>
</div>

<style>
	.rl {
		display: grid;
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.2fr);
		gap: 0.5rem 1.25rem;
		grid-template-areas: 'controls svg' 'status status' 'missions missions';
	}
	.controls {
		grid-area: controls;
		display: grid;
		gap: 0.5rem;
		align-content: start;
	}
	.controls .btn {
		white-space: normal;
		text-align: left;
	}
	svg {
		grid-area: svg;
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		align-self: start;
	}
	.status {
		grid-area: status;
	}
	.missions {
		grid-area: missions;
		list-style: none;
		padding: 0;
		margin: 0.5rem 0 0.25rem;
		display: grid;
		gap: 0.3rem;
	}
	.missions li.done {
		color: var(--ok);
		font-weight: 600;
	}
	fieldset {
		border: 0;
		margin: 0;
		padding: 0;
	}
	legend {
		font-weight: 700;
		margin-bottom: 0.2rem;
		padding: 0;
	}
	.opts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.box {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 1.5;
	}
	.box.rcd {
		stroke: var(--ink-2);
	}
	.box.absent {
		fill: none;
		stroke-dasharray: 4 4;
		stroke: var(--muted);
	}
	.box.tripped {
		fill: var(--accent-soft);
		stroke: var(--accent);
	}
	.halo {
		fill: none;
		stroke: var(--line-strong);
		stroke-width: 6;
	}
	.lbl {
		font: 800 13px var(--font-sans);
		fill: var(--ink);
	}
	.tiny-t {
		font: 600 10.5px var(--font-sans);
		fill: var(--ink-2);
	}
	.wl {
		font: 700 10.5px var(--font-sans);
	}
	.bad-t {
		font: 800 10.5px var(--font-sans);
		fill: var(--bad);
	}
	.fuse {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.fuse.blown {
		fill: var(--accent-soft);
		stroke: var(--accent);
	}
	.fuse-wire {
		stroke: var(--ink);
		stroke-width: 1.5;
		fill: none;
	}
	.fuse-wire.broken {
		stroke: var(--bad);
	}
	.metal {
		fill: var(--surface-3);
		fill-opacity: 0.5;
		stroke: var(--ink-2);
		stroke-width: 3;
	}
	.metal.live {
		stroke: var(--bad);
		fill: var(--bad-soft);
		fill-opacity: 1;
	}
	.load {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2;
	}
	.fault {
		fill: none;
		stroke: var(--bad);
		stroke-width: 2.5;
	}
	.ew-g {
		fill: none;
		stroke: var(--wire-earth);
		stroke-width: 3.5;
	}
	.ew-y {
		fill: none;
		stroke: var(--wire-stripe);
		stroke-width: 3.5;
		stroke-dasharray: 6 6;
	}
	.gnd {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.flow {
		fill: none;
		stroke-width: 3;
		stroke-dasharray: 6 8;
		stroke-linecap: round;
		animation: flow 0.7s linear infinite;
	}
	.load-flow {
		stroke: var(--series);
		stroke-width: 2;
		opacity: 0.9;
	}
	.fault-flow {
		stroke: var(--bad);
		stroke-width: 4;
	}
	.leak {
		stroke: var(--bad);
	}
	.leak.brief {
		animation: flow 0.7s linear infinite, fade 1.2s forwards;
	}
	@keyframes flow {
		to {
			stroke-dashoffset: -14;
		}
	}
	@keyframes fade {
		to {
			opacity: 0.15;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flow {
			animation: none;
		}
	}
	.person {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 2.5;
	}
	.limb {
		stroke: var(--ink-2);
		stroke-width: 6;
		stroke-linecap: round;
		opacity: 0.6;
	}
	.floor {
		fill: var(--surface-3);
		stroke: var(--line-strong);
	}
	.mat {
		fill: var(--ink-2);
		opacity: 0.8;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-top: 0.5rem;
	}
	.meter {
		margin: 0.4rem 0 0.2rem;
	}
	.msg {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.3rem 0;
		background: var(--surface-2);
	}
	.msg.good {
		background: var(--ok-soft);
	}
	.msg.bad {
		background: var(--bad-soft);
	}
	@media (max-width: 640px) {
		.rl {
			grid-template-columns: 1fr;
			grid-template-areas: 'controls' 'svg' 'status' 'missions';
		}
	}
</style>
