<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();

	type Verdict = 'ok' | 'full' | 'suffix' | 'location' | 'interval';
	const VERDICTS: { id: Verdict; text: string }[] = [
		{ id: 'ok', text: '✓ All good' },
		{ id: 'full', text: 'Not the full call sign' },
		{ id: 'suffix', text: 'Wrong or missing suffix' },
		{ id: 'location', text: 'Location missing' },
		{ id: 'interval', text: 'Too long without an ID' }
	];
	const NAME = Object.fromEntries(VERDICTS.map((v) => [v.id, v.text.replace('✓ ', '')])) as Record<Verdict, string>;

	type Card = { where: string; quote: string; ans: Verdict; why: string };
	const CARDS: Card[] = [
		{ where: 'At home. Your first words of the evening.', quote: 'This is EI7GT. Is anyone about for a chat?', ans: 'ok', why: 'Your full call sign, right at the start. Perfect.' },
		{ where: 'At home, starting a contact with a friend.', quote: 'Hi Tom, it’s Ciara here. Are you there?', ans: 'full', why: 'A first name is not a call sign. Identify with EI7GT.' },
		{ where: 'Radio fitted in your car. The start of a contact.', quote: 'EI7GT/M, on the N17 just north of Tuam.', ans: 'ok', why: 'Call sign with /M, plus where you are, at the start of the contact. Exactly right.' },
		{ where: 'At home, ending a contact.', quote: 'Thanks Tom, great chat. This is 7GT.', ans: 'full', why: 'The digit and suffix alone are not your call sign. Say all of it: EI7GT.' },
		{ where: 'Radio fitted in your car. A 15-minute contact is ending.', quote: 'Great to talk to you. This is EI7GT/M.', ans: 'location', why: 'When mobile, the end of a contact needs your location too, not just the call sign.' },
		{ where: 'In a tent at a campsite, with a small radio.', quote: 'This is EI7GT/P, calling from the campsite.', ans: 'suffix', why: '/P is not allowed in Ireland. Use your plain call sign; you may say “portable” in words.' },
		{ where: 'Sailing on Lough Ree, with the owner’s OK. You gave your call sign and position when this contact started, 40 minutes ago, and not since.', quote: '…and the wind is picking up nicely now.', ans: 'interval', why: 'Mobile or maritime mobile, no more than 30 minutes may pass without call sign and position, even in the middle of a contact.' },
		{ where: 'Radio fitted in your car. The start of a contact.', quote: 'This is EI7GT, driving through Kinnegad on the M6.', ans: 'suffix', why: 'The location is there, but a station installed in a vehicle must add /M.' },
		{ where: 'At home, running just 5 W.', quote: 'This is EI7GT/QRP.', ans: 'suffix', why: '/QRP is not allowed in Ireland. Say “low power” in words instead.' },
		{ where: 'On Lough Derg in a small boat, with the owner’s OK. The start of a contact.', quote: 'EI7GT/MM, half a mile south of Dromineer.', ans: 'ok', why: '/MM on a lake, with your position at the start of the contact. Right.' },
		{ where: 'Radio fitted in your car. This contact started 35 minutes ago with your call sign and location; nothing since.', quote: '…so the traffic is moving again now.', ans: 'interval', why: '35 minutes is past the 30-minute limit. Send your call sign and location now.' }
	];

	let queue = $state(CARDS.map((_, k) => k));
	let right = $state<Record<number, 'first' | 'retry'>>({});
	let missed = $state<Record<number, boolean>>({});
	let answer = $state<{ pick: Verdict; ok: boolean } | null>(null);

	const k = $derived(queue[0]);
	const card = $derived(k === undefined ? null : CARDS[k]);
	const count = $derived(Object.keys(right).length);
	const firstTry = $derived(Object.values(right).filter((v) => v === 'first').length);

	function judge(v: Verdict) {
		if (!card || answer) return;
		const ok = v === card.ans;
		answer = { pick: v, ok };
		if (ok) {
			right[k] = missed[k] ? 'retry' : 'first';
			if (Object.keys(right).length === CARDS.length) w.complete();
		} else missed[k] = true;
	}
	function next() {
		if (!answer) return;
		const rest = queue.slice(1);
		queue = answer.ok ? rest : [...rest, k];
		answer = null;
	}
</script>

<div class="ic">
	<p class="small progress" aria-live="polite">
		<b>{count}/{CARDS.length} judged right</b> · first try: {firstTry} · <span class="muted">You are EI7GT, with an Irish licence.</span>
	</p>
	{#if card}
		<div class="card-now">
			<p class="where small">{card.where}</p>
			<div class="bubble">“{card.quote}”</div>
		</div>
		<p class="small ask"><b>Is this identification OK?</b></p>
		<div class="verdicts" role="group" aria-label="Your verdict">
			{#each VERDICTS as v (v.id)}
				<button
					class={['btn', 'small', answer && v.id === card.ans && 'right', answer && !answer.ok && v.id === answer.pick && 'wrong']}
					disabled={!!answer}
					onclick={() => judge(v.id)}>{v.text}</button
				>
			{/each}
		</div>
		<div aria-live="polite">
			{#if answer}
				<p class={['small', 'fb', answer.ok ? 'ok' : 'bad']}>
					{#if answer.ok}✓ Right: {NAME[card.ans].toLowerCase()}.{:else}✗ Not “{NAME[answer.pick].toLowerCase()}”. It’s “{NAME[card.ans].toLowerCase()}”.{/if}
					<AbbrText text={card.why} />
					{#if !answer.ok}This one will come back.{/if}
				</p>
				<button class="btn small primary" onclick={next}>Next transmission →</button>
			{/if}
		</div>
	{:else}
		<p class="small fb ok">✓ All {CARDS.length} judged right. You know when and how to identify.</p>
	{/if}
</div>

<style>
	.progress {
		margin: 0 0 0.5rem;
	}
	.card-now {
		padding: 0.6rem 0.8rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		border-left: 4px solid var(--info);
	}
	.where {
		margin: 0 0 0.4rem;
		color: var(--ink-2);
	}
	.bubble {
		display: inline-block;
		padding: 0.5rem 0.8rem;
		border-radius: 14px 14px 14px 4px;
		background: radial-gradient(120% 140% at 0% 0%, var(--night-2), var(--night));
		color: var(--night-ink);
		font-size: 1.05rem;
		font-weight: 600;
	}
	.ask {
		margin: 0.6rem 0 0.3rem;
	}
	.verdicts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.verdicts .btn.right {
		--b: var(--ok-soft);
		--bd: var(--ok);
		opacity: 1;
	}
	.verdicts .btn.wrong {
		--b: var(--bad-soft);
		--bd: var(--bad);
		opacity: 1;
	}
	.fb {
		margin: 0.6rem 0 0.4rem;
		padding: 0.45rem 0.7rem;
		border-radius: var(--radius-sm);
	}
	.fb.ok {
		background: var(--ok-soft);
	}
	.fb.bad {
		background: var(--bad-soft);
	}
</style>
