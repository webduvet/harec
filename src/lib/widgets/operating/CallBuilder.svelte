<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import { CALL_MISSIONS, TILE_GROUPS, checkCall, exampleCall, type CallVerdict } from '#lib/content/data/operating';
	import Tagged from './Tagged.svelte';

	const w = useWidget();
	const N = CALL_MISSIONS.length;

	let idx = $state(0);
	let strip = $state<string[]>([]);
	let verdict = $state<CallVerdict | null>(null);
	let solved = $state<Record<string, string[]>>({});
	let fails = $state(0);
	let showMe = $state(false);

	const m = $derived(CALL_MISSIONS[idx]);
	const count = $derived(Object.keys(solved).length);
	const isSolved = $derived(!!solved[m.id]);

	function add(t: string) {
		if (strip.includes(t) || isSolved) return;
		strip = [...strip, t];
		verdict = null;
	}
	function remove(i: number) {
		if (isSolved) return;
		strip = strip.filter((_, j) => j !== i);
		verdict = null;
	}
	function send() {
		// a verdict is cleared whenever the strip changes, so this ignores a second Send on the same build
		if (!strip.length || isSolved || verdict) return;
		verdict = checkCall(m, strip);
		if (verdict.ok) {
			solved[m.id] = [...strip];
			if (Object.keys(solved).length === N) w.complete();
		} else fails++;
	}
	function go(i: number) {
		idx = i;
		const done = solved[CALL_MISSIONS[i].id];
		strip = done ? [...done] : [];
		verdict = done ? checkCall(CALL_MISSIONS[i], done) : null;
		fails = 0;
		showMe = false;
	}
	function next() {
		const open = CALL_MISSIONS.findIndex((x, i) => i > idx && !solved[x.id]);
		const any = CALL_MISSIONS.findIndex((x) => !solved[x.id]);
		go(open >= 0 ? open : Math.max(any, 0));
	}
</script>

