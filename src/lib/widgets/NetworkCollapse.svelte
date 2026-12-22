<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import {
		R,
		S,
		P,
		at,
		collapsible,
		drawNetwork,
		explainGroup,
		mergedName,
		ohmsText,
		parseOhms,
		replaceAt,
		req,
		type Group,
		type Net
	} from '#lib/circuits/network';
	import { si } from '#lib/quiz/format';

	const w = useWidget();
	const GOAL = 3;
	const V = 12;

	const PUZZLES: Net[] = [
		S(R('R1', 47), P(R('R2', 100), R('R3', 100))),
		P(S(R('R1', 1000), R('R2', 1000)), R('R3', 2000)),
		S(R('R1', 150), P(S(R('R2', 100), R('R3', 200)), R('R4', 600))),
		S(P(R('R1', 10), R('R2', 15)), P(R('R3', 30), R('R4', 60), R('R5', 60))),
		P(S(P(R('R1', 220), R('R2', 220)), R('R3', 390)), R('R4', 1000))
	];

	let puzzle = $state(0);
	let net = $state<Net>(PUZZLES[0]);
	let selected = $state<string | null>(null);
	let answer = $state('');
	let feedback = $state<string | null>(null);
	let log = $state<{ text: string; own: boolean }[]>([]);
	let shown = $state(0);
	let solvedOwn = $state(0);

	const targets = $derived(collapsible(net).map((p) => p.join('.')));
	const svg = $derived(drawNetwork(net, { battery: V, targets }));
	const done = $derived(net.kind === 'r');
	const group = $derived(selected === null ? null : (at(net, selected === '' ? [] : selected.split('.').map(Number)) as Group));
	const groupName = (g: Group) => g.parts.map((p) => (p.kind === 'r' ? p.name : '…')).join(g.kind === 's' ? ' + ' : ' ∥ ');

	function choose(path: string) {
		selected = path;
		answer = '';
		feedback = null;
	}
	function onSvgClick(e: MouseEvent) {
		const t = (e.target as Element).closest?.('[data-path]');
		if (t) choose(t.getAttribute('data-path') ?? '');
	}

	function merge(own: boolean) {
		if (!group || selected === null) return;
		log = [...log, { text: explainGroup(group), own }];
		const path = selected === '' ? [] : selected.split('.').map(Number);
		net = replaceAt(net, path, { kind: 'r', name: mergedName(group), ohms: req(group), merged: true });
		selected = null;
		feedback = null;
		if (net.kind === 'r' && shown === 0) {
			solvedOwn++;
			if (solvedOwn >= GOAL) w.complete();
		}
	}
	function check(e: Event) {
		e.preventDefault();
		if (!group) return;
		const v = parseOhms(answer);
		if (v === null) return void (feedback = 'Type a resistance, for example 47, 4.7k or 4k7.');
		const truth = req(group);
		if (Math.abs(v - truth) / truth <= 0.01) merge(true);
		else if (group.kind === 'p' && v > Math.min(...group.parts.map(req)))
			feedback = 'Too big: resistors in parallel always total less than the smallest one.';
		else if (group.kind === 's' && v < Math.max(...group.parts.map(req)))
			feedback = 'Too small: resistors in series always total more than the largest one.';
		else feedback = group.kind === 'p' ? 'Not quite. Did you remember to flip the answer (1 ÷ …) at the end?' : 'Not quite. Check the prefixes: is everything in Ω?';
	}
	function showMe() {
		shown++;
		merge(false);
	}
	function nextPuzzle() {
		puzzle = (puzzle + 1) % PUZZLES.length;
		net = PUZZLES[puzzle];
		log = [];
		shown = 0;
		selected = null;
	}
</script>

<div class="nc">
	<div class="spread small">
		<span>Puzzle {puzzle + 1} of {PUZZLES.length} · solved on your own: {solvedOwn}/{GOAL}</span>
		{#if !done}<span class="muted">Click a highlighted group (or a button below) to simplify it.</span>{/if}
	</div>

	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="drawing" onclick={onSvgClick}>{@html svg}</div>

	{#if !done}
		<div class="row groups">
			{#each targets as t (t)}
				{const g = $derived(at(net, t === '' ? [] : t.split('.').map(Number)) as Group)}
				<button class={['btn', 'small', selected === t && 'primary']} onclick={() => choose(t)}>
					{g.kind === 's' ? 'Series' : 'Parallel'}: {groupName(g)}
				</button>
			{/each}
		</div>
		{#if group}
			<form class="ask" onsubmit={check}>
				<label for="nc-answer">
					{group.kind === 's' ? 'These are in series.' : 'These are in parallel.'} What single resistor could replace <b>{groupName(group)}</b>?
				</label>
				<div class="row">
					<input id="nc-answer" bind:value={answer} placeholder="e.g. 47 or 4k7" autocomplete="off" class="mono" />
					<span class="mono">Ω</span>
					<button class="btn primary small">Check</button>
					<button type="button" class="btn ghost small" onclick={showMe}>Show me</button>
				</div>
				{#if feedback}<p class="small bad">{feedback}</p>{/if}
			</form>
		{/if}
	{:else}
		<div class="result">
			<p>
				<b>Down to one resistor: {ohmsText(req(net))}.</b> Now Ohm’s law finishes the job: the battery current is {V} V ÷ {ohmsText(req(net))} =
				<b>{si(V / req(net), 'A', 3)}</b>.
				{shown === 0 ? 'Solved entirely on your own!' : `You used “Show me” ${shown}×. Try the next one on your own.`}
			</p>
			<button class="btn small primary" onclick={nextPuzzle}>Next puzzle →</button>
		</div>
	{/if}

	{#if log.length}
		<ol class="log small mono">
			{#each log as l, i (i)}<li class={{ own: l.own }}>{l.text}{l.own ? ' ✓' : ''}</li>{/each}
		</ol>
	{/if}
</div>

<style>
	.drawing {
		margin: 0.75rem 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
		display: flex;
		justify-content: center;
	}
	.drawing :global(.net-target) {
		fill: color-mix(in srgb, var(--accent) 10%, transparent);
		stroke: var(--accent);
		stroke-width: 1.5;
		stroke-dasharray: 5 4;
		cursor: pointer;
		transition: fill 0.15s;
	}
	.drawing :global(.net-target:hover) {
		fill: color-mix(in srgb, var(--accent) 24%, transparent);
	}
	.groups {
		--gap: 0.4rem;
	}
	.ask {
		margin-top: 0.75rem;
		background: var(--accent-soft);
		padding: 0.75rem;
		border-radius: var(--radius-sm);
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.ask input {
		width: 9rem;
	}
	.bad {
		color: var(--bad);
		margin: 0;
	}
	.result {
		background: var(--ok-soft);
		padding: 0.75rem;
		border-radius: var(--radius-sm);
	}
	.result p {
		margin: 0 0 0.5rem;
	}
	.log {
		margin: 0.75rem 0 0;
		padding-left: 1.4rem;
		color: var(--ink-2);
	}
	.log li.own {
		color: var(--ok);
	}
</style>
