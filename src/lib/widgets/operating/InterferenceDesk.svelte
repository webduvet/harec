<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import Tagged from './Tagged.svelte';

	const w = useWidget();

	type Desk = 'air' | 'own' | 'society' | 'regulator';
	const DESKS: { id: Desk; label: string; hint: string }[] = [
		{ id: 'air', label: 'Sort it out politely on air', hint: 'an honest mix-up' },
		{ id: 'own', label: 'Give way, or check your own station', hint: 'not deliberate: start on your side' },
		{ id: 'society', label: 'Report to your national society, for IARUMS', hint: 'intruders, jamming, sources abroad · the IRTS in Ireland' },
		{ id: 'regulator', label: 'Report to the regulator', hint: 'a known person who won’t stop · ComReg in Ireland' }
	];
	type Glyph = 'chat' | 'radar' | 'house' | 'globe' | 'warn' | 'band';
	interface Case {
		id: string;
		glyph: Glyph;
		text: string;
		desk: Desk;
		why: string;
	}
	const CASES: Case[] = [
		{
			id: 'drift',
			glyph: 'chat',
			text: 'Halfway through a long chat, another station starts calling CQ on your frequency. Conditions have been changing all evening.',
			desk: 'air',
			why: 'Almost certainly an honest mix-up: changing conditions brought you into range of each other. A friendly word on air sorts it out.'
		},
		{
			id: 'secondary',
			glyph: 'band',
			text: 'You are on a band where amateurs are secondary. A strong non-amateur signal starts up right next to your frequency.',
			desk: 'own',
			why: 'On a secondary band the other service has right of way. You stop and move: there is nothing to report.'
		},
		{
			id: 'neighbour',
			glyph: 'house',
			text: 'A neighbour tells you that their radio crackles whenever you transmit.',
			desk: 'own',
			why: 'Nobody is doing it on purpose: it is an everyday compatibility (EMC) problem, not a case for IARUMS or the regulator. Check your own station first, then help your neighbour.'
		},
		{
			id: 'outside',
			glyph: 'warn',
			text: 'A friend tells you your signal is also showing up on a frequency outside the amateur band.',
			desk: 'own',
			why: 'That is your own station misbehaving, and you are responsible for it. Stop transmitting and fix it before you go on.'
		},
		{
			id: 'music',
			glyph: 'globe',
			text: 'Every evening a station with no call sign plays music over part of the 40 m band. It seems to come from abroad.',
			desk: 'society',
			why: 'An intruder, probably in another country: exactly what the IARU Monitoring System is for. Report it to your national society (the IRTS in Ireland), which helps gather evidence for IARUMS.'
		},
		{
			id: 'radar',
			glyph: 'radar',
			text: 'A pulsing, radar-like noise wipes out part of the 20 m band for hours every day.',
			desk: 'society',
			why: 'A non-amateur intruder on an amateur band, from who knows where. IARUMS tracks these and takes them up with the regulators concerned. Report it through your national society.'
		},
		{
			id: 'local',
			glyph: 'warn',
			text: 'A local amateur you know keeps transmitting over your club’s net on purpose, even after you asked them to stop.',
			desk: 'regulator',
			why: 'A known person causing harmful interference, still at it after being told: that is a case for the regulator (ComReg in Ireland). Your national society can advise you.'
		},
		{
			id: 'sorry',
			glyph: 'chat',
			text: 'Someone starts talking on your frequency, realises you are there, says sorry and moves off.',
			desk: 'air',
			why: 'That is good operating on their part. A quick “no problem, 73” is all it needs.'
		}
	];

	let queue = $state<Case[]>([...CASES]);
	let right = $state<string[]>([]);
	let verdict = $state<{ ok: boolean; text: string; desk: string; picked: Desk } | null>(null);
	let firstTry = $state(0);
	let missed = $state<string[]>([]);
	const current = $derived(queue[0]);

	function route(d: Desk) {
		if (!current || verdict) return;
		if (d !== current.desk && !missed.includes(current.id)) missed = [...missed, current.id];
		const ok = d === current.desk;
		const deskName = DESKS.find((x) => x.id === current.desk)!.label;
		verdict = { ok, text: current.why, desk: deskName, picked: d };
		if (ok) {
			if (!missed.includes(current.id)) firstTry++;
			right = [...right, current.id];
			if (right.length === CASES.length) w.complete();
		}
	}
	function next() {
		if (!current || !verdict) return;
		const [c, ...rest] = queue;
		queue = verdict.ok ? rest : [...rest, c];
		verdict = null;
	}
</script>

