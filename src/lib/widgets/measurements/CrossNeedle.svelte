<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { makeRng, randomSeed, type Rng } from '#lib/quiz/rng';
	import { readNumber } from '#lib/quiz/format';
	import { crossNeedleSvg, NEEDLE_POOL, swrText } from '#lib/waves/measurements-meters';
	import NumberNote from '#lib/components/NumberNote.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const GOAL = 3;

	// the first meter is fixed so the server-rendered page matches the browser; random afterwards
	let rng: Rng | undefined;
	const random = () => (rng ??= makeRng(randomSeed()));

	let m = $state({ pf: 90, pr: 10, swr: 2 });
	type Key = 'fwd' | 'ref' | 'net';
	let inputs = $state<Record<Key, string>>({ fwd: '', ref: '', net: '' });
	let status = $state<Partial<Record<Key | 'swr' | 'act', 'ok' | 'bad' | 'shown'>>>({});
	let swrPick = $state<number | null>(null);
	let actPick = $state<number | null>(null);
	let actOrder = $state([0, 1, 2, 3]);
	let solved = $state(0);
	/** what is still missing or unreadable after the last “Check” */
	let message = $state('');

	const truth = $derived({ fwd: m.pf, ref: m.pr, net: m.pf - m.pr });
	// The forward scale has a tick every 1 W up to 10 W and every 5 W above it: a reading must be within half a tick.
	// Net stays tighter than the smallest reflected reading (1 W), so typing the forward power as the net is never accepted
	const tol = (k: Key) => (k === 'fwd' && truth.fwd > 10 ? 2.5 : 0.5);
	const infinite = $derived(!Number.isFinite(m.swr));
	const SWR_CHOICES = [1, 1.5, 2, 3, 5, Infinity];
	const ACTIONS = [
		'Stop transmitting now and find the fault',
		'Carry on: it is only a reading',
		'Turn the power up to push through',
		'Retune the ATU while transmitting at full power'
	];
	const done = (k: Key | 'swr' | 'act') => status[k] === 'ok' || status[k] === 'shown';
	const keys = $derived<(Key | 'swr' | 'act')[]>(infinite ? ['fwd', 'ref', 'net', 'swr', 'act'] : ['fwd', 'ref', 'net', 'swr']);
	const allDone = $derived(keys.every(done));
	const shown = $derived(Object.values(status).includes('shown'));
	const svg = $derived(crossNeedleSvg(m.pf, m.pr, { showCrossing: status.swr === 'ok' || status.swr === 'shown' }));

	const FIELDS: { key: Key; label: string; hint: () => string }[] = [
		{ key: 'fwd', label: 'Forward power', hint: () => 'blue needle, FWD scale' },
		{ key: 'ref', label: 'Reflected power', hint: () => 'orange needle, REF scale' },
		// spell the numbers out only once both needles have been read, or this hint would give them away
		{ key: 'net', label: 'Net power to the antenna', hint: () => (done('fwd') && done('ref') ? `${m.pf} − ${m.pr} = ${m.pf - m.pr} W` : 'forward − reflected') }
	];

	const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
	function check(e: Event) {
		e.preventDefault();
		if (allDone) return;
		const missing: string[] = [];
		const unread: string[] = [];
		for (const f of FIELDS) {
			if (done(f.key)) continue;
			const v = readNumber(inputs[f.key], 'W').value;
			if (v === null) {
				status[f.key] = undefined;
				(inputs[f.key].trim() ? unread : missing).push(f.label.toLowerCase());
				continue;
			}
			status[f.key] = Math.abs(v - truth[f.key]) <= tol(f.key) ? 'ok' : 'bad';
		}
		if (!done('swr')) {
			if (swrPick !== null) status.swr = swrPick === m.swr ? 'ok' : 'bad';
			else missing.push('the SWR (press one of its buttons)');
		}
		if (infinite && !done('act')) {
			if (actPick !== null) status.act = actPick === 0 ? 'ok' : 'bad';
			else if (status.swr === 'ok') missing.push('what to do now');
		}
		message = [
			unread.length ? `I couldn’t read your ${list(unread)}: see the note under the box.` : '',
			missing.length ? `Still to answer: ${list(missing)}.` : ''
		]
			.filter(Boolean)
			.join(' ');
		if (allDone && !shown) {
			solved++;
			if (solved >= GOAL) w.complete();
		}
	}
	function show() {
		for (const k of keys) if (!done(k)) status[k] = 'shown';
		message = '';
	}
	/** On a phone the meter face is small, so new meters keep the reflected needle on a numbered tick there. */
	const REF_NUMBERED = [0, 2, 5, 10, 15, 20];
	function next() {
		const r = random();
		const narrow = typeof window !== 'undefined' && window.matchMedia('(max-width: 480px)').matches;
		const pool = narrow ? NEEDLE_POOL.filter((p) => REF_NUMBERED.includes(p.pr)) : NEEDLE_POOL;
		let n = r.pick(pool);
		while (n.pf === m.pf && n.pr === m.pr) n = r.pick(pool);
		m = { ...n };
		inputs = { fwd: '', ref: '', net: '' };
		status = {};
		swrPick = null;
		actPick = null;
		message = '';
		actOrder = r.shuffle([0, 1, 2, 3]);
	}
