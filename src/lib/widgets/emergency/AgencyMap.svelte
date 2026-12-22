<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { AGENCIES, ZONE_NAME, type AgencyZone } from '#lib/content/data/emergency';

	const w = useWidget();
	const ZONES: AgencyZone[] = ['pes', 'both', 'pra', 'ves'];

	let placed = $state<string[]>([]);
	let sel = $state(AGENCIES[0].id);
	let fb = $state<{ ok: boolean; text: string } | null>(null);
	let misses = $state(0);

	const left = $derived(AGENCIES.filter((a) => !placed.includes(a.id)));
	const agency = $derived(AGENCIES.find((a) => a.id === sel));
	const over = $derived(placed.length === AGENCIES.length);

	function place(z: AgencyZone) {
		if (!agency || placed.includes(agency.id)) return;
		if (z === agency.zone) {
			placed = [...placed, agency.id];
			fb = { ok: true, text: `${agency.name}: ${ZONE_NAME[z]}. ${agency.why}` };
			sel = left[0]?.id ?? '';
			if (placed.length === AGENCIES.length) w.complete();
		} else {
			misses++;
			fb = { ok: false, text: `${agency.name} isn’t “${ZONE_NAME[z]}”. ${agency.why}` };
		}
	}

	/** where each name sits, in the wide and the narrow drawing */
	type P = [number, number];
	const WIDE: Record<string, P> = {
		ambulance: [112, 112],
		coastguard: [112, 136],
		fire: [112, 176],
		garda: [240, 156],
		hse: [352, 118],
		la: [352, 176],
		redcross: [516, 124],
		civil: [516, 148],
		mountain: [516, 172],
		rnli: [516, 196],
		malta: [516, 220],
		cave: [516, 244]
	};
	const NARROW: Record<string, P> = {
		ambulance: [180, 114],
		coastguard: [180, 135],
		fire: [180, 156],
		garda: [180, 211],
		hse: [180, 266],
		la: [180, 290],
		redcross: [100, 450],
		civil: [100, 476],
		mountain: [100, 502],
		rnli: [262, 450],
		malta: [262, 476],
		cave: [262, 502]
	};
	const short = (id: string) => AGENCIES.find((a) => a.id === id)!.short;
	const aria = $derived(
		`Diagram of the official Irish lists of emergency organisations: the PES and PRA lists overlap, and the VES list stands apart. ${placed.length} of ${AGENCIES.length} placed.` +
			ZONES.map((z) => {
				const n = AGENCIES.filter((a) => a.zone === z && placed.includes(a.id)).map((a) => a.name);
				return n.length ? ` ${ZONE_NAME[z]}: ${n.join(', ')}.` : '';
			}).join('')
	);
</script>

