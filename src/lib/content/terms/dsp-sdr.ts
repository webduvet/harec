import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	DSP: { full: 'Digital signal processing', note: 'Doing filtering, demodulation and other signal jobs with maths on numbers, in software.' },
	ADC: { full: 'Analogue-to-digital converter', note: 'Measures a voltage many times a second and turns each measurement into a number.' },
	DAC: { full: 'Digital-to-analogue converter', note: 'Turns a stream of numbers back into a changing voltage.' },
	FFT: { full: 'Fast Fourier transform', note: 'A quick way to work out which frequencies are in a block of samples.' },
	SDR: { full: 'Software-defined radio', note: 'A radio whose filtering, tuning and demodulation are done by software on sampled signals.' },
	DDS: { full: 'Direct digital synthesis', note: 'Making a waveform from numbers: an NCO feeds a DAC.' },
	NCO: { full: 'Numerically controlled oscillator', note: 'Software or logic that works out, tick by tick, the numbers for a wave of a chosen frequency.' },
	AF: { full: 'Audio frequency', note: 'Frequencies we can hear: roughly 20 Hz to 20 kHz.' },
	IF: { full: 'Intermediate frequency', note: 'A fixed in-between frequency where a receiver (or transmitter) does its filtering and amplifying, before converting to or from the final frequency.' },
	FIR: { full: 'Finite impulse response', note: 'A type of digital filter.' },
	IIR: { full: 'Infinite impulse response', note: 'Another type of digital filter, using feedback.' },
	CD: { full: 'Compact disc', note: 'Stores music as 44 100 samples per second for each channel, 16 bits each.' },
	FPGA: { full: 'Field-programmable gate array', note: 'A chip whose logic can be rewired by loading a new design: fast for DSP jobs.' }
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	f_s: { sym: 'fₛ', name: 'Sampling rate: how many samples are taken each second', unit: 'hertz (Hz), samples per second' },
	f_max: { sym: 'f_max', name: 'Highest frequency in the signal being sampled', unit: 'hertz (Hz)' }
};
