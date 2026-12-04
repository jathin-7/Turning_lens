/**
 * Zero-dependency synthesized Web Audio API sound engine for Turing Lens.
 * Generates subtle UI hover ticks, mechanical lock-in thuds, countdown pulses,
 * lens sweeps, and win/loss synth chords without any external audio assets.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.lastHoverAt = 0;
    this.introBus = null;
    this.introTimers = [];
  }

  _ensureContext() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.55;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  unlock() {
    this._ensureContext();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : 0.55,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  isMuted() {
    return this.muted;
  }

  /**
   * Subtle crystalline UI hover tick. Rate-limited to prevent audio spam.
   */
  playHoverTick() {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 45) return;
    this.lastHoverAt = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1650, t);
    osc.frequency.exponentialRampToValueAtTime(920, t + 0.022);

    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.028);
  }

  /**
   * Clean tactile selection blip for wagers, tabs, and setup controls.
   */
  playSelectBlip(pitchOffset = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    const base = 520 + pitchOffset * 90;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, t + 0.065);

    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.085);
  }

  /**
   * Heavy mechanical lock-in thud + precision relay click.
   */
  playLockInThud() {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;

    // 1. Sub-bass mechanical weight
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(145, t);
    subOsc.frequency.exponentialRampToValueAtTime(38, t + 0.19);

    subGain.gain.setValueAtTime(0.42, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(t);
    subOsc.stop(t + 0.24);

    // 2. Metallic latch transient
    const clickOsc = ctx.createOscillator();
    const clickFilter = ctx.createBiquadFilter();
    const clickGain = ctx.createGain();

    clickOsc.type = 'sawtooth';
    clickOsc.frequency.setValueAtTime(980, t);
    clickOsc.frequency.exponentialRampToValueAtTime(210, t + 0.045);

    clickFilter.type = 'bandpass';
    clickFilter.frequency.setValueAtTime(1400, t);
    clickFilter.Q.value = 2.4;

    clickGain.gain.setValueAtTime(0.22, t);
    clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);

    clickOsc.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(this.masterGain);
    clickOsc.start(t);
    clickOsc.stop(t + 0.06);
  }

  /**
   * Countdown tension pulse; sharpens and intensifies when urgent is true.
   */
  playTimerPulse(urgent = false) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = urgent ? 'sawtooth' : 'sine';
    const freq = urgent ? 880 : 440;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(urgent ? 580 : 320, t + 0.075);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(urgent ? 2600 : 1200, t);

    gain.gain.setValueAtTime(urgent ? 0.14 : 0.065, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.1);
  }

  /**
   * Forensic edge-detection filter toggle sweep.
   */
  playLensToggle(active) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(active ? 260 : 620, t);
    osc.frequency.exponentialRampToValueAtTime(active ? 780 : 220, t + 0.14);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(active ? 1100 : 800, t);
    filter.Q.value = 3.0;

    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.16);
  }

  /**
   * Subtle ping when inspecting a forensic beacon coordinate.
   */
  playBeaconPing() {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, t);
    osc.frequency.exponentialRampToValueAtTime(1560, t + 0.09);

    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.15);
  }

  /**
   * Win / Loss multi-voice synth chord on Forensic Reveal.
   */
  playRevealChord(isCorrect) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const notes = isCorrect
      ? [392.0, 493.88, 587.33, 783.99] // G major 7 shimmer
      : [196.0, 207.65, 277.18, 311.13]; // Tense minor second / diminished drop

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = isCorrect ? 'triangle' : 'sawtooth';
      const onset = t + idx * (isCorrect ? 0.045 : 0.02);
      osc.frequency.setValueAtTime(freq, onset);
      if (!isCorrect) {
        osc.frequency.linearRampToValueAtTime(freq * 0.94, onset + 0.45);
      }

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isCorrect ? 3200 : 1100, onset);
      filter.frequency.exponentialRampToValueAtTime(
        isCorrect ? 1400 : 420,
        onset + 0.55
      );

      gain.gain.setValueAtTime(0.0001, onset);
      gain.gain.linearRampToValueAtTime(isCorrect ? 0.11 : 0.085, onset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, onset + 0.68);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(onset);
      osc.stop(onset + 0.72);
    });
  }

  /**
   * Stops any in-flight Dolby intro soundscape cleanly on Skip.
   */
  stopDolbyIntroSequence() {
    this.introTimers.forEach((id) => clearTimeout(id));
    this.introTimers = [];

    if (this.introBus && this.ctx) {
      const t = this.ctx.currentTime;
      try {
        this.introBus.gain.cancelScheduledValues(t);
        this.introBus.gain.setTargetAtTime(0.0001, t, 0.04);
      } catch {
        // Ignore cleanup errors
      }
      const oldBus = this.introBus;
      this.introBus = null;
      setTimeout(() => {
        try {
          oldBus.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }, 250);
    }
  }

  /**
   * Synthesized 6.5-second Dolby Atmos / IMAX cinema soundscape (zero external assets).
   * - 0.0s–2.0s: Deep chest-rattling sub-bass sweep (35Hz -> 90Hz) + stereo shimmer
   * - 1.8s–3.8s: Crystalline prism ticks + mechanical camera shutter clicks
   * - 3.8s–5.5s: Massive brass/synth chord swell (C2+G2+D3+E3) + sub-drop impact
   * - 5.5s–6.5s: Warm spatial ambient tail
   */
  playDolbyIntroSequence() {
    this.stopDolbyIntroSequence();
    const ctx = this._ensureContext();
    if (!ctx) return;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(1.0, ctx.currentTime);
    bus.connect(this.masterGain);
    this.introBus = bus;

    const t = ctx.currentTime;

    // ------------------------------------------------------------------
    // PHASE 1 (0.0s - 2.0s): Sub-bass sweep (35Hz -> 90Hz) + stereo shimmer
    // ------------------------------------------------------------------
    const subSine = ctx.createOscillator();
    const subTri = ctx.createOscillator();
    const subFilter = ctx.createBiquadFilter();
    const subGain = ctx.createGain();

    subSine.type = 'sine';
    subSine.frequency.setValueAtTime(35, t);
    subSine.frequency.exponentialRampToValueAtTime(90, t + 2.05);

    subTri.type = 'triangle';
    subTri.frequency.setValueAtTime(70, t);
    subTri.frequency.exponentialRampToValueAtTime(180, t + 2.05);

    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(140, t);
    subFilter.frequency.exponentialRampToValueAtTime(340, t + 2.0);

    subGain.gain.setValueAtTime(0.001, t);
    subGain.gain.linearRampToValueAtTime(0.58, t + 0.55);
    subGain.gain.exponentialRampToValueAtTime(0.18, t + 2.2);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);

    subSine.connect(subFilter);
    subTri.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(bus);

    subSine.start(t);
    subTri.start(t);
    subSine.stop(t + 2.55);
    subTri.stop(t + 2.55);

    const shimmerOsc = ctx.createOscillator();
    const shimmerPan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const shimmerGain = ctx.createGain();

    shimmerOsc.type = 'sine';
    shimmerOsc.frequency.setValueAtTime(420, t + 0.15);
    shimmerOsc.frequency.exponentialRampToValueAtTime(960, t + 1.9);

    shimmerGain.gain.setValueAtTime(0.0001, t + 0.15);
    shimmerGain.gain.linearRampToValueAtTime(0.085, t + 0.8);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);

    if (shimmerPan) {
      shimmerPan.pan.setValueAtTime(-0.85, t + 0.15);
      shimmerPan.pan.linearRampToValueAtTime(0.85, t + 1.4);
      shimmerPan.pan.linearRampToValueAtTime(0, t + 2.0);
      shimmerOsc.connect(shimmerGain);
      shimmerGain.connect(shimmerPan);
      shimmerPan.connect(bus);
    } else {
      shimmerOsc.connect(shimmerGain);
      shimmerGain.connect(bus);
    }
    shimmerOsc.start(t + 0.15);
    shimmerOsc.stop(t + 2.15);

    // ------------------------------------------------------------------
    // PHASE 2 (1.8s - 3.8s): Crystalline prism ticks + shutter clicks + riser
    // ------------------------------------------------------------------
    const noiseLen = Math.floor(ctx.sampleRate * 0.055);
    const noiseBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const channel = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      channel[i] = (Math.random() * 2 - 1) * Math.exp(-i / (noiseLen * 0.28));
    }

    const shutterOffsets = [1.85, 2.18, 2.48, 2.82, 3.16, 3.48];
    shutterOffsets.forEach((offset, idx) => {
      const onset = t + offset;
      const panVal = idx % 2 === 0 ? -0.6 : 0.6;
      const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200 + idx * 320, onset);
      bp.Q.value = 1.8;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.24, onset);
      nGain.gain.exponentialRampToValueAtTime(0.001, onset + 0.05);

      noiseSrc.connect(bp);
      bp.connect(nGain);
      if (panner) {
        panner.pan.setValueAtTime(panVal, onset);
        nGain.connect(panner);
        panner.connect(bus);
      } else {
        nGain.connect(bus);
      }
      noiseSrc.start(onset);

      const tickOsc = ctx.createOscillator();
      const tickGain = ctx.createGain();
      tickOsc.type = 'sine';
      tickOsc.frequency.setValueAtTime(1480 + idx * 240, onset);
      tickOsc.frequency.exponentialRampToValueAtTime(920, onset + 0.08);
      tickGain.gain.setValueAtTime(0.085, onset);
      tickGain.gain.exponentialRampToValueAtTime(0.0001, onset + 0.09);

      tickOsc.connect(tickGain);
      if (panner) {
        tickGain.connect(panner);
      } else {
        tickGain.connect(bus);
      }
      tickOsc.start(onset);
      tickOsc.stop(onset + 0.1);
    });

    const riserOsc = ctx.createOscillator();
    const riserFilter = ctx.createBiquadFilter();
    const riserGain = ctx.createGain();

    riserOsc.type = 'sawtooth';
    riserOsc.frequency.setValueAtTime(110, t + 1.85);
    riserOsc.frequency.exponentialRampToValueAtTime(440, t + 3.78);

    riserFilter.type = 'bandpass';
    riserFilter.frequency.setValueAtTime(280, t + 1.85);
    riserFilter.frequency.exponentialRampToValueAtTime(2400, t + 3.78);
    riserFilter.Q.value = 2.8;

    riserGain.gain.setValueAtTime(0.0001, t + 1.85);
    riserGain.gain.linearRampToValueAtTime(0.16, t + 3.65);
    riserGain.gain.exponentialRampToValueAtTime(0.0001, t + 3.85);

    riserOsc.connect(riserFilter);
    riserFilter.connect(riserGain);
    riserGain.connect(bus);
    riserOsc.start(t + 1.85);
    riserOsc.stop(t + 3.88);

    // ------------------------------------------------------------------
    // PHASE 3 & 4 (3.8s - 6.5s): Sub-drop impact + Cinematic Chord Swell
    // ------------------------------------------------------------------
    const impactTime = t + 3.8;

    const dropOsc = ctx.createOscillator();
    const dropGain = ctx.createGain();
    dropOsc.type = 'sine';
    dropOsc.frequency.setValueAtTime(125, impactTime);
    dropOsc.frequency.exponentialRampToValueAtTime(32, impactTime + 0.9);
    dropGain.gain.setValueAtTime(0.72, impactTime);
    dropGain.gain.exponentialRampToValueAtTime(0.0001, impactTime + 1.2);

    dropOsc.connect(dropGain);
    dropGain.connect(bus);
    dropOsc.start(impactTime);
    dropOsc.stop(impactTime + 1.25);

    const chordVoices = [
      { freq: 65.41, type: 'sawtooth', pan: -0.45, gain: 0.14 },
      { freq: 98.0, type: 'sawtooth', pan: 0.45, gain: 0.12 },
      { freq: 146.83, type: 'triangle', pan: -0.7, gain: 0.11 },
      { freq: 164.81, type: 'sawtooth', pan: 0.7, gain: 0.1 },
      { freq: 392.0, type: 'sine', pan: 0.0, gain: 0.065 },
    ];

    const chordFilter = ctx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    chordFilter.frequency.setValueAtTime(260, impactTime);
    chordFilter.frequency.exponentialRampToValueAtTime(2900, impactTime + 0.55);
    chordFilter.frequency.exponentialRampToValueAtTime(750, impactTime + 2.55);
    chordFilter.Q.value = 1.4;
    chordFilter.connect(bus);

    chordVoices.forEach((voice) => {
      const osc = ctx.createOscillator();
      const vGain = ctx.createGain();
      const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

      osc.type = voice.type;
      osc.frequency.setValueAtTime(voice.freq, impactTime);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 9, impactTime);

      vGain.gain.setValueAtTime(0.0001, impactTime);
      vGain.gain.linearRampToValueAtTime(voice.gain, impactTime + 0.22);
      vGain.gain.exponentialRampToValueAtTime(voice.gain * 0.55, impactTime + 1.6);
      vGain.gain.exponentialRampToValueAtTime(0.0001, impactTime + 2.65);

      osc.connect(vGain);
      if (panner) {
        panner.pan.setValueAtTime(voice.pan, impactTime);
        vGain.connect(panner);
        panner.connect(chordFilter);
      } else {
        vGain.connect(chordFilter);
      }
      osc.start(impactTime);
      osc.stop(impactTime + 2.7);
    });
  }
}

export const soundEngine = new SoundEngine();
export default soundEngine;
