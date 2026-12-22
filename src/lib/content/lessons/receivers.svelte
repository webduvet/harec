<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import MixerLab from '#lib/widgets/receivers/MixerLab.svelte';
	import MysteryBoxes from '#lib/widgets/receivers/MysteryBoxes.svelte';
	import ImageHunter from '#lib/widgets/receivers/ImageHunter.svelte';
	import DetectorBench from '#lib/widgets/receivers/DetectorBench.svelte';
	import SMeterLab from '#lib/widgets/receivers/SMeterLab.svelte';
	import NoiseFloorLab from '#lib/widgets/receivers/NoiseFloorLab.svelte';
	import StrongSignalLab from '#lib/widgets/receivers/StrongSignalLab.svelte';
	import { diagramHtml } from '#lib/radio/receivers-diagrams';
	import { plotPath } from '#lib/waves/wave';

	const IMD = {
		f_1: { sym: 'f₁', name: 'Frequency of the first strong signal', unit: 'hertz (usually MHz)' },
		f_2: { sym: 'f₂', name: 'Frequency of the second strong signal', unit: 'hertz (usually MHz)' }
	};
	const RX_POWER = { V: { sym: 'V', name: 'rms voltage at the receiver’s input', unit: 'volts (V)' }, R: { sym: 'R', name: 'The receiver’s input resistance, 50 Ω', unit: 'ohms (Ω)' } };

	/** Each static figure comes twice: a wide drawing, and a narrow one with bigger text for phones (CSS shows one). */
	const svgOpen = (narrow: boolean, w: number, h: number, label: string) =>
		`<svg class="${narrow ? 'fig-narrow' : 'fig-wide'}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" style="width:100%;max-width:${w}px">`;
	const both = (draw: (narrow: boolean) => string) => draw(false) + draw(true);
	/** a bracket under a run of bars, with its name: the second cue next to colour */
	const bracket = (x1: number, x2: number, y: number, text: string, fs: number) =>
		`<path d="M${x1} ${y - 5} V${y} H${x2} V${y - 5}" fill="none" stroke="var(--ink-2)" stroke-width="1.3"/><text x="${(x1 + x2) / 2}" y="${y + fs + 3}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="var(--ink-2)">${text}</text>`;

	// ── how much a receiver has to amplify: a staircase on a log scale ──
	const STEPS = [
		{ at: ['at the', 'antenna'], short: 'antenna', v: 2e-6, label: '2 µV' },
		{ at: ['after the', 'RF amp'], short: 'RF amp', v: 2e-5, label: '20 µV' },
		{ at: ['after the', 'IF amp'], short: 'IF amp', v: 0.05, label: '50 mV' },
		{ at: ['after the', 'detector'], short: 'detector', v: 0.02, label: '20 mV' },
		{ at: ['after the', 'AF amp'], short: 'AF amp', v: 2, label: '2 V' }
	];
	const levelsFig = both((n) => {
		const LY = (v: number) => (n ? 200 : 186) - (Math.log10(v) + 6) * (n ? 21 : 22);
		const gx0 = n ? 56 : 78;
		const gx1 = n ? 334 : 630;
		const cx = (i: number) => (n ? 86 + i * 56 : 120 + i * 106);
		const bw = n ? 34 : 44;
		const base = LY(1e-6);
		const fs = n ? 12 : 11;
		const yName = base + (n ? 17 : 18);
		const yBr = base + (n ? 34 : 46);
		return `${svgOpen(n, n ? 340 : 640, n ? 266 : 260, 'Signal voltage through a receiver on a log scale: 2 microvolts at the antenna, 20 microvolts after the RF amplifier, 50 millivolts after the IF amplifier, 20 millivolts of audio after the detector, and 2 volts after the AF amplifier. The first three are radio frequency, the last two audio.')}
		${['1 µV', '10 µV', '100 µV', '1 mV', '10 mV', '100 mV', '1 V', '10 V']
			.map((t, i) => `<line x1="${gx0}" y1="${LY(10 ** (i - 6))}" x2="${gx1}" y2="${LY(10 ** (i - 6))}" stroke="var(--line)"/>${n && i % 2 ? '' : `<text x="${gx0 - 6}" y="${LY(10 ** (i - 6)) + 4}" font-size="${fs}" text-anchor="end" fill="var(--muted)" font-family="var(--font-mono)">${t}</text>`}`)
			.join('')}
		${STEPS.map((st, i) => {
			const x = cx(i);
			const y = LY(st.v);
			const audio = i >= 3;
			const name = n
				? `<text x="${x}" y="${yName}" font-size="12" font-weight="700" text-anchor="middle" fill="var(--ink-2)">${st.short}</text>`
				: `<text x="${x}" y="${yName}" font-size="11" text-anchor="middle" fill="var(--ink-2)">${st.at[0]}</text><text x="${x}" y="${yName + 14}" font-size="11" font-weight="700" text-anchor="middle" fill="var(--ink-2)">${st.at[1]}</text>`;
			return `<rect x="${x - bw / 2}" y="${y}" width="${bw}" height="${base - y}" rx="3" fill="${audio ? 'var(--series-3)' : 'var(--series)'}"/>
			<text x="${x}" y="${y - 6}" font-size="${n ? 13 : 12.5}" font-weight="700" text-anchor="middle" fill="var(--ink)">${st.label}</text>${name}`;
		}).join('')}
		${bracket(cx(0) - bw / 2, cx(2) + bw / 2, yBr, n ? 'radio frequency' : 'radio frequency (RF, then IF)', fs)}
		${bracket(cx(3) - bw / 2, cx(4) + bw / 2, yBr, 'audio (AF)', fs)}
		<text x="8" y="16" font-size="${fs}" fill="var(--muted)">voltage (log scale: each line is ×10)</text>
	</svg>`;
	});

	// ── a busy band and three filter widths ──
	const bandFig = both((n) => {
		const BX = (khz: number) => (n ? 170 : 320) + khz * (n ? 24 : 40);
		const fs = n ? 12 : 11;
		const ls = n ? 12.5 : 11.5;
		const ssb = n ? 'SSB' : 'SSB voice';
		return `${svgOpen(n, n ? 340 : 640, n ? 236 : 210, 'A busy stretch of band around a CW station you want, with neighbouring CW and SSB signals. A 500 hertz filter lets through only your station, a 2.4 kilohertz filter also lets in one neighbour, and a 12.5 kilohertz filter lets in everything.')}
		<rect x="${BX(-6.25)}" y="${n ? 26 : 22}" width="${BX(6.25) - BX(-6.25)}" height="${n ? 150 : 148}" fill="none" stroke="var(--ink-2)" stroke-width="1.5" stroke-dasharray="2 4"/>
		<text x="${BX(-6.25) + 4}" y="${n ? 18 : 17}" font-size="${ls}" font-weight="700" fill="var(--ink-2)">12.5 kHz (FM-wide) filter</text>
		<rect x="${BX(-1.2)}" y="${n ? 50 : 46}" width="${BX(1.2) - BX(-1.2)}" height="${n ? 126 : 124}" fill="var(--accent-soft)" opacity="0.7" stroke="var(--accent)" stroke-width="2"/>
		<text x="${BX(1.2) + 5}" y="${n ? 62 : 58}" font-size="${ls}" font-weight="700" fill="var(--accent-ink)">2.4 kHz (SSB)${n ? '' : ' filter'}</text>
		<rect x="${BX(-0.25)}" y="${n ? 80 : 70}" width="${BX(0.25) - BX(-0.25)}" height="${n ? 96 : 100}" fill="none" stroke="var(--accent-ink)" stroke-width="2" stroke-dasharray="5 3"/>
		<text x="${BX(0) - (n ? 10 : 12)}" y="${n ? 92 : 82}" font-size="${ls}" font-weight="700" text-anchor="end" fill="var(--accent-ink)">500 Hz (CW)</text>
		<polygon points="${BX(-5.6)},176 ${BX(-5.4)},${n ? 124 : 104} ${BX(-3.4)},${n ? 134 : 118} ${BX(-3.2)},176" fill="var(--ink-2)" opacity="0.45"/>
		<polygon points="${BX(2.8)},176 ${BX(3.0)},${n ? 130 : 120} ${BX(5.0)},${n ? 140 : 132} ${BX(5.2)},176" fill="var(--ink-2)" opacity="0.45"/>
		<text x="${BX(-4.4)}" y="${n ? 118 : 98}" font-size="${fs}" text-anchor="middle" fill="var(--ink-2)">${ssb}</text>
		<text x="${BX(4.0)}" y="${n ? 124 : 114}" font-size="${fs}" text-anchor="middle" fill="var(--ink-2)">${ssb}</text>
		<rect x="${BX(-0.9) - 2}" y="${n ? 122 : 118}" width="4" height="${n ? 54 : 58}" fill="var(--ink-2)" opacity="0.6"/>
		<rect x="${BX(1.6) - 2}" y="${n ? 132 : 128}" width="4" height="${n ? 44 : 48}" fill="var(--ink-2)" opacity="0.6"/>
		<text x="${BX(-0.9) - (n ? 2 : 0)}" y="${n ? 116 : 113}" font-size="${fs}" text-anchor="${n ? 'end' : 'middle'}" fill="var(--ink-2)">CW</text>
		<text x="${BX(1.6)}" y="${n ? 126 : 123}" font-size="${fs}" text-anchor="middle" fill="var(--ink-2)">CW</text>
		<rect x="${BX(0) - 2.5}" y="${n ? 100 : 98}" width="5" height="${n ? 76 : 78}" fill="var(--series)"/>
		<text x="${BX(0)}" y="${n ? 74 : 64}" font-size="${n ? 13 : 12}" font-weight="800" text-anchor="middle" fill="var(--series)">you</text>
		<line x1="${n ? 14 : 30}" y1="176" x2="${n ? 326 : 610}" y2="176" stroke="var(--line-strong)" stroke-width="1.5"/>
		${[-6, -4, -2, 0, 2, 4, 6].map((k) => `<text x="${BX(k)}" y="192" font-size="${fs}" text-anchor="middle" fill="var(--muted)" font-family="var(--font-mono)">${k > 0 ? '+' : k < 0 ? '−' : ''}${Math.abs(k)}</text>`).join('')}
		<text x="${n ? 326 : 610}" y="${n ? 212 : 207}" font-size="${fs}" text-anchor="end" fill="var(--muted)">kHz from your dial</text>
	</svg>`;
	});

	// ── the envelope detector, step by step (side by side; stacked on phones) ──
	const env = (u: number) => 0.6 + 0.32 * Math.sin(2 * Math.PI * 1.5 * u);
	const am = (u: number) => env(u) * Math.sin(2 * Math.PI * 16 * u);
	const ENV_STEPS: { title: string; note: string; fn: (u: number) => number; stroke: string; w: number }[] = [
		{ title: '1. AM signal at the IF', note: 'both halves of each cycle', fn: am, stroke: 'var(--ink-2)', w: 1.3 },
		{ title: '2. After the diode', note: 'only the top halves are left', fn: (u) => Math.max(0, am(u)), stroke: 'var(--ink-2)', w: 1.3 },
		{ title: '3. After the capacitor', note: 'the outline: the audio', fn: env, stroke: 'var(--series)', w: 2.5 }
	];
	const envFig = both((n) => {
		const panel = (i: number) => {
			const st = ENV_STEPS[i];
			const [ox, oy, pw, amp] = n ? [20, i * 132, 300, 40] : [10 + i * 220, 0, 170, 52];
			const cx = ox + pw / 2;
			const zy = oy + (n ? 82 : 80);
			const tf = n ? 13 : 11.5;
			const nf = n ? 12 : 11;
			return `<line x1="${ox}" y1="${zy}" x2="${ox + pw}" y2="${zy}" stroke="var(--line-strong)"/>
			<path d="${plotPath(st.fn, 0, 1, (u) => ox + u * pw, (v) => zy - v * amp, 700)}" fill="none" stroke="${st.stroke}" stroke-width="${st.w}"/>
			<text x="${n ? ox : cx}" y="${oy + 16}" font-size="${tf}" font-weight="700" text-anchor="${n ? 'start' : 'middle'}" fill="var(--ink)">${st.title}</text>
			<text x="${n ? ox : cx}" y="${oy + (n ? 32 : 146)}" font-size="${nf}" text-anchor="${n ? 'start' : 'middle'}" fill="${i === 2 ? 'var(--series)' : 'var(--muted)'}">${st.note}</text>`;
		};
		return `${svgOpen(n, n ? 340 : 640, n ? 398 : 150, 'Three steps of an envelope detector. First the AM signal, a fast carrier whose size follows the audio. Then after the diode, only the top halves are left. Then after the capacitor, a smooth wave that follows the outline: the audio.')}
		${[0, 1, 2].map(panel).join('')}
		${n ? `<text x="320" y="16" font-size="12" text-anchor="end" fill="var(--muted)">time →</text>` : `<text x="205" y="84" font-size="16" text-anchor="middle" fill="var(--muted)">→</text><text x="425" y="84" font-size="16" text-anchor="middle" fill="var(--muted)">→</text><text x="620" y="134" font-size="10.5" text-anchor="end" fill="var(--muted)">time →</text>`}
	</svg>`;
	});

	// ── AGC: output against input ──
	const agcFig = both((n) => {
		const AX = (uV: number) => (n ? 56 : 70) + (Math.log10(uV) + 1) * (n ? 54 : 108);
		const AY = (v: number) => (n ? 176 : 172) - (Math.log10(v) + 2) * (n ? 46 : 46);
		const right = n ? 330 : 610;
		const fs = n ? 12 : 11;
		const off = plotPath((l) => AY(Math.min(4, 0.1 * 10 ** l)), -1, 4, (l) => AX(10 ** l), (y) => y, 200);
		const on = plotPath((l) => AY(Math.min(0.1 * 10 ** l, 0.4 * (10 ** l) ** 0.05)), -1, 4, (l) => AX(10 ** l), (y) => y, 200);
		const xt = n ? [0.1, 10, 1000] : [0.1, 1, 10, 100, 1000, 10000];
		return `${svgOpen(n, n ? 340 : 640, n ? 234 : 230, 'Audio output against signal strength at the antenna. Without AGC the output keeps rising with the signal until it hits the top and distorts. With AGC the output rises at first, then stays almost level however strong the signal gets.')}
		${[0.01, 0.1, 1, 10].map((v) => `<line x1="${AX(0.1)}" y1="${AY(v)}" x2="${right}" y2="${AY(v)}" stroke="var(--line)"/><text x="${AX(0.1) - 6}" y="${AY(v) + 4}" font-size="${fs}" text-anchor="end" fill="var(--muted)" font-family="var(--font-mono)">${v} V</text>`).join('')}
		<line x1="${AX(0.1)}" y1="${AY(0.01)}" x2="${right}" y2="${AY(0.01)}" stroke="var(--line-strong)" stroke-width="1.5"/>
		${[0.1, 1, 10, 100, 1000, 10000].map((u) => `<line x1="${AX(u)}" y1="${AY(0.01)}" x2="${AX(u)}" y2="${AY(0.01) + 4}" stroke="var(--line-strong)"/>`).join('')}
		${xt.map((u) => `<text x="${AX(u)}" y="${AY(0.01) + 17}" font-size="${fs}" text-anchor="middle" fill="var(--muted)" font-family="var(--font-mono)">${u >= 1000 ? `${u / 1000} mV` : `${u} µV`}</text>`).join('')}
		<text x="${right}" y="${AY(0.01) + 36}" font-size="${fs}" text-anchor="end" fill="var(--muted)">signal at the antenna (log scale) →</text>
		<text x="8" y="14" font-size="${fs}" fill="var(--muted)">audio out (log scale)</text>
		<path d="${off}" fill="none" stroke="var(--series-2)" stroke-width="2.5" stroke-dasharray="7 4"/>
		<path d="${on}" fill="none" stroke="var(--series)" stroke-width="2.5"/>
		<text x="${AX(4) - (n ? 6 : 0)}" y="${AY(1.2)}" font-size="${n ? 13 : 12}" font-weight="700" text-anchor="end" fill="var(--series-2)">AGC off</text>
		<text x="${AX(n ? 250 : 300)}" y="${AY(4) - 8}" font-size="${n ? 12.5 : 11.5}" font-weight="700" text-anchor="middle" fill="var(--series-2)">${n ? 'stuck at the top: distorted' : 'stuck at the top: distorted'}</text>
		<text x="${AX(n ? 250 : 300)}" y="${AY(0.6) + 18}" font-size="${n ? 12.5 : 12}" font-weight="700" text-anchor="middle" fill="var(--series)">${n ? 'AGC on: nearly steady' : 'AGC on: about the same level'}</text>
	</svg>`;
	});

	const SUPERHET = diagramHtml('superhet');
	const DOUBLE = diagramHtml('double', { caption: 'The first IF is 10.7 megahertz and the second 455 kilohertz.' });
	const AM_RX = diagramHtml('am');
	const SSB_RX = diagramHtml('ssb', { controls: false });
	const FM_RX = diagramHtml('fm', { controls: false });
	const FM_RX_FULL = diagramHtml('fm');
	const DIRECT = diagramHtml('direct');
	const HYBRID = diagramHtml('hybrid');