{#snippet glyph(g: Glyph)}
	<svg viewBox="0 0 24 24" class="gl" aria-hidden="true">
		{#if g === 'chat'}
			<path d="M3 5h12v8H8l-3 3v-3H3z M10 15v2h6l3 3v-3h2V9h-4" />
		{:else if g === 'radar'}
			<path d="M2 12h3l2-6 3 12 3-12 3 12 2-6h4" />
		{:else if g === 'house'}
			<path d="M3 11l9-7 9 7 M5 10v10h14V10 M10 20v-6h4v6" />
		{:else if g === 'globe'}
			<circle cx="12" cy="12" r="9" /><path d="M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18" />
		{:else if g === 'band'}
			<path d="M2 18h20 M5 18V9 M9 18V6 M13 18v-8 M17 18V4" />
		{:else}
			<path d="M12 3l10 18H2z M12 10v5 M12 18v.5" />
		{/if}
	</svg>
{/snippet}

<div class="desk">
	<div class="spread small top">
		<span>Case <b>{Math.min(right.length + (verdict?.ok ? 0 : 1), CASES.length)}</b>/{CASES.length} · <span class="good">✓ {right.length}</span></span>
		<span class="muted">Wrong cases come back at the end.</span>
	</div>

	{#if current}
		<div class="case">
			{@render glyph(current.glyph)}
			<p><Tagged text={current.text} /></p>
		</div>

		<div class="desks" role="group" aria-label="Who should handle it?">
			{#each DESKS as d (d.id)}
				{const chosen = $derived(verdict && d.label === verdict.desk)}
				{const wrongPick = $derived(verdict && !verdict.ok && verdict.picked === d.id)}
				<button class={['dk', chosen && 'right', wrongPick && 'wrongpick']} disabled={!!verdict} onclick={() => route(d.id)}>
					<b><Tagged text={d.label} interactive={false} /></b>
					<span class="tiny"><Tagged text={d.hint} interactive={false} /></span>
				</button>
			{/each}
		</div>

		{#if verdict}
			<div class={['verdict', 'small', verdict.ok ? 'ok' : 'bad']} aria-live="polite">
				<b><Tagged text={verdict.ok ? '✓ Right desk.' : `✗ This one belongs at “${verdict.desk}”.`} /></b>
				<Tagged text={verdict.text} />
				<div><button class="btn small primary" onclick={next}>{queue.length === 1 && verdict.ok ? 'Finish' : 'Next case →'}</button></div>
			</div>
		{/if}
	{:else}
		<div class="verdict ok small">
			<p class="sum">
				<b>✓ All {CASES.length} cases routed</b>, {firstTry} of them right first time. Remember the pattern: mix-ups are sorted on air, your own
				problems you fix, intruders go to your national society for <Abbr t="IARUMS" />, and a known offender goes to the regulator.
			</p>
		</div>
	{/if}

	<p class="tiny muted rule">Whatever the case: never argue with, or jam back at, an interferer on air.</p>
</div>

<style>
	.top {
		margin-bottom: 0.5rem;
	}
	.good {
		color: var(--ok);
		font-weight: 700;
	}
	.case {
		display: flex;
		gap: 0.75rem;
		align-items: flex-start;
		background: var(--surface-2);
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		padding: 0.7rem 0.85rem;
	}
	.case p {
		margin: 0;
		font-size: 1rem;
	}
	.gl {
		flex: none;
		width: 30px;
		height: 30px;
		fill: none;
		stroke: var(--series-2);
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.desks {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem;
		margin-top: 0.6rem;
	}
	.dk {
		display: grid;
		gap: 0.1rem;
		text-align: left;
		font: inherit;
		font-size: 0.9rem;
		color: var(--ink);
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.7rem;
		cursor: pointer;
	}
	.dk:hover:not(:disabled) {
		border-color: var(--accent);
	}
	.dk:disabled {
		cursor: default;
		opacity: 0.6;
	}
	.dk.right {
		opacity: 1;
		border-color: var(--ok);
		background: var(--ok-soft);
	}
	.dk.wrongpick {
		opacity: 1;
		border-color: var(--bad);
		background: var(--bad-soft);
	}
	.dk .tiny {
		color: var(--muted);
	}
	.verdict {
		margin-top: 0.6rem;
		padding: 0.55rem 0.75rem;
		border-radius: var(--radius-sm);
		display: grid;
		gap: 0.35rem;
	}
	.verdict.ok {
		background: var(--ok-soft);
	}
	.sum {
		margin: 0;
	}
	.verdict.bad {
		background: var(--bad-soft);
	}
	.rule {
		margin: 0.6rem 0 0;
	}
	@media (max-width: 640px) {
		.desks {
			grid-template-columns: 1fr;
		}
	}
</style>