<div class="am">
	<div class="row top" style="--gap: 0.5rem">
		<span class="chip">Irish structure</span>
		<span class="small muted">Pick an organisation, then the part of the diagram it belongs in.</span>
	</div>

	<div class="fig">
		<svg class="wide" viewBox="0 0 600 270" role="img" aria-label={aria}>
			<circle cx="165" cy="150" r="112" class="pes" />
			<circle cx="315" cy="150" r="112" class="pra" />
			<rect x="440" y="44" width="152" height="218" rx="14" class="ves" />
			<text x="20" y="18" class="tt">PES list</text>
			<text x="20" y="34" class="ts">principal emergency services</text>
			<text x="430" y="18" text-anchor="end" class="tt">PRA list</text>
			<text x="430" y="34" text-anchor="end" class="ts">principal response agencies</text>
			<text x="516" y="66" text-anchor="middle" class="tt">VES</text>
			<text x="516" y="82" text-anchor="middle" class="ts">voluntary emergency</text>
			<text x="516" y="96" text-anchor="middle" class="ts">services</text>
			{#if over}
				<path d="M150 184 Q 230 244 290 186" class="arrow" marker-end="url(#am-ah)" />
				<rect x="203" y="204" width="50" height="19" rx="9.5" class="pill" />
				<text x="228" y="218" text-anchor="middle" class="run">run by</text>
			{/if}
			{#each placed as id (id)}
				<text x={WIDE[id][0]} y={WIDE[id][1]} text-anchor="middle" class={['nm', id === 'garda' && 'both']}>{short(id)}</text>
			{/each}
			<defs>
				<marker id="am-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="ah" /></marker>
			</defs>
		</svg>
		<svg class="narrow" viewBox="0 0 360 530" role="img" aria-label={aria}>
			<circle cx="180" cy="135" r="105" class="pes" />
			<circle cx="180" cy="275" r="105" class="pra" />
			<rect x="14" y="396" width="332" height="126" rx="14" class="ves" />
			<text x="180" y="58" text-anchor="middle" class="tt">PES list</text>
			<text x="180" y="74" text-anchor="middle" class="ts">principal emergency</text>
			<text x="180" y="88" text-anchor="middle" class="ts">services</text>
			<text x="180" y="330" text-anchor="middle" class="tt">PRA list</text>
			<text x="180" y="346" text-anchor="middle" class="ts">principal response</text>
			<text x="180" y="360" text-anchor="middle" class="ts">agencies</text>
			<text x="180" y="420" text-anchor="middle" class="tt">VES <tspan class="ts">voluntary emergency services</tspan></text>
			{#if over}
				<path d="M232 152 Q 312 222 244 286" class="arrow" marker-end="url(#am-ah2)" />
				<rect x="263" y="203" width="50" height="19" rx="9.5" class="pill" />
				<text x="288" y="217" text-anchor="middle" class="run">run by</text>
			{/if}
			{#each placed as id (id)}
				<text x={NARROW[id][0]} y={NARROW[id][1]} text-anchor="middle" class={['nm', id === 'garda' && 'both']}>{short(id)}</text>
			{/each}
			<defs>
				<marker id="am-ah2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="ah" /></marker>
			</defs>
		</svg>
		<p class="cap tiny">
			Each circle is an official list. The Garda is on both, so it sits where they overlap. The circles don’t show who runs whom{over
				? ': the arrow shows one example of that.'
				: '.'}
		</p>
	</div>

	{#if !over}
		<div class="tray" role="group" aria-label="Organisations still to place">
			{#each left as a (a.id)}
				<button class={['org', sel === a.id && 'on']} aria-pressed={sel === a.id} onclick={() => ((sel = a.id), (fb = null))}>{a.name}</button>
			{/each}
		</div>
		<p class="small ask">Where does <b>{agency?.name}</b> belong?</p>
		<div class="zones" role="group" aria-label="Zones">
			{#each ZONES as z (z)}
				<button class={['btn', 'small', 'zone', z]} onclick={() => place(z)}>{ZONE_NAME[z]}</button>
			{/each}
		</div>
	{/if}
	<div aria-live="polite">
		{#if fb}<p class={['fb', fb.ok ? 'good' : 'bad']}><b>{fb.ok ? '✓' : '✗'}</b> {fb.text}</p>{/if}
		{#if over}
			<p class="fb end">
				<b>All twelve placed.</b> The arrow shows who runs whom in one case: the Fire Service is on the PES list, but it is run by the Local
				Authorities, which are on the PRA list. In a major emergency, the whole organisation behind a blue-light service joins in. And all twelve
				are <b>served agencies</b>: any of them may ask for your help.
			</p>
		{/if}
	</div>
	<p class="tiny muted">Placed: {placed.length}/{AGENCIES.length} · wrong tries: {misses}</p>
</div>

<style>
	.top {
		margin-bottom: 0.5rem;
	}
	.fig {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	svg {
		width: 100%;
		display: block;
	}
	.cap {
		margin: 0.35rem 0.25rem 0;
		color: var(--ink-2);
		text-align: center;
	}
	.narrow {
		display: none;
		max-width: 420px;
		margin: 0 auto;
	}
	.pes {
		fill: color-mix(in srgb, var(--series) 10%, transparent);
		stroke: var(--series);
		stroke-width: 2.5;
	}
	.pra {
		fill: color-mix(in srgb, var(--series-2) 10%, transparent);
		stroke: var(--series-2);
		stroke-width: 2.5;
		stroke-dasharray: 9 5;
	}
	.ves {
		fill: color-mix(in srgb, var(--series-3) 10%, transparent);
		stroke: var(--series-3);
		stroke-width: 2.5;
		stroke-dasharray: 2 4;
		stroke-linecap: round;
	}
	.tt {
		font: 800 15px var(--font-sans);
		fill: var(--ink);
	}
	.ts {
		font: 600 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.nm {
		font: 700 14px var(--font-sans);
		fill: var(--ink);
	}
	.nm.both {
		font-size: 15px;
		font-weight: 800;
	}
	.arrow {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.6;
	}
	.ah {
		fill: var(--ink-2);
	}
	.pill {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 1;
	}
	.run {
		font: 700 12px var(--font-sans);
		fill: var(--ink-2);
	}
	.tray {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0.6rem 0 0.4rem;
	}
	.org {
		font: 600 0.85rem var(--font-sans);
		padding: 0.25rem 0.65rem;
		border-radius: 999px;
		border: 1.5px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.org.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	.ask {
		margin: 0.2rem 0 0.35rem;
	}
	.zones {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.4rem;
	}
	.zone {
		border-width: 2px;
	}
	.zone.pes {
		border-color: var(--series);
	}
	.zone.both {
		border-color: var(--series);
		border-right-color: var(--series-2);
		border-bottom-color: var(--series-2);
	}
	.zone.pra {
		border-color: var(--series-2);
		border-style: dashed;
	}
	.zone.ves {
		border-color: var(--series-3);
		border-style: dotted;
	}
	.fb {
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		margin: 0.5rem 0 0;
		font-size: 0.92rem;
	}
	.fb.good {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
	.fb.end {
		background: var(--info-soft);
	}
	@media (max-width: 640px) {
		.wide {
			display: none;
		}
		.narrow {
			display: block;
		}
		.zones {
			grid-template-columns: 1fr 1fr;
		}
	}
</style>