</script>

<Block id="jobs" title="What a receiver has to do" gist="Pull one faint station out of everything the antenna hears, then turn it back into sound: amplify, select, demodulate, amplify again." ref="§13">
	<Callout kind="analogy">
		<p>
			Hang a microphone out of a window above a street festival. It picks up every band on every stage, a hundred conversations, a car alarm and
			a dog, all at once and all faint. Now try to listen to <i>one</i> singer. An antenna has the same problem: it hears every station on every
			band, thunderstorms hundreds of kilometres away and your neighbour’s drill, all mixed together.
		</p>
	</Callout>
	<p>
		And it hears them very faintly. A <b>strong</b> <Abbr t="HF" /> station might arrive at the antenna socket at about 50 µV: fifty millionths of
		a volt, thirty thousand times less than an AA battery. A weak one might be 0.5 µV.
	</p>
	<p>
		For now, treat the receiver’s input as a 50 Ω resistor (the same 50 Ω the transmitter’s output expects: see
		<a href="/learn/transmitters#efficiency">Efficiency, heat and the 50 Ω output</a>). Then you can work out the power with
		the formula from <a href="/learn/electricity#power">Energy and power</a>:
	</p>
	<Formula block tex={'P = \\frac{V^2}{R}'} symbols={RX_POWER} />
	<p class="small">
		50 µV gives 0.000 05 × 0.000 05 ÷ 50 = 0.000 000 000 05 W, or <b>50 pW</b> (picowatts). The weak 0.5 µV station delivers ten thousand times
		less. Your ear needs about a milliwatt from a loudspeaker.
	</p>
	<p>So every receiver has the same four jobs, in this order:</p>
	<ol>
		<li><b>Amplify</b> the faint signal from the antenna.</li>
		<li><b>Select</b> the one station you want, and filter out the rest: all the other stations, and as much noise as possible.</li>
		<li><b>Demodulate</b>: take the voice or data back off the radio wave.</li>
		<li><b>Amplify</b> the result again, until it can drive a loudspeaker or headphones.</li>
	</ol>
	<p>
		For data modes such as <Abbr t="FT8" /> or <Abbr t="RTTY" />, the last step feeds a computer instead, which decodes the tones. The radio part
		is the same.
	</p>
	<div class="fig">{@html levelsFig}</div>
	<p class="small muted">All together, a receiver may raise the voltage about a million times, in several steps.</p>
	<p>Two words describe how good a receiver is at its job. You will meet both again, with numbers:</p>
	<ul>
		<li><b>Sensitivity</b>: how well it hears very weak signals without burying them in hiss of its own.</li>
		<li><b>Selectivity</b>: how well it picks one station out of a crowd of neighbours close by.</li>
	</ul>
	<Callout kind="ireland">
		<p>In the Irish exam, transmitters and receivers share one section, A5: four questions between them.</p>
	</Callout>
	<Drill title="Why not just one sharp filter that you can tune?">
		<p>
			A filter that lets through exactly one station, 2 or 3 kHz wide, and can also be tuned smoothly across a whole band, is very hard to build.
			As you tune it, its width changes, and making it razor-sharp at 14 MHz is much harder than at a lower frequency. The trick in the next block
			does the opposite: it leaves the filter alone and moves the <i>signal</i> to it.
		</p>
	</Drill>
	<Check qid="rx-sens-def" />
	<Check qid="rx-jobs-order" label="Put the jobs in order" />
