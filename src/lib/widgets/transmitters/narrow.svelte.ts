/**
 * Is the screen phone-sized? Plots use this to switch to a narrower viewBox, so their text stays readable.
 * Always false on the server and on the first render (no layout jump in the HTML); updates after mounting.
 */
export function useNarrow(query = '(max-width: 640px)') {
	let on = $state(false);
	$effect(() => {
		const mq = matchMedia(query);
		on = mq.matches;
		const update = () => (on = mq.matches);
		mq.addEventListener('change', update);
		return () => mq.removeEventListener('change', update);
	});
	return {
		get on() {
			return on;
		}
	};
}
