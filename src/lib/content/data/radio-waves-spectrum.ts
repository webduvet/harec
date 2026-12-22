/**
 * The ITU band names, the regions of the electromagnetic spectrum, and everyday "which band is this?" cards,
 * for the Radio Waves module. Frequencies in hertz.
 */

export interface ItuBand {
	abbr: string;
	name: string;
	lo: number;
	hi: number;
	/** wavelength span as people say it */
	span: string;
}

export const ITU_BANDS: ItuBand[] = [
	{ abbr: 'VLF', name: 'Very low frequency', lo: 3e3, hi: 30e3, span: '10–100 km' },
	{ abbr: 'LF', name: 'Low frequency', lo: 30e3, hi: 300e3, span: '1–10 km' },
	{ abbr: 'MF', name: 'Medium frequency', lo: 300e3, hi: 3e6, span: '100 m–1 km' },
	{ abbr: 'HF', name: 'High frequency', lo: 3e6, hi: 30e6, span: '10–100 m' },
	{ abbr: 'VHF', name: 'Very high frequency', lo: 30e6, hi: 300e6, span: '1–10 m' },
	{ abbr: 'UHF', name: 'Ultra high frequency', lo: 300e6, hi: 3e9, span: '10 cm–1 m' },
	{ abbr: 'SHF', name: 'Super high frequency', lo: 3e9, hi: 30e9, span: '1–10 cm' },
	{ abbr: 'EHF', name: 'Extremely high frequency', lo: 30e9, hi: 300e9, span: '1–10 mm' },
	{ abbr: 'THF', name: 'Tremendously high frequency', lo: 300e9, hi: 3e12, span: '0.1–1 mm' }
];

/** The five the exam asks about. */
export const EXAM_BANDS = ITU_BANDS.filter((b) => ['LF', 'MF', 'HF', 'VHF', 'UHF'].includes(b.abbr));

/** ITU band of a frequency in Hz (lower edge belongs to the band), or null outside 3 kHz – 3 THz. */
export function ituBandOf(fHz: number): ItuBand | null {
	return ITU_BANDS.find((b) => fHz >= b.lo && fHz < b.hi) ?? null;
}

/** "1.85 MHz", "77.5 kHz", "2.4 GHz": a frequency the way people write it. */
export function freqText(fHz: number): string {
	const [v, u] = fHz >= 1e12 ? [fHz / 1e12, 'THz'] : fHz >= 1e9 ? [fHz / 1e9, 'GHz'] : fHz >= 1e6 ? [fHz / 1e6, 'MHz'] : fHz >= 1e3 ? [fHz / 1e3, 'kHz'] : [fHz, 'Hz'];
	return `${Number(v.toPrecision(4))} ${u}`;
}

/** "40 m", "70 cm", "2 km" from metres. */
export function lengthText(m: number): string {
	if (m >= 1000) return `${Number((m / 1000).toPrecision(3))} km`;
	if (m >= 1) return `${Number(m.toPrecision(3))} m`;
	return `${Number((m * 100).toPrecision(3))} cm`;
}

/** Wavelength in metres for a frequency in Hz (λ = c ÷ f with c = 300 000 000 m/s). */
export const lambdaOf = (fHz: number) => 3e8 / fHz;

export interface BandCard {
	/** what the student sees */
	label: string;
	/** frequency in Hz (for wavelength cards: worked out from the wavelength) */
	f: number;
	/** set when the card gives a wavelength instead of a frequency */
	lambda?: number;
}

const byF = (label: string, f: number): BandCard => ({ label, f });
const byLambda = (m: number): BandCard => ({ label: `A radio wave ${lengthText(m)} long`, f: 3e8 / m, lambda: m });

/** Fixed first deck: the ranges are shown on the bins. */
export const DECK_1: BandCard[] = [
	byF('Time signal for radio-controlled clocks · 77.5 kHz', 77.5e3),
	byF('Medium-wave broadcast station · 909 kHz', 909e3),
	byF('The 160 m amateur band · 1.85 MHz', 1.85e6),
	byF('The 20 m amateur band · 14.2 MHz', 14.2e6),
	byF('CB radio · 27 MHz', 27e6),
	byF('FM broadcast radio · 98 MHz', 98e6),
	byF('The 2 m amateur band · 145 MHz', 145e6),
	byF('Wi-Fi · 2.4 GHz', 2.4e9)
];

