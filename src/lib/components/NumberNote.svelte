<script lang="ts">
	import { plain, readNumber } from '#lib/quiz/format';

	/** Put next to every box a student types a number into: says why it can't be read, or how it was read. */
	let { text, unit = '' }: { text: string; unit?: string } = $props();

	const read = $derived(readNumber(text ?? '', unit));
	/** only echo forms that could be read two ways: powers of ten and commas */
	const echo = $derived(read.value !== null && /\d *([eE]|[×xX*·⋅] *10|,)|10 *(\^|\*\*)|[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(text ?? ''));
	/** a lone minus sign is the start of a number, not a mistake */
	const problem = $derived(/^\s*[+\-−]\s*$/.test(text ?? '') ? '' : read.problem);
	/** 0.8 typed where 80 % is meant */
	const fraction = $derived(unit === '%' && read.value !== null && read.value > 0 && read.value < 1);
</script>

<span class="number-note tiny" aria-live="polite">
	{#if problem}<span class="problem">{problem}</span>{:else if fraction}<span class="muted">This box is in percent: for 80 % type 80.</span>{:else if echo}<span class="muted">Read as {plain(read.value ?? 0, 10)}</span>{/if}
</span>

<style>
	.number-note {
		display: block;
		flex-basis: 100%;
	}
	.problem {
		color: var(--bad);
		font-weight: 600;
	}
</style>
