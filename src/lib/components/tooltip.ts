/**
 * Position a `position: fixed` tooltip next to its anchor: centred above it, or below when there is
 * no room above, and kept inside the viewport. Fixed positioning escapes `overflow: hidden` containers.
 */
export function placeTip(anchor: Element, tip: HTMLElement, gap = 8) {
	const a = anchor.getBoundingClientRect();
	const t = tip.getBoundingClientRect();
	const vw = document.documentElement.clientWidth;
	let top = a.top - t.height - gap;
	const below = top < 8;
	if (below) top = a.bottom + gap;
	const left = Math.max(8, Math.min(a.left + a.width / 2 - t.width / 2, vw - t.width - 8));
	tip.style.top = `${Math.round(top)}px`;
	tip.style.left = `${Math.round(left)}px`;
	tip.dataset.side = below ? 'below' : 'above';
}
