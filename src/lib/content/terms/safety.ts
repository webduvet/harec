import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	RCD: {
		full: 'Residual current device',
		note: 'Compares the current going out on live with the current coming back on neutral, and switches off in a fraction of a second if they differ (usually by 30 mA).'
	},
	ELCB: { full: 'Earth leakage circuit breaker', note: 'An older name for an RCD: it trips when current leaks away to earth.' },
	MCB: {
		full: 'Miniature circuit breaker',
		note: 'A resettable switch in the fuse box that trips on too much current. Like a fuse, it protects cables, not people.'
	},
	CPR: {
		full: 'Cardiopulmonary resuscitation',
		note: 'Chest compressions (and rescue breaths) that keep blood moving to the brain until help arrives.'
	},
	'TN-C-S': {
		full: 'Terre–neutral–combined–separate',
		note: 'An earthing system (T is French “terre”, earth): the supply’s neutral and earth share one conductor up to the building, then split into two.'
	},
	ESB: { full: 'Electricity Supply Board', note: 'The company that runs Ireland’s electricity network.' },
	RoHS: {
		full: 'Restriction of Hazardous Substances',
		note: 'EU rules that limit lead, mercury, cadmium and a few other harmful substances in electronic equipment. The official name says “Restriction”; some books write “Reduction”.'
	}
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	I_live: { sym: 'I live', name: 'Current going out to the appliance in the live wire', unit: 'amperes (A)' },
	I_neutral: { sym: 'I neutral', name: 'Current coming back from the appliance in the neutral wire', unit: 'amperes (A)' },
	I_leak: { sym: 'I leak', name: 'Current escaping some other way, perhaps through a person to earth', unit: 'amperes (A), usually quoted in milliamps (mA)' },
	I_fuse: { sym: 'I fuse', name: 'Current rating of the fuse', unit: 'amperes (A)' },
	P_max: { sym: 'P max', name: 'Most power the device can draw before the current reaches the fuse rating', unit: 'watts (W)' },
	H_mast: { sym: 'H mast', name: 'Height of the mast', unit: 'metres (m)' },
	d_guy: { sym: 'd guy', name: 'Distance from the foot of the mast to a guy-rope anchor', unit: 'metres (m)' },
	d_clear: { sym: 'd clear', name: 'Distance from the mast to power lines, people and buildings', unit: 'metres (m)' }
};
