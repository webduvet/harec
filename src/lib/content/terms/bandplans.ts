import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	PEP: {
		full: 'Peak envelope power',
		note: 'The average power over one RF cycle at the highest crest of the signal’s envelope (with voice, the loudest syllable), measured at the transmitter or amplifier output. Most power limits use it.'
	},
	WARC: {
		full: 'World Administrative Radio Conference',
		note: 'The ITU conference of 1979 that gave amateurs the 30, 17 and 12 m bands, now called the WARC bands.'
	},
	APRS: {
		full: 'Automatic Packet Reporting System',
		note: 'Sends positions and short messages as small data packets. In Europe it lives on 144.800 MHz.'
	}
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	f_dial: { sym: 'f dial', name: 'Dial frequency: the frequency your radio shows', unit: 'kHz' },
	f_edge: { sym: 'f edge', name: 'The band or segment edge your whole signal must stay inside', unit: 'kHz' }
};