</script>

<div class="cn">
	<div class="layout">
		<div class="face">{@html svg}</div>
		<form class="fields" onsubmit={check}>
			<p class="small muted">Read each needle on its own scale: FWD is forward power, REF is reflected power. Where they cross, the red curve tells you the <Abbr t="SWR" />.</p>
			{#each FIELDS as f (f.key)}
				<label class={['field', status[f.key]]}>
					<span class="small"><b>{f.label}</b></span>
					{#if done(f.key)}
						<span class="mono val">{truth[f.key]} W {status[f.key] === 'ok' ? '✓' : ''}</span>
						<span class="tiny muted">{f.hint()}</span>
					{:else}
						<span class="row" style="--gap: 0.35rem">
							<input class="mono" bind:value={inputs[f.key]} inputmode="decimal" autocomplete="off" aria-label="{f.label} in watts" />
							<span class="mono">W</span>
						</span>
						<NumberNote text={inputs[f.key]} unit="W" />
						{#if status[f.key] === 'bad'}<span class="tiny bad">Not quite. {f.key === 'net' ? 'Net = forward − reflected.' : 'Follow the needle to its own scale.'}</span>{/if}
					{/if}
				</label>
			{/each}
			<div class={['field', status.swr]}>
				<span class="small"><b><Abbr t="SWR" /></b></span>
				{#if done('swr')}
					<span class="mono val">{swrText(m.swr)}{Number.isFinite(m.swr) ? ':1' : ''} {status.swr === 'ok' ? '✓' : ''}</span>
					<span class="tiny muted">{infinite ? 'everything sent out is coming back' : m.swr === 1 ? 'nothing comes back: the reflected needle has not moved' : 'the needles cross on this curve'}</span>
				{:else}
					<div class="chips" role="group" aria-label="SWR reading">
						{#each SWR_CHOICES as c (c)}
							<button type="button" class={['schip', 'mono', swrPick === c && 'on']} aria-pressed={swrPick === c} onclick={() => (swrPick = c)}>{swrText(c)}</button>
						{/each}
					</div>
					{#if status.swr === 'bad'}<span class="tiny bad">Look again at which red curve passes through the crossing.</span>{/if}
				{/if}
			</div>
			{#if infinite && (status.swr === 'ok' || status.swr === 'shown')}
				<div class={['field', status.act]}>
					<span class="small"><b><AbbrText text="The SWR is infinite. What now?" /></b></span>
					{#if done('act')}
						<span class="val"><AbbrText text={ACTIONS[0]} /> {status.act === 'ok' ? '✓' : ''}</span>
						<span class="tiny muted">An open or short circuit sends everything back, and that can damage the transmitter.</span>
					{:else}
						<div class="acts" role="group" aria-label="What to do">
							{#each actOrder as i (i)}
								<button type="button" class={['achip', actPick === i && 'on']} aria-pressed={actPick === i} onclick={() => (actPick = i)}><AbbrText text={ACTIONS[i]} interactive={false} /></button>
							{/each}
						</div>
						{#if status.act === 'bad'}<span class="tiny bad">That risks damaging the transmitter. Think again.</span>{/if}
					{/if}
				</div>
			{/if}
			<div class="row" style="--gap: 0.4rem">
				{#if !allDone}
					<button class="btn small primary">Check</button>
					<button type="button" class="btn small ghost" onclick={show}>Show me</button>
				{:else}
					<button type="button" class="btn small primary" onclick={next}>New meter →</button>
				{/if}
			</div>
			<p class="small bad" aria-live="polite">{message}</p>
			<p class="tiny muted" aria-live="polite">
				{solved >= GOAL ? `Read on your own: ${GOAL}/${GOAL} ✓ done. Extra meters are for practice.` : `Read on your own: ${solved}/${GOAL}`}{allDone && shown ? ' · this one doesn’t count (you used “Show me”)' : ''}
			</p>
		</form>
	</div>
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1.35fr) minmax(220px, 1fr);
		gap: 1.1rem;
		align-items: start;
	}
	.fields {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.fields p {
		margin: 0;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}
	.field input {
		width: 6.5rem;
	}
	.field.bad input {
		border-color: var(--bad);
	}
	.val {
		font-weight: 700;
	}
	.field.ok .val {
		color: var(--ok);
	}
	.bad {
		color: var(--bad);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.schip,
	.achip {
		border: 1px solid var(--line-strong);
		background: var(--surface);
		color: var(--ink);
		border-radius: 8px;
		padding: 0.25rem 0.55rem;
		cursor: pointer;
		font: inherit;
		font-size: 0.88rem;
	}
	.schip {
		min-width: 2.6rem;
		font-weight: 700;
	}
	.acts {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.achip {
		text-align: left;
	}
	.schip.on,
	.achip.on {
		background: var(--accent);
		border-color: var(--accent);
		color: #fff;
	}
	@media (max-width: 700px) {
		.layout {
			grid-template-columns: 1fr;
		}
	}
</style>
