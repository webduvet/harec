<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { COAX_DIELECTRICS, TWIN_STYLES, coaxZ0, twinZ0 } from '#lib/waves/feedlines-line';
	import { useNarrow } from './narrow.svelte';

	const w = useWidget();
	const narrow = useNarrow();
	type Kind = 'coax' | 'twin';
	let kind = $state<Kind>('coax');
	// coax, mm
	let d = $state(1.0);
	let D = $state(2.5);
	let diel = $state('pe');
	// twin line, mm
	let wd = $state(1.0);
	let s = $state(20);
	let style = $state('window');
	let rain = $state(false);
	let len = $state(10);
	let minLen = $state(10);
	let maxLen = $state(10);

	const r1 = (v: number) => Math.round(v * 10) / 10;
	const dielInfo = $derived(COAX_DIELECTRICS.find((x) => x.id === diel)!);
	const styleInfo = $derived(TWIN_STYLES.find((x) => x.id === style)!);
	const erTwin = $derived(styleInfo.er + (rain ? styleInfo.rain : 0));
	const z0 = $derived(kind === 'coax' ? coaxZ0(d, D, dielInfo.er) : twinZ0(wd, s, erTwin));
	const z0Dry = $derived(twinZ0(wd, s, styleInfo.er));
	const z0Text = $derived(z0 >= 100 ? Math.round(z0).toString() : z0.toFixed(1));

	function setD(v: number) {
		d = r1(v);
		if (D < d + 0.5) D = r1(d + 0.5);
	}
	function setBigD(v: number) {
		D = r1(Math.max(v, d + 0.5));
	}
	function setWd(v: number) {
		wd = r1(v);
		if (s < 2 * wd) s = Math.ceil(2 * wd);
	}
	function setS(v: number) {
		s = Math.max(Math.round(v), Math.ceil(2 * wd));
	}
	function setLen(v: number) {
		len = Math.round(v);
		minLen = Math.min(minLen, len);
		maxLen = Math.max(maxLen, len);
	}

	// ── coax cross-section, fixed scale so you can see it grow ──
	const PX = 12; // px per mm
	const CX = 118;
	const CY = 122;
	const BRAID = 0.5;
	const JACKET = 1.2;
	// ── twin cross-section, scaled to fit the spacing (and capped so a thick wire never grows past about 22 px) ──
	const twinScale = $derived(Math.min(230 / (s + wd), 40, 44 / wd));
	const rJ = $derived((D / 2 + BRAID + JACKET) * PX);
	const x1 = $derived(200 - (s / 2) * twinScale);
	const x2 = $derived(200 + (s / 2) * twinScale);
	const rW = $derived(Math.max(1.6, (wd / 2) * twinScale));
	const rIns = $derived(rW + Math.max(1.5, 0.4 * twinScale));
	const scaleBar = $derived.by(() => {
		if (kind === 'coax') return { mm: 5, px: 5 * PX };
		const want = 60 / twinScale;
		const mm = [1, 2, 5, 10, 20, 50].find((m) => m >= want) ?? 50;
		return { mm, px: mm * twinScale };
	});

	const MISSIONS = [
		{ id: 'c50', text: 'Design a 50 Ω coax with a solid polyethylene dielectric (49–51 Ω).', test: () => kind === 'coax' && diel === 'pe' && z0 >= 49 && z0 <= 51 },
		{ id: 'c75', text: 'Design a 75 Ω coax, like a television aerial cable (74–76 Ω, any dielectric).', test: () => kind === 'coax' && z0 >= 74 && z0 <= 76 },
		{ id: 't450', text: 'Design a 450 Ω twin line (440–460 Ω).', test: () => kind === 'twin' && z0 >= 440 && z0 <= 460 },
		{ id: 'len', text: 'Stretch it: take the length all the way from 1 m to 100 m and watch Z₀.', test: () => minLen <= 2 && maxLen >= 95 }
	];
	let achieved = $state<Record<string, boolean>>({});
	$effect(() => {
		for (const m of MISSIONS) if (!achieved[m.id] && m.test()) achieved[m.id] = true;
		if (MISSIONS.every((m) => achieved[m.id])) w.complete();
	});
	// the side view: narrower on a phone, so its label stays readable
	const STRIP = $derived(narrow.on ? { W: 360, max: 186, labelMax: 212 } : { W: 600, max: 420, labelMax: 470 });
	const stripLen = $derived(20 + (len / 100) * STRIP.max);
	const TWIN_CAPTION = $derived(
		style === 'open'
			? narrow.on
				? 'spacers every half metre or so, air between'
				: 'held apart by spacers every half metre or so (air in between)'
			: style === 'window'
				? 'plastic ribbon with windows cut out'
				: 'solid plastic ribbon'
	);
