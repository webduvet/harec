<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import {
		MOBILE_BANDS,
		POWER_STEPS,
		RIG_LAND,
		RIG_WATER,
		bandById,
		judge,
		wattsText,
		type RigScenario,
		type RuleRow,
		type Suffix
	} from '#lib/content/data/licence-ie';
	import RigScene from './RigScene.svelte';
	import Terms from './Terms.svelte';

	let { mode = 'land' }: { mode?: 'land' | 'water' } = $props();

	const w = useWidget();
	const CALL = 'EI2XKD';
	// fixed order of situations: the same on the server and in the browser
	const missions: RigScenario[] = $derived(mode === 'water' ? RIG_WATER : RIG_LAND);
	const bands = $derived(mode === 'water' ? MOBILE_BANDS : MOBILE_BANDS.filter((b) => !['30', '17', '15', '12'].includes(b.id)));
	const SUFFIXES: { v: Suffix; label: string }[] = [
		{ v: '', label: 'no suffix' },
		{ v: '/M', label: '/M' },
		{ v: '/MM', label: '/MM' },
		{ v: '/P', label: '/P' }
	];

	let idx = $state(0);
	let clearedIds = $state<string[]>([]);
	// every situation starts with no suffix chosen, so the plain call sign is a decision, not a default
	let suffix = $state<Suffix | null>(null);
	let band = $state('2');
	let power = $state(5);
	let asked = $state(false);
	let result = $state<{ pass: boolean; rows: RuleRow[]; text: string; action: 'tx' | 'off' } | null>(null);

	const s = $derived(missions[idx]);
	const fixedPower = $derived(typeof s.power === 'number');
	const b = $derived(bandById(band));
	const cleared = $derived(missions.map((m) => clearedIds.includes(m.id)));
	const allDone = $derived(cleared.every(Boolean));

	function setUp(i: number) {
		idx = i;
		const m = missions[i];
		suffix = null;
		band = m.fixedBand && m.band ? m.band : '2';
		power = typeof m.power === 'number' ? m.power : 5;
		asked = false;
		result = null;
	}
	setUp(0);

	function step(dir: 1 | -1) {
		const i = POWER_STEPS.indexOf(power) + dir;
		if (i >= 0 && i < POWER_STEPS.length) power = POWER_STEPS[i];
		result = null;
	}
	function press(action: 'tx' | 'off') {
		const r = judge(s, { suffix, band, power, asked }, action);
		result = { ...r, action };
		if (r.pass) {
			if (!clearedIds.includes(s.id)) clearedIds = [...clearedIds, s.id];
			if (missions.every((m) => clearedIds.includes(m.id))) w.complete();
		}
	}
	const touch = () => (result = null);
	const onAir = $derived(result?.pass && result.action === 'tx');
</script>