</Block>

<Block id="mixing" title="Mixing: sums and differences" gist="Feed two frequencies into a mixer and out come their sum and their difference. Set the oscillator right and any station lands on one fixed IF." ref="§13.1, 13.3.2–13.3.3">
	<p>
		You met the <b>mixer</b> in <a href="/learn/transmitters#ssb-tx">The <AbbrText text="SSB" interactive={false} /> transmitter</a>: two frequencies in, their sum and difference out.
		It manages that by being deliberately <i>non-linear</i>: instead of adding its two inputs, it multiplies them, and that creates brand-new
		frequencies. In a receiver its inputs are the signal from the antenna and a steady signal made inside the receiver by its
		<b>local oscillator</b> (<Abbr t="LO" />). Out come:
	</p>
	<ul>
		<li>the <b>difference</b> between the two inputs;</li>
		<li>the <b>sum</b> of the two inputs;</li>
		<li>and some weaker by-products, such as their <a href="/learn/ac-signals#harmonics">harmonics</a>.</li>
	</ul>
	<p>
		The receiver keeps one of these, usually the difference, and calls it the <b>intermediate frequency</b> (<Abbr t="IF" />): “intermediate”
		because it is an in-between step on the way from the radio signal to the audio.
	</p>
	<Formula block tex={'f_{\\text{IF}} = |f_{\\text{LO}} - f_{\\text{sig}}|'} />
	<p class="small">The two bars mean: ignore any minus sign. Just take the bigger frequency minus the smaller one.</p>
	<div class="card flat example">
		<p class="eyebrow">Example</p>
		<p>
			A station on <b>3.650 MHz</b>, LO at <b>4.105 MHz</b>: the difference is 4.105 − 3.650 = 0.455 MHz = <b>455 kHz</b>, a very common <Abbr t="IF" />.
			The mixer also makes the sum, 4.105 + 3.650 = 7.755 MHz, but the <Abbr t="IF" /> filter that follows throws it away.
		</p>
	</div>
	<Callout kind="analogy">
		<p>
			A museum owns one superb magnifying glass, bolted to a table. Instead of carrying it from exhibit to exhibit, the staff slide each exhibit
			under it. In a receiver, the <Abbr t="IF" /> filter and amplifier are the bolted-down glass, built to work perfectly at one frequency. The local
			oscillator does the sliding: change it, and a different station lands on the <Abbr t="IF" />.
		</p>
	</Callout>
	<p>
		That is what the tuning knob really does: it changes the <b>LO frequency</b>. The <Abbr t="IF" /> never moves. The LO can sit above the station or below
		it, as long as the difference is the <Abbr t="IF" />.
	</p>
	<Widget id="mixer-lab" title="Tune with the oscillator" challenge="Complete all four missions.">
		<MixerLab />
	</Widget>
	<Callout kind="exam">
		<p>
			The <Abbr t="IF" /> is the <b>difference</b>: |<Abbr t="LO" /> − signal|. To find the LO, add the <Abbr t="IF" /> to the signal or subtract it. And do not use 2 × <Abbr t="IF" /> here: that
			distance belongs to the image, a later block.
		</p>
	</Callout>
	<Drill title="Super-what? Where the name comes from" level="rabbit">
		<p>
			<i>Heterodyne</i> means mixing two different frequencies to make a new one. During the First World War, engineers made the new frequency
			higher than anyone can hear: <i>supersonic</i>. Supersonic heterodyne became <b>superheterodyne</b>, or just <b>superhet</b>. More than a
			hundred years later it still sits inside most radios, often as the front half of a software radio.
		</p>
	</Drill>
	<Check qid="rx-if-calc" />
