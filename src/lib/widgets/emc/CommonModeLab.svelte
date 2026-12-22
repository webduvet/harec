<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import { cmLevels, cmSolved, cmApplies, CM_NA, CM_QUIET, CM_BURN, type CmSetup, type CmFix } from '#lib/waves/emc-models';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();
	const narrow = useNarrow();
	const SETUPS: { id: CmSetup; label: string; story: string }[] = [
		{ id: 'dipole', label: '1. Dipole, coax straight on', story: 'Starting point: a dipole on a mast, fed with coax joined straight to the wire, with no balun.' },
		{ id: 'efhw', label: '2. End-fed by the window', story: 'Starting point: an end-fed half-wave wire, fed right outside the shack window, with no RF earth.' },
		{ id: 'ladder', label: '3. Ladder line by the gutter', story: 'Starting point: a dipole fed with ladder line that runs down beside the metal gutter and downpipe.' }
	];
	const FIXES: { id: CmFix; label: string }[] = [
		{ id: 'balun', label: '1:1 current balun at the feed point' },
		{ id: 'rfEarth', label: 'RF earth at the end-fed, bonded to the house earth' },
		{ id: 'reroute', label: 'Re-route the ladder line away from metal' },
		{ id: 'choke', label: 'Ferrite choke where the feeder enters the house' },
		{ id: 'braid', label: 'Earth the coax braid where it enters the house' },
		{ id: 'ferrites', label: 'Ferrite rings on the PC and speaker leads' }
	];

	let setup = $state<CmSetup>('dipole');
	let fixes = $state<Record<CmSetup, Partial<Record<CmFix, boolean>>>>({ dipole: {}, efhw: {}, ladder: {} });
	let note = $state<string | null>(null);

	const on = $derived(fixes[setup]);
	const s = $derived(cmLevels(setup, on));
	const solved = $derived(cmSolved(s));
	const active = (f: CmFix) => !!on[f] && cmApplies(f, setup);

	function toggle(f: CmFix) {
		if (!cmApplies(f, setup)) {
			note = CM_NA[f][setup] ?? null;
			return;
		}
		note = null;
		fixes[setup][f] = !fixes[setup][f];
	}
	function pick(id: CmSetup) {
		setup = id;
		note = null;
	}

	let achieved = $state<Partial<Record<CmSetup, boolean>>>({});
	$effect(() => {
		if (solved && !achieved[setup]) achieved[setup] = true;
		if (SETUPS.every((x) => achieved[x.id])) w.complete();
	});

	const status = $derived.by(() => {
		if (solved)
			return {
				kind: 'good',
				text: 'Sorted: hardly any common-mode current on the feeder, so it no longer radiates, and the shack is quiet. The signal inside the feeder is untouched: the antenna still gets its 100 W.'
			};
		if (s.in < CM_QUIET)
			return {
				kind: 'warn',
				text: 'The shack is quiet now, but the feeder outside is still carrying common-mode current and radiating, so the neighbours may still suffer. Stop it where it starts, at the antenna end.'
			};
		const probs = [!s.pc && 'your mouse freezes', !s.speakers && 'the speakers buzz', !s.mic && 'the microphone gives RF burns'].filter(Boolean);
		if (active('ferrites') && s.pc)
			return {
				kind: 'warn',
				text: `The ferrites made your PC and speakers tougher, but the current is still there: ${s.mic ? 'the feeder is still radiating' : 'the microphone still bites and the feeder still radiates'}.`
			};
		return { kind: 'bad', text: `Common-mode current is riding on the outside of the feeder into the shack: ${probs.join(', ')}.` };
	});

	// ── scene geometry ──
	const ENTRY = { x: 232, y: 236 };
	const RIG = { x: 160, y: 228 };
	const feedPath = $derived.by(() => {
		if (setup === 'dipole') return `M500 66 L500 252 L262 252 Q246 252 246 ${ENTRY.y} L${ENTRY.x} ${ENTRY.y}`;
		if (setup === 'efhw') return `M272 166 L272 ${ENTRY.y} L${ENTRY.x} ${ENTRY.y}`;
		return active('reroute') ? `M500 66 L330 150 L270 ${ENTRY.y} L${ENTRY.x} ${ENTRY.y}` : `M500 66 L252 122 L246 128 L246 ${ENTRY.y} L${ENTRY.x} ${ENTRY.y}`;
	});
	const insidePath = `M${ENTRY.x} ${ENTRY.y} L${RIG.x + 22} ${ENTRY.y}`;
	const shackLeads = [`M${RIG.x - 22} 232 L104 232`, `M${RIG.x + 8} 218 Q190 190 204 202`, `M80 232 L58 232`];
	const band = (level: number) => Math.max(0, Math.min(22, 2.4 * level));
	const meter = (level: number) => Math.min(100, (level / 10) * 100);
	const aria = $derived(
		`${SETUPS.find((x) => x.id === setup)!.story} Common-mode current on the feeder outside: ${s.out.toFixed(1)}; reaching the shack: ${s.in.toFixed(1)} (relative units). PC ${s.pc ? 'fine' : 'freezing'}, speakers ${s.speakers ? 'fine' : 'buzzing'}, microphone ${s.mic ? 'fine' : 'giving RF burns'}.`
	);