<div class="cb">
	<div class="card-m">
		<div class="row" style="--gap: 0.5rem">
			<span class="eyebrow">Mission {idx + 1}/{N}</span>
			<span class={['mode', m.mode]}>
				{#if m.mode === 'phone'}
					<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="1.5" width="5" height="8" rx="2.5" /><path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2" /></svg>
					Phone
				{:else}
					<svg viewBox="0 0 16 16" aria-hidden="true" class="fill"><rect x="0.5" y="6.5" width="7" height="3" rx="1.5" /><circle cx="10.5" cy="8" r="1.6" /><circle cx="14.5" cy="8" r="1.6" /></svg>
					Morse
				{/if}
			</span>
		</div>
		<p class="goal"><Tagged text={m.goal} /></p>
		<p class="tiny muted">You are <b class="mono">EI4QXZ</b>. Tap tiles to build the transmission in order; tap a tile in the strip to take it out.</p>
	</div>

	<div class="strip mono" aria-live="polite" aria-label="Your transmission: {strip.join(' ') || 'empty'}">
		{#if strip.length}
			{#each strip as t, i (t)}
				<button class="chip-t" onclick={() => remove(i)} title="Take this tile out" disabled={isSolved}>{t}</button>
			{/each}
		{:else}
			<span class="ph">Tap tiles to build your transmission</span>
		{/if}
	</div>

	<div class="row" style="--gap: 0.4rem">
		<button class="btn small primary" onclick={send} disabled={!strip.length || isSolved || !!verdict}>Send</button>
		<button class="btn small" onclick={() => ((strip = []), (verdict = null))} disabled={!strip.length || isSolved}>Clear</button>
		{#if fails >= 2 && !isSolved}<button class="btn small ghost" onclick={() => (showMe = !showMe)}>{showMe ? 'Hide' : 'Show me a correct one'}</button>{/if}
		{#if isSolved && count < N}<button class="btn small primary" onclick={next}>Next mission →</button>{/if}
	</div>
	{#if showMe && !isSolved}<p class="small example">One correct way: <span class="mono">{exampleCall(m)}</span>. Now build it yourself.</p>{/if}

	{#if verdict}
		<div class={['verdict', 'small', verdict.ok ? 'good' : 'bad']} aria-live="polite">
			<b>{verdict.ok ? '✓ On the air!' : '✗ Not quite.'}</b>
			<Tagged text={verdict.text} />
			{#if verdict.note}<span class="note"><Tagged text={verdict.note} /></span>{/if}
		</div>
	{/if}

	<div class={['tray', isSolved && 'rest']}>
		{#each TILE_GROUPS as g (g.name)}
			<div class="grp">
				<span class="gname">{g.name}</span>
				<div class="tiles">
					{#each g.tiles as t (t)}
						<button class={['tile', 'mono', strip.includes(t) && 'used']} disabled={strip.includes(t) || isSolved} onclick={() => add(t)}>{t}</button>
					{/each}
				</div>
			</div>
		{/each}
	</div>

	<ol class="missions">
		{#each CALL_MISSIONS as x, i (x.id)}
			<li>
				<button class={['ml', i === idx && 'cur', solved[x.id] && 'done']} onclick={() => go(i)}>
					<span aria-hidden="true">{solved[x.id] ? '✓' : '○'}</span>
					<span class="mk">{x.mode === 'phone' ? 'Phone' : 'Morse'}</span>
					<Tagged text={x.goal} interactive={false} />
				</button>
			</li>
		{/each}
	</ol>
	<p class="tiny muted">{count}/{N} calls on the air</p>
</div>

<style>
	.card-m {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.8rem;
	}
	.card-m .eyebrow {
		margin: 0;
	}
	.mode {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font: 700 0.75rem var(--font-sans);
		padding: 0.1rem 0.55rem;
		border-radius: 999px;
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.mode svg {
		width: 14px;
		height: 14px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
	}
	.mode svg.fill {
		fill: currentColor;
		stroke: none;
	}
	.mode.phone {
		background: var(--info-soft);
		color: var(--info);
	}
	.mode.cw {
		background: var(--accent-soft);
		color: var(--accent-ink);
	}
	.goal {
		margin: 0.35rem 0 0.2rem;
		font-weight: 700;
	}
	.card-m .tiny {
		margin: 0;
	}
	.strip {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		align-items: center;
		min-height: 3.2rem;
		margin: 0.6rem 0;
		padding: 0.55rem 0.7rem;
		background: var(--night);
		border-radius: var(--radius-sm);
	}
	.ph {
		color: #8d95a6;
		font-size: 0.85rem;
	}
	.chip-t {
		font: 700 0.85rem var(--font-mono);
		color: var(--night-ink);
		background: #ffffff18;
		border: 1px solid #ffffff38;
		border-radius: 6px;
		padding: 0.25rem 0.5rem;
		cursor: pointer;
	}
	.chip-t:disabled {
		cursor: default;
		background: color-mix(in srgb, var(--ok) 30%, transparent);
	}
	.example {
		margin: 0.4rem 0 0;
		padding: 0.4rem 0.7rem;
		border-radius: var(--radius-sm);
		background: var(--info-soft);
	}
	.verdict {
		margin: 0.5rem 0 0;
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
	}
	.verdict.good {
		background: var(--ok-soft);
	}
	.verdict.bad {
		background: var(--bad-soft);
	}
	.note {
		display: block;
		margin-top: 0.2rem;
		color: var(--ink-2);
	}
	.tray {
		display: grid;
		gap: 0.45rem;
		margin-top: 0.75rem;
	}
	.grp {
		display: grid;
		grid-template-columns: 3.2rem 1fr;
		gap: 0.5rem;
		align-items: start;
	}
	.gname {
		font: 700 0.72rem var(--font-sans);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--muted);
		padding-top: 0.35rem;
	}
	.tiles {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.tile {
		font: 700 0.82rem var(--font-mono);
		color: var(--ink);
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: 6px;
		padding: 0.25rem 0.5rem;
		cursor: pointer;
	}
	.tray.rest .tile {
		opacity: 0.45;
	}
	.tile:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.tile.used {
		opacity: 0.35;
	}
	.tile:disabled {
		cursor: default;
	}
	.missions {
		list-style: none;
		padding: 0;
		margin: 0.8rem 0 0.25rem;
		display: grid;
		gap: 0.2rem;
	}
	.ml {
		display: flex;
		gap: 0.45rem;
		align-items: baseline;
		width: 100%;
		text-align: left;
		font: inherit;
		font-size: 0.85rem;
		color: var(--ink-2);
		background: none;
		border: 1px solid transparent;
		border-radius: 6px;
		padding: 0.15rem 0.4rem;
		cursor: pointer;
	}
	.ml.cur {
		border-color: var(--accent);
		background: var(--accent-soft);
		color: var(--ink);
	}
	.ml.done {
		color: var(--ok);
		font-weight: 600;
	}
	.mk {
		font: 700 0.68rem var(--font-sans);
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--muted);
		min-width: 3.3rem;
	}
	@media (max-width: 640px) {
		.grp {
			grid-template-columns: 1fr;
			gap: 0.2rem;
		}
		.gname {
			padding-top: 0;
		}
	}
</style>