</Block>

<Block id="superhet" title="The superhet, stage by stage" gist="RF amplifier, mixer and local oscillator, IF filter, IF amplifier, detector, AF amplifier: each stage does one job, in a fixed order." ref="§13.1, 13.3, 13.7.6">
	<Callout kind="analogy">
		<p>
			An automatic car wash: rinse, soap, brushes, rinse, dry. Every car goes through the same stations in the same order, and each station does
			one job. A superhet receiver works the same way on every signal.
		</p>
	</Callout>
	<ol class="stages">
		<li>
			<b><Abbr t="RF" /> amplifier.</b> A first, modest boost for the faint antenna signal. It must be <i>low-noise</i>: any hiss it adds
			gets amplified by everything after it. In front of it sits a band-pass filter (fixed for each band, or tuned) that lets only the band you are
			on through. Its <b><Abbr t="RF" /> gain</b> knob, and often a switchable <b>attenuator</b>, keep very strong signals from overloading the stages after it.
			Overload makes the audio distort, and software radios light an overload warning.
		</li>
		<li>
			<b>Local oscillator.</b> Makes the steady signal for the mixer, and the tuning knob sets its frequency. Older radios used a coil and a
			variable capacitor; modern ones build it digitally, with <Abbr t="DDS" /> (see <a href="/learn/dsp-sdr#dac">Back to analogue</a>). If
			the <Abbr t="LO" /> drifts, the station drifts out of the filter, so a receiver’s <b>stability</b> (how well it stays where you tuned it) depends mostly
			on this oscillator. Heat is the enemy: valve receivers drifted as they warmed up, transistor sets far less, and synthesised and software
			radios hardly at all. Unlike a drifting transmitter, a drifting receiver only bothers you.
		</li>
		<li><b>Mixer.</b> Combines the signal with the LO and makes the sum and difference, as in the last block.</li>
		<li>
			<b><Abbr t="IF" /> filter.</b> A band-pass filter at the <Abbr t="IF" />. It keeps the <Abbr t="IF" />, throws away the sum and the other by-products, and lets
			through only as wide a slice as the mode needs (next block).
		</li>
		<li>
			<b><Abbr t="IF" /> amplifier.</b> Provides most of the receiver’s gain. Because it always works at the same fixed frequency, it can be built for lots of
			gain and sharp selectivity, and it only amplifies what the filter has already cleaned up.
		</li>
		<li><b>Detector</b> (demodulator). Turns the <Abbr t="IF" /> signal back into audio. Different modes need different detectors, explained later.</li>
		<li>
			<b><Abbr t="AF" /> amplifier.</b> Raises the weak audio until it can drive a loudspeaker. Its knob is the volume, often labelled
			<b><Abbr t="AF" /> gain</b>. For data modes its output may go to a computer instead: keep the level modest, so the sound card does not distort.
		</li>
	</ol>
	<Widget id="mystery-boxes" title="Name the boxes" challenge="Probe every box, then name all seven.">
		<MysteryBoxes />
	</Widget>
	<p>Here is the whole chain, labelled:</p>
	<div class="fig">{@html SUPERHET}</div>
	<Drill title="Two gain knobs: why not just one?">
		<p>
			Record a school concert on a phone with its input level set too high: the drums turn everything into crackling mush, and turning the
			volume down when you play it back cannot undo it. Set the input sensibly, and you can still play the recording as loud as you like.
		</p>
		<p>
			A receiver works the same way. <b><Abbr t="RF" /> gain</b> is the input level: how hard the first stages are driven. <b><Abbr t="AF" /> gain</b> is the playback
			volume. If strong signals are pushing the front end too hard, turn the <Abbr t="RF" /> gain back first, then make up the loudness with the <Abbr t="AF" /> gain.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			Expect a block diagram with one box marked “?”. Learn the order: <Abbr t="RF" /> amplifier → mixer (with the <Abbr t="LO" /> feeding it from the side) → <Abbr t="IF" /> filter → <Abbr t="IF" />
			amplifier → detector → <Abbr t="AF" /> amplifier. <Abbr t="RF" /> before the mixer, <Abbr t="IF" /> between mixer and detector, <Abbr t="AF" /> after the detector.
		</p>
	</Callout>
	<Check qid="rx-superhet-order" />
	<Check qid="rx-stability" label="Another check" />
</Block>

<Block id="selectivity" title="Selectivity: one station at a time" gist="Selectivity is picking one station out of a crowd. The IF filter sets how wide a slice you hear: narrow for CW, about 2.4 kHz for SSB, wider for FM." ref="§13.3.4, 13.7.2">
	<p>
		Contest weekend on the 40 m band: a station every kilohertz, all calling at once. You want to hear exactly one of them. How well a receiver
		can do that is its <b>selectivity</b>: separating the wanted signal from others very close to it.
	</p>
	<Callout kind="analogy">
		<p>
			Think of the slot in a letterbox. Too wide, and junk mail pours in with your letter. Too narrow, and your parcel won’t fit. The best slot is
			just the size of what you are expecting.
		</p>
	</Callout>
	<p>
		The main tool is the <b><Abbr t="IF" /> filter</b>, a band-pass filter at the <Abbr t="IF" />. The first one after the mixer is often called the <b>roofing filter</b>.
		It has a tough job: strong signals sit just outside its passband almost all the time, and it must keep them out. The right width depends on
		how wide the signal itself is (see <a href="/learn/modulation#sidebands">Sidebands and bandwidth</a>):
	</p>
	<table class="feel">
		<thead><tr><th>Signal</th><th>Typical filter</th><th>Why</th></tr></thead>
		<tbody>
			<tr><td><Abbr t="CW" /></td><td class="mono">100–500 Hz</td><td>one on-off carrier: very narrow</td></tr>
			<tr>
				<td><Abbr t="SSB" /> voice</td><td class="mono">1.8–2.4 kHz</td>
				<td>
					enough for understandable speech: a little narrower than the 2.7 kHz (300 Hz–3 kHz) allowance you met in
					<a href="/learn/modulation#ssb">SSB</a>, because real filters trim the deepest bass and highest hiss
				</td>
			</tr>
			<tr><td>data modes, many at once</td><td class="mono">2.7–3 kHz</td><td>the computer wants the whole audio slice and picks the signals apart itself</td></tr>
			<tr>
				<td><Abbr t="FM" /> voice</td><td class="mono">12.5 kHz on 2 m, up to about 25 kHz on 70 cm</td>
				<td>matched to the channel spacing (see <a href="/learn/modulation#fm-bandwidth">Deviation, index and Carson’s rule</a>)</td>
			</tr>
		</tbody>
	</table>
	<p class="small muted">You don’t need to memorise this table. You do need to see why each width fits its signal.</p>
	<div class="fig">{@html bandFig}</div>
	<ul>
		<li><b>Too wide</b>: neighbours come in with your station, and so does extra hiss. Noise is spread across every hertz of the band, so a filter twice as wide lets in twice the noise power, even where no station is transmitting.</li>
		<li><b>Too narrow</b>: part of your own signal is cut off. Voices sound muffled, and very sharp filters can make a “ringing” sound.</li>
	</ul>
	<p>
		The crowded <Abbr t="MF" /> and <Abbr t="HF" /> bands are the hardest. On <Abbr t="VHF" /> and <Abbr t="UHF" />, <Abbr t="FM" /> stations usually sit on fixed channels,
		so the filter mainly has to reject the next channel along: <b>adjacent-channel selectivity</b>.
	</p>
	<p>
		Even radios that do all their fine filtering in software keep real crystal or ceramic filters near the front. A digital filter can only work
		on what has already reached the converter, and a strong signal just outside the band can swamp the converter first (see
		<a href="/learn/dsp-sdr#sdr">Software-defined radio</a>). Finally, most radios add an <b>audio filter</b> just before the speaker as a last
		polish.
	</p>
	<Check qid="rx-filter-too-wide" />
</Block>

