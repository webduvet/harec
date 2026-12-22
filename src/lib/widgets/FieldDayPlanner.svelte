<script lang="ts">
	import { useWidget } from '#lib/components/lesson/context.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';

	const w = useWidget();
	const BATTERIES = [
		{ ah: 7, chem: 'Lead-acid (SLA)', usable: 0.5 },
		{ ah: 12, chem: 'LiFePO4', usable: 0.9 },
		{ ah: 18, chem: 'LiFePO4', usable: 0.9 },
		{ ah: 40, chem: 'Lead-acid (leisure)', usable: 0.5 },
		{ ah: 100, chem: 'LiFePO4', usable: 0.9 }
	];
	let bIdx = $state(1);
	let rx = $state(1);
	let tx = $state(20);
	let duty = $state(30);
	const target = 6;
	/** an "activation" with no transmitting would not be one */
	const MIN_DUTY = 10;
	const MAX_AH = 18;

	const b = $derived(BATTERIES[bIdx]);
	const usableAh = $derived(b.ah * b.usable);
	const avg = $derived(rx * (1 - duty / 100) + tx * (duty / 100));
	const hours = $derived(usableAh / avg);
	const ok = $derived(hours >= target && b.ah <= MAX_AH && duty >= MIN_DUTY);
	const status = $derived.by(() => {
		if (ok) return `✓ Plan works: about ${hours.toFixed(1)} h from ${b.ah === 18 ? 'an' : 'a'} ${b.ah} Ah battery.`;
		if (hours < target) {
			const short = `Not yet: ${hours.toFixed(1)} h is short of ${target} h.`;
			const save = 'less transmit current (less power) or less time transmitting';
			if (b.ah > MAX_AH) return `${short} The challenge also wants a battery of ${MAX_AH} Ah or less, so pick one of those and use ${save}.`;
			if (b.ah === MAX_AH) return `${short} ${MAX_AH} Ah is the biggest battery allowed, so try ${save}.`;
			return `${short} Try a bigger battery (up to ${MAX_AH} Ah), ${save}.`;
		}
		if (b.ah > MAX_AH) return `That lasts long enough, but the challenge is a battery of ${MAX_AH} Ah or less: it is much lighter to carry.`;
		return `It lasts long enough, but you are hardly transmitting. Plan for at least ${MIN_DUTY} % of the time on transmit.`;
	});
	$effect(() => {
		if (ok) w.complete();
	});
	const pct = $derived(Math.min(1, hours / 12));
</script>

<div class="fd">
	<div class="grid2">
		<label>
			Battery
			<select bind:value={bIdx}>
				{#each BATTERIES as x, i (i)}<option value={i}>{x.ah} Ah {x.chem} (use {Math.round(x.usable * 100)} %)</option>{/each}
			</select>
		</label>
		<label>
			Receive current <span class="mono">{rx} A</span>
			<input type="range" min="0.3" max="2" step="0.1" bind:value={rx} />
		</label>
		<label>
			Transmit current <span class="mono">{tx} A</span>
			<input type="range" min="2" max="22" step="1" bind:value={tx} />
			<span class="tiny muted">≈ <AbbrText text={tx < 5 ? '5–10 W QRP' : tx < 15 ? '25–75 W' : '100 W'} interactive={false} /> output on a typical rig</span>
		</label>
		<label>
			Time spent transmitting <span class="mono">{duty} %</span>
			<input type="range" min="0" max="100" step="5" bind:value={duty} />
			<span class="tiny muted">{duty <= 20 ? 'Mostly listening: casual operating' : duty <= 50 ? 'Busy contact rate' : 'Contest or digital-mode marathon'}</span>
		</label>
	</div>
	<p class="tiny muted chem">
		<AbbrText
			text={b.chem.startsWith('LiFePO4')
				? 'LiFePO4 batteries can safely give about 90 % of their rated capacity.'
				: `${b.ah === 7 ? 'SLA' : 'Leisure'} lead-acid batteries should only be run down to about half, so count on 50 %.`}
		/>
	</p>

	<div class="out">
		<div class="calc mono small">
			average = {rx} × {(1 - duty / 100).toFixed(2)} + {tx} × {(duty / 100).toFixed(2)} = <b>{avg.toFixed(2)} A</b><br />
			usable = {b.ah} Ah × {b.usable} = <b>{usableAh.toFixed(1)} Ah</b><br />
			runtime ≈ {usableAh.toFixed(1)} / {avg.toFixed(2)} = <b>{hours.toFixed(1)} h</b>
		</div>
		<div class="gauge" role="img" aria-label="Runtime {hours.toFixed(1)} hours, target {target} hours">
			<span class={['fill', { good: hours >= target }]} style:width="{pct * 100}%"></span>
			<span class="target" style:left="{(target / 12) * 100}%"><span class="tiny">{target} h activation</span></span>
		</div>
		<div class="ticks tiny muted"><span>0 h</span><span>3</span><span>6</span><span>9</span><span>12 h+</span></div>
		<p class={['small', 'status', { good: ok }]} aria-live="polite">{status}</p>
	</div>
</div>

<style>
	.grid2 {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	label .mono {
		color: var(--accent-ink);
	}
	.out {
		margin-top: 1rem;
	}
	.chem {
		margin: 0.75rem 0 0;
	}
	.status {
		margin: 0.75rem 0 0;
	}
	.status.good {
		color: var(--ok);
		font-weight: 600;
	}
	.calc {
		background: var(--surface-2);
		padding: 0.6rem 0.8rem;
		border-radius: var(--radius-sm);
		line-height: 1.7;
	}
	.gauge {
		position: relative;
		height: 16px;
		background: var(--surface-3);
		border-radius: 8px;
		margin-top: 1.6rem;
	}
	.fill {
		position: absolute;
		inset: 0 auto 0 0;
		background: var(--bad);
		border-radius: 8px;
		transition: width 0.25s;
	}
	.fill.good {
		background: var(--ok);
	}
	.target {
		position: absolute;
		top: -6px;
		bottom: -6px;
		border-left: 2px dashed var(--ink);
	}
	.target span {
		position: absolute;
		top: -16px;
		left: 4px;
		white-space: nowrap;
	}
	.ticks {
		display: flex;
		justify-content: space-between;
		margin-top: 4px;
	}
	@media (max-width: 640px) {
		.grid2 {
			grid-template-columns: 1fr;
		}
	}
</style>
