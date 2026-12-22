<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import type { Story, Step, RuleId, Speaker } from '#lib/content/data/emergency-stories';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	/** A scripted radio story: a receive log, decisions to make, details to note. Used by the listening-watch and storm-shift widgets. */
	let { story }: { story: Story } = $props();
	const w = useWidget();

	type Entry = { kind: 'step'; step: Step } | { kind: 'act'; text: string; t?: string };
	const interactive = (s: Step) => s.kind === 'decide' || s.kind === 'capture';
	const nextFrom = (steps: Step[], i: number) => {
		while (i < steps.length && !interactive(steps[i])) i++;
		return i;
	};

	// svelte-ignore state_referenced_locally
	const S = story;
	let sceneIdx = $state(0);
	let at = $state(nextFrom(S.scenes[0].steps, 0));
	/** wrong options already tried at the current step */
	let wrong = $state<number[]>([]);
	/** the option that solved the current step (decide), or -1 for a finished capture */
	let solvedWith = $state<number | null>(null);
	let filled = $state<Record<string, string>>({});
	let acts = $state<{ after: number; text: string }[]>([]);
	let ticked = $state<RuleId[]>([]);
	let results = $state<('first' | 'retry')[]>([]);
	let mistakes = $state(0);

	const scene = $derived(S.scenes[sceneIdx]);
	const step = $derived(at < scene.steps.length ? scene.steps[at] : null);
	const sceneOver = $derived(step === null);
	const lastScene = $derived(sceneIdx === S.scenes.length - 1);
	const storyOver = $derived(sceneOver && lastScene);
	const decisions = $derived(S.scenes.flatMap((sc) => sc.steps.filter((s) => s.kind === 'decide').map((s) => (s.kind === 'decide' ? s.topic : ''))));
	const firstTry = $derived(results.filter((r) => r === 'first').length);
	const goalMet = $derived(
		S.need ? storyOver && firstTry >= S.need : storyOver && (S.rules ?? []).every((r) => ticked.includes(r.id))
	);
	$effect(() => {
		if (goalMet) w.complete();
	});

	/** log entries: every step before the cursor (all of them once the scene is over), with your choices woven in */
	const log = $derived.by(() => {
		const upto = sceneOver ? scene.steps.length : at + (solvedWith !== null ? 1 : 0);
		const out: Entry[] = [];
		scene.steps.slice(0, upto).forEach((s, i) => {
			if (!interactive(s)) out.push({ kind: 'step', step: s });
			for (const a of acts) if (a.after === i) out.push({ kind: 'act', text: a.text });
		});
		return out;
	});
	const heardAt = $derived(
		(scene.steps.slice(0, sceneOver ? scene.steps.length : at).find((s) => s.kind === 'line' && s.who === 'distress') as { t: string } | undefined)?.t
	);

	type Seg = { text: string; slot?: string };
	function segments(text: string): Seg[] {
		const out: Seg[] = [];
		let last = 0;
		for (const m of text.matchAll(/\[\[(\w+)\|([^\]]+)\]\]/g)) {
			if (m.index > last) out.push({ text: text.slice(last, m.index) });
			out.push({ text: m[2], slot: m[1] });
			last = m.index + m[0].length;
		}
		if (last < text.length) out.push({ text: text.slice(last) });
		return out;
	}
	const plain = (text: string) => text.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');

	const capturing = $derived(step?.kind === 'capture' && solvedWith === null ? step.slots : []);

	function tick(rules?: RuleId[]) {
		for (const r of rules ?? []) if (!ticked.includes(r)) ticked = [...ticked, r];
	}
	function choose(i: number) {
		if (step?.kind !== 'decide' || solvedWith !== null || wrong.includes(i)) return;
		if (step.options[i].ok) {
			solvedWith = i;
			results = [...results, wrong.length ? 'retry' : 'first'];
			acts = [...acts, { after: at, text: step.options[i].text }];
			tick(step.rules);
		} else {
			wrong = [...wrong, i];
			mistakes++;
		}
	}
	function capture(slot: string, text: string) {
		if (step?.kind !== 'capture' || solvedWith !== null || !step.slots.includes(slot)) return;
		filled = { ...filled, [slot]: text };
		if (step.slots.every((s) => filled[s])) {
			solvedWith = -1;
			acts = [...acts, { after: at, text: 'You write it all down.' }];
			tick(step.rules);
		}
	}
	function proceed() {
		at = nextFrom(scene.steps, at + 1);
		wrong = [];
		solvedWith = null;
	}
	function nextScene() {
		sceneIdx++;
		at = nextFrom(S.scenes[sceneIdx].steps, 0);
		wrong = [];
		solvedWith = null;
		filled = {};
		acts = [];
	}

	const WHO: Record<Speaker, string> = { you: 'You', friend: '', distress: 'Unknown', ncs: 'net control', station: '' };
	function speaker(s: Step): string {
		if (s.kind !== 'line') return '';
		if (s.who === 'ncs') return `${s.call} · net control`;
		return s.call ?? WHO[s.who];
	}
	const status = $derived(
		[
			S.rules && `Rules ticked: ${ticked.length}/${S.rules.length}`,
			`wrong picks: ${mistakes}`,
			S.need && `right first time: ${firstTry}/${decisions.length} (goal ${S.need})`
		]
			.filter(Boolean)
			.join(' · ')
			.replace(/^w/, 'W')
	);
	const why = $derived(
		step?.kind === 'decide' ? (solvedWith !== null ? step.options[solvedWith] : wrong.length ? step.options[wrong.at(-1)!] : null) : null
	);
	/** the term the open decision asks about: its tooltip would give the answer away */
	const asking = $derived(step?.kind === 'decide' && solvedWith === null ? step.asks : undefined);