</script>

<div class="cd">
	<div class="seg" role="group" aria-label="Type of line">
		<button class={{ on: kind === 'coax' }} onclick={() => (kind = 'coax')}>Coax</button>
		<button class={{ on: kind === 'twin' }} onclick={() => (kind = 'twin')}>Twin line</button>
	</div>

	<div class="grid2">
		<div class="controls">
			{#if kind === 'coax'}
				<label>
					<span class="small">Centre conductor diameter d: <b class="mono">{d.toFixed(1)} mm</b></span>
					<input type="range" min="0.5" max="3" step="0.1" value={d} oninput={(e) => setD(+e.currentTarget.value)} aria-label="Centre conductor diameter in millimetres" />
				</label>
				<label>
					<span class="small">Shield inside diameter D: <b class="mono">{D.toFixed(1)} mm</b></span>
					<input type="range" min="2" max="15" step="0.1" value={D} oninput={(e) => setBigD(+e.currentTarget.value)} aria-label="Shield inside diameter in millimetres" />
				</label>
				<label>
					<span class="small">Dielectric (the insulation between them)</span>
					<select bind:value={diel}>
						{#each COAX_DIELECTRICS as x (x.id)}<option value={x.id}>{x.name}</option>{/each}
					</select>
				</label>
			{:else}
				<label>
					<span class="small">Wire diameter d: <b class="mono">{wd.toFixed(1)} mm</b></span>
					<input type="range" min="0.5" max="3" step="0.1" value={wd} oninput={(e) => setWd(+e.currentTarget.value)} aria-label="Wire diameter in millimetres" />
				</label>
				<label>
					<span class="small">Spacing s (centre to centre): <b class="mono">{s} mm</b></span>
					<input type="range" min="5" max="150" step="1" value={s} oninput={(e) => setS(+e.currentTarget.value)} aria-label="Spacing between the wires in millimetres" />
				</label>
				<label>
					<span class="small">What holds the wires apart</span>
					<select bind:value={style}>
						{#each TWIN_STYLES as x (x.id)}<option value={x.id}>{x.name}</option>{/each}
					</select>
				</label>
				<label class="row tog" style="--gap: 0.4rem"><input type="checkbox" bind:checked={rain} /> <span class="small">Rain on the line</span></label>
			{/if}
		</div>

		<div class="readout" aria-live="polite">
			<span class="k">Characteristic impedance</span>
			<span class="z mono">Z₀ = {z0Text} Ω</span>
			{#if kind === 'twin' && rain}
				<span class="small rainnote">Rain changed Z₀ from {Math.round(z0Dry)} Ω to {Math.round(z0)} Ω ({Math.round((z0 / z0Dry - 1) * 100) < 0 ? '−' : '+'}{Math.abs(Math.round((z0 / z0Dry - 1) * 100))} %).</span>
			{/if}
		</div>
	</div>

	<figure>
		<figcaption class="cap">Cross-section, drawn to scale</figcaption>
		{#if kind === 'coax'}
			<svg viewBox="0 0 470 250" class={{ narrow: narrow.on }} role="img" aria-label="Coax cross-section: centre conductor {d} millimetres inside a shield {D} millimetres across, {dielInfo.name} between them. Z zero {z0Text} ohms.">
				<circle cx={CX} cy={CY} r={rJ} class="jacket" />
				<circle cx={CX} cy={CY} r={(D / 2 + BRAID) * PX} class="braid" />
				<circle cx={CX} cy={CY} r={(D / 2) * PX} class={['diel', diel]} />
				<circle cx={CX} cy={CY} r={Math.max(1.5, (d / 2) * PX)} class="copper" />
				<!-- leaders -->
				<line x1={CX} y1={CY} x2="246" y2="42" class="lead" />
				<line x1={CX + (D / 4) * PX * 0.7} y1={CY + (D / 4) * PX * 0.7} x2="246" y2="96" class="lead" />
				<line x1={CX + (D / 2 + BRAID / 2) * PX * 0.707} y1={CY - (D / 2 + BRAID / 2) * PX * 0.707} x2="246" y2="150" class="lead" />
				<line x1={CX + rJ * 0.94} y1={CY + rJ * 0.34} x2="246" y2="204" class="lead" />
				{#each [[`centre conductor,`, `d = ${d.toFixed(1)} mm`], ['dielectric:', dielInfo.name], ['shield (braid),', `inside D = ${D.toFixed(1)} mm`], ['jacket', '(keeps water out)']] as [a, b], i (i)}
					{#if narrow.on}
						<text x="250" y={40 + i * 54} class="lbl">{a}</text>
						<text x="250" y={58 + i * 54} class="lbl">{b}</text>
					{:else}
						<text x="250" y={40 + i * 54} class="lbl">{a} {b}</text>
					{/if}
				{/each}
				<line x1="12" y1="240" x2={12 + scaleBar.px} y2="240" class="bar" />
				<text x={14 + scaleBar.px} y="243" class="tiny-t">{scaleBar.mm} mm</text>
			</svg>
		{:else}
			<svg viewBox="0 0 400 170" class={{ narrow: narrow.on }} role="img" aria-label="Twin line cross-section: two wires {wd} millimetres thick, {s} millimetres apart, {styleInfo.name}{rain ? ', wet with rain' : ''}. Z zero {z0Text} ohms.">
				{#if style !== 'open'}
					<rect x={x1} y={style === 'ribbon' ? 72 : 76} width={x2 - x1} height={style === 'ribbon' ? 16 : 8} rx="3" class="web" />
				{/if}
				<circle cx={x1} cy="80" r={rIns} class="insul" />
				<circle cx={x2} cy="80" r={rIns} class="insul" />
				<circle cx={x1} cy="80" r={rW} class="copper" />
				<circle cx={x2} cy="80" r={rW} class="copper" />
				{#if rain}
					{#each [0.3, 0.5, 0.7] as f (f)}
						<path d="M{x1 + (x2 - x1) * f} 62 q -4 7 0 9 q 4 -2 0 -9" class="drop" />
					{/each}
				{/if}
				<line x1={x1} y1="112" x2={x2} y2="112" class="dim" />
				<line x1={x1} y1="104" x2={x1} y2="120" class="dim" />
				<line x1={x2} y1="104" x2={x2} y2="120" class="dim" />
				<text x="200" y="128" text-anchor="middle" class="lbl">s = {s} mm</text>
				<!-- the label sits just above the wire, whatever its size -->
				<text x={x1} y={80 - rIns - 6} text-anchor="middle" class="lbl">wire, d = {wd.toFixed(1)} mm</text>
				<text x="200" y="22" text-anchor="middle" class="tiny-t">{TWIN_CAPTION}{rain ? ', wet' : ''}</text>
				<line x1="12" y1="158" x2={12 + scaleBar.px} y2="158" class="bar" />
				<text x={14 + scaleBar.px} y="161" class="tiny-t">{scaleBar.mm} mm</text>
			</svg>
		{/if}
	</figure>

	<div class="lenrow">
		<label>
			<span class="small">Length of the cable: <b class="mono">{len} m</b></span>
			<input type="range" min="1" max="100" step="1" value={len} oninput={(e) => setLen(+e.currentTarget.value)} aria-label="Cable length in metres" />
		</label>
		<svg viewBox="0 0 {STRIP.W} 46" class={['strip', { narrow: narrow.on }]} role="img" aria-label="The cable seen from the side, {len} metres long, Z zero still {z0Text} ohms">
			{#if kind === 'coax'}
				<rect x="10" y="14" width={stripLen} height="14" rx="7" class="side-coax" />
			{:else}
				<line x1="10" y1="15" x2={10 + stripLen} y2="15" class="side-wire" />
				<line x1="10" y1="27" x2={10 + stripLen} y2="27" class="side-wire" />
				{#if style !== 'open'}<rect x="10" y="15" width={stripLen} height="12" class="side-web" />{/if}
				{#each Array.from({ length: Math.floor(stripLen / 22) }, (_, i) => 10 + 11 + i * 22) as x (x)}
					{#if style === 'open'}<rect x={x - 1.5} y="13" width="3" height="16" class="spacer" />{:else if style === 'window'}<rect x={x - 6} y="18" width="12" height="6" rx="2" class="window" />{/if}
				{/each}
			{/if}
			<text x={Math.min(16 + stripLen, STRIP.labelMax)} y="26" class="lbl" text-anchor="start" dx="6">{len} m · Z₀ = {z0Text} Ω</text>
		</svg>
		{#if minLen <= 2 && maxLen >= 95}<p class="small aha">From 1 m to 100 m, Z₀ never moved. It depends on the cross-section, not the length.</p>{/if}
	</div>

	<ul class="missions">
		{#each MISSIONS as m (m.id)}
			<li class={{ done: achieved[m.id] }}><span aria-hidden="true">{achieved[m.id] ? '✓' : '○'}</span> {m.text}</li>
		{/each}
	</ul>
	<p class="tiny muted">Simplified model: the wires are perfect, and the twin-line insulation is treated as one average material.</p>
</div>

<style>
	.seg {
		display: inline-flex;
		background: var(--surface-2);
		padding: 3px;
		border-radius: 8px;
		margin-bottom: 0.6rem;
	}
	.seg button {
		border: 0;
		background: none;
		font: inherit;
		font-weight: 700;
		padding: 0.35rem 0.9rem;
		border-radius: 6px;
		cursor: pointer;
		color: var(--ink-2);
	}
	.seg button.on {
		background: var(--accent);
		color: #fff;
	}
	.grid2 {
		display: grid;
		grid-template-columns: 1.3fr 1fr;
		gap: 1rem;
		align-items: center;
	}
	.controls {
		display: grid;
		gap: 0.45rem;
	}
	.controls label:not(.tog) {
		display: flex;
		flex-direction: column;
	}
	.readout {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.8rem;
	}
	.k {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--muted);
		font-weight: 700;
	}
	.z {
		font-size: 1.7rem;
		font-weight: 800;
		color: var(--accent-ink);
	}
	.rainnote {
		color: var(--info);
		margin-top: 0.3rem;
	}
	figure {
		margin: 0.75rem 0 0.5rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	.cap {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
	}
	svg {
		width: 100%;
		display: block;
	}
	.jacket {
		fill: var(--ink-2);
	}
	.braid {
		fill: none;
		stroke: #b87333;
		stroke-width: 4.5;
		stroke-dasharray: 2 1.5;
	}
	.diel {
		fill: var(--surface);
	}
	.diel.foam {
		fill: var(--surface-3);
	}
	.diel.ptfe {
		fill: var(--info-soft);
	}
	.diel.air {
		fill: var(--surface-2);
	}
	.copper {
		fill: #c97b3a;
		stroke: #8a4d1c;
		stroke-width: 0.8;
	}
	.insul {
		fill: var(--ink-2);
		opacity: 0.35;
	}
	.web {
		fill: var(--ink-2);
		opacity: 0.35;
	}
	.drop {
		fill: var(--series);
	}
	.lead {
		stroke: var(--muted);
		stroke-width: 1;
	}
	.lbl {
		font: 600 11px var(--font-sans);
		fill: var(--ink);
	}
	.tiny-t {
		font: 600 10px var(--font-sans);
		fill: var(--muted);
	}
	/* phones: the drawings are shown at 0.55 to 0.8 of their size, so their text is bigger */
	svg.narrow .lbl {
		font-size: 16px;
	}
	svg.narrow .tiny-t {
		font-size: 14px;
	}
	svg.strip.narrow .lbl {
		font-size: 13px;
	}
	.dim {
		stroke: var(--ink-2);
		stroke-width: 1.2;
	}
	.bar {
		stroke: var(--ink);
		stroke-width: 3;
	}
	.lenrow label {
		display: flex;
		flex-direction: column;
		max-width: 520px;
	}
	.side-coax {
		fill: var(--ink-2);
	}
	.side-wire {
		stroke: #c97b3a;
		stroke-width: 2.5;
	}
	.side-web {
		fill: var(--ink-2);
		opacity: 0.3;
	}
	.window {
		fill: var(--surface);
	}
	.spacer {
		fill: var(--ink-2);
	}
	.aha {
		background: var(--ok-soft);
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
		margin: 0.3rem 0;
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
		.grid2 {
			grid-template-columns: 1fr;
		}
	}
</style>