<Block id="image" title="The image: a ghost on the other side" gist="A mixer can’t tell left from right: a second frequency, 2 × IF away from the wanted one, also lands on the IF. Stop it before the mixer." ref="§13.7.4, 13.2">
	<p>
		Evening on the 40 m band. You are tuned to <b>7.100 MHz</b>, and under your contact’s voice a choir starts singing: a shortwave
		broadcaster on <b>6.190 MHz</b>, in the 49 m broadcast band. Your dial is nowhere near it. What is going on?
	</p>
	<p>
		Your receiver has a 455 kHz <Abbr t="IF" />, and this time its <Abbr t="LO" /> sits <i>below</i> the signal, at 6.645 MHz. The mixer gives the <Abbr t="IF" /> for any input that
		is 455 kHz from the LO, and there are <b>two</b> of those: 6.645 + 0.455 = 7.100 MHz (your station) and 6.645 − 0.455 =
		<b>6.190 MHz</b>. That second one is the <b>image</b>.
	</p>
	<Callout kind="analogy">
		<p>
			The <Abbr t="LO" /> is a mirror. Stand 455 kHz in front of it and your reflection appears 455 kHz behind it. The image is the reflection of your station:
			2 × <Abbr t="IF" /> away from it, on the LO’s side.
		</p>
	</Callout>
	<Formula block tex={'f_{\\text{image}} = f_{\\text{sig}} \\pm 2 \\times f_{\\text{IF}}'} label="+ when the LO is above the signal, − when it is below" />
	<p>
		Once the mixer has turned both into 455 kHz, they are on <i>exactly</i> the same frequency, and no <Abbr t="IF" /> filter can separate them. The image has
		to be stopped <b>before the mixer</b>, by the filter in front of it. That is called <b>image rejection</b>.
	</p>
	<p>
		The front-end filter has an easier job when the image is far away. With a 455 kHz <Abbr t="IF" /> the image is only 910 kHz from your station, which is
		hard to filter out. With a higher <Abbr t="IF" />, say 10.7 MHz, the image is 21.4 MHz away and easy to stop. But there is a catch: sharp, narrow filters
		are much harder to build at 10.7 MHz than at 455 kHz, so a high <Abbr t="IF" /> costs selectivity.
	</p>
	<Widget id="image-hunter" title="Hunt the image" challenge="Complete all three missions.">
		<ImageHunter />
	</Widget>
	<h3>Double conversion: the best of both</h3>
	<p>
		A <b>double-conversion</b> superhet uses two mixers. The first converts the signal to a <b>high first <Abbr t="IF" /></b> (10.7 MHz, for example), which
		puts the image far away where the front-end filter stops it easily. A second mixer then converts to a <b>low second <Abbr t="IF" /></b> (455 kHz, for
		example), where sharp filters give good selectivity against the stations next door.
	</p>
	<div class="fig">{@html DOUBLE}</div>
	<p>
		Only the first oscillator is <b>variable</b>: it does the tuning. The second one is <b>fixed</b>, because the first <Abbr t="IF" /> never changes. A
		<b>triple-conversion</b> receiver adds a third mixer and an even lower <Abbr t="IF" />, handy for feeding a software radio, as you will see.
	</p>
	<Callout kind="exam">
		<p>
			The image is <b>2 × <Abbr t="IF" /></b> away from the wanted signal, on the <b>same side as the <Abbr t="LO" /></b>. One <Abbr t="IF" /> away is the LO itself, a favourite wrong
			answer. And remember the double-conversion roles: high first <Abbr t="IF" /> for image rejection, low second <Abbr t="IF" /> for selectivity.
		</p>
	</Callout>
	<Drill title="Why a kitchen radio gets away with 455 kHz">
		<p>
			What matters to a filter is not how many kilohertz away the image is, but how far that is <i>compared with the frequency</i>. A
			medium-wave radio tuned to 1 MHz with a 455 kHz <Abbr t="IF" /> has its image at 1.91 MHz: nearly double the frequency, so even one simple tuned
			circuit stops it. On 14 MHz the same 910 kHz gap is only about 6 % of the frequency (you saw in the widget how little the filter could do).
			At 145 MHz it would be well under 1 %. The higher the band, the higher the first <Abbr t="IF" /> has to be.
		</p>
	</Drill>
	<Check qid="rx-image-calc" />
	<Check qid="rx-double-conv" label="Another check" />
</Block>

<Block id="detectors" title="Detectors: getting the message back" gist="The detector recovers the voice or data. A diode handles AM; a product detector with a BFO or CIO handles CW and SSB; FM needs a limiter and an FM detector." ref="§13.3.6–13.3.8">
	<p>
		The <b>detector</b>, also called the <b>demodulator</b>, takes the information back off the <Abbr t="IF" /> signal. Each mode hides it differently (see
		<a href="/learn/modulation">Modulation and modes</a>), so each needs its own detector. Modern radios do all of this in software, as the
		next blocks show, but the exam asks about these classic circuits, and they are what you would build yourself.
	</p>
	<h3><Abbr t="AM" />: the envelope detector</h3>
	<p>
		In <Abbr t="AM" /> the <i>strength</i> of the carrier follows the sound, so the outline of the signal (its <b>envelope</b>) already has the shape of the
		audio. Three parts recover it: a <b>diode</b>, which lets current through one way only (see <a href="/learn/components#diode">Diodes</a>), so only the top half
		of every cycle gets through; then a <b>capacitor and a resistor</b>, which smooth away the fast <Abbr t="RF" /> wiggles and leave the outline.
	</p>
	<div class="fig">{@html envFig}</div>
	<Callout kind="analogy">
		<p>
			Trace the skyline of a mountain range from an aeroplane. You ignore every single tree and just follow the ridge. The capacitor ignores every
			single <Abbr t="RF" /> cycle and follows the envelope.
		</p>
	</Callout>
	<p>
		An <b><Abbr t="AM" /> receiver</b> is the superhet you know, with this diode as its detector. The transmitter sends its carrier along with the sound, so
		nothing else is needed: no extra oscillator to tune.
	</p>
	<div class="fig">{@html AM_RX}</div>
	<h3><Abbr t="CW" /> and <Abbr t="SSB" />: the product detector</h3>
	<p>
		A <b>product detector</b> is a mixer. Its two inputs are the <Abbr t="IF" /> signal and a second oscillator inside the receiver, set close to the <Abbr t="IF" />. What
		that oscillator is called depends on its job:
	</p>
	<ul>
		<li>
			<b><Abbr t="CW" /></b>: a <Abbr t="CW" /> signal is a carrier switched on and off. Through a diode it would only make thumps. So the <b>beat frequency oscillator</b>
			(<Abbr t="BFO" />) is set a little off the <Abbr t="IF" />, say 700 Hz. While the key is down, the mixer makes the difference: a 700 Hz <b>note</b>.
			While the key is up, there is no carrier, so there is silence.
		</li>
		<li>
			<b><Abbr t="SSB" /></b>: the transmitter left the carrier out to save power (see <a href="/learn/modulation#ssb">SSB: one sideband, no carrier</a>). The <b>carrier insertion oscillator</b> (<Abbr t="CIO" />) puts it back
			exactly where it was, at the <Abbr t="IF" />. A little off, and voices sound squeaky or growly.
		</li>
	</ul>
	<Formula block tex={'f_{\\text{tone}} = |f_{\\text{BFO}} - f_{\\text{IF}}|'} />
	<p class="small">Example: <Abbr t="IF" /> 455.000 kHz, <Abbr t="BFO" /> 455.700 kHz: the note is 0.700 kHz = 700 Hz. A <Abbr t="BFO" /> at 454.300 kHz gives the same 700 Hz note.</p>
	<p>So an <b><Abbr t="SSB" /> and <Abbr t="CW" /> receiver</b> is a superhet with a product detector, and the extra oscillator feeding it from the side:</p>
	<div class="fig">{@html SSB_RX}</div>
	<h3><Abbr t="FM" />: limiter, then <Abbr t="FM" /> detector</h3>
	<p>
		In <Abbr t="FM" /> the <i>frequency</i> carries the sound, and the strength should stay constant. Any change in strength is noise or fading. So first a
		<b>limiter</b> clips every signal to the same size. Then an <b><Abbr t="FM" /> detector</b> turns the frequency swings into voltage swings: the audio. The
		two common kinds are the <b>discriminator</b> and the <b>phase-locked loop</b> (<Abbr t="PLL" />) detector.
	</p>
	<Callout kind="analogy">
		<p>The limiter is a hedge trimmer that cuts every bush to the same height. Bumps in strength are gone; what is left is the frequency.</p>
	</Callout>
	<p>An <b><Abbr t="FM" /> receiver</b> therefore has two boxes where the others have one detector:</p>
	<div class="fig">{@html FM_RX}</div>
	<Widget id="detector-bench" title="Pick the detector" challenge="Get clean audio from all four signals.">
		<DetectorBench />
	</Widget>
	<table class="feel">
		<thead><tr><th>Mode</th><th>Detector</th><th>Extra oscillator</th></tr></thead>
		<tbody>
			<tr><td><Abbr t="AM" /></td><td>diode (envelope) detector</td><td>none</td></tr>
			<tr><td><Abbr t="CW" /></td><td>product detector</td><td><Abbr t="BFO" />, a few hundred Hz off the <Abbr t="IF" /></td></tr>
			<tr><td><Abbr t="SSB" /></td><td>product detector</td><td><Abbr t="CIO" />, at the <Abbr t="IF" />, restoring the carrier</td></tr>
			<tr><td><Abbr t="FM" /></td><td>limiter, then discriminator or <Abbr t="PLL" /> detector</td><td>none</td></tr>
		</tbody>
	</table>
	<Drill title="A receiver with no IF at all">
		<p>
			Put the product detector right at the start: run the <Abbr t="LO" /> at the signal’s own frequency (or a few hundred hertz from it), and the mixer’s
			output is already audio. That is a <b>direct-conversion</b> receiver: no <Abbr t="IF" /> at all. It is very simple and popular for home-built <Abbr t="CW" /> receivers. Its
			drawbacks: it hears both sides of the <Abbr t="LO" /> at once, and almost all its gain must come from the audio amplifier.
		</p>
	</Drill>
	<Drill title="A radio with no battery" level="rabbit">
		<p>
			The simplest <Abbr t="AM" /> receiver of all is the <b>crystal set</b>: an antenna, a tuned circuit to pick the station, a diode detector and a pair of
			sensitive headphones. Early ones used a lump of the mineral galena touched by a fine wire, the “cat’s whisker”, as the diode. There is no
			amplifier and no battery: the station’s own signal, caught by a long wire, carries just enough energy to move the headphones. It only
			works for strong stations, but people still build them for fun.
		</p>
	</Drill>
	<Check qid="rx-bfo-pitch" />
	<Check qid="rx-demod-match" label="Match the detectors" />
