/**
 * Is the screen phone-sized (under 640px, the same breakpoint as the widgets' CSS)? The EMC widgets use it to
 * switch their drawings to a phone layout with bigger text and fewer labels. Starts false, so the server render and
 * hydration agree, then follows the media query in the browser. Call it during component setup.
 */
export function useNarrow(query = '(max-width: 640px)') {
	const state = $state({ on: false });
	$effect(() => {
		const mq = window.matchMedia(query);
		const update = () => (state.on = mq.matches);
		update();
		mq.addEventListener('change', update);
		return () => mq.removeEventListener('change', update);
	});
	return state;
}
