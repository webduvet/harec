<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import SidebandSniper from '#lib/widgets/modulation/SidebandSniper.svelte';
	import AmDepth from '#lib/widgets/modulation/AmDepth.svelte';
	import SsbTuner from '#lib/widgets/modulation/SsbTuner.svelte';
	import FmDeviation from '#lib/widgets/modulation/FmDeviation.svelte';
	import KeyClickLab from '#lib/widgets/modulation/KeyClickLab.svelte';
	import SymbolPacker from '#lib/widgets/modulation/SymbolPacker.svelte';
	import ModeSpotter from '#lib/widgets/modulation/ModeSpotter.svelte';
	import { keyingFigSvg, amEnvelopeFigSvg, fmFigSvg, rttyFigSvg, ft8FigSvg, pskFigSvg, modeSpectrumSvg } from '#lib/waves/modulation-figs';

	const AM_BW = {
		BW: { sym: 'BW', name: 'Bandwidth of the AM signal, from its lowest to its highest frequency', unit: 'the same unit as f mod' },
		f_mod: { sym: 'f mod', name: 'The highest audio frequency in the message', unit: 'Hz or kHz' }
	};
	const SUM_DIFF = {
		a: { sym: 'a', name: 'How far the carrier wave has turned through its cycles so far (its angle)', unit: 'degrees or radians' },
		b: { sym: 'b', name: 'How far the audio tone has turned through its cycles so far', unit: 'degrees or radians' }
	};
	const AM_INDEX = { m: { sym: 'm', name: 'AM modulation index (modulation depth): 0.5 = 50 %, 1 = 100 %', unit: 'a plain number, or %' } };
	const AM_SCOPE = {
		...AM_INDEX,
		V_max: { sym: 'V max', name: 'Highest point of the envelope', unit: 'volts (V) or scope divisions' },
		V_min: { sym: 'V min', name: 'Lowest point of the envelope', unit: 'volts (V) or scope divisions' }
	};
	const AM_POWER = {
		...AM_INDEX,
		P_total: { sym: 'P total', name: 'Total power of the AM signal: carrier plus both sidebands', unit: 'watts (W)' },
		P_carrier: { sym: 'P carrier', name: 'Power in the carrier alone', unit: 'watts (W)' }
	};
	const FM_INDEX = {
		m: { sym: 'm', name: 'FM modulation index: how many times bigger the swing is than the audio frequency', unit: 'a plain number (no unit)' },
		f_mod: { sym: 'f mod', name: 'The highest audio frequency', unit: 'kHz' }
	};
	const CARSON = {
		BW: { sym: 'BW', name: 'Bandwidth of the FM signal (about 98 % of its power)', unit: 'kHz' },
		f_mod: { sym: 'f mod', name: 'The highest audio frequency', unit: 'kHz' }
	};
	const SYMBOL_COUNT = {
		M: { sym: 'M', name: 'How many different symbols the mode can send (tones, phases…)', unit: 'a plain number' },
		k: { sym: 'k', name: 'Bits carried by each symbol', unit: 'bits' }
	};
	const RATE = { k: SYMBOL_COUNT.k };
	const CW_SPEED = { WPM: { sym: 'WPM', name: 'Morse speed in words per minute', unit: 'words per minute' } };

	// each figure in two layouts: wide screens, and a phone layout with bigger text (CSS shows one of them)
	const both = (make: (o: { narrow?: boolean }) => string) => ({ wide: make({}), narrow: make({ narrow: true }) });
	const keyingFig = both(keyingFigSvg);
	const envelopeFig = both(amEnvelopeFigSvg);
	const fmFig = both(fmFigSvg);
	const rttyFig = both(rttyFigSvg);
	const ft8Fig = both(ft8FigSvg);
	const pskFig = both(pskFigSvg);
	// the same ±5 kHz scale for both, so the widths compare at a glance
	const amSpectrum = modeSpectrumSvg('am', { maxWidth: 420, span: [-5000, 5000, 1000] });
	const usbSpectrum = modeSpectrumSvg('usb', { maxWidth: 420, span: [-5000, 5000, 1000] });
</script>