</Block>

<Block id="agc-smeter" title="AGC, the S-meter and squelch" gist="AGC keeps the volume steady, the S-meter reads strength in S-units of 6 dB (S9 = 50 µV on HF), and squelch silences the hiss between FM calls." ref="§13.3.10–13.5">
	<h3>Automatic gain control</h3>
	<p>
		A whisper of a station finishes, and the next one booms in a thousand times stronger. Without help you would be grabbing the volume knob all
		day. <b>Automatic gain control</b> (<Abbr t="AGC" />) does it for you: it measures the signal after the <Abbr t="IF" /> amplifier and turns the <Abbr t="RF" /> and <Abbr t="IF" />
		gain <b>down</b> for strong signals and back <b>up</b> for weak ones, so the output stays about the same. It also stops strong signals
		overloading the later stages and distorting.
	</p>
	<div class="fig">{@html agcFig}</div>
	<Callout kind="analogy">
		<p>The pupil of your eye: small in bright sunshine, wide open in the dark, so you see comfortably in both without thinking about it.</p>
	</Callout>
	<Drill title="Fast or slow AGC?">
		<p>
			Most receivers let you choose how fast the <Abbr t="AGC" /> recovers after a loud signal. Many operators like <b>slow</b> for speech (no pumping between
			words) and <b>fast</b> for <Abbr t="CW" />, but it is a matter of taste.
		</p>
	</Drill>
	<h3>The S-meter</h3>
	<p>
		You met the <b>S-meter</b> in <a href="/learn/decibels#in-the-wild">Decibels on the air</a>: it shows how strong the received signal is.
		It is fed from the <Abbr t="IF" /> stage or the detector, often from the <Abbr t="AGC" /> itself. The scale runs in <b>S-units</b> from 0 up to S9 (the printed marks usually start at 1); above S9 it counts
		<b>decibels over S9</b>: “S9 +20 <Abbr t="dB" />”. When someone gives you a signal report (<Abbr t="RST" />, from <a href="/learn/operating#rst">Signal reports: RST</a>), the S is this
		reading.
	</p>
	<p>
		The amateur societies of <Abbr t="IARU" /> Region 1 agreed what the numbers mean, as an <Abbr t="rms" /> voltage at the receiver’s 50 Ω input:
		<b>S9 = 50 µV on <Abbr t="HF" /></b> and <b>S9 = 5 µV on <Abbr t="VHF" /></b>. Each S-unit is <b>6 dB</b>: four times the power, or twice the voltage (see
		<a href="/learn/decibels#voltage-ratios">Voltage and current: double the decibels</a>).
	</p>
	<table class="feel smeter">
		<thead><tr><th>Reading</th><th><Abbr t="HF" /></th><th><Abbr t="VHF" /></th></tr></thead>
		<tbody>
			<tr><td>S9 +40 dB</td><td class="mono">5 mV</td><td class="mono">500 µV</td></tr>
			<tr><td>S9 +20 dB</td><td class="mono">500 µV</td><td class="mono">50 µV</td></tr>
			<tr><td><b>S9</b></td><td class="mono"><b>50 µV</b></td><td class="mono"><b>5 µV</b></td></tr>
			<tr><td>S8</td><td class="mono">25 µV</td><td class="mono">2.5 µV</td></tr>
			<tr><td>S7</td><td class="mono">12.5 µV</td><td class="mono">1.25 µV</td></tr>
			<tr><td>S5</td><td class="mono">3.1 µV</td><td class="mono">0.31 µV</td></tr>
			<tr><td>S3</td><td class="mono">0.8 µV</td><td class="mono">0.08 µV</td></tr>
			<tr><td>S1</td><td class="mono">0.2 µV</td><td class="mono">0.02 µV</td></tr>
		</tbody>
	</table>
	<p class="small">
		Above S9 use the voltage rule: 20 dB is × 10 in voltage, so S9 +20 dB on <Abbr t="HF" /> is 10 × 50 µV = 500 µV. Not every manufacturer sticks to the
		standard, so two radios may disagree by an S-unit or more.
	</p>
	<Callout kind="memory">
		<p>
			To move your signal up <b>one</b> S-unit at the other end, you need <b>four times</b> the power: 100 W → 400 W buys a single S-unit.
			Doubling your power buys only half an S-unit.
		</p>
	</Callout>
	<h3>Squelch</h3>
	<p>
		On <Abbr t="FM" />, an empty channel gives a loud rushing hiss. The <b>squelch</b> mutes the loudspeaker until a signal stronger than its threshold
		arrives. The knob sets that threshold: just above the noise is right. Set it too high, and weak but perfectly readable stations never open it,
		so you never hear them.
	</p>
	<Widget id="s-meter-lab" title="Read the S-meter" challenge="Complete all five missions.">
		<SMeterLab />
	</Widget>
	<h3>Where the <Abbr t="AGC" /> and the S-meter plug in</h3>
	<p>
		Here is the <Abbr t="FM" /> receiver from the last block again, now with its <Abbr t="AGC" /> loop and S-meter. The <Abbr t="AGC" /> measures the signal after the <Abbr t="IF" /> amplifier and
		turns the <Abbr t="RF" /> and <Abbr t="IF" /> amplifiers down. The S-meter is fed <b>before the limiter</b>: after it, every signal is clipped to the same size, so a
		meter there would always read the same. (In an <Abbr t="SSB" /> or <Abbr t="CW" /> receiver the S-meter often just reads the <Abbr t="AGC" />.)
	</p>
	<div class="fig">{@html FM_RX_FULL}</div>
	<Callout kind="exam">
		<p>
			<Abbr t="AGC" /> and squelch are different things: <Abbr t="AGC" /> keeps the level steady, squelch mutes when there is no signal. One S-unit is <b>6 dB</b>, not
			3 dB. And S9 is 50 µV on <Abbr t="HF" />, 5 µV on <Abbr t="VHF" />.
		</p>
	</Callout>
	<Check qid="rx-s-units-db" />
	<Check qid="rx-agc-purpose" label="Another check" />
