<script lang="ts">
	import { sMeter, type Mastery } from '#lib/quiz/mastery';

	/** Mastery shown as a receiver S-meter: S1 (weak) … S9+20 (rock solid). */
	let { mastery, compact = false }: { mastery: Mastery | null | undefined; compact?: boolean } = $props();
	const s = $derived(sMeter(mastery ?? undefined));
	const bars = Array.from({ length: 11 }, (_, i) => i + 1);
	const title = $derived(
		!mastery || mastery.n === 0
			? 'No answers yet'
			: `${Math.round(mastery.p * 100)} % estimated mastery from ${mastery.n} answer${mastery.n === 1 ? '' : 's'}`
	);
</script>

<span class="meter" class:compact {title} aria-label="Signal {s.label}. {title}">
	<span class="bars" aria-hidden="true">
		{#each bars as b (b)}
			<span class="bar" class:on={b <= s.units} class:plus={b > 9} style:height="{30 + b * 6}%"></span>
		{/each}
	</span>
	<span class="label mono">{s.label}</span>
</span>

<style>
	.meter {
		display: inline-flex;
		align-items: flex-end;
		gap: 0.45rem;
	}
	.bars {
		display: inline-flex;
		align-items: flex-end;
		gap: 2px;
		height: 18px;
	}
	.compact .bars {
		height: 13px;
	}
	.bar {
		width: 4px;
		border-radius: 1.5px;
		background: var(--surface-3);
	}
	.compact .bar {
		width: 3px;
	}
	.bar.on {
		background: var(--ok);
	}
	.bar.on.plus {
		background: var(--accent);
	}
	.label {
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--ink-2);
		min-width: 3.2em;
		line-height: 1;
	}
</style>