/** Fixed second deck: from memory, some given as wavelengths. */
export const DECK_2: BandCard[] = [
	byF('The 70 cm amateur band · 433 MHz', 433e6),
	byLambda(2000),
	byF('Aircraft voice radio · 125 MHz', 125e6),
	byLambda(40),
	byF('The 6 m amateur band · 50.2 MHz', 50.2e6),
	byLambda(300),
	byF('Satellite navigation · 1575 MHz', 1575e6),
	byF('The 10 m amateur band · 28.5 MHz', 28.5e6)
];

/** Everything a random deck can draw from. */
export const CARD_POOL: BandCard[] = [
	...DECK_1,
	...DECK_2,
	byF('Long-wave broadcast station · 198 kHz', 198e3),
	byF('Ships’ distress and calling channel · 2182 kHz', 2182e3),
	byF('Shortwave broadcast station · 9.5 MHz', 9.5e6),
	byF('The 80 m amateur band · 3.65 MHz', 3.65e6),
	byF('The 40 m amateur band · 7.1 MHz', 7.1e6),
	byF('The 15 m amateur band · 21.2 MHz', 21.2e6),
	byF('The 4 m amateur band · 70.2 MHz', 70.2e6),
	byF('Marine radio channel 16 · 156.8 MHz', 156.8e6),
	byF('Digital TV transmitter · 600 MHz', 600e6),
	byF('Mobile phone · 900 MHz', 900e6),
	byF('The 23 cm amateur band · 1296 MHz', 1296e6),
	byLambda(4000),
	byLambda(500),
	byLambda(15),
	byLambda(5),
	byLambda(2),
	byLambda(0.6),
	byLambda(0.25)
];

/** Amateur bands and the ITU band each sits in (the grouping the exam asks for). */
export const AMATEUR_ITU: { band: string; f: string; itu: string }[] = [
	{ band: '160 m', f: '1.8 MHz', itu: 'MF' },
	{ band: '80 m', f: '3.5 MHz', itu: 'HF' },
	{ band: '60 m', f: '5.35 MHz', itu: 'HF' },
	{ band: '40 m', f: '7 MHz', itu: 'HF' },
	{ band: '30 m', f: '10.1 MHz', itu: 'HF' },
	{ band: '20 m', f: '14 MHz', itu: 'HF' },
	{ band: '17 m', f: '18.1 MHz', itu: 'HF' },
	{ band: '15 m', f: '21 MHz', itu: 'HF' },
	{ band: '12 m', f: '24.9 MHz', itu: 'HF' },
	{ band: '10 m', f: '28 MHz', itu: 'HF' },
	{ band: '6 m', f: '50 MHz', itu: 'VHF' },
	{ band: '4 m', f: '70 MHz', itu: 'VHF' },
	{ band: '2 m', f: '145 MHz', itu: 'VHF' },
	{ band: '70 cm', f: '435 MHz', itu: 'UHF' },
	{ band: '23 cm', f: '1.3 GHz', itu: 'UHF' }
];

export interface EmRegion {
	id: string;
	name: string;
	/** everyday example */
	hint: string;
	lo: number;
	hi: number;
}

/**
 * The electromagnetic family in order of rising frequency. Borders are approximate. The one gap, 300 GHz to 3 THz,
 * is the top of the radio spectrum (the ITU's THF band): above microwaves, below infrared.
 */
export const EM_REGIONS: EmRegion[] = [
	{ id: 'radio', name: 'Radio waves', hint: 'your radio, phone and TV', lo: 3e3, hi: 1e9 },
	{ id: 'micro', name: 'Microwaves', hint: 'ovens, Wi-Fi and radar', lo: 1e9, hi: 300e9 },
	{ id: 'ir', name: 'Infrared', hint: 'TV remotes and heat lamps', lo: 3e12, hi: 400e12 },
	{ id: 'light', name: 'Visible light', hint: 'the rainbow', lo: 400e12, hi: 790e12 },
	{ id: 'uv', name: 'Ultraviolet', hint: 'black lights and sunbeds', lo: 790e12, hi: 30e15 },
	{ id: 'xray', name: 'X-rays', hint: 'hospital and airport scanners', lo: 30e15, hi: 30e18 },
	{ id: 'gamma', name: 'Gamma rays', hint: 'from radioactive atoms', lo: 30e18, hi: 1e21 }
];