{#snippet fig(f: { wide: string; narrow: string })}
	<div class="fig"><div class="wide">{@html f.wide}</div><div class="narrow">{@html f.narrow}</div></div>
{/snippet}

<Block id="riding" title="Putting information on a carrier" gist="A bare carrier only says ‘I’m on the air’. Modulation changes its strength, frequency or phase in step with your message." ref="§11, 11.1–11.3">
	<Callout kind="analogy">
		<p>
			A lighthouse that is simply switched on tells ships one thing: <i>something is here</i>. To say more, the keeper has to change the light.
			Flash it in a pattern, make it brighter and dimmer, change its colour, or shift the moment its beam sweeps past. Each of those can carry a
			message. A radio carrier works the same way.
		</p>
	</Callout>
	<p>
		In <a href="/learn/ac-signals#carrier">Carrying information</a> you met the <b>carrier</b>: a pure, steady sine wave at the frequency your dial
		shows. (The main tuning knob is still called the <Abbr t="VFO" />, after the oscillator behind it.) On its own the carrier repeats the same
		cycle forever, so all it can tell a listener is that a station is on the air. To send anything else, you must change it in step with your
		message. That is <b>modulation</b>, and three words come up again and again:
	</p>
	<ul>
		<li>The <b>modulating signal</b> is the message itself: audio from a microphone, or data from a computer. It is also called the <b>baseband</b> signal.</li>
		<li>The <b>modulated signal</b> is the carrier after the message has been added. It is no longer a pure sine wave.</li>
		<li>The <b>sidebands</b> are the new frequencies that appear around the carrier. That is where the message actually lives (next section).</li>
	</ul>
	<p>A sine wave has only three things you can change, and each gives a family of modulation:</p>
	<div class="tablewrap">
	<table class="feel">
		<thead><tr><th>Change its…</th><th>Name</th><th>In everyday use</th></tr></thead>
		<tbody>
			<tr><td>amplitude (strength)</td><td><Abbr t="AM" />, amplitude modulation</td><td>the oldest voice mode; also <Abbr t="CW" />, which is just on and off</td></tr>
			<tr><td>frequency</td><td><Abbr t="FM" />, frequency modulation</td><td>voice on <Abbr t="VHF" /> and <Abbr t="UHF" /></td></tr>
			<tr><td>phase (where it is in its cycle)</td><td><Abbr t="PM" />, phase modulation</td><td>rarely used for voice; very common for data</td></tr>
		</tbody>
	</table>
	</div>
	<p>
		<Abbr t="FM" /> and <Abbr t="PM" /> are close cousins (together they are called <b>angle modulation</b>), because nudging the phase of a wave briefly changes its
		frequency too.
	</p>
	<h3>Smooth messages and step messages</h3>
	<p>
		A voice is <b>analogue</b>: it can take any value and changes smoothly. Text and computer data are <b>digital</b>: they come as a fixed set
		of values, usually 0s and 1s. When the message is digital, the carrier jumps between a few fixed states, and the names change from
		“modulation” to <b>keying</b> (after the Morse key) with the word <b>shift</b> for the jump:
	</p>
	<ul>
		<li><Abbr t="ASK" />: amplitude shift keying. Switching the carrier fully on and off is the simplest kind, and that is exactly what <Abbr t="CW" /> does.</li>
		<li><Abbr t="FSK" />: frequency shift keying. The carrier jumps between two or more fixed frequencies (tones).</li>
		<li><Abbr t="PSK" />: phase shift keying. The wave suddenly jumps to a different point in its cycle.</li>
	</ul>
	{@render fig(keyingFig)}
	<h3>Mode or modulation?</h3>
	<p>
		Two terms that sound alike, and the exam likes to swap them. The <b>operating mode</b> says <i>what</i> you are sending and how it is coded:
		<b>phone</b> (voice), <Abbr t="CW" /> (Morse), data (<Abbr t="RTTY" />, <Abbr t="FT8" />, <Abbr t="PSK31" />) or pictures (<Abbr t="SSTV" />). The
		<b>type of modulation</b>, also called the <b>modulation scheme</b>, says <i>how</i> it rides on the carrier: <Abbr t="AM" />, <Abbr t="SSB" />, <Abbr t="FM" />, <Abbr t="FSK" />,
		<Abbr t="PSK" />…
	</p>
	<p class="example card">
		A group of friends meets every evening on 3.72 MHz to swap news by voice, on single sideband. Operating mode: <b>phone</b>. Type of
		modulation: <b><Abbr t="SSB" /></b>. When one of them joins later from a handheld on 2 m, the mode is still phone, but the modulation is now <Abbr t="FM" />.
	</p>
	<Callout kind="analogy">
		<p>
			Think of a parcel and the van that delivers it. The operating mode is the parcel: a chat, a Morse message, a page of text. The type of
			modulation is the van: <Abbr t="AM" />, <Abbr t="SSB" />, <Abbr t="FM" />… The same parcel can travel in different vans, and one van can carry many kinds of parcel.
		</p>
	</Callout>
	<p>
		Remember <b>emission designators</b> from <a href="/learn/regulations#emissions">Regulations</a>: three characters saying how a signal is
		modulated, what kind of signal does the modulating, and what information it carries. Ordinary <Abbr t="SSB" /> voice is <span class="mono">J3E</span>:
		J = single sideband with the carrier removed, 3 = one analogue channel, E = telephony (speech). This module gives the designator of each
		mode as you meet it, and the last section puts them all side by side.
	</p>
	<Callout kind="ireland">
		<p>
			Which carrier frequencies Irish amateurs may use is set by <Abbr t="ComReg" />, and the band plan suggests which modes go where (see
			<a href="/learn/bandplans">Band plans</a>).
		</p>
	</Callout>
	<Callout kind="ireland" title="In the exam">
		<p>
			Modulation questions come from two sections of the Irish technical paper: A3 (radio theory) and A5 (transmitters and receivers). Each has
			four questions, which this module shares with other modules.
		</p>
	</Callout>
	<Drill title="Data through a voice radio">
		<p>
			Older transmitters can only be modulated by a smooth waveform such as speech. So data is first turned into <b>audio tones</b> by a
			computer, and the tones go into the microphone socket as if they were a voice. Most digital modes on the air are still made this way.
			Modern rigs and <a href="/learn/dsp-sdr#sdr">software-defined radios</a> can do the whole job in software instead.
		</p>
	</Drill>
	<Check qid="md-carrier-alone" />
	<Check qid="md-what-changes" />
</Block>

<Block id="sidebands" title="Sidebands and bandwidth" gist="Modulate a carrier with a tone and two new frequencies appear: carrier plus tone and carrier minus tone. Their spread is the bandwidth." ref="§11.1, 11.4.1, 11.4.1.1">
	<p>
		A <b>spectrum</b> display shows frequency across and strength up; a waterfall stacks those pictures over time (remember
		<a href="/learn/dsp-sdr#domains">Two ways to look at a signal</a>). On a spectrum an unmodulated carrier is a single thin line.
	</p>
	<p>
		Now make the carrier swell and shrink 2 000 times a second, in step with a 2 kHz whistle. Two new lines appear beside the carrier: one 2 kHz
		above it and one 2 kHz below. Those are the <b>sidebands</b>, and they are always at the carrier frequency plus and minus the audio
		frequency:
	</p>
	<Formula block tex={'f_{\\text{USB}} = f_{\\text{carrier}} + f_{\\text{mod}} \\qquad f_{\\text{LSB}} = f_{\\text{carrier}} - f_{\\text{mod}}'} />
	<p class="example card">
		A 3 700 kHz carrier modulated by a 2 kHz tone has sidebands at 3 700 + 2 = <b>3 702 kHz</b> and 3 700 − 2 = <b>3 698 kHz</b>.
	</p>
	<p>
		Real audio is many tones at once, and each tone makes its own pair. So instead of two lines you get two <b>bands</b> of frequencies: the
		<b>upper sideband</b> (<Abbr t="USB" />) above the carrier and the <b>lower sideband</b> (<Abbr t="LSB" />) below it. Each one is a complete
		copy of your message. The lower one is a <b>mirror image</b>: low notes sit close to the carrier on both sides, and high notes sit furthest
		away, above it in the <Abbr t="USB" /> and below it in the <Abbr t="LSB" />.
	</p>
	<Callout kind="analogy">
		<p>
			On a waterfall an <Abbr t="AM" /> signal looks like a butterfly: the carrier is the body, and the two sidebands are wings that mirror each other.
			Remember the butterfly: in a moment we will start pulling it apart.
		</p>
	</Callout>
	<p>
		The <b>bandwidth</b> of a signal is the span from the lowest to the highest frequency it occupies: all its sidebands, plus the carrier if it
		is sent. For <Abbr t="AM" />, which has a sideband on each side, it is twice the highest audio frequency. Speech up to 3 kHz gives a 6 kHz wide signal.
	</p>
	<Formula block tex={'\\text{BW} = 2 \\times f_{\\text{mod}}'} symbols={AM_BW} label="AM" />
	<Callout kind="analogy">
		<p>
			Bandwidth is the width of the lane your signal needs on the road. Your whole lane, not just its middle line, has to stay inside the
			amateur band, and it shouldn’t scrape anyone else’s.
		</p>
	</Callout>
	<p>
		Notice that the <Abbr t="AM" /> carrier itself never changes, whatever you say. It carries <b>none</b> of the information; all of it is in the
		sidebands. Keep that in mind for <Abbr t="SSB" />.
	</p>
	<Widget id="sideband-sniper" title="Where do the sidebands go?" challenge="Solve all three puzzles.">
		<SidebandSniper />
	</Widget>
	<p class="small muted">
		The pictures here are zoomed right in. 6 kHz is only about 0.2 % of 3.7 MHz, so on a full-band view an <Abbr t="AM" /> signal is a narrow sliver.
	</p>
	<Callout kind="exam">
		<p><Abbr t="AM" /> bandwidth = 2 × the highest audio frequency. 3 kHz audio gives 6 kHz, not 3 kHz.</p>
	</Callout>
	<Drill title="Why a sum and a difference?" level="rabbit">
		<p>
			An <Abbr t="AM" /> transmitter effectively multiplies the carrier by “a steady value plus the audio”. The steady part simply gives the carrier back.
			The audio part is one sine wave multiplied by another, and by a rule from trigonometry that gives exactly two new sine waves, at the difference
			and the sum of their frequencies:
		</p>
		<Formula block tex={'\\sin a \\times \\sin b = \\tfrac{1}{2}\\cos(a - b) - \\tfrac{1}{2}\\cos(a + b)'} symbols={SUM_DIFF} />
		<p>
			Those are the lower and upper sidebands. A real modulator may also let some of the original audio through, but that is far down at audio
			frequencies, a long way from the radio signal, and a filter removes it.
		</p>
	</Drill>
	<Check qid="md-sideband-freq" />
	<Check qid="md-am-bw" />
</Block>

<Block id="am" title="AM and modulation depth" gist="In AM the carrier’s strength follows the audio. The modulation index m says how deep the swings go: 100 % is the limit." ref="§11.4.1.2–11.4.1.3, 11.5">
	<p>
		Look at an <Abbr t="AM" /> signal on an oscilloscope and you see thousands of fast carrier cycles inside a slowly changing outline. That outline is the
		<b>envelope</b>, and it traces the shape of the audio. The top edge and the bottom edge mirror each other.
	</p>
	{@render fig(envelopeFig)}
	<Callout kind="analogy">
		<p>
			Think of a lamp on a dimmer, set to the middle. Turn it gently either way, in time with music, and it glows between a bit dimmer and a bit
			brighter. Turn it as far as it will go and it swings from fully off to double brightness. Try to turn it further and nothing happens at
			the bottom: you can’t dim below off. The light just stays off for a moment, and the smooth swing is chopped.
		</p>
	</Callout>
	<p>
		How far the envelope swings, compared with the carrier level, is the <b>modulation index</b> <i>m</i>, also called the modulation depth or
		level. It is a plain number, often written as a percentage:
	</p>
	<Formula block tex={'m = \\frac{V_{\\text{swing}}}{V_{\\text{carrier}}}'} symbols={AM_INDEX} />
	<p>On a scope it is easier to read the highest and lowest points of the envelope. This version gives the same answer (up to 100 %):</p>
	<Formula block tex={'m = \\frac{V_{\\text{max}} - V_{\\text{min}}}{V_{\\text{max}} + V_{\\text{min}}}'} symbols={AM_SCOPE} />
	<p class="example card">
		The envelope in the picture goes down to 1 V and up to 3 V. The carrier level is halfway, 2 V, and the swing is 1 V either side:
		m = 1 ÷ 2 = 0.5, or <b>50 %</b>. With the scope version: (3 − 1) ÷ (3 + 1) = 2 ÷ 4 = 0.5 again. (Need a reminder on reading a scope? See
		<a href="/learn/ac-signals#frequency">Period and frequency</a>.)
	</p>
	<ul>
		<li><b>50 %</b>: the envelope swings between half and one and a half times the carrier level.</li>
		<li>
			<b>100 %</b>, <b>full modulation</b>: from zero up to twice the carrier level. This is the goal: the sidebands are as strong as they can be,
			so the listener gets the best <Abbr t="SNR" /> (how far your signal stands above the background hiss; see
			<a href="/learn/decibels#in-the-wild">Decibels on the air</a>).
		</li>
		<li>
			<b>Over 100 %</b>, <b>over-modulation</b>: the envelope would need to go below zero, which it can’t, so it is cut off for part of every
			audio cycle. The audio comes out distorted, and the chopped shape adds extra sidebands, called <b>splatter</b>, that spill onto
			neighbouring frequencies.
		</li>
	</ul>
	<p class="small">
		Careful with the scope formula here: once the envelope is cut off, V min reads 0, so (V max − 0) ÷ (V max + 0) always gives 100 %. To
		measure over-modulation, use the swing: m = (V max − carrier level) ÷ carrier level. A 2 V carrier whose envelope peaks at 5 V is at
		(5 − 2) ÷ 2 = 1.5, or 150 %.
	</p>
	<Widget id="am-depth" title="Modulation depth" challenge="Complete all four missions.">
		<AmDepth />
	</Widget>
	<Callout kind="warn">
		<p>
			Over-modulation splatters onto other people’s frequencies. Speaking louder or turning the microphone gain right up does not make you
			sound better: it makes you wider and harder to understand.
		</p>
	</Callout>
	<h3><Abbr t="AM" /> in the real world</h3>
	<p>
		Crackles from lightning (<Abbr t="QRN" />) add bumps to a signal’s strength, and fading (<Abbr t="QSB" />) makes it rise and fall (both
		in <a href="/learn/qcodes#signal-codes">the Q-code signal reports</a>). In <Abbr t="AM" /> the strength <i>is</i> the message, so you hear every one of
		them.
	</p>
	<Callout kind="analogy">
		<p>
			A message written in the <i>thickness</i> of the ink is ruined by every smudge. A message written in the <i>colour</i> of the ink barely
			notices smudges. <Abbr t="AM" /> writes in thickness; <Abbr t="FM" />, coming soon, writes in colour.
		</p>
	</Callout>
	<p>
		<Abbr t="AM" /> also wastes power: the carrier is sent at full strength even when you say nothing, and it holds no information. Ordinary <Abbr t="AM" /> is
		<b>double sideband</b> (<Abbr t="DSB" />) with a full carrier. Its designator is <span class="mono">A3E</span>: A = amplitude modulation
		with both sidebands, 3 = one analogue channel, E = telephony. Amateur <Abbr t="AM" /> is about
		6 kHz wide (broadcasters use around 9–10 kHz). It is simple to make and receive, and aircraft radio still uses it, but on amateur
		<Abbr t="MF" /> and <Abbr t="HF" /> it has been replaced by <Abbr t="SSB" />, and on <Abbr t="VHF" /> and <Abbr t="UHF" /> by <Abbr t="FM" />.
	</p>
	<Callout kind="exam">
		<p>Know m = swing ÷ carrier level, that 100 % is the target, and that more than 100 % means distortion and splatter.</p>
	</Callout>
	<Drill title="Where does the power go?">
		<p>
			Each sideband’s amplitude is m ÷ 2 of the carrier’s, and power goes with amplitude squared. Add up carrier and both sidebands
			(<a href="/learn/electricity#power">power</a> in watts):
		</p>
		<Formula block tex={'P_{\\text{total}} = P_{\\text{carrier}} \\times \\left(1 + \\frac{m^2}{2}\\right)'} symbols={AM_POWER} />
		<p>
			At 100 %, m = 1: a 100 W carrier makes 150 W in all, and only 50 W of it (25 W per sideband) is in the sidebands. The carrier takes about
			<b>two thirds</b> of the power and carries none of the message. That is the strongest argument for <Abbr t="SSB" />.
		</p>
	</Drill>
	<Drill title="A radio with no battery" level="rabbit">
		<p>
			<Abbr t="AM" /> is so simple to receive that a coil, a diode and an earpiece are enough: the diode follows the envelope, and the radio signal itself
			powers the earpiece. These crystal sets are a big reason <Abbr t="AM" /> was the first broadcast mode.
		</p>
	</Drill>
	<Drill title="Two ways to over-modulate" level="rabbit">
		<p>
			In an idealised maths picture, an over-modulated envelope crosses zero and comes back upside down. A real transmitter can’t do that: it
			cuts off at zero, and may also flatten the peaks (flat-topping) if it runs out of power. Either way the envelope no longer matches the
			audio, and the result is distortion and splatter. And because the cut-off envelope sits at zero for a while, the scope formula can
			never read more than 100 %: only the swing above the carrier level shows how far over you went.
		</p>
	</Drill>
	<Check qid="md-am-index" />
	<Check qid="md-overmod" />
</Block>

<Block id="ssb" title="SSB: one sideband, no carrier" gist="Throw away AM’s carrier and one of its twin sidebands: less than half the bandwidth, and every watt carries your voice. The usual voice mode on HF." ref="§11.6">
	<Callout kind="analogy">
		<p>
			<Abbr t="AM" /> is like reading your message out twice, through two loudspeakers, while a siren blares non-stop underneath. <Abbr t="SSB" /> reads it once,
			through one loudspeaker, and switches the siren off. The message is the same; the power bill is a fraction of it.
		</p>
	</Callout>
	<p>
		<b>Single sideband</b> (<Abbr t="SSB" />, designator <span class="mono">J3E</span>) makes two changes to <Abbr t="AM" />:
	</p>
	<ul>
		<li>the <b>carrier is suppressed</b> (it carried no information anyway);</li>
		<li><b>one sideband is removed</b>; you choose to send the lower (<Abbr t="LSB" />) or the upper (<Abbr t="USB" />).</li>
	</ul>
	<div class="pair">
		<figure class="fig">{@html amSpectrum}<figcaption><Abbr t="AM" />: carrier plus two mirror-image sidebands</figcaption></figure>
		<figure class="fig">{@html usbSpectrum}<figcaption><Abbr t="SSB" />, upper sideband: one “wing”, no carrier</figcaption></figure>
	</div>
	<p>What you gain:</p>
	<ul>
		<li>
			<b>Less than half the bandwidth.</b> Speech from about 300 Hz to 3 kHz makes an <Abbr t="SSB" /> signal about 2.7 kHz wide, against about 6 kHz for
			<Abbr t="AM" />.
		</li>
		<li><b>All the power goes into the message</b>, none into a carrier or a second copy.</li>
		<li><b>No whistles</b> when two signals overlap: in <Abbr t="AM" />, two carriers close together beat against each other and whistle.</li>
	</ul>
	<p>
		On <Abbr t="SSB" /> the dial shows where the carrier <i>would</i> be. On <Abbr t="LSB" /> your voice sits just below the dial; on <Abbr t="USB" /> just above it. Low notes are
		close to the dial and high notes further away.
	</p>
	<h3>Tuning <Abbr t="SSB" /> in</h3>
	<p>
		With no carrier on the air, the receiver puts its own steady carrier back in, at its dial frequency, from its carrier insertion oscillator
		(<Abbr t="CIO" />, which you met in <a href="/learn/resonance#oscillators">Oscillators</a>). The pitch you hear for each part of
		the signal is its distance from your dial. That has two consequences:
	</p>
	<ul>
		<li>
			Set your dial 200 Hz off and <i>every</i> note shifts by 200 Hz: the voice sounds squeaky like a cartoon duck, or growls like a bear. Turn
			the tuning knob slowly until it sounds natural.
		</li>
		<li>Choose the wrong sideband and the high and low notes swap places: the voice turns into gibberish however you tune.</li>
	</ul>
	<p class="small muted">The Transmitters and Receivers modules show the circuits that do this. Here, just play with the result.</p>
	<Widget id="ssb-tuner" title="Make SSB, then tune it in" challenge="Complete all three missions.">
		<SsbTuner />
	</Widget>
	<h3>Which sideband?</h3>
	<p>
		Remember from <a href="/learn/bandplans#sidebands">LSB, USB and the edge of the band</a>: for voice, <b><Abbr t="LSB" /> below 10 MHz</b>, <b><Abbr t="USB" /> above
		10 MHz and on 60 m</b>, and keep the dial at least <b>3 kHz</b> inside a band or segment edge. Most data modes, such as <Abbr t="FT8" /> and <Abbr t="PSK31" />, use
		<Abbr t="USB" /> on every band; <Abbr t="RTTY" /> is normally sent on <Abbr t="LSB" />. Now you can see why the convention matters: listen on the wrong sideband and the high and
		low notes swap places, so the voice is gibberish however you tune.
	</p>
	<Callout kind="exam">
		<p>
			<Abbr t="SSB" /> needs less than half the bandwidth of <Abbr t="AM" />, never twice as much. A spectrum with about 2.7 kHz of signal above the dial and no carrier
			line is <Abbr t="USB" />.
		</p>
	</Callout>
	<Drill title="Why 300 Hz to 3 kHz?">
		<p>
			Most of what makes words understandable is in that slice of a voice. Leaving out the deepest bass and the highest hiss saves spectrum and
			hardly hurts speech. Music sent this way would sound thin, which is why broadcasters use wider signals.
		</p>
	</Drill>
	<Check qid="md-ssb-removed" />
	<Check qid="md-ssb-spectrum" />
</Block>

<Block id="fm" title="FM: swinging the frequency" gist="In FM the strength stays constant and the frequency swings: loudness sets how far, pitch sets how often. Noise has little to grab on to." ref="§11.4.2, 11.4.2.3, 11.7">
	<Callout kind="analogy">
		<p>
			Picture a trombonist sliding a note up and down. How <i>far</i> the slide moves is how far the frequency swings. How <i>often</i> it moves
			back and forth each second is a second, separate thing. <Abbr t="FM" /> works just like that.
		</p>
	</Callout>
	<p>
		In <b>frequency modulation</b> (<Abbr t="FM" />) the strength of the signal never changes. Instead its frequency swings above and below
		the carrier frequency, in step with the audio:
	</p>
	<ul>
		<li><b>Louder</b> audio makes the frequency swing <b>further</b>.</li>
		<li><b>Higher-pitched</b> audio makes it swing back and forth <b>more often</b>.</li>
	</ul>
	{@render fig(fmFig)}
	<p>
		The furthest the frequency moves away from the carrier, on the loudest sounds, is the <b>peak deviation</b>, measured in kHz.
	</p>
	<p>
		The spectrum of <Abbr t="FM" /> is busier than <Abbr t="AM" />’s. Instead of one sideband pair per tone there is a whole row of lines, spaced exactly one audio
		frequency apart on both sides. In theory the row never ends; in practice only a few lines are strong enough to matter. More deviation
		means more strong lines, so a wider signal.
	</p>
	<p>
		Unlike <Abbr t="AM" />, the <Abbr t="FM" /> carrier line is part of the message: its height rises and falls as the deviation changes, and at certain loudnesses it
		vanishes completely. So <Abbr t="FM" /> cannot throw its carrier away the way <Abbr t="SSB" /> does.
	</p>
	<h3>Why <Abbr t="FM" /> sounds so clean</h3>
	<p>
		Crackles and fading mostly change a signal’s strength. An <Abbr t="FM" /> receiver ignores strength and listens only to frequency, so the audio stays
		clear right up until the signal is very weak. The price is a wider signal and more complex equipment.
	</p>
	<p>
		<Abbr t="FM" />’s designator is <span class="mono">F3E</span>: F = frequency modulation, 3 = analogue, E = telephony. It is the voice mode for <Abbr t="VHF" /> and
		<Abbr t="UHF" />: handhelds, repeaters (hilltop relay stations), broadcasters and public services. It is too wide for the crowded <Abbr t="HF" /> bands;
		only the top of the 10 m band has room for <Abbr t="FM" />.
	</p>
	<p>
		Changing the phase instead of the frequency (<Abbr t="PM" />) gives almost the same signal. On an <Abbr t="FM" /> receiver it sounds a little bright and
		tinny, but a simple audio filter in the transmitter fixes that. For voice <Abbr t="PM" /> is rare, but its digital form, <Abbr t="PSK" />, is everywhere, as you will
		see.
	</p>
	<Callout kind="exam">
		<p><Abbr t="FM" />: constant amplitude, frequency follows the audio. Better against noise than <Abbr t="AM" />, but wider.</p>
	</Callout>
	<Drill title="Bessel’s numbers" level="rabbit">
		<p>
			The heights of the <Abbr t="FM" /> lines follow a family of curves worked out by the mathematician Friedrich Bessel. One neat consequence: as you turn
			up the deviation, the carrier line disappears completely, for the first time when the deviation is about 2.4 times the audio frequency
			(and again at about 5.5 and 8.7 times). Engineers once used that to set a transmitter’s deviation precisely: feed in a known tone, turn
			up the deviation and watch for the carrier to vanish the first time.
		</p>
	</Drill>
	<Check qid="md-fm-loudness" />
	<Check qid="md-fm-noise" />
</Block>

<Block id="fm-bandwidth" title="Deviation, index and Carson’s rule" gist="FM bandwidth ≈ 2 × (peak deviation + highest audio). 2.5 kHz deviation on 2 m gives 11 kHz; 5 kHz on 70 cm gives 16 kHz." ref="§11.4.2.1–11.4.2.2">
	<p>
		Two numbers describe an <Abbr t="FM" /> signal: the peak deviation and the highest audio frequency. Their ratio is the <Abbr t="FM" /> <b>modulation index</b>:
	</p>
	<Formula block tex={'m = \\frac{f_{\\text{dev}}}{f_{\\text{mod}}}'} symbols={FM_INDEX} />
	<p>
		Both are in kHz, so the units cancel and the index is a plain number. Amateur voice on <Abbr t="VHF" /> uses 2.5 kHz deviation with audio up to 3 kHz:
		2.5 ÷ 3 ≈ <b>0.8</b>. On 70 cm it is 5 kHz: 5 ÷ 3 ≈ <b>1.7</b>.
	</p>
	<p>
		More deviation gives more strong sidebands, so a wider signal, but the receiver gets a bigger swing to work with, which means cleaner audio
		(a better <Abbr t="SNR" />). Less deviation is narrower but noisier. That is the <Abbr t="FM" /> trade-off: bandwidth for quality.
	</p>
	<h3>Carson’s rule</h3>
	<p>A handy rule of thumb gives the bandwidth that holds nearly all (about 98 %) of an <Abbr t="FM" /> signal’s power:</p>
	<Formula block tex={'\\text{BW} = 2 \\times (f_{\\text{dev}} + f_{\\text{mod}})'} symbols={CARSON} label="Carson’s rule" />
	<div class="tablewrap">
	<table class="feel">
		<thead><tr><th>Where</th><th>Deviation</th><th>Highest audio</th><th>Carson bandwidth</th><th>Channels</th></tr></thead>
		<tbody>
			<tr><td>2 m (<Abbr t="VHF" />)</td><td class="mono">2.5 kHz</td><td class="mono">3 kHz</td><td class="mono">2 × (2.5 + 3) = 11 kHz</td><td class="mono">12.5 kHz apart</td></tr>
			<tr><td>70 cm (<Abbr t="UHF" />)</td><td class="mono">5 kHz</td><td class="mono">3 kHz</td><td class="mono">2 × (5 + 3) = 16 kHz</td><td class="mono">25 kHz apart</td></tr>
			<tr><td><Abbr t="FM" /> broadcasting</td><td class="mono">75 kHz</td><td class="mono">15 kHz</td><td class="mono">2 × (75 + 15) = 180 kHz</td><td>—</td></tr>
		</tbody>
	</table>
	</div>
	<p>
		Amateur voice <Abbr t="FM" />, with an index around 1, is called narrow-band <Abbr t="FM" /> (<Abbr t="NBFM" />). Broadcasters use “wide” <Abbr t="FM" />, with an index of 5, for
		hi-fi music.
	</p>
	<Callout kind="analogy">
		<p>
			<Abbr t="FM" /> on <Abbr t="VHF" /> and <Abbr t="UHF" /> uses fixed channels, like lanes on a motorway. An 11 kHz bus fits in a 12.5 kHz lane. Turn the deviation up too far and
			the bus scrapes the next lane: you splash into the neighbouring channel.
		</p>
	</Callout>
	<Widget id="fm-deviation" title="Deviation and Carson’s rule" challenge="Complete all five missions.">
		<FmDeviation />
	</Widget>
	<Callout kind="memory">
		<p>Carson: add the swing to the pitch, then double it.</p>
	</Callout>
	<Callout kind="exam">
		<p>2.5 kHz deviation and 3 kHz audio → 2 × 5.5 = 11 kHz. Not 5.5 kHz, and not 6 kHz.</p>
	</Callout>
	<Callout kind="tip">
		<p>The <Abbr t="FM" /> channels at the top of the 10 m band are 10 kHz apart.</p>
	</Callout>
	<Drill title="Turn Carson round">
		<p>To find the largest deviation that fits a given bandwidth, halve the bandwidth and take away the audio frequency:</p>
		<Formula block tex={'f_{\\text{dev}} = \\frac{\\text{BW}}{2} - f_{\\text{mod}}'} symbols={CARSON} />
		<p>A 16 kHz limit with 3 kHz audio: 16 ÷ 2 − 3 = 5 kHz of deviation.</p>
	</Drill>
	<Check qid="md-carson" />
	<Check qid="md-fm-index" />
</Block>

<Block id="cw" title="CW: on, off, and key clicks" gist="CW switches the carrier on and off. Soften each edge over a few milliseconds and it stays about 150 Hz wide; switch too hard and it sprays key clicks." ref="§11.8">
	<p>
		<Abbr t="CW" /> is the oldest radio mode, and it is digital: the carrier is simply switched on and off in the pattern of Morse code. That is
		<b>on-off keying</b> (<Abbr t="OOK" />), the simplest kind of <Abbr t="ASK" />. Its designator is <span class="mono">A1A</span>: A = amplitude
		modulation, 1 = digital with no audio tone in between, A = telegraphy to be read by ear. A <Abbr t="CW" /> signal is very narrow and gets through when
		almost nothing else does. (Learning Morse itself is outside this course; here we only care about the signal.)
	</p>
	<p>
		A <b>straight key</b> is just a switch you press. A <b>paddle</b> drives an electronic <b>keyer</b> that makes evenly timed dots and dashes
		for you. Speed is counted in words per minute (<Abbr t="WPM" />); 10 to 25 WPM is a relaxed conversation.
	</p>
	<h3>Sharp edges spread out</h3>
	<p>
		If the carrier snapped instantly on and off, its strength would follow a perfect square wave. Sharp edges are made of many high frequencies
		(see <a href="/learn/dsp-sdr#shapes">Not every wave is a sine</a> and <a href="/learn/ac-signals#harmonics">Harmonics</a>), so a hard-keyed
		signal spreads far wider than it needs to. Nearby listeners hear a click at every press and release: <b>key clicks</b>.
	</p>
	<Callout kind="analogy">
		<p>
			Slap your hand down on still water and ripples race out in every direction. Lower it slowly and there is hardly a ripple. Switching a
			carrier is the same: the gentler the edge, the smaller the spread.
		</p>
	</Callout>
	<p>
		The time the carrier takes to switch on is the <b>rise time</b>; the time to switch off is the <b>fall time</b> (or decay time). Rough
		figures:
	</p>
	<div class="tablewrap">
	<table class="feel">
		<thead><tr><th>Rise and fall</th><th>Signal width</th><th>Verdict</th></tr></thead>
		<tbody>
			<tr><td class="mono">0.5 ms</td><td class="mono">about 1.5 kHz</td><td>loud key clicks across a wide stretch of band</td></tr>
			<tr><td class="mono">2 ms</td><td class="mono">about 400 Hz</td><td>still too wide</td></tr>
			<tr><td class="mono">4 ms</td><td class="mono">about 200 Hz</td><td>just inside the 200 Hz limit: the shortest sensible setting</td></tr>
			<tr><td class="mono">6 ms</td><td class="mono">under 150 Hz</td><td>the sweet spot: clean, and fine up to about 40–50 WPM</td></tr>
			<tr><td class="mono">20 ms</td><td class="mono">about 40 Hz</td><td>very narrow, but only for slow sending, about 10–15 WPM</td></tr>
		</tbody>
	</table>
	</div>
	<p>
		A well-shaped <Abbr t="CW" /> signal is 50–200 Hz wide, and the <Abbr t="IARU" /> Region 1 band plans limit signals in the <Abbr t="CW" /> segments to 200 Hz. The
		<i>shape</i> of the edge matters as much as its length: a smooth S-shaped curve is narrower than a straight ramp of the same length.
		Smoothing the edges is called <b>pulse shaping</b>. Older rigs do it with a key-click filter, modern ones in <Abbr t="DSP" />. The
		amplifiers after it must keep that shape: a linear (class AB) final does so on its own. An efficient class C final, which is fine for <Abbr t="CW" />
		(<a href="/learn/components#classes">Amplifier classes</a>), doesn’t copy a shape faithfully, so the keying is shaped in the stage that
		drives it, plus careful filtering (more in <a href="/learn/transmitters#cw-tx">The CW transmitter</a>).
	</p>
	<p>
		<Abbr t="CW" /> still has sidebands, because it is a kind of <Abbr t="AM" />: two small ones, one each side, that carry the on and off changes. A signal 120 Hz wide
		reaches about 60 Hz either side of its carrier. Without them you couldn’t tell a short dot from a long dash.
	</p>
	<Widget id="key-click-lab" title="Shape your keying" challenge="Complete all three missions.">
		<KeyClickLab />
	</Widget>
	<p class="small muted">The spectrum in the lab is in decibels: −20 <Abbr t="dB" /> is 100 times less power, −40 dB 10 000 times less (<a href="/learn/decibels">Decibels</a>).</p>
	<Callout kind="exam">
		<p>Rise and fall 4–6 ms. <Abbr t="CW" /> is 50–200 Hz wide, and the <Abbr t="IARU" /> limit in <Abbr t="CW" /> segments is 200 Hz. Rise time too short → key clicks.</p>
	</Callout>
	<Callout kind="warn">
		<p>Key clicks interfere with everyone near your frequency. Check the rise-time setting in your rig’s menu before you go on the air.</p>
	</Callout>
	<Drill title="Why “continuous” wave?" level="rabbit">
		<p>
			The very first transmitters made sparks. Each spark rang the antenna like a bell, sending a burst of waves that died away quickly and
			spread across a huge range of frequencies. <Abbr t="CW" /> was the improvement: a steady sine wave of constant strength for as long as the key is down.
		</p>
	</Drill>
	<Check qid="md-key-clicks" />
	<Check qid="md-rise-time" />
</Block>

<Block id="bits-symbols" title="Bits, symbols and baud" gist="A bit has two possible values; a symbol can have many. Baud counts symbols per second, and bit rate = baud × bits per symbol." ref="§11.3.2, 11.3.2.1">
	<Callout kind="analogy">
		<p>
			A torch can only be on or off, so each flash says one of two things: one <b>bit</b>. A lamp with four colours says one of four things per
			flash: two bits’ worth. With eight colours, three bits. Each flash, whatever its colour, is one <b>symbol</b>.
		</p>
	</Callout>
	<p>
		A <b>bit</b> has two possible values, 0 or 1. A <b>symbol</b> is one state of the signal (one tone, one phase, one level), and a mode may
		have 2, 4, 8 or more different symbols. Every doubling of the number of symbols adds one bit per symbol:
	</p>
	<div class="tablewrap">
	<table class="mini">
		<thead><tr><th>Different symbols</th><td>2</td><td>4</td><td>8</td><td>16</td></tr></thead>
		<tbody><tr><th>Bits per symbol</th><td>1</td><td>2</td><td>3</td><td>4</td></tr></tbody>
	</table>
	</div>
	<Formula block tex={'M = 2^{k}'} symbols={SYMBOL_COUNT} />
	<p>
		The <b>symbol rate</b> is counted in <b>baud</b> (symbols per second, named after the French telegraph pioneer Émile Baudot). The <b>bit
		rate</b> is counted in bits per second (bit/s). They are only equal when each symbol is a single bit:
	</p>
	<Formula block tex={'R_{\\text{bit}} = R_{\\text{sym}} \\times k'} symbols={RATE} />
	<ul>
		<li><Abbr t="PSK31" /> uses 2 symbols, so 1 bit each: 31.25 baud = 31.25 bit/s.</li>
		<li><Abbr t="FT8" /> uses 8 tones, so 3 bits each: 6.25 baud × 3 = 18.75 bit/s (and much of that is checking data).</li>
	</ul>
	<p>
		Text has to be turned into bits first, by a <b>code</b>. Morse gives common letters short patterns and rare letters long ones. <Abbr t="RTTY" /> uses a
		5-bit code for every character, the Baudot code (<Abbr t="ITA2" />). Computers use 8 bits or more per character; modern codes have room for
		every language and every emoji.
	</p>
	<p>One catch: sending symbols faster needs a wider signal. Speed always costs bandwidth.</p>
	<Widget id="symbol-packer" title="Pack bits into symbols" challenge="Complete all three missions.">
		<SymbolPacker />
	</Widget>
	<Callout kind="exam">
		<p>Baud = symbols per second. Bit rate = baud × bits per symbol. 4-<Abbr t="PSK" /> (2 bits per symbol) at 1 200 baud = 2 400 bit/s.</p>
	</Callout>
	<Drill title="CW speed in bits">
		<p>
			Morse timing is built from one unit, the length of a dot (a <b>dit</b>). A dit is 1 unit on and 1 off, a dash (dah) 3 on and 1 off.
			Between letters the off time stretches to 3 units in all, and between words to 7. Speeds are measured with a standard word that is exactly
			50 units long, gaps included. So at <i><Abbr t="WPM" /></i> words a minute you send 50 × WPM units a minute, and counting each unit as a bit:
		</p>
		<Formula block tex={'R_{\\text{bit}} = \\frac{\\text{WPM}}{1.2}'} symbols={CW_SPEED} label="bit/s" />
		<Formula block tex={'t_{\\text{dit}} = \\frac{1200}{\\text{WPM}}'} symbols={CW_SPEED} label="milliseconds" />
		<p>12 WPM is 12 ÷ 1.2 = 10 bit/s. At 20 WPM each dit lasts 1200 ÷ 20 = 60 ms.</p>
	</Drill>
	<Drill title="More symbols isn’t free" level="rabbit">
		<p>
			Squeeze more tones or phases into a signal and they sit closer together, so noise confuses one symbol with its neighbour more easily.
			Designers choose: a few symbols that are hard to mistake, or many symbols that carry more bits each.
		</p>
	</Drill>
	<Check qid="md-bitrate" />
	<Check qid="md-bit-symbol" />
</Block>

<Block id="digital-modes" title="RTTY, FT8 and PSK" gist="RTTY shifts between two tones, FT8 steps through eight, PSK flips the phase. Most are made by software as audio and sent through an SSB transmitter." ref="§11.9–11.11">
	<h3><Abbr t="RTTY" />: two tones</h3>
	<p>
		<Abbr t="RTTY" /> (radio teletype) is the second-oldest digital mode. Two operators type to each other live, so it is a <b>conversational</b>
		mode, and it is big in contests. It is <Abbr t="FSK" /> with two tones, <b>mark</b> and <b>space</b>, 170 Hz apart. It runs at 45.45 baud (usually just
		called 45 baud) using the 5-bit code plus start and stop units, about six characters a second, and takes 300–500 Hz. There is no error
		correction: a burst of noise prints the wrong letters, although having two tones helps a little against fading.
	</p>
	{@render fig(rttyFig)}
	<p>There are two ways to make the tones, with different designators:</p>
	<ul>
		<li>
			<b>Direct <Abbr t="FSK" /></b>: the transmitter’s own frequency jumps between the two values: <span class="mono">F1B</span> (F = frequency, 1 = digital
			with no subcarrier, B = telegraphy for a machine to read). For general data rather than text, <span class="mono">F1D</span>.
		</li>
		<li>
			<Abbr t="AFSK" />: software makes the two tones as <b>audio</b> and feeds them into the microphone input of an <Abbr t="SSB" /> transmitter. The tones
			are a subcarrier, so the designator is <span class="mono">J2B</span> (J = <Abbr t="SSB" />, 2 = digital on a subcarrier). Done well, it looks exactly
			the same on the air. <Abbr t="RTTY" /> by audio uses <Abbr t="LSB" /> by convention. Feed the tones into an <Abbr t="FM" /> transmitter instead and you get
			<span class="mono">F2B</span>, or <span class="mono">F2D</span> for data such as <b>packet radio</b> on 2 m (computers passing blocks
			of data to each other by radio, like a slow wireless network).
		</li>
	</ul>
	<h3><Abbr t="FT8" />: eight tones, fifteen seconds</h3>
	<p>
		<Abbr t="FT8" /> appeared in 2017. It is 8-tone <Abbr t="FSK" /> at 6.25 baud, with smoothly shaped edges (pulse shaping again), and each signal is only
		about 50 Hz wide, so dozens of them fit side by side in the 3 kHz slice one <Abbr t="SSB" /> receiver hears. Everyone transmits in fixed <b>15-second slots</b>
		(about 13 seconds of signal in each), so your computer clock must be right: <Abbr t="FT8" /> is <b>time-synced</b>, not conversational. Messages are tiny
		and fixed in format, about 13 characters: call signs, a locator, a signal report.
	</p>
	<p>
		<Abbr t="FT8" /> also uses <b>forward error correction</b> (<Abbr t="FEC" />): extra, carefully chosen checking data, nearly as much again as the
		message, so the receiver can repair damaged bits by itself.
	</p>
	<Callout kind="analogy">
		<p>
			In a crossword you can fill in a smudged letter without asking anyone, because the crossing words tell you what it must be. <Abbr t="FEC" /> works the
			same way, which is why <Abbr t="FT8" /> can decode signals too weak for you to hear.
		</p>
	</Callout>
	{@render fig(ft8Fig)}
	<p>
		<Abbr t="FT8" /> is made by a computer as audio and sent through a <Abbr t="USB" /> transmitter: <span class="mono">J2B</span> (or <span class="mono">J2D</span>).
		Too much audio drive widens the signal and splatters, just like over-modulated <Abbr t="AM" />.
	</p>
	<Callout kind="tip">
		<p>Check your computer’s clock before an <Abbr t="FT8" /> session. A couple of seconds out and nobody will decode you.</p>
	</Callout>
	<h3><Abbr t="PSK" />: flipping the phase</h3>
	<p>
		<Abbr t="PSK" /> keeps the strength and the frequency and makes the wave jump to a different point in its cycle (recall
		<a href="/learn/ac-signals#phase">Phase</a>). The simplest jump is 180°: the wave flips upside down. Two possible phases means two symbols,
		1 bit each: 2-<Abbr t="PSK" />, also called <Abbr t="BPSK" />. With four phases 90° apart you get 4-<Abbr t="PSK" /> (<Abbr t="QPSK" />), with 2 bits per symbol.
	</p>
	{@render fig(pskFig)}
	<p>
		<Abbr t="PSK31" /> is 2-<Abbr t="PSK" /> at 31.25 baud: a keyboard chat mode about 100 Hz wide or less, with no error correction (a 4-<Abbr t="PSK" /> version,
		<Abbr t="QPSK31" />, adds it). When the transmitter shifts its own phase it is <span class="mono">G1B</span> (G = phase modulation); made by software and
		sent through <Abbr t="USB" /> it is <span class="mono">J2B</span>. Sudden phase jumps splatter too, so the changes are smoothed.
	</p>
	<div class="tablewrap">
	<table class="feel">
		<thead><tr><th>Mode</th><th>Good at</th><th>Weak at</th></tr></thead>
		<tbody>
			<tr><td><Abbr t="RTTY" /></td><td>fast, live typing; contests</td><td>no error correction; 300–500 Hz wide</td></tr>
			<tr><td><Abbr t="FT8" /></td><td>signals too weak to hear; very narrow</td><td>slow; only short, fixed messages</td></tr>
			<tr><td><Abbr t="PSK31" /></td><td>very narrow live chat</td><td>no error correction</td></tr>
		</tbody>
	</table>
	</div>
	<Drill title="Fix it yourself, or ask again?">
		<p>
			There are two ways to beat errors. <b><Abbr t="FEC" /></b> sends extra data so the receiver can repair the damage itself (<Abbr t="FT8" /> does this; the old
			<Abbr t="AMTOR" /> mode could simply send every character twice). The other way is <b>check and resend</b>: packet radio adds a check
			number (<Abbr t="CRC" />) to each block, and the receiver asks for any damaged block again (<Abbr t="ARQ" />). That needs a two-way link
			but never prints rubbish.
		</p>
		<p class="small muted"><Abbr t="CRC" />, <Abbr t="ARQ" /> and <Abbr t="AMTOR" /> are not in the Irish syllabus, but they are in the <Abbr t="CEPT" /> one.</p>
	</Drill>
	<Drill title="Change amplitude and phase together" level="rabbit">
		<p>
			Combine several strengths with several phases and you get <Abbr t="QAM" />. With 16 combinations each symbol carries 4 bits. Wi-Fi and
			digital <Abbr t="TV" /> use far bigger versions of it.
		</p>
		<p class="small muted"><Abbr t="QAM" /> is in the <Abbr t="CEPT" /> syllabus, not the Irish one.</p>
	</Drill>
	<Drill title="FT8’s family" level="rabbit">
		<p>
			<Abbr t="FT8" /> has relatives built on the same ideas: <Abbr t="FT4" /> for fast contest contacts, low-power beacon modes such as <Abbr t="WSPR" /> for
			testing propagation, and specialist modes for bouncing signals off the Moon or the trails of meteors.
		</p>
	</Drill>
	<Check qid="md-ft8-facts" />
	<Check qid="md-psk-shift" />
</Block>

<Block id="spotter" title="Which mode is that?" gist="Every mode leaves a fingerprint on the waterfall: its width, its shape and whether a carrier line shows. Learn them, and the designators that name them." ref="§11.2, 11.5–11.12, 20.6">
	<p>Here is the whole module on one page:</p>
	<div class="tablewrap">
	<table class="feel">
		<thead><tr><th>Mode</th><th>What changes</th><th>Designator</th><th>Typical width</th><th>Where you meet it</th></tr></thead>
		<tbody>
			<tr><td><Abbr t="CW" /></td><td>carrier on and off</td><td class="mono">A1A</td><td class="mono">50–200 Hz</td><td><Abbr t="HF" />, <Abbr t="CW" /> segments</td></tr>
			<tr><td><Abbr t="RTTY" /></td><td>2 tones, 170 Hz apart</td><td class="mono">F1B · J2B</td><td class="mono">300–500 Hz</td><td><Abbr t="HF" /> data, contests</td></tr>
			<tr><td><Abbr t="FT8" /></td><td>8 tones</td><td class="mono">J2B · J2D</td><td class="mono">about 50 Hz</td><td><Abbr t="HF" />, weak signals</td></tr>
			<tr><td><Abbr t="PSK31" /></td><td>phase flips</td><td class="mono">G1B · J2B</td><td class="mono">about 100 Hz or less</td><td><Abbr t="HF" /> chat</td></tr>
			<tr><td><Abbr t="AM" /></td><td>amplitude</td><td class="mono">A3E</td><td class="mono">about 6 kHz</td><td>rare on amateur bands; aircraft</td></tr>
			<tr><td><Abbr t="SSB" /></td><td>one sideband, no carrier</td><td class="mono">J3E</td><td class="mono">about 2.7 kHz</td><td><Abbr t="HF" /> voice</td></tr>
			<tr><td><Abbr t="FM" /></td><td>frequency</td><td class="mono">F3E</td><td class="mono">11 kHz (2 m), 16 kHz (70 cm)</td><td><Abbr t="VHF" /> and <Abbr t="UHF" /> voice</td></tr>
		</tbody>
	</table>
	</div>
	<p>Data sent through an <Abbr t="FM" /> transmitter, such as packet radio, is <span class="mono">F2B</span> or <span class="mono">F2D</span>.</p>
	<h3>Decoding a designator</h3>
	<p class="small muted">A short recap (full tables in <a href="/learn/regulations#emissions">Emission designators</a>):</p>
	<div class="decoder">
		<div class="card">
			<p class="small muted">1st: how it is modulated</p>
			<p><b class="mono">A</b> amplitude, both sidebands</p>
			<p><b class="mono">J</b> single sideband, carrier suppressed</p>
			<p><b class="mono">F</b> frequency</p>
			<p><b class="mono">G</b> phase</p>
		</div>
		<div class="card">
			<p class="small muted">2nd: what does the modulating</p>
			<p><b class="mono">1</b> digital, no subcarrier</p>
			<p><b class="mono">2</b> digital, on an audio subcarrier (tones)</p>
			<p><b class="mono">3</b> analogue (a voice)</p>
		</div>
		<div class="card">
			<p class="small muted">3rd: what information</p>
			<p><b class="mono">A</b> telegraphy, read by ear</p>
			<p><b class="mono">B</b> telegraphy, received and decoded by a machine (the text may then be shown to a person)</p>
			<p><b class="mono">D</b> data</p>
			<p><b class="mono">E</b> telephony (voice)</p>
		</div>
	</div>
	<Callout kind="memory">
		<p>Last letter: <b>A</b> for the ear, <b>B</b> for a bot, <b>D</b> for data, <b>E</b> for speech.</p>
	</Callout>
	<h3>Fingerprints</h3>
	<ul>
		<li>A carrier line in the middle: <Abbr t="AM" />, <Abbr t="FM" /> or <Abbr t="CW" />.</li>
		<li>Mirror-image “wings” either side of a carrier: <Abbr t="AM" />.</li>
		<li>Everything on one side of the dial and no carrier: <Abbr t="SSB" />, <Abbr t="USB" /> if above, <Abbr t="LSB" /> if below.</li>
		<li>A wide comb of evenly spaced lines: <Abbr t="FM" />.</li>
		<li>Two parallel tracks, close together: <Abbr t="RTTY" />.</li>
		<li>Neat little blocks that all start and stop together: <Abbr t="FT8" />.</li>
		<li>One thin, steady double line: <Abbr t="PSK31" />.</li>
	</ul>
	<p class="small">Check the scale first: <Abbr t="CW" /> and data are measured in hertz, voice in kilohertz.</p>
	<Widget id="mode-spotter" title="Name that mode" challenge="Get 6 of 8 right first time in one round.">
		<ModeSpotter />
	</Widget>
	<p>
		There are many more modes than these: still pictures (<Abbr t="SSTV" />), packet radio networks, and digital voice systems such as
		<Abbr t="DMR" /> and System Fusion. They are not in the Irish exam syllabus, but you will see them on the bands.
	</p>
	<Callout kind="exam">
		<p>Learn these designators: A1A, J3E, A3E, F3E, F1B, F2B, J2B, F1D, F2D, J2D and G1B.</p>
	</Callout>
	<Check qid="md-spot-mode" />
	<Check qid="md-designators" />
</Block>

<style>
	.fig {
		display: flex;
		flex-direction: column;
		align-items: center;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.75rem;
		margin: 0.75rem 0;
	}
	.fig :global(svg) {
		max-width: 100%;
		height: auto;
	}
	.fig .wide,
	.fig .narrow {
		width: 100%;
		justify-content: center;
	}
	.fig .wide {
		display: flex;
	}
	.fig .narrow {
		display: none;
	}
	figcaption {
		font-size: 0.85rem;
		color: var(--muted);
		margin-top: 0.35rem;
		text-align: center;
	}
	.pair {
		display: grid;
		gap: 0.5rem;
	}
	.pair .fig {
		margin: 0.25rem 0 0.75rem;
	}
	.example {
		padding: 0.75rem 0.9rem;
		margin: 0.75rem 0;
	}
	.tablewrap {
		overflow-x: auto;
		max-width: 100%;
	}
	.feel td,
	.feel th {
		vertical-align: top;
	}
	.feel th {
		text-align: left;
	}
	.mini {
		font-size: 0.9rem;
	}
	.mini td,
	.mini th {
		text-align: center;
		padding: 0.2rem 0.6rem;
	}
	.mini th {
		text-align: left;
	}
	.decoder {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.6rem;
		margin: 0.75rem 0;
	}
	.decoder .card {
		padding: 0.6rem 0.8rem;
	}
	.decoder p {
		margin: 0 0 0.25rem;
	}
	@media (max-width: 640px) {
		.decoder {
			grid-template-columns: 1fr;
		}
	}
	/* below this width the wide figures shrink too far to read: show the phone layouts instead */
	@media (max-width: 700px) {
		.fig .wide {
			display: none;
		}
		.fig .narrow {
			display: flex;
		}
	}
</style>