</script>

{#snippet tip(text: string, interactive = true)}
	{#if asking}
		{#each text.split(asking) as part, i (i)}{#if i}{asking}{/if}<AbbrText text={part} {interactive} />{/each}
	{:else}
		<AbbrText {text} {interactive} />
	{/if}
{/snippet}

<div class="rs">
	<header class="scene">
		<div class="row" style="--gap: 0.4rem">
			{#if S.scenes.length > 1}<span class="eyebrow">{S.need ? 'Part' : 'Scenario'} {sceneIdx + 1} of {S.scenes.length}</span>{/if}
			<!-- one inner span: a chip is a flex box, which would space out the tagged words -->
			{#each scene.chips as c (c)}<span class="chip"><span>{@render tip(c)}</span></span>{/each}
		</div>
		<h4>{scene.title}</h4>
		<p class="small">{@render tip(scene.setting)}</p>
	</header>

	<div class="grid">
		<div class="log" role="log" aria-live="polite" aria-label="Receive log">
			<p class="logtitle">Receive log</p>
			{#each log as e, i (i)}
				{#if e.kind === 'act'}
					<div class="entry act"><span class="t"></span><span class="msg">→ {@render tip(e.text)}</span></div>
				{:else if e.step.kind === 'narr'}
					<div class="entry narr"><span class="t mono">{e.step.t ?? ''}</span><span class="msg">{@render tip(e.step.text)}</span></div>
				{:else if e.step.kind === 'line'}
					{const s = $derived(e.step)}
					<div class={['entry', 'line', s.who, s.faint && 'faint']}>
						<span class="t mono">{s.t}</span>
						<span class="msg">
							<span class="who">{speaker(s)}</span>
							{#if s.faint}<span class="ftag">(faint)</span>{/if}
							{#each segments(s.text) as g, j (j)}
								{#if g.slot && capturing.includes(g.slot) && !filled[g.slot]}
									<span
										class="phrase"
										role="button"
										tabindex="0"
										onclick={() => capture(g.slot!, g.text)}
										onkeydown={(ev) => {
											if (ev.key === 'Enter' || ev.key === ' ') {
												ev.preventDefault();
												capture(g.slot!, g.text);
											}
										}}
										aria-label="Note down: {g.text}">{g.text}</span
									>
								{:else if g.slot && filled[g.slot] === g.text}
									<mark class="got">{g.text}</mark>
								{:else}
									{@render tip(g.text)}
								{/if}
							{/each}
						</span>
					</div>
				{/if}
			{/each}
			{#if !log.length}<p class="quiet">The band is quiet…</p>{/if}
		</div>

		<div class="act-panel" aria-live="polite">
			{#if step?.kind === 'decide'}
				<p class="prompt"><b>{@render tip(step.prompt)}</b></p>
				<div class="opts">
					{#each step.options as o, i (i)}
						{const isWrong = $derived(wrong.includes(i))}
						{const isRight = $derived(solvedWith === i)}
						<button class={['opt', isWrong && 'no', isRight && 'yes']} disabled={isWrong || (solvedWith !== null && !isRight)} aria-pressed={isRight} onclick={() => choose(i)}>
							<span class="mk" aria-hidden="true">{isRight ? '✓' : isWrong ? '✗' : ''}</span><span>{@render tip(o.text, false)}</span>
						</button>
					{/each}
				</div>
				{#if why}
					<p class={['fb', solvedWith !== null ? 'good' : 'bad']}><b>{solvedWith !== null ? '✓' : '✗ Not that.'}</b> {@render tip(why.why)}{solvedWith === null ? ' Pick again.' : ''}</p>
				{/if}
			{:else if step?.kind === 'capture'}
				<p class="prompt"><b>{step.prompt}</b></p>
				{#if solvedWith !== null}<p class="fb good"><b>✓ All noted.</b> Write down everything you hear: who, where, what’s wrong, how many people, and when.</p>{/if}
			{:else if sceneOver && !(storyOver && S.need)}
				<p class="fb end">{@render tip(scene.end)}</p>
			{/if}

			<div class="row" style="--gap: 0.5rem">
				{#if step && solvedWith !== null}
					<button class="btn small primary" onclick={proceed}>Continue ▸</button>
				{:else if sceneOver && !lastScene}
					<button class="btn small primary" onclick={nextScene}>Next {S.need ? 'part' : 'scenario'} ▸</button>
				{/if}
			</div>
			{#if storyOver && S.need}
				<p class={['fb', goalMet ? 'good' : 'bad']}>
					{@render tip(scene.end)} <b>{firstTry} of {decisions.length} right first time.</b>
					{goalMet ? 'You know what to do on a stormy night.' : `You need ${S.need} for the challenge: press Reset and try again.`}
				</p>
			{/if}
		</div>

		<aside class="side">
			{#if scene.slots}
				<div class="pad">
					<p class="eyebrow">Notepad</p>
					<dl>
						<dt>Time</dt>
						<dd class="mono">{heardAt ?? '…'}</dd>
						{#each scene.slots as sl (sl.id)}
							<dt>{sl.label}</dt>
							<dd class={[filled[sl.id] && 'ok']}>{filled[sl.id] ? `✓ ${filled[sl.id]}` : '…'}</dd>
						{/each}
					</dl>
				</div>
			{/if}
			{#if S.rules}
				<div class="rules">
					<p class="eyebrow">The rules · {ticked.length}/{S.rules.length}</p>
					<ul>
						{#each S.rules as r (r.id)}
							{const on = $derived(ticked.includes(r.id))}
							<li class={[on && 'on']}><span class="mk" aria-hidden="true">{on ? '✓' : '○'}</span>{r.text}<span class="sr-only">{on ? ' (done)' : ' (not yet)'}</span></li>
						{/each}
					</ul>
				</div>
			{/if}
			{#if S.need}
				<div class="rules">
					<p class="eyebrow">Decisions · {firstTry} right first time</p>
					<ol>
						{#each decisions as d, i (i)}
							{const r = $derived(results[i])}
							<li class={[r]}><span class="mk" aria-hidden="true">{r === 'first' ? '✓' : r === 'retry' ? '↻' : '○'}</span><span>{#if r}<AbbrText text={d} />{:else}{d}{/if}</span><span class="sr-only">{r === 'first' ? ' (right first time)' : r === 'retry' ? ' (right after a retry)' : ''}</span></li>
						{/each}
					</ol>
				</div>
			{/if}
		</aside>
	</div>

	<p class="tiny muted status">{status}</p>
</div>

<style>
	.scene {
		margin-bottom: 0.6rem;
	}
	.scene h4 {
		margin: 0.35rem 0 0.15rem;
		font-size: 1.05rem;
	}
	.scene p {
		margin: 0;
		color: var(--ink-2);
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
		grid-template-areas: 'log side' 'act act';
		gap: 0.75rem;
		align-items: start;
	}
	.log {
		grid-area: log;
	}
	.side {
		grid-area: side;
	}
	.act-panel {
		grid-area: act;
	}
	.log {
		background: radial-gradient(120% 140% at 0% 0%, var(--night-2), var(--night));
		color: var(--night-ink);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.75rem;
		min-height: 12rem;
		font-size: 0.9rem;
	}
	.logtitle {
		margin: 0 0 0.4rem;
		font: 700 0.66rem var(--font-sans);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--glow);
	}
	.quiet {
		color: #9aa3b5;
		font-style: italic;
		margin: 0;
	}
	.entry {
		display: grid;
		grid-template-columns: 3.1rem 1fr;
		gap: 0.4rem;
		padding: 0.3rem 0;
		border-top: 1px solid #ffffff14;
		line-height: 1.45;
	}
	.entry:first-of-type {
		border-top: 0;
	}
	.t {
		color: #9aa3b5;
		font-size: 0.78rem;
		padding-top: 0.1rem;
	}
	.who {
		display: inline-block;
		font: 700 0.7rem var(--font-sans);
		letter-spacing: 0.03em;
		padding: 0.05rem 0.45rem;
		margin-right: 0.35rem;
		border-radius: 999px;
		background: #ffffff1f;
		color: var(--night-ink);
		vertical-align: 0.08em;
	}
	.line.you .msg {
		color: #cfd6e4;
	}
	.line.you .who {
		background: color-mix(in srgb, var(--series) 45%, transparent);
	}
	.line.distress .who {
		background: color-mix(in srgb, var(--bad) 55%, transparent);
	}
	.line.ncs .who {
		background: color-mix(in srgb, var(--series-2) 55%, transparent);
	}
	/* the log is dark in both themes, so the usual pale hover highlight would hide the text */
	.log :global(.abbr:hover),
	.log :global(.abbr:focus-visible) {
		background: #ffffff1f;
	}
	.faint .msg {
		font-style: italic;
		color: #c3cad8;
	}
	.ftag {
		font-size: 0.72rem;
		color: #9aa3b5;
		margin-right: 0.3rem;
		font-style: normal;
	}
	.narr .msg {
		color: #b8c0cf;
		font-style: italic;
	}
	.act .msg {
		color: var(--glow);
		font-weight: 600;
	}
	.phrase {
		font-style: italic;
		-webkit-box-decoration-break: clone;
		box-decoration-break: clone;
		color: #fff;
		background: color-mix(in srgb, var(--glow) 18%, transparent);
		border-bottom: 2px dotted var(--glow);
		padding: 0 0.15rem;
		border-radius: 3px;
		cursor: pointer;
	}
	.phrase:focus-visible {
		outline: 2px solid var(--glow);
		outline-offset: 1px;
	}
	.phrase:hover,
	.phrase:focus-visible {
		background: color-mix(in srgb, var(--glow) 35%, transparent);
	}
	.got {
		-webkit-box-decoration-break: clone;
		box-decoration-break: clone;
		background: color-mix(in srgb, var(--ok) 40%, transparent);
		color: #fff;
		padding: 0 0.15rem;
		border-radius: 3px;
	}
	.side {
		display: grid;
		gap: 0.6rem;
	}
	.pad,
	.rules {
		background: var(--surface-2);
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.7rem;
	}
	.pad .eyebrow,
	.rules .eyebrow {
		margin: 0 0 0.3rem;
		font-size: 0.66rem;
	}
	dl {
		margin: 0;
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.15rem 0.6rem;
		font-size: 0.84rem;
	}
	dt {
		font-weight: 700;
		color: var(--ink-2);
	}
	dd {
		margin: 0;
		color: var(--muted);
		border-bottom: 1px dashed var(--line-strong);
	}
	dd.ok {
		color: var(--ok);
		font-weight: 600;
		border-bottom-color: transparent;
	}
	ul,
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		font-size: 0.82rem;
		display: grid;
		gap: 0.15rem;
	}
	li {
		display: flex;
		gap: 0.4rem;
		color: var(--ink-2);
		line-height: 1.35;
	}
	li .mk {
		width: 1rem;
		flex: none;
		color: var(--muted);
		font-weight: 800;
	}
	li.on,
	li.first {
		color: var(--ink);
	}
	li.on .mk,
	li.first .mk {
		color: var(--ok);
	}
	li.retry .mk {
		color: var(--series-2);
	}
		.prompt {
		margin: 0 0 0.45rem;
	}
	.opts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.45rem;
		margin-bottom: 0.5rem;
	}
	.opt {
		display: flex;
		gap: 0.4rem;
		align-items: flex-start;
		text-align: left;
		font: inherit;
		font-size: 0.92rem;
		line-height: 1.35;
		color: var(--ink);
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.7rem;
		cursor: pointer;
	}
	.opt:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.opt:disabled {
		cursor: default;
	}
	.opt .mk {
		font-weight: 800;
		flex: none;
	}
	.opt.no {
		border-color: var(--bad);
		background: var(--bad-soft);
		color: var(--ink-2);
	}
	.opt.no .mk {
		color: var(--bad);
	}
	.opt.yes {
		border-color: var(--ok);
		background: var(--ok-soft);
		font-weight: 600;
	}
	.opt.yes .mk {
		color: var(--ok);
	}
	.opt:disabled:not(.no):not(.yes) {
		opacity: 0.55;
	}
	.fb {
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		margin: 0 0 0.5rem;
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
	.status {
		margin: 0.5rem 0 0;
	}
	@media (max-width: 640px) {
		/* on a phone the decision sits straight under the log, before the notepad and the rules */
		.grid {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas: 'log' 'act' 'side';
		}
		.opts {
			grid-template-columns: 1fr;
		}
		.log {
			min-height: 6rem;
		}
	}
</style>