</script>

<div class="cm">
	<div class="row setups" style="--gap: 0.4rem" role="group" aria-label="Station setup">
		{#each SETUPS as x (x.id)}
			<button class={['btn', 'small', setup === x.id && 'primary']} aria-pressed={setup === x.id} onclick={() => pick(x.id)}>
				{achieved[x.id] ? '✓ ' : ''}{x.label}
			</button>
		{/each}
	</div>
	<p class="small story"><AbbrText text={SETUPS.find((x) => x.id === setup)!.story} /></p>

	<div class="scene">
		<svg class="mag-svg" viewBox="0 0 200 72" role="img" aria-label={setup === 'ladder' ? 'Close-up of ladder line: two wires carrying equal and opposite currents, which cancel. Metal close by spoils the balance.' : 'Close-up of coax: inside, the signal pair flows both ways and cancels; outside the braid, common-mode current radiates.'}>
			<defs>
				<marker id="cm-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" class="arr-sig" /></marker>
				<marker id="cm-arr2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" class="arr-cm" /></marker>
			</defs>
			<rect x="1" y="1" width="198" height="70" rx="6" class="mag-bg" />
			{#if setup === 'ladder'}
				<text x="9" y="15" class="mag-h">ladder line, close up</text>
				<line x1="9" y1="25" x2="191" y2="25" class="wire-in" />
				<line x1="9" y1="39" x2="191" y2="39" class="wire-in" />
				<path d="M55 25 h40" class="sig" marker-end="url(#cm-arr)" />
				<path d="M95 39 h-40" class="sig" marker-end="url(#cm-arr)" />
				<text x="9" y="55" class="mag-t">two wires, equal and opposite: cancels</text>
				<text x="9" y="67" class="mag-t">metal close by spoils the balance</text>
			{:else}
				<text x="9" y="15" class="mag-h">coax, close up</text>
				<rect x="9" y="27" width="182" height="14" class="braid" />
				<line x1="9" y1="34" x2="191" y2="34" class="wire-in" />
				<path d="M29 34 h32" class="sig" marker-end="url(#cm-arr)" />
				<path d="M61 30 h-32" class="sig" marker-end="url(#cm-arr)" />
				<path d="M107 22 h36" class="cmx" marker-end="url(#cm-arr2)" />
				<text x="147" y="25" class="mag-t2">outside</text>
				<text x="9" y="55" class="mag-t"><tspan class="blue">inside:</tspan> the signal pair, cancels</text>
				<text x="9" y="67" class="mag-t"><tspan class="orange">outside:</tspan> common mode, radiates</text>
			{/if}
		</svg>
		<svg class="scene-svg" viewBox="0 0 600 300" role="img" aria-label={aria}>
			<!-- house -->
			<path d="M14 124 L125 86 L236 124 Z" class="roof" />
			<rect x="22" y="124" width="210" height="136" class="house" />
			<text x="30" y={narrow.on ? 148 : 142} class="tag">your shack</text>
			<line x1="0" y1="260" x2="600" y2="260" class="ground" />
			{#if setup === 'ladder'}
				<line x1="18" y1="124" x2="246" y2="124" class="gutter" />
				<line x1="246" y1="124" x2="246" y2="258" class="gutter" />
				<text x="254" y="254" class="tag">{narrow.on ? 'gutter and downpipe' : 'metal gutter and downpipe'}</text>
			{/if}

			<!-- antennas -->
			{#if setup === 'efhw'}
				<line x1="596" y1="40" x2="282" y2="152" class="wire" />
				<line x1="596" y1="40" x2="596" y2="260" class="mast" />
				<rect x="262" y="150" width="20" height="16" rx="2" class="box" />
				<text x={narrow.on ? 440 : 470} y={narrow.on ? 160 : 130} class="tag" text-anchor="middle">end-fed half-wave wire</text>
				{#if active('rfEarth')}
					<line x1="282" y1="160" x2="300" y2="160" class="earth-w" />
					<line x1="300" y1="160" x2="300" y2="262" class="earth-w" />
					<path d="M288 262 h24 M292 267 h16 M296 272 h8" class="earth-w" />
					<text x="306" y="250" class="fix-t">RF earth</text>
				{/if}
			{:else}
				<line x1="400" y1="60" x2="600" y2="60" class="wire" />
				<line x1="500" y1="62" x2="500" y2="260" class="mast" />
				<text x="404" y="52" class="tag">dipole</text>
				{#if setup === 'dipole' && active('balun')}
					<rect x="488" y="64" width="24" height="18" rx="3" class="fix-box" />
					<text x="518" y="78" class="fix-t">balun</text>
				{/if}
			{/if}

			<!-- the feeder, with common-mode current riding on its outside -->
			{#if setup === 'ladder'}
				<path d={feedPath} class="ladder" transform="translate(-2.5 0)" />
				<path d={feedPath} class="ladder" transform="translate(2.5 0)" />
			{:else}
				<path d={feedPath} class="coax" />
			{/if}
			<path d={insidePath} class="coax" />
			{#each shackLeads as d, i (i)}<path {d} class="lead" />{/each}
			<path d={feedPath} class="cm-band" style:stroke-width={band(s.out)} style:opacity={s.out < 0.2 ? 0 : 0.35} />
			<path d={feedPath} class={['cm-flow', s.out < 0.2 && 'off']} />
			{#each [insidePath, ...shackLeads] as d, i (i)}
				<path {d} class="cm-band" style:stroke-width={band(s.in) * (i ? 0.7 : 1)} style:opacity={s.in < 0.2 ? 0 : 0.32} />
				<path {d} class={['cm-flow', s.in < 0.2 && 'off']} />
			{/each}
			<text
				x={setup === 'efhw' ? 310 : narrow.on ? 488 : 384}
				y={setup === 'efhw' ? 212 : 226}
				text-anchor={setup !== 'efhw' && narrow.on ? 'end' : 'start'}
				class="cm-t">common mode: {s.out.toFixed(1)}</text
			>

			<!-- fixes at the entry -->
			{#if active('choke')}
				<ellipse cx={ENTRY.x + 6} cy={ENTRY.y} rx="5" ry="10" class="ferrite" />
				<ellipse cx={ENTRY.x + 14} cy={ENTRY.y} rx="5" ry="10" class="ferrite" />
				<text x={ENTRY.x + 2} y={ENTRY.y - 16} class="fix-t">choke</text>
			{/if}
			{#if active('braid')}
				<line x1={ENTRY.x + 24} y1={ENTRY.y} x2={ENTRY.x + 24} y2="262" class="earth-w" />
				<path d="M{ENTRY.x + 14} 262 h20 M{ENTRY.x + 18} 267 h12 M{ENTRY.x + 21} 272 h6" class="earth-w" />
				<text x={ENTRY.x + (narrow.on ? 40 : 30)} y="282" class="fix-t">earth</text>
			{/if}

			<!-- shack -->
			<rect x={RIG.x - 22} y={RIG.y - 12} width="44" height="24" rx="3" class="kit" />
			<text x={RIG.x} y={RIG.y + 4} class="kit-t" text-anchor="middle">rig</text>
			<rect x="58" y="214" width="46" height="30" rx="3" class={['kit', !s.pc && 'bad']} />
			<text x="81" y="233" class="kit-t" text-anchor="middle">PC</text>
			<rect x="40" y="222" width="14" height="22" rx="2" class={['kit', !s.speakers && 'bad']} />
			<text x="47" y={narrow.on ? 278 : 254} class="mini" text-anchor="middle">speaker</text>
			<circle cx="204" cy="200" r="6" class={['kit', !s.mic && 'bad']} />
			<text x="204" y="188" class="mini" text-anchor="middle">mic</text>
			{#if active('ferrites')}
				<ellipse cx="112" cy="232" rx="3.5" ry="7" class="ferrite" />
				<ellipse cx="62" cy="232" rx="3.5" ry="7" class="ferrite" />
			{/if}
			<text x="34" y="164" class={['dev-t', !s.pc && 'bad']}>PC: {s.pc ? 'fine' : 'mouse freezing'}</text>
			<text x="34" y="180" class={['dev-t', !s.speakers && 'bad']}>speakers: {s.speakers ? 'fine' : 'buzzing'}</text>
			<text x="34" y="196" class={['dev-t', !s.mic && 'bad']}>mic: {s.mic ? 'fine' : 'RF bite!'}</text>
		</svg>
	</div>
	<ul class="dev-list small" aria-hidden="true">
		<li class={s.pc ? 'fine' : 'bad'}>{s.pc ? '✓' : '✗'} <AbbrText text="PC" interactive={false} />: {s.pc ? 'fine' : 'mouse freezing'}</li>
		<li class={s.speakers ? 'fine' : 'bad'}>{s.speakers ? '✓' : '✗'} Speakers: {s.speakers ? 'fine' : 'buzzing'}</li>
		<li class={s.mic ? 'fine' : 'bad'}>{s.mic ? '✓' : '✗'} Mic: <AbbrText text={s.mic ? 'fine' : 'RF bite!'} interactive={false} /></li>
	</ul>

	<div class="meters">
		<div>
			<div class="m-h small"><span>Common-mode current on the feeder outside</span><b class="mono">{s.out.toFixed(1)}</b></div>
			<div class="bar" role="meter" aria-valuemin="0" aria-valuemax="10" aria-valuenow={+s.out.toFixed(1)} aria-label="Common-mode current on the feeder outside">
				<span class="fill" style:width="{meter(s.out)}%"></span>
				<span class="mark" style:left="{meter(CM_QUIET)}%"></span>
			</div>
			<div class="zones tiny"><span style:width="{meter(CM_QUIET)}%">quiet</span><span>radiating</span></div>
		</div>
		<div>
			<div class="m-h small"><span>Reaching the shack</span><b class="mono">{s.in.toFixed(1)}</b></div>
			<div class="bar" role="meter" aria-valuemin="0" aria-valuemax="10" aria-valuenow={+s.in.toFixed(1)} aria-label="Common-mode current reaching the shack">
				<span class="fill" style:width="{meter(s.in)}%"></span>
				<span class="mark" style:left="{meter(CM_QUIET)}%"></span>
				<span class="mark" style:left="{meter(CM_BURN)}%"></span>
			</div>
			<div class="zones tiny">
				<span style:width="{meter(CM_QUIET)}%">quiet</span><span style:width="{meter(CM_BURN) - meter(CM_QUIET)}%">trouble</span><span><Abbr t="RF" /> burns</span>
			</div>
		</div>
		<p class="tiny muted">Relative units. Power reaching the antenna: <b>100 W</b> whatever you do here: chokes and earths don’t touch the signal inside the feeder.</p>
	</div>

	<div class="fixes" role="group" aria-label="Fixes">
		{#each FIXES as f (f.id)}
			{const na = $derived(!cmApplies(f.id, setup))}
			<button class={['btn', 'small', active(f.id) && 'ok', na && 'na']} aria-pressed={active(f.id)} aria-disabled={na} onclick={() => toggle(f.id)}>
				<span>{active(f.id) ? '✓ ' : ''}<AbbrText text={f.label} interactive={false} /></span>
			</button>
		{/each}
	</div>
	{#if note}<p class="small note" aria-live="polite">Not here: <AbbrText text={note} /></p>{/if}
	<p class={['small', 'status', status.kind]} aria-live="polite"><AbbrText text={status.text} /></p>

	<ul class="missions">
		{#each SETUPS as x (x.id)}
			<li class={{ done: achieved[x.id] }}>
				<span aria-hidden="true">{achieved[x.id] ? '✓' : '○'}</span>
				{x.label.slice(3)}: quiet the shack <i>and</i> stop the feeder radiating.
			</li>
		{/each}
	</ul>
</div>

<style>
	.setups {
		flex-wrap: wrap;
	}
	.story {
		margin: 0.5rem 0 0;
		color: var(--ink-2);
	}
	.scene {
		position: relative;
		max-width: 640px;
		margin: 0.5rem auto 0;
	}
	.scene-svg {
		width: 100%;
		display: block;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	/* the close-up sits in the scene's top-left corner; on phones it moves above the scene, full size */
	.mag-svg {
		position: absolute;
		left: 1%;
		top: 2%;
		width: 33.3%;
		display: block;
	}
	.dev-list {
		display: none;
	}
	.roof {
		fill: var(--surface-3);
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.house {
		fill: var(--surface);
		stroke: var(--line-strong);
		stroke-width: 2;
	}
	.ground {
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.gutter {
		stroke: var(--muted);
		stroke-width: 5;
		stroke-linecap: round;
	}
	.tag {
		font: 600 11px var(--font-sans);
		fill: var(--muted);
	}
	.wire {
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.mast {
		stroke: var(--ink-2);
		stroke-width: 4;
	}
	.box,
	.fix-box {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.fix-box {
		stroke: var(--ok);
		fill: var(--ok-soft);
	}
	.fix-t {
		font: 700 11px var(--font-sans);
		fill: var(--ok);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.coax {
		fill: none;
		stroke: var(--ink);
		stroke-width: 3.5;
		stroke-linejoin: round;
	}
	.ladder {
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.6;
		stroke-linejoin: round;
	}
	.lead {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.cm-band {
		fill: none;
		stroke: var(--series-2);
		stroke-linejoin: round;
		stroke-linecap: round;
		transition:
			stroke-width 0.3s,
			opacity 0.3s;
	}
	.cm-flow {
		fill: none;
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 4 3;
		animation: flow 0.9s linear infinite;
	}
	.cm-flow.off {
		opacity: 0;
	}
	@keyframes flow {
		to {
			stroke-dashoffset: -14;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.cm-flow {
			animation: none;
		}
	}
	.cm-t {
		font: 700 11px var(--font-sans);
		fill: var(--series-2);
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
	}
	.ferrite {
		fill: var(--ink-2);
		stroke: var(--ok);
		stroke-width: 2;
	}
	.earth-w {
		fill: none;
		stroke: var(--ok);
		stroke-width: 2;
	}
	.kit {
		fill: var(--surface-2);
		stroke: var(--ink-2);
		stroke-width: 2;
	}
	.kit.bad {
		fill: var(--bad-soft);
		stroke: var(--bad);
	}
	.kit-t {
		font: 700 10px var(--font-sans);
		fill: var(--ink);
	}
	.dev-t {
		font: 700 11px var(--font-sans);
		fill: var(--ok);
	}
	.dev-t.bad {
		fill: var(--bad);
	}
	.mag-bg {
		fill: var(--surface);
		stroke: var(--line-strong);
	}
	.mag-h {
		font: 800 10px var(--font-sans);
		fill: var(--ink-2);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.mag-t,
	.mag-t2 {
		font: 600 9.5px var(--font-sans);
		fill: var(--ink-2);
	}
	.mag-t2,
	.orange {
		fill: var(--series-2);
		font-weight: 800;
	}
	.blue {
		fill: var(--series);
		font-weight: 800;
	}
	.mini {
		font: 600 9px var(--font-sans);
		fill: var(--muted);
	}
	.braid {
		fill: var(--surface-3);
		stroke: var(--ink-2);
	}
	.wire-in {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.sig {
		stroke: var(--series);
		stroke-width: 2;
		fill: none;
	}
	.cmx {
		stroke: var(--series-2);
		stroke-width: 2;
		stroke-dasharray: 4 3;
		fill: none;
	}
	.arr-sig {
		fill: var(--series);
	}
	.arr-cm {
		fill: var(--series-2);
	}
	.meters {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem 1.2rem;
		margin-top: 0.6rem;
	}
	.meters p {
		grid-column: 1 / -1;
		margin: 0;
	}
	.m-h {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
	}
	.bar {
		position: relative;
		height: 12px;
		border-radius: 6px;
		background: var(--surface-3);
		overflow: hidden;
	}
	.fill {
		position: absolute;
		inset: 0 auto 0 0;
		background: var(--series-2);
		transition: width 0.3s;
	}
	.mark {
		position: absolute;
		top: 0;
		bottom: 0;
		border-left: 2px solid var(--ink);
	}
	.zones {
		display: flex;
		color: var(--muted);
	}
	.zones span {
		flex: none;
	}
	.zones span:last-child {
		flex: 1;
	}
	.fixes {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-top: 0.75rem;
	}
	.fixes .btn {
		white-space: normal;
		text-align: left;
	}
	.btn.na {
		opacity: 0.55;
		border-style: dashed;
	}
	.note {
		margin: 0.4rem 0 0;
		color: var(--ink-2);
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0.5rem 0;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.status.warn {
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
		.mag-svg {
			position: static;
			width: 100%;
			max-width: 300px;
			margin: 0 0 0.4rem;
		}
		/* the drawing is shown at about half size on a phone: bigger text, and the device states move below it */
		.tag,
		.cm-t {
			font-size: 21px;
		}
		.kit-t,
		.fix-t {
			font-size: 20px;
		}
		.mini {
			font-size: 19px;
		}
		.dev-t {
			display: none;
		}
		.dev-list {
			display: flex;
			flex-wrap: wrap;
			gap: 0.2rem 0.9rem;
			list-style: none;
			padding: 0;
			margin: 0.35rem 0 0;
			font-weight: 700;
		}
		.dev-list .fine {
			color: var(--ok);
		}
		.dev-list .bad {
			color: var(--bad);
		}
	}
</style>