<div class="rig-game">
	<div class="top">
		<span class="chip ie">Irish rules</span>
		<ol class="progress" aria-label="Situations">
			{#each missions as m, i (m.id)}
				<li class={[i === idx && 'now', cleared[i] && 'ok']} title={m.title}>
					<span aria-hidden="true">{cleared[i] ? '✓' : i + 1}</span><span class="sr">{m.title}: {cleared[i] ? 'cleared' : 'not yet'}</span>
				</li>
			{/each}
		</ol>
		<span class="small muted">{cleared.filter(Boolean).length} of {missions.length} cleared</span>
	</div>

	<div class="grid">
		<section class="scene card flat">
			<RigScene kind={s.scene} label="{s.title}: {s.story}" />
			<p class="eyebrow">Situation {idx + 1} · {s.title}</p>
			<p class="story">{s.story}</p>
			<p class="goal"><b>Goal:</b> {s.goal}</p>
		</section>

		<section class="rig">
			<div class={['screen', onAir && 'live']} role="group" aria-label="Radio display">
				<div class="lamp" aria-hidden="true">{onAir ? 'ON AIR' : 'OFF AIR'}</div>
				<div class="call mono">{CALL}<span class="suf">{suffix ?? ''}</span></div>
				{#if suffix === null}<div class="line mono unset">suffix: not chosen yet</div>{/if}
				<div class="line mono">{b.name} · {b.mhz} MHz</div>
				<div class="line mono"><Terms text={wattsText(power)} /></div>
			</div>

			<div class="ctl">
				<span class="lab">Call-sign suffix</span>
				<div class="seg" role="group" aria-label="Call-sign suffix">
					{#each SUFFIXES as o (o.v)}
						<button
							type="button"
							class={['opt', suffix === o.v && 'on']}
							aria-pressed={suffix === o.v}
							onclick={() => {
								suffix = o.v;
								touch();
							}}>{o.label}</button
						>
					{/each}
				</div>
			</div>

			<div class="ctl">
				<span class="lab">Band {s.bandNote ? `(${s.bandNote})` : ''}</span>
				<div class="bands" role="group" aria-label="Band">
					{#each bands as o (o.id)}
						<button
							type="button"
							class={['opt', band === o.id && 'on']}
							aria-pressed={band === o.id}
							disabled={s.fixedBand && o.id !== band}
							onclick={() => {
								band = o.id;
								touch();
							}}>{o.chip}</button
						>
					{/each}
				</div>
			</div>

			<div class="ctl">
				<span class="lab">Power {s.powerNote ? `(${s.powerNote})` : ''}</span>
				<div class="row pw" style="--gap: 0.4rem">
					<button type="button" class="btn small" onclick={() => step(-1)} disabled={fixedPower || power === POWER_STEPS[0]} aria-label="Less power">−</button>
					<span class="mono pv"><Terms text={wattsText(power)} /></span>
					<button type="button" class="btn small" onclick={() => step(1)} disabled={fixedPower || power === POWER_STEPS.at(-1)} aria-label="More power"
						>+</button
					>
				</div>
			</div>

			{#if mode === 'water'}
				<div class="ctl">
					<button
						type="button"
						class={['btn', 'small', asked && 'ok']}
						disabled={asked}
						onclick={() => {
							asked = true;
							touch();
						}}>{asked ? `✓ ${s.skipper ?? 'Skipper'}: “Yes, go ahead.”` : 'Ask the skipper or owner'}</button
					>
				</div>
			{/if}

			<div class="row acts" style="--gap: 0.5rem">
				<button type="button" class="btn primary" onclick={() => press('tx')}>Transmit</button>
				<button type="button" class="btn" onclick={() => press('off')}>Stay off the air</button>
			</div>
		</section>
	</div>

	<div class="verdict" aria-live="polite">
		{#if result}
			<p class={['status', result.pass ? 'good' : 'bad']}>{result.pass ? '✓' : '✗'} <Terms text={result.text} /></p>
			{#if result.rows.length}
				<table class="rules">
					<tbody>
						{#each result.rows as r (r.rule)}
							<tr class={r.ok ? 'ok' : 'no'}>
								<td class="mark">{r.ok ? '✓ OK' : '✗ Not OK'}</td>
								<th scope="row">{r.rule}</th>
								<td><Terms text={r.text} /></td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
			{#if result.pass}
				{#if idx < missions.length - 1}
					<div class="row" style="--gap: 0.5rem; margin-top: 0.5rem">
						<button type="button" class="btn small primary" onclick={() => setUp(idx + 1)}>Next situation →</button>
					</div>
				{/if}
			{/if}
		{:else}
			<p class="small muted">
				Choose the suffix (“no suffix” is a choice too), band and power{mode === 'water' ? ', ask on board' : ''}, then press <b>Transmit</b>. If no
				setting is legal, press <b>Stay off the air</b>.
			</p>
		{/if}
		{#if allDone}
			<p class="small done">All {missions.length} situations cleared. You know the {mode === 'water' ? '/MM' : '/M'} rules!</p>
		{/if}
	</div>
</div>

<style>
	.top {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
		margin-bottom: 0.75rem;
	}
	.ie {
		background: var(--part-b-soft);
		color: var(--part-b);
		border-color: transparent;
	}
	.progress {
		display: flex;
		gap: 0.3rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.progress li {
		width: 1.7rem;
		height: 1.7rem;
		border-radius: 50%;
		display: grid;
		place-items: center;
		font: 700 0.8rem var(--font-mono);
		border: 1.5px solid var(--line-strong);
		color: var(--muted);
		background: var(--surface);
	}
	.progress li.now {
		border-color: var(--accent);
		color: var(--accent-ink);
		box-shadow: 0 0 0 3px var(--accent-soft);
	}
	.progress li.ok {
		background: var(--ok);
		border-color: var(--ok);
		color: #fff;
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
		gap: 1rem;
		align-items: start;
	}
	.scene {
		padding: 0.6rem;
	}
	.scene p {
		margin: 0.4rem 0 0;
	}
	.eyebrow {
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.story {
		font-size: 0.95rem;
	}
	.goal {
		font-size: 0.95rem;
		background: var(--accent-soft);
		padding: 0.4rem 0.6rem;
		border-radius: var(--radius-sm);
	}
	.screen {
		position: relative;
		background: var(--night);
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.7rem 0.9rem;
		border: 2px solid var(--night-2);
	}
	.screen.live {
		border-color: var(--bad);
	}
	.lamp {
		position: absolute;
		top: 0.55rem;
		right: 0.7rem;
		font: 800 0.68rem var(--font-mono);
		letter-spacing: 0.08em;
		padding: 0.1rem 0.45rem;
		border-radius: 4px;
		background: #ffffff1a;
		color: #9aa3b5;
	}
	.screen.live .lamp {
		background: var(--bad);
		color: #fff;
	}
	.call {
		font-size: 1.6rem;
		font-weight: 700;
		color: var(--glow);
		letter-spacing: 0.04em;
	}
	.suf {
		color: #fff;
	}
	.line {
		font-size: 0.9rem;
		color: var(--night-ink);
	}
	.line.unset {
		color: var(--series-2);
		font-style: italic;
	}
	.ctl {
		margin-top: 0.65rem;
	}
	.lab {
		display: block;
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--muted);
		margin-bottom: 0.25rem;
	}
	.seg,
	.bands {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.opt {
		font: 600 0.82rem var(--font-mono);
		padding: 0.3rem 0.55rem;
		border-radius: 6px;
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}
	.opt.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	.opt:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}
	.pv {
		min-width: 9.5rem;
		text-align: center;
		font-weight: 700;
	}
	.acts {
		margin-top: 0.85rem;
	}
	.verdict {
		margin-top: 0.9rem;
	}
	.status {
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		margin: 0 0 0.4rem;
		font-weight: 600;
	}
	.status.good {
		background: var(--ok-soft);
	}
	.status.bad {
		background: var(--bad-soft);
	}
	.rules {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.9rem;
	}
	.rules td,
	.rules th {
		padding: 0.35rem 0.5rem;
		border-bottom: 1px solid var(--line);
		text-align: left;
		vertical-align: top;
	}
	.rules th {
		white-space: nowrap;
	}
	.mark {
		white-space: nowrap;
		font-weight: 700;
	}
	tr.ok .mark {
		color: var(--ok);
	}
	tr.no .mark {
		color: var(--bad);
	}
	tr.no {
		background: var(--bad-soft);
	}
	.done {
		color: var(--ok);
		font-weight: 700;
	}
	@media (max-width: 640px) {
		.grid {
			grid-template-columns: 1fr;
		}
		/* stack each row: status and rule on one line, the reason underneath */
		.rules tr {
			display: grid;
			grid-template-columns: auto 1fr;
			border-bottom: 1px solid var(--line);
		}
		.rules td,
		.rules th {
			border-bottom: 0;
		}
		.rules td:last-child {
			grid-column: 1 / -1;
			padding-top: 0;
		}
	}
</style>
