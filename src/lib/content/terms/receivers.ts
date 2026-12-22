import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	AGC: {
		full: 'Automatic gain control',
		note: 'Circuit that turns a receiver’s amplification down for loud signals and up for weak ones, so the output stays steady.'
	},
	LO: { full: 'Local oscillator', note: 'The oscillator inside a receiver (or transmitter) that feeds the mixer. Tuning the radio changes its frequency.' },
	BFO: {
		full: 'Beat frequency oscillator',
		note: 'An oscillator set a little off the IF, so a CW carrier beats with it and comes out as an audible note.'
	},
	CIO: { full: 'Carrier insertion oscillator', note: 'An oscillator that puts back the carrier an SSB transmitter left out, so the voice sounds natural.' },
	PLL: {
		full: 'Phase-locked loop',
		note: 'A circuit that makes an oscillator follow a reference signal exactly. Used in synthesisers and as an FM detector.'
	},
	IMD: {
		full: 'Intermodulation distortion',
		note: 'New, unwanted frequencies made when two or more signals mix in an overloaded (non-linear) stage, such as 2f₁ − f₂.'
	}
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	f_IF: { sym: 'f IF', name: 'Intermediate frequency: the fixed frequency every station is moved to', unit: 'hertz (usually kHz or MHz)' },
	f_LO: { sym: 'f LO', name: 'Local oscillator frequency: changes as you turn the tuning knob', unit: 'hertz (usually kHz or MHz)' },
	f_sig: { sym: 'f sig', name: 'Frequency of the wanted incoming signal', unit: 'hertz (usually kHz or MHz)' },
	f_image: { sym: 'f image', name: 'Image frequency: the unwanted input that also lands on the IF', unit: 'hertz (usually kHz or MHz)' },
	f_BFO: { sym: 'f BFO', name: 'Frequency of the beat frequency oscillator', unit: 'hertz (usually kHz)' },
	f_tone: { sym: 'f tone', name: 'Pitch of the note you hear in the loudspeaker', unit: 'hertz (Hz)' },
	NF: { sym: 'NF', name: 'Noise figure: how much signal-to-noise ratio is lost inside the amplifier or receiver', unit: 'decibels (dB)' },
	SNR_in: { sym: 'SNR in', name: 'Signal-to-noise ratio going in', unit: 'decibels (dB)' },
	SNR_out: { sym: 'SNR out', name: 'Signal-to-noise ratio coming out', unit: 'decibels (dB)' }
};