</Block>

<Block id="sdr-rx" title="Receivers in software" gist="Modern radios hand demodulation to DSP. Direct-sampling SDRs digitise the RF itself; hybrids let a superhet make a low IF first. Both still need analogue filters." ref="§13.6">
	<p>
		In <a href="/learn/dsp-sdr#sdr">Software-defined radio</a> you met the two ways to build an <Abbr t="SDR" />. Now that you know the superhet,
		here they are as receivers. In both, <Abbr t="DSP" /> does all the demodulating: the classic detectors of the last blocks become a few lines of
		software.
	</p>
	<Callout kind="analogy">
		<p>
			A recording studio. A <b>hybrid</b> radio is like an old analogue mixing desk feeding a digital recorder. <b>Direct sampling</b> is like
			plugging the microphone straight into the computer.
		</p>
	</Callout>
	<h3>Direct sampling</h3>
	<div class="fig">{@html DIRECT}</div>
	<ul>
		<li>
			<b>Band-pass filter first</b> (sometimes after an <Abbr t="RF" /> amplifier). Strong signals outside the band would swamp the <Abbr t="ADC" /> and the
			<Abbr t="DSP" />, and once they are in the numbers, no software can take them out. So behind the screen of even the most modern <Abbr t="SDR" /> sits an
			old-fashioned bank of coils and capacitors, switched band by band as you tune.
		</li>
		<li>
			<b>The <Abbr t="ADC" /> samples the <Abbr t="RF" /> itself.</b> It must sample at least twice as fast as the highest frequency (see
			<a href="/learn/dsp-sdr#sampling">Snapshots of a wave</a>). A radio covering <Abbr t="HF" /> and the 6 m band, up to 52 MHz, needs at least
			104 million samples a second, which today’s converters can manage. The 70 cm band, around 435 MHz, would need over 870 million, so <Abbr t="VHF" /> and
			<Abbr t="UHF" /> radios usually shift the signal down to a lower frequency before sampling it. The <Abbr t="ADC" />’s number of bits sets the <Abbr t="SNR" /> and
			dynamic range (<a href="/learn/dsp-sdr#quantisation">Rounding to the nearest step</a>).
		</li>
		<li>
			The digitised signal may stay at <Abbr t="RF" />, or be shifted down to a low <b>digital <Abbr t="IF" /></b> (sometimes called a pseudo-<Abbr t="IF" />), or right down to 0 Hz,
			called <b>baseband</b>.
		</li>
		<li>
			<b>The <Abbr t="DSP" /></b> is the whole back half of the radio: the <Abbr t="IF" /> filter, the detector for every mode, noise reduction, and the waterfall picture
			of the band you met in <a href="/learn/dsp-sdr#sdr">Software-defined radio</a>.
		</li>
		<li>
			A <Abbr t="DAC" /> (or <Abbr t="DDS" />) turns the stream of numbers back into a smooth audio voltage (see <a href="/learn/dsp-sdr#dac">Back to
			analogue</a>), and the <b><Abbr t="AF" /> amplifier</b> drives the speaker.
		</li>
	</ul>
	<Formula block tex={'f_s \\geq 2 \\times f_{\\text{max}}'} label="the slowest sampling rate that works" />
	<h3>Hybrid</h3>
	<p>
		A <b>hybrid</b> keeps the superhet you already know and puts the <Abbr t="ADC" /> after its <Abbr t="IF" /> stages. The superhet’s job is to hand over a very low <Abbr t="IF" />,
		only some tens of kilohertz. That takes several steps down, so hybrids are often double- or triple-conversion superhets.
	</p>
	<div class="fig">{@html HYBRID}</div>
	<Callout kind="analogy">
		<p>
			Try writing a hundred words a minute: your handwriting turns into a scrawl. At ten words a minute you can make every letter perfect. A
			converter is the same: one that only takes tens of thousands of samples a second can afford far more bits per sample than one taking a
			hundred million.
		</p>
	</Callout>
	<p>
		More bits mean finer steps, and finer steps mean less noise and a wider dynamic range. Slow converters are also cheap, and the audio comes
		out with hardly any delay. The price: the <Abbr t="ADC" /> only sees the narrow slice the superhet passes on, not the whole band.
	</p>
	<table class="feel">
		<thead><tr><th></th><th>Direct sampling</th><th>Hybrid</th></tr></thead>
		<tbody>
			<tr><th>Where the <Abbr t="ADC" /> sits</th><td>right after the band-pass filter, at <Abbr t="RF" /></td><td>after the superhet’s <Abbr t="IF" /> stages</td></tr>
			<tr><th>Sample rate</th><td>very fast: tens or hundreds of millions a second</td><td>slow: tens of thousands a second</td></tr>
			<tr><th>Strengths</th><td>simple path, whole band visible at once</td><td>many bits, high dynamic range, low cost, little delay</td></tr>
			<tr><th>Still needs</th><td>analogue band-pass filters</td><td>analogue filters and a superhet front end</td></tr>
		</tbody>
	</table>
	<Callout kind="exam">
		<p>
			Missing block between the band-pass filter and the <Abbr t="DSP" />? It is the <b><Abbr t="ADC" /></b>, analogue to digital. The <b><Abbr t="DAC" /></b> comes after the <Abbr t="DSP" />,
			on the way back to audio.
		</p>
	</Callout>
	<Check qid="rx-ds-bpf" />
</Block>

<Block id="sensitivity" title="Sensitivity and noise" gist="Sensitivity is the weakest signal that still gives a usable signal-to-noise ratio, quoted in µV for 10 dB SNR. Lower is better, if the band is quiet enough to benefit." ref="§13.7.1, 13.7.5">
	<p>
		Chat with a friend in a library, then beside a motorway. Same friend, same voice, but beside the motorway you can hardly follow. What matters
		is not how loud the voice is, but how much louder it is than the background. In radio that is the <b>signal-to-noise ratio</b>
		(<Abbr t="SNR" />), a power ratio given in decibels.
	</p>
	<h3>Measuring sensitivity</h3>
	<p>
		A receiver’s <b>sensitivity</b> is stated as the <b>smallest input voltage that gives a stated <Abbr t="SNR" /></b>, usually 10 <Abbr t="dB" />, in a stated bandwidth
		at a stated frequency. A data sheet might say: “0.2 µV for 10 dB <Abbr t="SNR" /> in 2.4 kHz at 14 MHz”. <b>Lower is better</b>: the receiver needs
		less signal for the same result. A receiver that needs 0.4 µV for the same test needs twice the voltage, four times the power: it is 6 dB
		less sensitive.
	</p>
	<p class="small">
		Why is a voltage enough, when signal strength is really power? Because the input is a known 50 Ω, P = V² ÷ R turns any voltage straight into
		a power.
	</p>
	<h3>Two kinds of noise</h3>
	<ul>
		<li><b>From outside</b>, through the antenna: lightning all over the world, electrical gadgets nearby, even radio noise from the galaxy. This is band noise.</li>
		<li><b>From inside</b>: every amplifier adds a little hiss of its own, especially the first stages.</li>
	</ul>
	<p>
		Together they make the <b>noise floor</b>: the level of hiss that every signal has to rise above before you can hear it. The widget below
		draws it as a ragged line.
	</p>
	<p>
		The <b>noise figure</b> says how much an amplifier, or a whole receiver, worsens the <Abbr t="SNR" /> of what passes through it. The signal comes out with
		a lower <Abbr t="SNR" /> than it went in. Lower is better; a perfect, noiseless receiver would have a noise figure of 0 dB.
	</p>
	<Formula block tex={'\\text{NF} = \\text{SNR}_{\\text{in}} - \\text{SNR}_{\\text{out}}'} label="all in dB" />
	<p class="small">
		You may also meet the <b>noise factor</b>. It is the same idea written as a plain ratio instead of in decibels: a perfect receiver has a
		noise factor of 1, which is a noise figure of 0 dB.
	</p>
	<p>
		On <b><Abbr t="HF" /></b> the band noise is usually far louder than any receiver’s own hiss, so a quieter receiver, or a preamplifier, changes almost
		nothing: it amplifies the noise along with the signal. On the quiet <b><Abbr t="VHF" /> and <Abbr t="UHF" /></b> bands the receiver’s own noise is what limits you, so a
		low noise figure, often from a low-noise preamp at the antenna, really pays off. Super sensitivity only helps where the band is quiet enough to
		use it.
	</p>
	<Widget id="noise-floor-lab" title="Signal above the noise" challenge="Complete all four missions.">
		<NoiseFloorLab />
	</Widget>
	<Callout kind="exam">
		<p>
			<b>Sensitivity</b> is about <i>weak</i> signals; <b>selectivity</b> is about <i>close</i> signals. And for sensitivity figures, the
			<b>smaller</b> number in µV is the better receiver.
		</p>
	</Callout>
	<Check qid="rx-sensitivity-best" />
