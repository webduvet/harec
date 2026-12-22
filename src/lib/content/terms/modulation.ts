import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	LSB: { full: 'Lower sideband', note: 'The copy of the message just below the carrier frequency. It is a mirror image: high notes furthest down.' },
	USB: { full: 'Upper sideband', note: 'The copy of the message just above the carrier frequency.' },
	DSB: { full: 'Double sideband', note: 'Both sidebands sent, one each side of the carrier, as in ordinary AM.' },
	ASK: { full: 'Amplitude shift keying', note: 'Data sent by jumping the carrier’s strength between fixed levels. Switching it on and off (CW) is the simplest kind.' },
	OOK: { full: 'On-off keying', note: 'The carrier switched fully on and fully off. This is how CW works.' },
	FSK: { full: 'Frequency shift keying', note: 'Data sent by jumping between a few fixed frequencies (tones). RTTY uses two, FT8 uses eight.' },
	AFSK: { full: 'Audio frequency shift keying', note: 'The FSK tones are made as audio by a computer and fed into an ordinary SSB (or FM) transmitter.' },
	PSK: { full: 'Phase shift keying', note: 'Data sent by making the carrier’s wave jump in phase: suddenly a half or a quarter cycle out of step.' },
	BPSK: { full: 'Binary phase shift keying', note: '2-PSK: two phases 180° apart, so each symbol carries one bit.' },
	QPSK: { full: 'Quadrature phase shift keying', note: '4-PSK: four phases 90° apart, so each symbol carries two bits.' },
	QPSK31: { full: 'Quadrature phase shift keying, 31 baud', note: 'The 4-PSK cousin of PSK31. It adds error correction, so it copes better with noise and fading.' },
	WPM: { full: 'Words per minute', note: 'How fast text, such as Morse, is sent, counted in standard-length words.' },
	NBFM: { full: 'Narrow-band FM', note: 'The FM used by radio amateurs for voice: about 11 kHz wide on 2 m and 16 kHz on 70 cm.' },
	VFO: { full: 'Variable frequency oscillator', note: 'The tunable oscillator that sets a radio’s frequency. The main tuning knob is still called the VFO.' },
	FEC: { full: 'Forward error correction', note: 'Extra checking data sent with a message, so the receiver can repair damaged bits by itself.' },
	ARQ: { full: 'Automatic repeat request', note: 'The receiver checks each block of data and asks for any damaged block to be sent again.' },
	CRC: { full: 'Cyclic redundancy check', note: 'A check number sent with a block of data. If it doesn’t match at the far end, the block was damaged.' },
	ITA2: { full: 'International Telegraph Alphabet No. 2', note: 'The 5-bit code RTTY uses for letters and figures, also called the Baudot code.' },
	QAM: { full: 'Quadrature amplitude modulation', note: 'Changes amplitude and phase together, so each symbol carries many bits. Used by Wi-Fi.' },
	SSTV: { full: 'Slow-scan television', note: 'Still pictures sent over radio, line by line, in a voice-width channel.' },
	DMR: { full: 'Digital Mobile Radio', note: 'A digital voice system for handheld and mobile radios.' },
	PM: { full: 'Phase modulation', note: 'The message nudges the carrier’s wave earlier or later in its cycle. A close cousin of FM.' },
	FT4: { full: 'Franke–Taylor design, 4 tones', note: 'A faster cousin of FT8, made for contests: four tones and 7.5-second time slots.' }
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	f_carrier: { sym: 'f carrier', name: 'Carrier frequency: where the dial is set for AM and FM', unit: 'kHz or MHz' },
	f_mod: { sym: 'f mod', name: 'Modulating frequency: the audio tone, or for a bandwidth sum the highest audio frequency', unit: 'Hz or kHz' },
	f_USB: { sym: 'f USB', name: 'Frequency of the upper sideband', unit: 'kHz or MHz' },
	f_LSB: { sym: 'f LSB', name: 'Frequency of the lower sideband', unit: 'kHz or MHz' },
	f_dev: { sym: 'f dev', name: 'Peak deviation: the furthest the frequency swings from the carrier, on the loudest sounds', unit: 'kHz' },
	V_swing: { sym: 'V swing', name: 'How far the AM envelope swings above (or below) the carrier level', unit: 'volts (V)' },
	V_carrier: { sym: 'V carrier', name: 'Height of the unmodulated carrier: the envelope with no audio', unit: 'volts (V)' },
	R_bit: { sym: 'R bit', name: 'Bit rate: bits sent each second', unit: 'bits per second (bit/s)' },
	R_sym: { sym: 'R sym', name: 'Symbol rate: symbols sent each second', unit: 'baud (symbols per second)' },
	t_dit: { sym: 't dit', name: 'Length of one dit, the shortest on-period in Morse', unit: 'milliseconds (ms)' }
};
