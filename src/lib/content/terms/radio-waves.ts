import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	LF: { full: 'Low frequency', note: '30–300 kHz: waves 1 to 10 km long. Used for time signals and long-wave broadcasting.' },
	VLF: { full: 'Very low frequency', note: '3–30 kHz: the very bottom of the radio spectrum. Used to reach submarines under the sea.' },
	SHF: { full: 'Super high frequency', note: '3–30 GHz: centimetre waves. Satellite TV, radar and microwave links.' },
	EHF: { full: 'Extremely high frequency', note: '30–300 GHz: millimetre waves. Car radar and some amateur microwave bands.' },
	THF: { full: 'Tremendously high frequency', note: '300–3000 GHz: the very top of the radio spectrum, where it merges into infrared.' },
	EMF: {
		full: 'Electromagnetic fields',
		note: 'Electric and magnetic fields together, as in a radio wave or around an antenna. Not the same as emf in small letters, electromotive force.'
	}
};