</Block>

<Block id="strong-signals" title="When strong signals misbehave" gist="Dynamic range is the span from the weakest to the strongest signal a receiver can handle. Push past the top and you get blocking, intermodulation and cross-modulation." ref="§13.7.3, 13.7.7–13.7.9">
	<p>
		A receiver has to cope with both extremes: a whisper from the other side of the world and a booming local station a few streets away. The
		span between the weakest signal it can use and the strongest it can handle is its <b>dynamic range</b>. The bottom is set by its sensitivity;
		the top by the point where it overloads. It is a power ratio in <Abbr t="dB" />, and good receivers manage about <b>90–110 dB</b>: the strongest signal is
		a thousand million to a hundred thousand million times the power of the weakest. In an <Abbr t="SDR" /> it is set mostly by the <Abbr t="ADC" />’s number of bits.
	</p>
	<p>
		Push a stage past the top and it stops being a faithful amplifier: it goes <b>non-linear</b> and distorts. Unlike an overdriven transmitter,
		this harms only <i>your</i> reception. It shows up in three ways.
	</p>
	<h3>1. Blocking (desensitisation)</h3>
	<p>
		A very strong station near your frequency, even one outside your filter that you can’t hear at all, overdrives an early amplifier. The
		receiver’s gain for everything else collapses, and weak signals fade or vanish. They come back when the strong station stops, or when you tune
		further away from it. The culprit is often a nearby amateur. The effect is called <b>desensitisation</b> or <b>blocking</b> (some books use
		the first word for voice and the second for <Abbr t="CW" />).
	</p>
	<Callout kind="analogy">
		<p>Someone shouts right beside you. You can’t hear the whisper from across the room, even though you aren’t listening to the shouter.</p>
	</Callout>
	<h3>2. Intermodulation</h3>
	<p>
		Two strong signals meet in a stage that is being pushed too hard. It is no longer perfectly linear, so it acts as an accidental mixer. Out
		come <b>phantom signals</b> on new frequencies, where nobody is transmitting: <b>intermodulation</b> (<Abbr t="IMD" />). The most
		troublesome phantoms land one spacing beyond each strong signal, right among the stations you want, where no filter can remove them:
	</p>
	<Formula block tex={'2f_1 - f_2 \\qquad\\qquad 2f_2 - f_1'} symbols={IMD} />
	<p class="small">
		Strong stations on 7.170 and 7.190 MHz make phantoms on 2 × 7.170 − 7.190 = 7.150 MHz and 2 × 7.190 − 7.170 = 7.210 MHz. One of them can land
		right on the station you want. Even well below overload, many weak products add up and raise the noise floor a little.
	</p>
	<h3>3. Cross-modulation</h3>
	<p>
		You are listening to a weak <Abbr t="AM" /> station when a faint second voice joins in, as if somebody had mixed the two in a studio. It belongs to a
		powerful station some way off your dial. Its <i>modulation</i> is being printed onto your wanted signal: in a stage pushed out of its
		comfortable range, the strong signal makes the gain rise and fall with every syllable it carries, and your station’s level rises and falls
		with it. A badly behaved <Abbr t="AGC" /> can do the same. The give-away: the intruder needs your station to ride on. When your station stops
		transmitting and its carrier goes off, the second voice goes with it.
	</p>
	<h3>Cures</h3>
	<p>
		Switch in the <b>attenuator</b> or turn the <Abbr t="RF" /> gain down, switch the preamp off, add better filters in front, or put more distance between you
		and the local station. An attenuator costs a little sensitivity, but on a noisy <Abbr t="HF" /> band that hardly matters: it lowers the band noise just as
		much as your signal (you saw this in the last block).
	</p>
	<Widget id="strong-signal-lab" title="Overload!" challenge="Complete all three missions.">
		<StrongSignalLab />
	</Widget>
	<table class="feel">
		<thead><tr><th>What you notice</th><th>What it is</th><th>Try first</th></tr></thead>
		<tbody>
			<tr><td>A weak station fades whenever a strong local transmits nearby</td><td>blocking (desensitisation)</td><td>attenuator, <Abbr t="RF" /> gain down</td></tr>
			<tr><td>A signal where nobody transmits, appearing with two strong stations</td><td>intermodulation</td><td>attenuator, preamp off</td></tr>
			<tr><td>The strong station’s voice riding on your weak station</td><td>cross-modulation</td><td>attenuator, better front-end filter</td></tr>
			<tr><td>A station from far off the dial, heard through your passband</td><td>image response</td><td>a better filter before the mixer</td></tr>
		</tbody>
	</table>
	<Drill title="Reciprocal mixing: noise from your own oscillator">
		<p>
			A real local oscillator is not perfectly pure. Around its frequency it has faint, noisy “skirts”, called <b>phase noise</b>. A strong signal
			a few kilohertz away mixes with those skirts and lands noise right in your <Abbr t="IF" />. You hear the hiss rise whenever the strong station transmits,
			although it is outside your filter and you hear none of its speech. This is <b>reciprocal mixing</b>. The cure is a cleaner oscillator,
			which is one reason good receivers are expensive.
		</p>
	</Drill>
	<Drill title="Why the attenuator kills phantoms so well" level="rabbit">
		<p>
			Third-order phantoms grow three times as fast as the signals that make them: 1 dB more on both strong signals gives 3 dB more phantom. Run
			it backwards: a 10 dB attenuator lowers your wanted signal by 10 dB, but the phantoms by about 30 dB. That is why a little attenuation can
			make a phantom vanish while your station stays readable.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			Match the symptom to the name. Weak station fades when a strong one nearby transmits: <b>blocking</b>. A new signal that nobody is
			transmitting: <b>intermodulation</b>. The strong station’s voice on top of yours: <b>cross-modulation</b>. A station on a frequency far
			from your dial, heard through your passband: <b>image</b>.
		</p>
	</Callout>
	<Check qid="rx-blocking-scenario" />
</Block>

<style>
	.fig {
		display: flex;
		justify-content: center;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.75rem;
		margin: 0.75rem 0;
		overflow-x: auto;
	}
	.example {
		padding: 0.75rem 0.9rem;
		margin: 0.75rem 0;
	}
	.example p {
		margin: 0 0 0.3rem;
	}
	.feel td,
	.feel th {
		vertical-align: top;
	}
	.feel th {
		text-align: left;
	}
	.smeter td,
	.smeter th {
		padding-right: 1.2rem;
	}
	.stages li + li {
		margin-top: 0.5em;
	}
	.fig :global(svg.fig-narrow) {
		display: none;
	}
	@media (max-width: 600px) {
		.fig :global(svg.fig-wide) {
			display: none;
		}
		.fig :global(svg.fig-narrow) {
			display: block;
		}
		.feel td,
		.feel th {
			hyphens: auto;
			overflow-wrap: break-word;
		}
	}
</style>
