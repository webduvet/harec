<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Terms from './Terms.svelte';

	const w = useWidget();

	type RowId = 'swr' | 'freq' | 'labels' | 'rf';
	const ROWS: { id: RowId; label: string }[] = [
		{ id: 'swr', label: 'Can measure SWR' },
		{ id: 'freq', label: 'Has an accurate way to know the frequency' },
		{ id: 'labels', label: 'Controls, meters and sockets are labelled' },
		{ id: 'rf', label: 'Radio-wave exposure is within the ICNIRP limits' }
	];
	type Station = {
		id: string;
		name: string;
		facts: string[];
		truth: Record<RowId, boolean>;
		why: Record<RowId, string>;
		draw: { homebrew: boolean; display: boolean; meter: 'inline' | 'built-in' | 'none'; switchUnlabelled: boolean; hot: boolean };
	};
	// Each fact needs one small step of reasoning: the rules are in the lesson, the verdicts are not in the facts.
	const STATIONS: Station[] = [
		{
			id: 'A',
			name: 'Station A',
			facts: [
				'A home-built 40 m CW transmitter. Its frequency dial is a pointer over a scale the owner marked by hand.',
				'The only receiver in the shack is an old one with a hand-turned dial and no digital readout. There is no frequency counter.',
				'An SWR meter sits in the antenna cable, between the transmitter and the antenna.',
				'Every knob, meter and socket has a printed label.',
				'An exposure check: the strongest field anyone could stand in is a tenth of the ICNIRP limit.'
			],
			truth: { swr: true, freq: false, labels: true, rf: true },
			why: {
				swr: 'The SWR meter in the antenna cable does the job.',
				freq: 'Neither dial is accurate. Home-built gear needs a frequency counter, or a synthesised receiver: one whose frequency is set digitally, so its readout is accurate.',
				labels: 'All labelled.',
				rf: 'A tenth of the limit is well inside it.'
			},
			draw: { homebrew: true, display: false, meter: 'inline', switchUnlabelled: false, hot: false }
		},
		{
			id: 'B',
			name: 'Station B',
			facts: [
				'A shop-bought transceiver with a digital frequency display.',
				'The transceiver’s only meter shows output power. There is no other meter in the shack.',
				'A home-made antenna switch has three sockets. To find out which antenna is which, you follow the cables.',
				'An exposure check: the strongest field anyone could stand in is a fifth of the ICNIRP limit.'
			],
			truth: { swr: false, freq: true, labels: false, rf: true },
			why: {
				swr: 'A power meter can’t measure SWR, and there is nothing else that can: the licensee must have a device that does.',
				freq: 'A shop-bought rig’s digital display is usually accurate enough.',
				labels: 'If you have to follow the cables, the sockets aren’t labelled. Every socket must be.',
				rf: 'A fifth of the limit is well inside it.'
			},
			draw: { homebrew: false, display: true, meter: 'none', switchUnlabelled: true, hot: false }
		},
		{
			id: 'C',
			name: 'Station C',
			facts: [
				'A shop-bought transceiver with a digital frequency display and a built-in SWR meter.',
				'Everything in the shack is clearly labelled.',
				'The antenna is a directional one, which sends most of its signal one way. It is on a short mast, pointing past the house next door.',
				'An exposure check: on the neighbour’s balcony, at full power, the field is one and a half times the ICNIRP limit.'
			],
			truth: { swr: true, freq: true, labels: true, rf: false },
			why: {
				swr: 'The built-in SWR meter counts.',
				freq: 'The digital display is accurate.',
				labels: 'All labelled.',
				rf: 'Over the limit where people can be: the station must change (less power, a higher or moved antenna) before it is used like this.'
			},
			draw: { homebrew: false, display: true, meter: 'built-in', switchUnlabelled: false, hot: true }
		}
	];

	let tab = $state(0);
	let marks = $state<Record<string, boolean | undefined>>({});
	let checked = $state<Record<string, boolean>>({});
	const k = (s: Station, r: RowId) => `${s.id}-${r}`;
	const complete = (s: Station) => ROWS.every((r) => marks[k(s, r.id)] !== undefined);
	const right = (s: Station) => ROWS.every((r) => marks[k(s, r.id)] === s.truth[r.id]);
	const passed = $derived(STATIONS.map((s) => !!checked[s.id] && right(s)));
	$effect(() => {
		if (passed.every(Boolean)) w.complete();
	});
	function mark(s: Station, r: RowId, v: boolean) {
		marks[k(s, r)] = v;
		checked[s.id] = false;
	}
	const st = $derived(STATIONS[tab]);
	// Station C's mast stands further left, to leave room for the house next door
	const mastX = $derived(st.draw.hot ? 180 : 236);
