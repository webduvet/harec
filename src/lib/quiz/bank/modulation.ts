import { defineBank, choicesFrom } from './define';
import { num, sig } from '../format';
import { modeSpectrumSvg, type ModeKind } from '../../waves/modulation-figs';

/** "3 702" style kHz numbers (space between thousands), with an optional decimal part */
const khz = (v: number, decimals = 0) => {
	const [i, d] = v.toFixed(decimals).split('.');
	return i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (d ? `.${d}` : '');
};
/** sort numeric options ascending and return them as text, with the index of the right one */
function ordered(values: number[], correct: number, show: (v: number) => string) {
	const sorted = [...new Set(values)].sort((a, b) => a - b);
	return { choices: sorted.map(show), correct: sorted.indexOf(correct), keepOrder: true };
}

export default defineBank('modulation', 'A5', [
	// ── riding: putting information on a carrier ─────────────────────────
	{
		id: 'md-carrier-alone',
		type: 'mc',
		difficulty: 1,
		block: 'riding',
		section: 'A3',
		prompt: 'A transmitter sends a steady carrier with no modulation at all. What can a listener learn from it?',
		choices: [
			'Only that a station is transmitting on that frequency',
			'What the operator is saying, very quietly',
			'The station’s call sign, coded in its exact frequency',
			'Half of the message; the sidebands would carry the rest'
		],
		correct: 0,
		explain:
			'A bare carrier is a pure sine wave, the same cycle after cycle, so it can only say “something is on the air here”. Information appears only when you change it in step with a message: that is modulation. There are no sidebands without modulation, and no hidden voice or call sign.'
	},
	{
		id: 'md-what-changes',
		type: 'gen',
		difficulty: 1,
		block: 'riding',
		section: 'A3',
		generate: (r) => {
			const CH = ['Its amplitude (strength)', 'Its frequency', 'Its phase (where it is in its cycle)', 'The direction of its polarisation'];
			const [mode, what, idx, why] = r.pick<[string, string, number, string]>([
				['AM (amplitude modulation)', 'to carry a voice', 0, 'AM makes the carrier stronger and weaker in step with the audio.'],
				['FM (frequency modulation)', 'to carry a voice', 1, 'FM keeps the strength constant and swings the frequency up and down with the audio.'],
				['PM (phase modulation)', 'to carry a signal', 2, 'PM nudges the wave earlier and later in its cycle; it is a close cousin of FM.'],
				['CW (on-off keying)', 'to send Morse', 0, 'CW switches the carrier fully on and fully off: amplitude shift keying in its simplest form.'],
				['FSK (frequency shift keying)', 'to send data', 1, 'FSK jumps between a few fixed frequencies (tones), like RTTY’s two or FT8’s eight.'],
				['PSK (phase shift keying)', 'to send data', 2, 'PSK keeps the strength and frequency and makes the wave jump in phase, for example by 180°.']
			]);
			return {
				type: 'mc',
				prompt: `Which property of the carrier does <b>${mode}</b> change ${what}?`,
				choices: CH,
				correct: idx,
				explain: `${why} Polarisation is about how the antenna is mounted, not about modulation.`
			};
		}
	},
	{
		id: 'md-phone-ssb',
		type: 'mc',
		difficulty: 1,
		block: 'riding',
		prompt: 'A walking club checks in by voice every Sunday morning on 7.150 MHz, using single sideband. Which description is correct?',
		choices: [
			'Operating mode: phone (voice). Type of modulation: SSB.',
			'Operating mode: SSB. Type of modulation: phone.',
			'Operating mode: phone. Type of modulation: FM.',
			'Operating mode: digital. Type of modulation: SSB.'
		],
		correct: 0,
		explain:
			'The operating mode says what is being sent: people talking is phone. The type of modulation says how it rides on the carrier: here SSB. Swapping the two terms is the classic slip. FM is the usual voice modulation on VHF and UHF, and SSB carries voice here, not data.'
	},
	{
		id: 'md-mode-vs-mod',
		type: 'mc',
		difficulty: 2,
		block: 'riding',
		prompt: 'An operator talks to a friend on 20 m using SSB, then to another friend through a 2 m handheld using FM. Which statement is correct?',
		choices: [
			'Same operating mode (phone), two different types of modulation (SSB, then FM)',
			'Two different operating modes (SSB, then FM), same type of modulation (phone)',
			'Two different operating modes and two different types of modulation',
			'Same operating mode and same type of modulation, because both carry voice'
		],
		correct: 0,
		explain:
			'The operating mode is what you send: voice both times, so phone. The type of modulation is how it rides on the carrier: SSB on 20 m, FM on 2 m. Calling SSB or FM a “mode” and phone a “modulation” is the classic swap. The designators show it too: J3E and F3E both end in E (telephony) but start with different letters.'
	},

	// ── sidebands and bandwidth ──────────────────────────────────────────
	{
		id: 'md-sideband-freq',
		type: 'gen',
		difficulty: 2,
		block: 'sidebands',
		section: 'A3',
		generate: (r) => {
			const c = r.pick([1850, 3650, 3700, 7100, 7150, 14200, 21300]);
			const f = r.pick([1, 1.5, 2, 2.5, 3]);
			const upper = r.chance(0.5);
			const ans = upper ? c + f : c - f;
			const other = upper ? c - f : c + f;
			const double = upper ? c + 2 * f : c - 2 * f;
			const o = ordered([ans, other, double, c], ans, (v) => `${khz(v, 1)} kHz`);
			return {
				type: 'mc',
				prompt: `A ${khz(c)} kHz AM carrier is modulated by a ${num(f)} kHz tone. At what frequency is the <b>${upper ? 'upper' : 'lower'}</b> sideband?`,
				...o,
				explain: `Each sideband sits one audio frequency away from the carrier: ${khz(c)} ${upper ? '+' : '−'} ${num(f)} = ${khz(ans, 1)} kHz. ${khz(other, 1)} kHz is the ${upper ? 'lower' : 'upper'} sideband, and nothing appears at twice the tone’s distance. The carrier itself stays at ${khz(c)} kHz.`
			};
		}
	},
	{
		id: 'md-am-bw',
		type: 'gen',
		difficulty: 2,
		block: 'sidebands',
		section: 'A3',
		generate: (r) => {
			const f = r.pick([2.5, 2.7, 3, 3.5, 4, 4.5, 5]);
			const voice = r.chance(0.5);
			const bw = 2 * f;
			return {
				type: 'numeric',
				prompt: voice
					? `An AM transmitter carries speech from 300 Hz up to ${num(f)} kHz. How much bandwidth does the signal take up? Answer in kHz.`
					: `An AM transmitter is modulated by a single ${num(f)} kHz tone. How wide is the signal, from the lowest to the highest frequency it occupies? Answer in kHz.`,
				answer: bw,
				unit: 'kHz',
				distractors: voice ? [f, sig(2 * (f - 0.3), 3), 4 * f] : [f, 4 * f, f / 2],
				explain: `AM puts a copy of the audio on each side of the carrier, so the signal reaches ${num(f)} kHz below it and ${num(f)} kHz above it: 2 × ${num(f)} = ${num(bw)} kHz. ${num(f)} kHz is only one sideband (that is SSB thinking).${voice ? ' The lowest audio frequency only leaves a small gap next to the carrier; the outer edges are set by the highest one.' : ''}`
			};
		}
	},
	{
		id: 'md-bw-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'sidebands',
		section: 'A3',
		prompt: 'What is the <b>bandwidth</b> of a modulated signal?',
		choices: [
			'The span from the lowest to the highest frequency it occupies, sidebands included',
			'Its carrier frequency',
			'The highest audio frequency in the message',
			'How far the frequency swings on the loudest sounds'
		],
		correct: 0,
		explain:
			'Bandwidth is the width of “road” the signal needs: from its lowest to its highest frequency, including every sideband (and the carrier, if it is sent). For AM that is twice the highest audio frequency, not the audio frequency itself. The swing on loud sounds is FM’s deviation, a different thing.'
	},
	{
		id: 'md-info-where',
		type: 'mc',
		difficulty: 1,
		block: 'sidebands',
		section: 'A3',
		prompt: 'In an AM signal, where is the information (your voice) actually carried?',
		choices: ['In the sidebands', 'In the carrier', 'Only in the upper sideband', 'Low notes in the carrier, high notes in the sidebands'],
		correct: 0,
		explain:
			'The AM carrier stays exactly the same whatever you say, so it carries no information. Each sideband holds a complete copy of the audio; the lower one is a mirror image of the upper one. That is why SSB can drop the carrier and one sideband and lose nothing.'
	},
	{
		id: 'md-chord',
		type: 'gen',
		difficulty: 3,
		block: 'sidebands',
		section: 'A3',
		generate: (r) => {
			const c = r.pick([3700, 7100, 7150, 14200]);
			const [f1, f2] = r.pick<[number, number]>([
				[1, 3],
				[0.5, 2],
				[1, 2.5],
				[1.5, 4],
				[2, 5],
				[0.5, 3]
			]);
			const list = (vs: number[]) => `${vs.map((v) => khz(v, 1)).join(', ')} kHz`;
			const right = list([c - f2, c - f1, c, c + f1, c + f2]);
			const mixed = list([c - f1 - f2, c - (f2 - f1), c, c + (f2 - f1), c + f1 + f2]);
			const oneSide = list([c, c + f1, c + f2]);
			const noCarrier = list([c - f2, c - f1, c + f1, c + f2]);
			return {
				type: 'mc',
				prompt: `A ${khz(c)} kHz AM transmitter is modulated by two tones at once: ${num(f1)} kHz and ${num(f2)} kHz. Which frequencies appear in its spectrum?`,
				choices: [right, mixed, oneSide, noCarrier],
				correct: 0,
				explain: `Every audio tone makes its own pair of sidebands, one above and one below the carrier: ${khz(c)} ± ${num(f1)} and ${khz(c)} ± ${num(f2)}. AM keeps its carrier, so that line stays too: five lines in all. The tones do not add or subtract with each other, and AM has sidebands on both sides.`
			};
		}
	},

	// ── AM and modulation depth ──────────────────────────────────────────
	{
		id: 'md-am-index',
		type: 'gen',
		difficulty: 2,
		block: 'am',
		section: 'A3',
		generate: (r) => {
			if (r.chance(0.6)) {
				const [vmax, vmin] = r.pick<[number, number]>([
					[3, 1],
					[3.5, 0.5],
					[2.5, 1.5],
					[3, 2],
					[3.5, 1.5],
					[4, 1],
					[4.5, 0.5],
					[6, 2],
					[9, 1],
					[8, 2],
					[6, 4]
				]);
				const m = ((vmax - vmin) / (vmax + vmin)) * 100;
				return {
					type: 'numeric',
					prompt: `On an oscilloscope, the envelope of an AM signal rises to ${num(vmax)} V at its highest and falls to ${num(vmin)} V at its lowest. What is the modulation depth? Answer in %.`,
					answer: sig(m, 3),
					unit: '%',
					distractors: [sig((vmin / vmax) * 100, 3), sig(((vmax - vmin) / vmax) * 100, 3), sig(2 * m, 3)],
					explain: `m = (V max − V min) ÷ (V max + V min) = (${num(vmax)} − ${num(vmin)}) ÷ (${num(vmax)} + ${num(vmin)}) = ${num(vmax - vmin)} ÷ ${num(vmax + vmin)} = ${num(m / 100)}, which is ${num(m)} %. The carrier level is halfway, ${num((vmax + vmin) / 2)} V, and the envelope swings ${num((vmax - vmin) / 2)} V either side of it. Dividing by V max alone, or using the whole top-to-bottom distance as the swing, gives the wrong answer.`
				};
			}
			const [vc, peak] = r.pick<[number, number]>([
				[2, 3],
				[2, 4],
				[4, 5],
				[4, 6],
				[5, 7],
				[10, 15],
				[10, 18]
			]);
			const m = ((peak - vc) / vc) * 100;
			return {
				type: 'numeric',
				prompt: `An unmodulated carrier measures ${num(vc)} V peak. With audio, the envelope of the AM signal reaches ${num(peak)} V at its highest. What is the modulation depth? Answer in %.`,
				answer: sig(m, 3),
				unit: '%',
				distractors: [sig((peak / vc) * 100, 3), sig(((peak - vc) / peak) * 100, 3), sig(((peak - vc) / (peak + vc)) * 100, 3)],
				explain: `m = swing ÷ carrier level. The envelope rises ${num(peak)} − ${num(vc)} = ${num(peak - vc)} V above the carrier level, so m = ${num(peak - vc)} ÷ ${num(vc)} = ${num(m / 100)}, which is ${num(m)} %. ${num(peak)} ÷ ${num(vc)} compares the whole height, not the change.`
			};
		}
	},
	{
		id: 'md-am-full',
		type: 'mc',
		difficulty: 1,
		block: 'am',
		section: 'A3',
		prompt: 'An AM transmitter is modulated to exactly 100 %. What does the envelope of its signal do?',
		choices: [
			'It swings from zero up to twice the carrier level',
			'It stays at the carrier level; only the frequency changes',
			'It swings from half to one and a half times the carrier level',
			'It is cut off flat at zero for part of every audio cycle'
		],
		correct: 0,
		explain:
			'At 100 % the envelope swings by the whole carrier level either way: down to just touching zero and up to double. Half to one and a half times is 50 %. Being cut off at zero means over-modulation (more than 100 %). A constant level with a changing frequency is FM.'
	},
	{
		id: 'md-overmod',
		type: 'mc',
		difficulty: 2,
		block: 'am',
		prompt: 'What happens when an AM transmitter is over-modulated (more than 100 %)?',
		choices: [
			'The audio is distorted and splatter spreads onto nearby frequencies',
			'The audio gets louder and cleaner',
			'The carrier frequency drifts upwards',
			'The bandwidth of the signal halves'
		],
		correct: 0,
		explain:
			'Above 100 % the envelope would have to dip below zero, which no transmitter can do, so it is cut off. That clipped shape distorts the audio and adds extra sidebands, splatter, that spread onto other people’s frequencies. More is not better: 100 % is the limit. The bandwidth grows, it does not shrink.'
	},
	{
		id: 'md-am-noise',
		type: 'mc',
		difficulty: 2,
		block: 'am',
		section: 'A3',
		prompt: 'Why does AM suffer more from crackling noise (QRN) and fading (QSB) than FM does?',
		choices: [
			'Noise and fading change a signal’s strength, and in AM the strength is the message',
			'AM signals are narrower than FM, so they collect more noise',
			'AM has no carrier for the receiver to lock on to',
			'AM is only used on the noisy low bands'
		],
		correct: 0,
		explain:
			'Crackles add bumps to a signal’s strength and fading makes it rise and fall. An AM receiver turns strength changes straight into sound, so you hear both. An FM receiver ignores strength and listens only to frequency. A narrower signal actually lets in less noise, and AM does have a carrier.'
	},
	{
		id: 'md-am-power',
		type: 'mc',
		difficulty: 3,
		block: 'am',
		section: 'A3',
		prompt: 'An AM transmitter is fully modulated (100 %) by a single tone. Roughly what share of its total power is in the carrier?',
		choices: ['None of it', 'About one third', 'About half', 'About two thirds'],
		correct: 3,
		keepOrder: true,
		explain:
			'At 100 % each sideband has half the carrier’s amplitude, so a quarter of its power. Total = 1 + ¼ + ¼ = 1.5 carrier-powers, and the carrier’s share is 1 ÷ 1.5 ≈ two thirds. Only one third goes into the sidebands, where the message is: that wasted power is one reason SSB replaced AM. “None” would be SSB, whose carrier is suppressed.'
	},

	// ── SSB ──────────────────────────────────────────────────────────────
	{
		id: 'md-ssb-removed',
		type: 'mc',
		difficulty: 1,
		block: 'ssb',
		section: 'A3',
		prompt: 'Compared with AM, what does an SSB transmitter leave out?',
		choices: ['The carrier and one of the two sidebands', 'Only the carrier', 'Both sidebands', 'One sideband; the carrier stays'],
		correct: 0,
		explain:
			'SSB (J3E) suppresses the carrier, which carries no information, and sends only one of the two identical sidebands. Removing only the carrier still leaves two copies of the voice; removing both sidebands leaves nothing to hear. The receiver puts a carrier back itself.'
	},
	{
		id: 'md-ssb-bw',
		type: 'mc',
		difficulty: 1,
		block: 'ssb',
		section: 'A3',
		prompt: 'How does the bandwidth of an SSB voice signal compare with an AM signal carrying the same voice?',
		choices: [
			'Less than half as wide',
			'About twice as wide',
			'The same width, but louder',
			'Slightly wider, because there is no carrier to hold it steady'
		],
		correct: 0,
		explain:
			'AM needs both sidebands: about 6 kHz for 3 kHz audio. SSB sends one sideband of speech from about 300 Hz to 3 kHz, roughly 2.7 kHz: less than half. “Twice as wide” is a favourite wrong answer; it gets the comparison backwards.'
	},
	{
		id: 'md-ssb-side',
		type: 'gen',
		difficulty: 1,
		block: 'ssb',
		section: 'B5',
		generate: (r) => {
			const [band, f, sb] = r.pick<[string, string, 'LSB' | 'USB']>([
				['160 m', '1.85 MHz', 'LSB'],
				['80 m', '3.7 MHz', 'LSB'],
				['40 m', '7.1 MHz', 'LSB'],
				['60 m', '5.36 MHz', 'USB'],
				['20 m', '14.2 MHz', 'USB'],
				['17 m', '18.13 MHz', 'USB'],
				['15 m', '21.3 MHz', 'USB'],
				['12 m', '24.95 MHz', 'USB'],
				['10 m', '28.5 MHz', 'USB']
			]);
			return {
				type: 'mc',
				prompt: `By the usual band-plan convention, which sideband is used for SSB voice on the ${band} band (around ${f})?`,
				choices: ['Lower sideband (LSB)', 'Upper sideband (USB)', 'Whichever sideband is quieter that day', 'Both sidebands, with the carrier'],
				correct: sb === 'LSB' ? 0 : 1,
				keepOrder: true,
				explain: `Below 10 MHz voice SSB uses LSB, except on 60 m; above 10 MHz, and on 60 m, it uses USB. ${band} is ${sb === 'LSB' ? 'below 10 MHz' : band === '60 m' ? 'the exception' : 'above 10 MHz'}, so ${sb}. It is an agreed convention so everyone can tune each other in, not a law of physics. Both sidebands with the carrier would be AM.`
			};
		}
	},
	{
		id: 'md-ssb-spectrum',
		type: 'gen',
		difficulty: 2,
		block: 'ssb',
		section: 'A3',
		generate: (r) => {
			const kind: ModeKind = r.pick(['usb', 'lsb']);
			const up = kind === 'usb';
			return {
				type: 'mc',
				prompt: 'A spectrum display shows this voice signal. The dashed line marks the dial frequency. Which mode is it?',
				figure: modeSpectrumSvg(kind, { maxWidth: 440 }),
				choices: ['SSB, upper sideband (USB)', 'SSB, lower sideband (LSB)', 'AM', 'FM'],
				correct: up ? 0 : 1,
				explain: `All the energy is ${up ? 'above' : 'below'} the dial, about 2.7 kHz of it, and there is no carrier line: SSB on the ${up ? 'upper' : 'lower'} sideband. AM would show a strong carrier line with a mirror-image sideband on each side. FM would be much wider, with evenly spaced lines.`
			};
		}
	},
	{
		id: 'md-ssb-wrong-side',
		type: 'mc',
		difficulty: 2,
		block: 'ssb',
		prompt: 'A station is talking on USB, but your receiver is set to LSB. You tune around until you find the signal. What does it sound like?',
		choices: [
			'Gibberish: the high and low notes are swapped, and no amount of tuning makes it clear',
			'Clear speech, just a little quieter than on USB',
			'Like a cartoon duck, until you fine-tune the dial by a few hundred hertz',
			'Exactly the same as on USB, because both sidebands carry the same message'
		],
		correct: 0,
		explain:
			'On the wrong sideband the receiver reads the signal mirror-wise: every high note comes out low and every low note high, so the voice is gibberish and tuning can’t fix it. Switching to USB does. The cartoon duck is what a dial a little off sounds like on the right sideband: every note shifts by the same amount, and tuning fixes that. Both sidebands do carry the same message, but this station only sent one of them.'
	},


	// ── FM ───────────────────────────────────────────────────────────────
	{
		id: 'md-fm-loudness',
		type: 'mc',
		difficulty: 1,
		block: 'fm',
		section: 'A3',
		prompt: 'In FM, what happens to the transmitted signal when you speak more loudly?',
		choices: [
			'Its frequency swings further either side of the carrier (more deviation)',
			'Its frequency swings back and forth more often',
			'The radio signal gets stronger',
			'The carrier jumps to a different channel'
		],
		correct: 0,
		explain:
			'In FM, loudness sets how far the frequency swings (the deviation) and pitch sets how often it swings. The strength of an FM signal never changes; that would be AM. The channel stays the same: the swing happens around its centre.'
	},
	{
		id: 'md-fm-pitch',
		type: 'mc',
		difficulty: 2,
		block: 'fm',
		section: 'A3',
		prompt: 'An FM transmitter is modulated by a steady tone. The tone’s pitch is raised, but it stays just as loud. What happens to the lines in the spectrum?',
		choices: ['They move further apart', 'They all get taller', 'More of them appear, at the same spacing', 'The whole set moves up in frequency'],
		correct: 0,
		explain:
			'FM sidebands sit exactly one audio frequency apart, so a higher pitch spreads them further apart. With the same deviation and a higher pitch the index (deviation ÷ audio frequency) falls, so there are actually fewer strong lines, not more. The set stays centred on the carrier.'
	},
	{
		id: 'md-fm-noise',
		type: 'mc',
		difficulty: 1,
		block: 'fm',
		section: 'A3',
		prompt: 'Why does FM voice stay clear through crackling noise that would spoil AM?',
		choices: [
			'The receiver ignores changes in strength, and noise mostly changes strength',
			'FM uses less bandwidth, so less noise gets in',
			'FM has no carrier for the noise to hit',
			'There is no noise on the VHF bands'
		],
		correct: 0,
		explain:
			'Noise mostly adds to or takes away from a signal’s strength. FM carries its message in the frequency, and the receiver pays no attention to strength, so the noise is ignored until the signal is very weak. FM is actually wider than AM, it does have a carrier, and VHF has noise too.'
	},
	{
		id: 'md-fm-carrier',
		type: 'mc',
		difficulty: 3,
		block: 'fm',
		section: 'A3',
		prompt: 'Why can an FM transmitter not simply leave out its carrier, the way SSB does?',
		choices: [
			'In FM the carrier line is part of the message: its strength changes with the modulation',
			'FM has no carrier line to leave out',
			'Removing it would turn the FM signal into AM',
			'It carries the low notes, while the sidebands carry the high ones'
		],
		correct: 0,
		explain:
			'In AM the carrier never changes, so it can go. In FM the carrier line is one of the spectrum lines produced by the modulation: it grows and shrinks (and can even vanish) as the deviation changes, so it carries information and must stay. Low and high notes are not split between carrier and sidebands in any mode.'
	},
	{
		id: 'md-fm-hf',
		type: 'mc',
		difficulty: 1,
		block: 'fm',
		section: 'B5',
		prompt: 'Which HF band is the only one whose band plan makes room for FM voice?',
		choices: ['10 m', '80 m', '40 m', '20 m'],
		correct: 0,
		explain:
			'FM needs far more room than SSB, so the crowded HF bands keep it out. Only the top of the 10 m band (around 29.5–29.7 MHz), just below VHF, has FM channels: 10 kHz apart in the IARU HF band plan. On 80, 40 and 20 m, voice is SSB.'
	},

	// ── deviation, index and Carson ──────────────────────────────────────
	{
		id: 'md-carson',
		type: 'gen',
		difficulty: 2,
		block: 'fm-bandwidth',
		section: 'A3',
		generate: (r) => {
			const [dev, fm] = r.pick<[number, number]>([
				[2.5, 3],
				[5, 3],
				[3, 2.5],
				[6, 3],
				[5, 3.5],
				[2.5, 3.5],
				[6, 2.5]
			]);
			const bw = 2 * (dev + fm);
			return {
				type: 'numeric',
				prompt: `An FM transmitter uses a peak deviation of ${num(dev)} kHz, and its audio goes up to ${num(fm)} kHz. Using Carson’s rule, roughly what bandwidth does it occupy? Answer in kHz.`,
				answer: bw,
				unit: 'kHz',
				distractors: [2 * dev, dev + fm, 2 * fm],
				explain: `Carson’s rule: bandwidth ≈ 2 × (deviation + highest audio) = 2 × (${num(dev)} + ${num(fm)}) = 2 × ${num(dev + fm)} = ${num(bw)} kHz. Doubling only the deviation (${num(2 * dev)} kHz) forgets the audio; ${num(dev + fm)} kHz forgets that the signal spreads both ways; 2 × audio is the AM rule.`
			};
		}
	},
	{
		id: 'md-fm-index',
		type: 'gen',
		difficulty: 2,
		block: 'fm-bandwidth',
		section: 'A3',
		generate: (r) => {
			const [dev, fm] = r.pick<[number, number]>([
				[2.5, 3],
				[5, 3],
				[3, 1.5],
				[75, 15],
				[6, 3],
				[7.5, 3],
				[5, 2.5]
			]);
			const m = dev / fm;
			return {
				type: 'numeric',
				prompt: `An FM signal has a peak deviation of ${num(dev)} kHz, and the highest audio frequency is ${num(fm)} kHz. What is its modulation index (a plain number, with no unit)?`,
				answer: m,
				unit: '',
				tolerance: 0.05,
				distractors: [sig(fm / dev, 3), 2 * (dev + fm), sig(2 * m, 3)],
				explain: `FM index = peak deviation ÷ highest audio frequency = ${num(dev)} ÷ ${num(fm)} = ${num(m, 3)}${Math.abs(m - Math.round(m * 10) / 10) > 0.001 ? ` (about ${num(m, 2)})` : ''}. The kilohertz cancel, so there is no unit. Dividing the other way round gives ${num(fm / dev, 2)}; ${num(2 * m, 3)} uses the whole swing from −${num(dev)} to +${num(dev)} kHz instead of the peak deviation; and ${num(2 * (dev + fm))} would be the Carson bandwidth in kHz, not the index.`
			};
		}
	},
	{
		id: 'md-fm-numbers',
		type: 'match',
		difficulty: 1,
		block: 'fm-bandwidth',
		prompt: 'Match each amateur FM voice setting to its usual value.',
		pairs: [
			['Peak deviation on 2 m', '2.5 kHz'],
			['Peak deviation on 70 cm', '5 kHz'],
			['Channel spacing on 2 m', '12.5 kHz'],
			['Channel spacing on 70 cm', '25 kHz']
		],
		explain:
			'2 m (VHF) voice uses 2.5 kHz deviation, about 11 kHz wide by Carson’s rule, in channels 12.5 kHz apart. 70 cm (UHF) uses 5 kHz deviation, about 16 kHz wide, in 25 kHz channels. The deviation is always much smaller than the channel spacing.'
	},
	{
		id: 'md-carson-reverse',
		type: 'gen',
		difficulty: 3,
		block: 'fm-bandwidth',
		section: 'A3',
		generate: (r) => {
			const [bw, fm] = r.pick<[number, number]>([
				[11, 3],
				[12, 3],
				[16, 3],
				[20, 3],
				[11, 2.5],
				[12, 2.5],
				[16, 2.5]
			]);
			const dev = bw / 2 - fm;
			return {
				type: 'numeric',
				prompt: `Your FM signal must fit within ${num(bw)} kHz by Carson’s rule, and your audio goes up to ${num(fm)} kHz. What is the largest peak deviation you can use? Answer in kHz.`,
				answer: dev,
				unit: 'kHz',
				distractors: [bw / 2, bw - fm, (bw - fm) / 2],
				explain: `Carson: bandwidth = 2 × (deviation + audio). Turn it round: deviation = bandwidth ÷ 2 − audio = ${num(bw)} ÷ 2 − ${num(fm)} = ${num(bw / 2)} − ${num(fm)} = ${num(dev)} kHz. Halve first, then take the audio away: ${num((bw - fm) / 2)} kHz does it in the wrong order.`
			};
		}
	},
	{
		id: 'md-dev-tradeoff',
		type: 'mc',
		difficulty: 2,
		block: 'fm-bandwidth',
		section: 'A3',
		prompt: 'Turning up the peak deviation of an FM transmitter makes its signal…',
		choices: [
			'wider, with cleaner audio at the receiver (better signal-to-noise ratio)',
			'narrower and cleaner',
			'wider, but noisier',
			'the same width, just louder'
		],
		correct: 0,
		explain:
			'More deviation means more significant sidebands, so the signal gets wider, but the receiver gets a bigger swing to work with, which gives a better signal-to-noise ratio. That is the FM trade-off: bandwidth for quality. Broadcast FM uses huge deviation for hi-fi; amateurs keep it small to fit narrow channels.'
	},
	{
		id: 'md-nbfm',
		type: 'mc',
		difficulty: 2,
		block: 'fm-bandwidth',
		section: 'A3',
		prompt: 'How does the narrow-band FM (NBFM) that radio amateurs use for voice differ from FM broadcasting?',
		choices: [
			'Much less deviation (2.5–5 kHz against 75 kHz), so it is far narrower: about 11–16 kHz against about 180 kHz',
			'More deviation, so it is wider and gives better audio than broadcast FM',
			'The same deviation and width; amateurs just use less power',
			'It has no carrier, so it is narrower'
		],
		correct: 0,
		explain:
			'Carson’s rule shows the difference: amateur voice uses 2.5 kHz deviation on 2 m and 5 kHz on 70 cm with audio up to 3 kHz, so 11–16 kHz. Broadcasters use 75 kHz deviation and audio up to 15 kHz for hi-fi music: 2 × (75 + 15) = 180 kHz. Power has nothing to do with the width, and every FM signal keeps its carrier line.'
	},

	// ── CW ───────────────────────────────────────────────────────────────
	{
		id: 'md-cw-keying',
		type: 'mc',
		difficulty: 1,
		block: 'cw',
		prompt: 'How is information sent in CW?',
		choices: [
			'The carrier is switched on and off (on-off keying)',
			'The carrier switches between two tones',
			'The carrier’s phase is flipped',
			'Its strength is varied smoothly by a microphone'
		],
		correct: 0,
		explain:
			'CW (A1A) keys the carrier fully on and off in the pattern of the Morse code: on-off keying, the simplest form of amplitude shift keying. Two tones would be FSK (RTTY), phase flips PSK, and smooth strength changes from a microphone AM voice.'
	},
	{
		id: 'md-key-clicks',
		type: 'mc',
		difficulty: 2,
		block: 'cw',
		prompt: 'A CW transmitter’s rise and fall times are set far too short. What will nearby stations notice?',
		choices: [
			'Key clicks spread across a wide range of frequencies',
			'A narrower, cleaner signal',
			'A low hum on the note',
			'The note sliding in pitch at the start of each dot'
		],
		correct: 0,
		explain:
			'Very sudden switching makes sharp edges, and sharp edges contain lots of high-frequency ingredients: the signal spreads out and listeners nearby hear a click at every key press and release. Shorter edges make it wider, not narrower. Hum and a sliding note (chirp) are different faults.'
	},
	{
		id: 'md-rise-time',
		type: 'mc',
		difficulty: 1,
		block: 'cw',
		prompt: 'Which rise and fall time is a good choice for a CW transmitter?',
		choices: ['0.1 ms', '0.5 ms', '5 ms', '50 ms'],
		correct: 2,
		keepOrder: true,
		explain:
			'About 4–6 ms is the sweet spot: around 6 ms keeps CW within about 150 Hz and still allows fast sending. 0.5 ms or less gives key clicks over a kilohertz or more. 50 ms edges would be so slow that the dots melt into each other.'
	},
	{
		id: 'md-cw-width',
		type: 'mc',
		difficulty: 1,
		block: 'cw',
		section: 'B5',
		prompt: 'The IARU Region 1 band plans limit the bandwidth of signals in the CW segments to:',
		choices: ['50 Hz', '200 Hz', '500 Hz', '2.7 kHz'],
		correct: 1,
		keepOrder: true,
		explain:
			'200 Hz. A well-shaped CW signal is about 50–200 Hz wide, so it fits easily. 500 Hz is RTTY territory and 2.7 kHz is an SSB voice signal. A CW signal with key clicks can break the 200 Hz limit badly.'
	},
	{
		id: 'md-slow-edges',
		type: 'mc',
		difficulty: 3,
		block: 'cw',
		prompt: 'A CW transmitter uses very gentle 20 ms rise and fall times. What is the result?',
		choices: [
			'A very narrow signal (about 40 Hz), but only usable at slow speeds',
			'A wider signal, with key clicks',
			'No change to the bandwidth',
			'A narrow signal that is ideal for very fast sending'
		],
		correct: 0,
		explain:
			'The slower the edges, the narrower the signal: 20 ms gives roughly 40 Hz. But each edge takes 20 ms, and at speed a dot lasts only a few tens of milliseconds, so the dots and dashes blur together. 20 ms edges suit about 10–15 WPM; 6 ms edges allow 40–50 WPM.'
	},

	// ── bits, symbols and baud ───────────────────────────────────────────
	{
		id: 'md-bit-symbol',
		type: 'mc',
		difficulty: 1,
		block: 'bits-symbols',
		section: 'A3',
		prompt: 'What is the difference between a bit and a symbol?',
		choices: [
			'A bit has only two possible values; a symbol can have many, so it can carry several bits',
			'They are two names for the same thing',
			'A symbol is always exactly 8 bits',
			'A bit is analogue; a symbol is digital'
		],
		correct: 0,
		explain:
			'A bit is 0 or 1, on or off: two values. A symbol is one “state” of the signal (a tone, a phase…) and there may be 4, 8 or more of them. With 8 different symbols each one carries 3 bits. Eight bits is a byte, not a symbol, and both bits and symbols are digital.'
	},
	{
		id: 'md-bitrate',
		type: 'gen',
		difficulty: 2,
		block: 'bits-symbols',
		section: 'A3',
		generate: (r) => {
			const [M, name] = r.pick<[number, string]>([
				[4, '4-PSK (four different phases)'],
				[8, '8-FSK (eight different tones)'],
				[16, 'sixteen different symbols']
			]);
			const baud = r.pick([50, 100, 300, 600, 1200]);
			const k = Math.log2(M);
			const ans = baud * k;
			return {
				type: 'numeric',
				prompt: `A data signal uses ${name} and sends ${num(baud)} symbols per second (${num(baud)} baud). What is its bit rate? Answer in bit/s.`,
				answer: ans,
				unit: 'bit/s',
				distractors: [baud, baud * M, sig(baud / k, 3)],
				explain: `${M} different symbols carry ${k} bits each, because ${Array.from({ length: k }, () => '2').join(' × ')} = ${M}. Bit rate = baud × bits per symbol = ${num(baud)} × ${k} = ${num(ans)} bit/s. Baud equals bit/s only when every symbol is a single bit. Multiplying by ${M} uses the number of symbols, not the bits each carries.`
			};
		}
	},
	{
		id: 'md-bits-per-symbol',
		type: 'gen',
		difficulty: 2,
		block: 'bits-symbols',
		section: 'A3',
		generate: (r) => {
			const M = r.pick([4, 8, 16, 32]);
			const k = Math.log2(M);
			return {
				type: 'numeric',
				prompt: `A digital mode can send any one of ${M} different tones in each symbol. How many bits does each symbol carry? Answer in bits.`,
				answer: k,
				unit: 'bits',
				distractors: [M, M / 2 === k ? k + 1 : M / 2, M * 2],
				explain: `Count how many times you double from 1 to reach ${M}: ${Array.from({ length: k }, () => '2').join(' × ')} = ${M}, so ${k} bits. Each extra bit doubles the number of different symbols: 1 bit → 2, 2 bits → 4, 3 bits → 8. ${M} is the number of symbols, not the number of bits.`
			};
		}
	},
	{
		id: 'md-ft8-rate',
		type: 'mc',
		difficulty: 2,
		block: 'bits-symbols',
		section: 'A3',
		prompt: 'FT8 sends 6.25 symbols per second, and each symbol is one of 8 tones. What is its bit rate?',
		choices: ['2.08 bit/s', '6.25 bit/s', '18.75 bit/s', '50 bit/s'],
		correct: 2,
		keepOrder: true,
		explain:
			'8 tones = 3 bits per symbol (2 × 2 × 2 = 8). 6.25 baud × 3 = 18.75 bit/s, and much of that is error-correction data. 6.25 bit/s confuses baud with bit/s, 2.08 divides instead of multiplying, and 50 multiplies by the number of tones instead of the bits.'
	},
	{
		id: 'md-cw-bitrate',
		type: 'gen',
		difficulty: 3,
		block: 'bits-symbols',
		section: 'A3',
		generate: (r) => {
			const wpm = r.pick([12, 18, 24, 30, 36]);
			const ans = wpm / 1.2;
			return {
				type: 'numeric',
				prompt: `Morse is sent at ${wpm} words per minute, using the standard word that is 50 dit-lengths long. Counting each dit-length of on or off as one bit, what is the bit rate? Answer in bit/s.`,
				answer: ans,
				unit: 'bit/s',
				distractors: [wpm, sig(wpm * 1.2, 3), wpm * 50],
				explain: `${wpm} words × 50 bits = ${wpm * 50} bits per minute; ÷ 60 s = ${num(ans)} bit/s. Shortcut: bit rate = WPM ÷ 1.2 = ${wpm} ÷ 1.2 = ${num(ans)}. ${wpm * 50} is bits per minute: you still have to divide by 60.`
			};
		}
	},

	// ── RTTY, FT8 and PSK ────────────────────────────────────────────────
	{
		id: 'md-rtty-facts',
		type: 'gen',
		difficulty: 1,
		block: 'digital-modes',
		generate: (r) => {
			const right = r.pick([
				'Its two tones are 170 Hz apart',
				'It sends about 45 symbols per second (45 baud)',
				'It codes each character in 5 bits',
				'It has no error correction',
				'Sent by shifting the transmitter’s frequency directly, its designator is F1B'
			]);
			const wrong = [
				'It uses eight tones',
				'It sends 6.25 symbols per second',
				'It adds forward error correction',
				'Everyone transmits in 15-second time slots',
				'It sends data by flipping the phase by 180°',
				'Each signal is about 2.7 kHz wide'
			];
			return {
				type: 'mc',
				prompt: 'Which of these is true of RTTY (radioteletype)?',
				...choicesFrom(r, right, wrong),
				explain:
					'RTTY shifts between two tones, mark and space, 170 Hz apart, at about 45 baud, with a 5-bit code per character, and no error correction. Direct FSK is F1B. Eight tones, 6.25 baud, error correction and 15-second slots belong to FT8; phase flips are PSK; 2.7 kHz is SSB voice.'
			};
		}
	},
	{
		id: 'md-ft8-facts',
		type: 'gen',
		difficulty: 2,
		block: 'digital-modes',
		generate: (r) => {
			const right = r.pick([
				'It uses eight tones',
				'Transmissions run in 15-second time slots',
				'It uses forward error correction',
				'Each signal is only about 50 Hz wide',
				'It is made as audio by a computer and sent through an SSB (USB) transmitter'
			]);
			const wrong = [
				'It uses two tones 170 Hz apart',
				'It is a chat mode for messages of any length',
				'It has no error correction',
				'Each signal is about 2.7 kHz wide',
				'It sends data by flipping the phase by 180°'
			];
			return {
				type: 'mc',
				prompt: 'Which of these is true of FT8?',
				...choicesFrom(r, right, wrong),
				explain:
					'FT8 is 8-tone FSK at 6.25 baud, about 50 Hz wide, with strong forward error correction. Everyone transmits in 15-second slots with short, fixed messages, and the computer sends it as audio through USB (J2B). Two tones 170 Hz apart and free chat describe RTTY; phase flips are PSK.'
			};
		}
	},
	{
		id: 'md-fec',
		type: 'mc',
		difficulty: 2,
		block: 'digital-modes',
		section: 'A3',
		prompt: 'What does forward error correction (FEC) do?',
		choices: [
			'Sends extra checking data so the receiver can repair errors by itself',
			'Encrypts the message so only the right station can read it',
			'Asks the sender to repeat any damaged block of data',
			'Raises the transmitter power whenever the signal fades'
		],
		correct: 0,
		explain:
			'With FEC the sender adds extra, carefully chosen data (FT8 almost doubles its message this way), so the receiver can work out and fix damaged bits without asking. Asking for a repeat is the other approach, ARQ, used by packet radio. FEC has nothing to do with secrecy or power.'
	},
	{
		id: 'md-psk-shift',
		type: 'gen',
		difficulty: 1,
		block: 'digital-modes',
		section: 'A3',
		generate: (r) => {
			const two = r.chance(0.5);
			return {
				type: 'mc',
				prompt: two
					? 'In 2-PSK (BPSK, as used by PSK31), how far does the phase jump between the two symbols?'
					: 'In 4-PSK (QPSK), how far apart are the four phases?',
				choices: ['45°', '90°', '180°', '360°'],
				correct: two ? 2 : 1,
				keepOrder: true,
				explain: two
					? '2-PSK has two phases, half a cycle apart: 180°, so the wave flips upside down. 4-PSK uses four phases 90° apart, and 8-PSK eight phases 45° apart. 360° is a whole cycle: no change at all.'
					: 'Four phases share the 360° of a cycle equally: 360 ÷ 4 = 90°. Each symbol carries 2 bits. 180° is 2-PSK, 45° is 8-PSK, and 360° would be no change at all.'
			};
		}
	},
	{
		id: 'md-afsk',
		type: 'mc',
		difficulty: 3,
		block: 'digital-modes',
		prompt: 'A computer makes RTTY’s two tones as audio and feeds them into the microphone input of an SSB transmitter. Which emission designator describes this signal?',
		choices: ['J2B', 'F1B', 'J3E', 'A1A'],
		correct: 0,
		explain:
			'J = single sideband with suppressed carrier, 2 = digital information on an audio subcarrier (the tones), B = telegraphy for a machine to read. F1B is RTTY made by shifting the transmitter’s own frequency. J3E is SSB voice: the tones are not speech. A1A is on-off keyed Morse.'
	},
	{
		id: 'md-rtty-vs-ft8',
		type: 'mc',
		difficulty: 2,
		block: 'digital-modes',
		prompt: 'Which statement compares RTTY and FT8 correctly?',
		choices: [
			'RTTY is faster and conversational, with no error correction; FT8 is slow, time-synced and very robust',
			'RTTY runs in 15-second time slots; FT8 is a conversational chat mode',
			'RTTY uses forward error correction; FT8 has none',
			'Both use eight tones, so one decoder can read both'
		],
		correct: 0,
		explain:
			'RTTY lets two operators type to each other live, at about six characters a second, but a burst of noise garbles the text. FT8 sends short fixed messages in 15-second slots and uses error correction, so it gets through when signals are too weak to hear. RTTY uses two tones, FT8 eight.'
	},
	{
		id: 'md-psk31-facts',
		type: 'gen',
		difficulty: 1,
		block: 'digital-modes',
		section: 'A3',
		generate: (r) => {
			const right = r.pick([
				'It uses 2-PSK: two phases, 180° apart',
				'It sends 31.25 symbols per second (31.25 baud)',
				'Each signal is about 100 Hz wide or less',
				'The basic version has no error correction',
				'It is a conversational, keyboard-to-keyboard mode'
			]);
			const wrong = [
				'It uses eight tones',
				'Everyone transmits in 15-second time slots',
				'Its two tones are 170 Hz apart',
				'Each signal is about 2.7 kHz wide',
				'It sends data by switching the carrier on and off',
				'It sends 6.25 symbols per second'
			];
			return {
				type: 'mc',
				prompt: 'Which of these is true of PSK31?',
				...choicesFrom(r, right, wrong),
				explain:
					'PSK31 is 2-PSK (BPSK): the phase flips by 180° between its two symbols, at 31.25 baud. It is a live keyboard chat mode, about 100 Hz wide or less, and the basic version has no error correction (its 4-PSK cousin, QPSK31, adds it). Eight tones, 6.25 baud and 15-second slots are FT8; two tones 170 Hz apart are RTTY; on-off keying is CW; 2.7 kHz is SSB voice.'
			};
		}
	},
	{
		id: 'md-arq',
		type: 'mc',
		difficulty: 2,
		block: 'digital-modes',
		section: 'A3',
		tags: ['cept'],
		prompt: 'Packet radio adds a check number (CRC) to every block of data it sends. What happens when a block arrives damaged?',
		choices: [
			'The receiver notices and asks for that block to be sent again (ARQ)',
			'The receiver repairs it by itself, using extra data sent with it (FEC)',
			'The block is printed anyway, with some wrong letters',
			'The transmitter automatically turns up its power'
		],
		correct: 0,
		explain:
			'The check number lets the receiver tell that a block is damaged, and it then asks for a repeat: automatic repeat request, ARQ. That needs a two-way link, but nothing wrong gets through. Repairing errors without asking is the other approach, forward error correction (FEC), used by FT8 and by AMTOR’s FEC mode. Printing wrong letters is what RTTY does, because it has no checking at all.'
	},
	{
		id: 'md-qam',
		type: 'mc',
		difficulty: 2,
		block: 'digital-modes',
		section: 'A3',
		tags: ['cept'],
		prompt: 'In 16-QAM, each symbol is one of 16 different combinations of strength and phase. Which statement is correct?',
		choices: [
			'It changes amplitude and phase together, and each symbol carries 4 bits',
			'It changes amplitude and phase together, and each symbol carries 16 bits',
			'It changes only the phase, and each symbol carries 8 bits',
			'It changes only the frequency, and each symbol carries 4 bits'
		],
		correct: 0,
		explain:
			'QAM (quadrature amplitude modulation) changes the strength and the phase at the same time. 16 different symbols carry 4 bits each, because 2 × 2 × 2 × 2 = 16. 16 is the number of symbols, not the bits each one carries. Changing only the phase is PSK; changing only the frequency is FSK.'
	},

	// ── spotter: which mode is that? ─────────────────────────────────────
	{
		id: 'md-spot-mode',
		type: 'gen',
		difficulty: 2,
		block: 'spotter',
		section: 'A3',
		generate: (r) => {
			const SPOT: { kind: ModeKind; name: string; why: string }[] = [
				{ kind: 'am', name: 'AM voice', why: 'a tall carrier line in the middle with a mirror-image sideband each side, about 6 kHz in all' },
				{ kind: 'fm', name: 'FM voice', why: 'a wide comb of evenly spaced lines, more than 10 kHz across' },
				{ kind: 'cw', name: 'CW (Morse)', why: 'one single narrow line, well under 200 Hz wide' },
				{ kind: 'rtty', name: 'RTTY', why: 'two narrow tones 170 Hz apart' },
				{ kind: 'ft8', name: 'FT8', why: 'many small blocks about 50 Hz wide, spread through a 3 kHz audio slice above the dial' }
			];
			const s = r.pick(SPOT);
			const pool = [...SPOT.map((x) => x.name), 'SSB voice'];
			return {
				type: 'mc',
				prompt: 'This averaged spectrum shows one kind of signal around the dial frequency (dashed line). Look at the scale. Which mode is it?',
				figure: modeSpectrumSvg(s.kind, { maxWidth: 440 }),
				...choicesFrom(r, s.name, pool),
				explain: `The fingerprint is ${s.why}: ${s.name}. Check the axis first: CW and RTTY are measured in hertz, voice modes in kilohertz. A carrier line in the middle means AM, FM or CW; SSB voice has no carrier and lies on one side of the dial.`
			};
		}
	},
	{
		id: 'md-width-order',
		type: 'order',
		difficulty: 2,
		block: 'spotter',
		prompt: 'Put these signals in order of bandwidth, narrowest first.',
		items: ['CW (Morse)', 'RTTY', 'SSB voice', 'AM voice', 'FM voice on 2 m'],
		explain:
			'CW about 50–200 Hz; RTTY about 300–500 Hz; SSB voice about 2.7 kHz; AM voice about 6 kHz (two sidebands); FM voice on 2 m about 11 kHz by Carson’s rule.'
	},
	{
		id: 'md-designators',
		type: 'match',
		difficulty: 2,
		block: 'spotter',
		section: 'B8',
		prompt: 'Match each emission designator to the signal it describes.',
		pairs: [
			['A1A', 'Morse by on-off keying, read by ear'],
			['J3E', 'SSB voice'],
			['A3E', 'AM voice, with a full carrier'],
			['F3E', 'FM voice'],
			['F1B', 'RTTY by direct frequency shift keying']
		],
		explain:
			'First letter, how it is modulated: A = AM with both sidebands, J = single sideband with suppressed carrier, F = frequency. Digit: 1 = digital, 3 = analogue. Last letter, what it carries: A = telegraphy for the ear, B = telegraphy for a machine, E = telephony (voice).'
	},
	{
		id: 'md-which-designator',
		type: 'gen',
		difficulty: 3,
		block: 'spotter',
		section: 'B8',
		generate: (r) => {
			const [scene, right, wrong, why] = r.pick<[string, string, string[], string]>([
				[
					'FT8, made as audio tones by a computer and sent through an SSB transmitter on USB',
					'J2B',
					['F1B', 'J3E', 'G1B'],
					'J = single sideband, suppressed carrier; 2 = digital on an audio subcarrier (the tones); B = telegraphy for a machine. F1B would mean the transmitter shifts its own frequency, and J3E is SSB voice.'
				],
				[
					'PSK31, with the transmitter shifting the phase of its own carrier',
					'G1B',
					['J2B', 'F1B', 'A1A'],
					'G = phase modulation; 1 = digital, no subcarrier (the carrier itself is shifted); B = telegraphy for a machine. Made as audio by software and sent through USB it would be J2B instead.'
				],
				[
					'PSK31, made as an audio tone by software and sent through an SSB transmitter on USB',
					'J2B',
					['G1B', 'J3E', 'F2B'],
					'J = single sideband, suppressed carrier; 2 = digital on an audio subcarrier; B = telegraphy for a machine. G1B is the same mode with the transmitter shifting its own phase, and J3E is SSB voice.'
				],
				[
					'Packet radio data, sent as audio tones through a 2 m FM transmitter',
					'F2D',
					['F3E', 'F1D', 'J2D'],
					'F = frequency modulation; 2 = digital on an audio subcarrier (the tones); D = data. F3E is FM voice, F1D would mean the carrier itself is shifted, and J2D would be sent by SSB, not FM.'
				],
				[
					'Measurement data (telemetry) sent by shifting the transmitter’s own frequency between two values',
					'F1D',
					['F1B', 'F2D', 'A1A'],
					'F = frequency modulation; 1 = digital, no subcarrier; D = data. F1B is the same kind of signal carrying text (telegraphy for a machine), and F2D would use audio tones fed into an FM transmitter.'
				],
				[
					'RTTY tones fed into the microphone input of an FM transmitter',
					'F2B',
					['F1B', 'F3E', 'J2B'],
					'F = frequency modulation; 2 = digital on an audio subcarrier (the two tones); B = telegraphy for a machine. F1B is RTTY by shifting the transmitter’s own frequency, and J2B is the same tones sent by SSB.'
				],
				[
					'Morse code sent by switching the transmitter’s carrier on and off, to be read by ear',
					'A1A',
					['A3E', 'J2B', 'F1B'],
					'A = amplitude modulation; 1 = digital, no subcarrier (on or off); A = telegraphy for the ear. A3E is AM voice; F1B and J2B are machine-read text modes.'
				]
			]);
			return {
				type: 'mc',
				prompt: `Which emission designator describes this signal: ${scene}?`,
				...choicesFrom(r, right, wrong),
				explain: why
			};
		}
	},
	{
		id: 'md-families',
		type: 'match',
		difficulty: 2,
		block: 'spotter',
		section: 'A3',
		prompt: 'Match each mode to the way it changes the carrier.',
		pairs: [
			['CW', 'Carrier switched on and off (ASK)'],
			['RTTY', 'Two tones (FSK)'],
			['FT8', 'Eight tones (FSK)'],
			['PSK31', 'Phase flipped by 180° (PSK)'],
			['SSB', 'AM with one sideband and no carrier']
		],
		explain:
			'CW is the simplest amplitude shift keying: on and off. RTTY and FT8 are both frequency shift keying, with 2 and 8 tones. PSK31 flips the phase. SSB is a slimmed-down AM: one sideband, carrier suppressed.'
	},
	{
		id: 'md-mode-choice',
		type: 'gen',
		difficulty: 2,
		block: 'spotter',
		generate: (r) => {
			const [scene, mode, why] = r.pick<[string, string, string]>([
				['chatting by voice with a friend across town, on a 2 m handheld', 'FM', 'Voice on VHF and UHF, especially with handhelds and repeaters, is FM: clear and simple, in fixed channels.'],
				['talking by voice to a station in Australia on the 20 m band', 'SSB (USB)', 'Long-distance voice on HF is SSB: narrow and power-efficient. Above 10 MHz the convention is USB.'],
				['a contest where operators type live exchanges to each other, keyboard to keyboard', 'RTTY', 'RTTY is the classic conversational keyboard mode and is big in contests: fast and interactive.'],
				['contacts with stations too weak to hear, where the computer decodes short, fixed messages every 15 seconds', 'FT8', 'FT8 is built for weak signals: slow, time-synced, with error correction, and short fixed messages.'],
				['sending by hand with a key, for a listener who reads the signal by ear', 'CW', 'Hand-sent Morse, read by ear, is CW: on-off keying of the carrier.']
			]);
			return {
				type: 'mc',
				prompt: `Which mode suits this best: ${scene}?`,
				...choicesFrom(r, mode, ['FM', 'SSB (USB)', 'RTTY', 'FT8', 'CW', 'AM']),
				explain: why
			};
		}
	}
]);
