import type { Component } from 'svelte';
import type { PageLoad } from './$types';

const lessons = import.meta.glob('/src/lib/content/lessons/*.svelte');

export const load: PageLoad = async ({ data, params }) => {
	const loader = lessons[`/src/lib/content/lessons/${params.slug}.svelte`];
	const Lesson = data.lesson && loader ? ((await loader()) as { default: Component }).default : null;
	return { ...data, Lesson };
};