</script>

<div class="sa">
	<div class="top">
		<span class="chip ie">Irish rules</span>
		<div class="tabs" role="group" aria-label="Stations">
			{#each STATIONS as s, i (s.id)}
				<button type="button" aria-pressed={tab === i} class={['tab', tab === i && 'now', passed[i] && 'ok']} onclick={() => (tab = i)}
					>{passed[i] ? '✓ ' : ''}{s.name}</button
				>
			{/each}
		</div>
	</div>

	<div class="grid">
		<div>
			<svg viewBox="0 0 300 150" role="img" aria-label="Sketch of {st.name}: {st.facts.join(' ')}">
				<rect x="0" y="0" width="300" height="150" class="bg" />
				<rect x="0" y="122" width="300" height="28" class="desk" />
				{#if st.draw.homebrew}
					<!-- the only receiver: an old one with a hand-turned dial, on a shelf -->
					<line x1="8" y1="46" x2="132" y2="46" class="shelf" />
					<rect x="14" y="21" width="70" height="25" rx="3" class="rig" />
					<circle cx="33" cy="33" r="8" class="dial" />
					<line x1="33" y1="33" x2="38" y2="27" class="needle" />
					<circle cx="68" cy="33" r="5" class="knob" />
					<text x="90" y="31" class="lbl">old receiver,</text>
					<text x="90" y="41" class="lbl">hand-turned dial</text>
				{/if}
				<!-- transceiver -->
				<rect x="14" y="70" width="104" height="52" rx="4" class={['rig', st.draw.homebrew && 'raw']} />
				{#if st.draw.display}
					<rect x="22" y="78" width="54" height="18" rx="2" class="disp" />
					<text x="49" y="91" class="dtext" text-anchor="middle">7.012</text>
				{:else}
					<!-- hand-marked analogue dial -->
					<path d="M26 98 a24 24 0 0 1 48 0" class="dial" />
					{#each [0, 1, 2, 3, 4] as i (i)}<line x1={50 + 22 * Math.cos(Math.PI * (1 - i / 4))} y1={98 - 22 * Math.sin(Math.PI * (1 - i / 4))} x2={50 + 26 * Math.cos(Math.PI * (1 - i / 4))} y2={98 - 26 * Math.sin(Math.PI * (1 - i / 4))} class="dial" />{/each}
					<line x1="50" y1="98" x2="62" y2="80" class="needle" />
					<text x="50" y="114" class="lbl" text-anchor="middle">hand-marked</text>
				{/if}
				<circle cx="98" cy="88" r="10" class="knob" />
				{#if st.draw.meter === 'built-in'}<rect x="22" y="100" width="30" height="14" rx="2" class="meter" /><text x="37" y="110" class="mtext" text-anchor="middle">SWR</text>{/if}
				{#if st.draw.meter === 'none'}<rect x="22" y="100" width="34" height="14" rx="2" class="pmeter" /><text x="39" y="110" class="mtext" text-anchor="middle">power</text>{/if}
				<text x="66" y="66" class="lbl" text-anchor="middle">{st.draw.homebrew ? 'home-built transmitter' : 'transceiver'}</text>
				<!-- the antenna cable, maybe through a meter or a switch -->
				{#if st.draw.meter === 'inline' || st.draw.switchUnlabelled}
					<path d="M118 96 H150" class="coax" />
					{#if st.draw.meter === 'inline'}
						<rect x="150" y="82" width="44" height="28" rx="3" class="meter" />
						<text x="172" y="100" class="mtext" text-anchor="middle">SWR</text>
					{:else}
						<rect x="150" y="80" width="44" height="32" rx="3" class="sw" />
						{#each [160, 172, 184] as x (x)}<circle cx={x} cy="92" r="3.5" class="sock" /><text x={x} y="106" class="lbl" text-anchor="middle">?</text>{/each}
						<text x="172" y="76" class="lbl" text-anchor="middle">antenna switch</text>
					{/if}
					<path d="M194 96 H{mastX} V40" class="coax" />
				{:else}
					<path d="M118 96 H{mastX} V40" class="coax" />
				{/if}
				<!-- antenna -->
				{#if st.draw.hot}
					<!-- a directional antenna, pointing at the house next door, whose balcony gets too strong a field -->
					<line x1={mastX} y1="40" x2={mastX} y2="12" class="mast" />
					<line x1={mastX - 22} y1="16" x2={mastX + 54} y2="16" class="mast" />
					{#each [mastX - 14, mastX + 10, mastX + 34] as x (x)}<line x1={x} y1="8" x2={x} y2="24" class="mast" />{/each}
					<path d="M206 28 q16 8 32 0 M204 36 q18 10 36 0" class="hot" />
					<text x="221" y="56" class="lbl hotlbl" text-anchor="middle">too strong</text>
					<rect x="250" y="58" width="50" height="64" class="nh" />
					<rect x="262" y="90" width="26" height="16" class="nwin" />
					<text x="275" y="76" class="lbl" text-anchor="middle">next door</text>
					<path d="M234 80 V70 H250" class="rail" />
					<rect x="234" y="80" width="16" height="3" class="bal" />
					<circle cx="243" cy="66" r="3" class="ppl" />
					<line x1="243" y1="69" x2="243" y2="80" class="pplb" />
					<text x="247" y="95" class="lbl hotlbl" text-anchor="end">balcony</text>
				{:else}
					<line x1={mastX} y1="40" x2={mastX} y2="10" class="mast" />
					<line x1={mastX - 36} y1="14" x2={mastX + 36} y2="14" class="mast" />
				{/if}
			</svg>
			<ul class="facts small">
				{#each st.facts as f (f)}<li><Terms text={f} /></li>{/each}
			</ul>
		</div>

		<div>
			<table class="check">
				<thead><tr><th>Licence requirement</th><th>Audit</th></tr></thead>
				<tbody>
					{#each ROWS as r (r.id)}
						{const v = $derived(marks[k(st, r.id)])}
						{const res = $derived(checked[st.id] && v !== undefined ? v === st.truth[r.id] : null)}
						<tr class={[res === true && 'good', res === false && 'bad']}>
							<td>
								<Terms text={r.label} />
								{#if res !== null}<span class="why tiny"><Terms text={res ? `✓ ${st.why[r.id]}` : '✗ Look at the facts again.'} /></span>{/if}
							</td>
							<td class="btns">
								<button type="button" class={['opt', v === true && 'on']} aria-pressed={v === true} aria-label="{r.label}: OK" onclick={() => mark(st, r.id, true)}>OK</button>
								<button type="button" class={['opt', 'no', v === false && 'on']} aria-pressed={v === false} aria-label="{r.label}: not OK" onclick={() => mark(st, r.id, false)}
									>Not OK</button
								>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
			<div class="row" style="--gap: 0.5rem; align-items: center; margin-top: 0.5rem">
				<button type="button" class="btn small primary" disabled={!complete(st)} onclick={() => (checked[st.id] = true)}>Check {st.name}</button>
				<span class="small" aria-live="polite">
					{#if passed[tab]}<span class="good">✓ Audit right.</span>{:else if checked[st.id]}<span class="bad">Not quite: fix the red rows.</span>{/if}
				</span>
			</div>
			<p class="tiny muted">Audited correctly: {passed.filter(Boolean).length} of {STATIONS.length}</p>
		</div>
	</div>
</div>

<style>
	.top {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
		margin-bottom: 0.6rem;
	}
	.ie {
		background: var(--part-b-soft);
		color: var(--part-b);
		border-color: transparent;
	}
	.tabs {
		display: flex;
		gap: 0.3rem;
		flex-wrap: wrap;
	}
	.tab {
		font: 600 0.82rem var(--font-sans);
		padding: 0.3rem 0.7rem;
		border-radius: 999px;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.tab.now {
		border-color: var(--accent);
		box-shadow: 0 0 0 3px var(--accent-soft);
	}
	.tab.ok {
		background: var(--ok-soft);
		color: var(--ok);
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 1rem;
		align-items: start;
	}
	svg {
		width: 100%;
		display: block;
		border-radius: var(--radius-sm);
	}
	.bg {
		fill: var(--surface-2);
	}
	.desk {
		fill: var(--surface-3);
	}
	.rig {
		fill: var(--surface-3);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.rig.raw {
		fill: var(--surface);
		stroke-dasharray: 4 2;
	}
	.disp {
		fill: var(--night);
	}
	.dtext {
		font: 700 10px var(--font-mono);
		fill: var(--glow);
	}
	.dial {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.needle {
		stroke: var(--bad);
		stroke-width: 2;
	}
	.knob {
		fill: var(--ink-2);
	}
	.meter {
		fill: var(--series-soft);
		stroke: var(--series);
		stroke-width: 1.5;
	}
	.pmeter {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.shelf {
		stroke: var(--line-strong);
		stroke-width: 3;
	}
	.nh {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.nwin {
		fill: var(--series-soft);
		stroke: var(--ink-2);
		stroke-width: 1;
	}
	.rail {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.bal {
		fill: var(--ink-2);
	}
	.ppl {
		fill: var(--ink);
	}
	.pplb {
		stroke: var(--ink);
		stroke-width: 2;
	}
	.mtext {
		font: 800 9px var(--font-mono);
		fill: var(--ink);
	}
	.sw {
		fill: var(--surface);
		stroke: var(--ink-2);
		stroke-width: 1.5;
	}
	.sock {
		fill: var(--ink);
	}
	.coax {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.mast {
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.hot {
		fill: none;
		stroke: var(--bad);
		stroke-width: 2.5;
	}
	.lbl {
		font: 600 9px var(--font-sans);
		fill: var(--ink-2);
	}
	.hotlbl {
		fill: var(--bad);
		font-weight: 700;
	}
	.facts {
		margin: 0.5rem 0 0;
		padding-left: 1.1rem;
	}
	.facts li + li {
		margin-top: 0.2rem;
	}
	.check {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.9rem;
	}
	.check th {
		text-align: left;
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--muted);
		padding: 0.3rem 0.4rem;
		border-bottom: 1px solid var(--line-strong);
	}
	.check td {
		padding: 0.45rem 0.4rem;
		border-bottom: 1px solid var(--line);
		vertical-align: top;
	}
	tr.good {
		background: var(--ok-soft);
	}
	tr.bad {
		background: var(--bad-soft);
	}
	.why {
		display: block;
		margin-top: 0.2rem;
	}
	.btns {
		white-space: nowrap;
		text-align: right;
	}
	.opt {
		font: 600 0.78rem var(--font-sans);
		padding: 0.25rem 0.55rem;
		border-radius: 6px;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.opt.on {
		background: var(--ok);
		border-color: var(--ok);
		color: #fff;
	}
	.opt.no.on {
		background: var(--bad);
		border-color: var(--bad);
	}
	.good {
		color: var(--ok);
		font-weight: 600;
	}
	.bad {
		color: var(--bad);
		font-weight: 600;
	}
	tr.good,
	tr.bad {
		color: var(--ink);
		font-weight: inherit;
	}
	@media (max-width: 640px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
