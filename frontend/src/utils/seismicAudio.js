/**
 * Procedural Web Audio API seismic ambient rumble & status feedback synthesizer.
 * Zero external audio files needed; strictly user-initiated on toggle.
 */
class SeismicAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.oscLow = null;
    this.oscSub = null;
    this.lfo = null;
    this.enabled = false;
    this.currentLevel = 1;
  }

  ensureContext() {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);

      this.oscLow = this.ctx.createOscillator();
      this.oscLow.type = 'sine';
      this.oscLow.frequency.value = 44;

      this.oscSub = this.ctx.createOscillator();
      this.oscSub.type = 'triangle';
      this.oscSub.frequency.value = 68;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 115;

      this.lfo = this.ctx.createOscillator();
      this.lfo.frequency.value = 0.6;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 10;
      this.lfo.connect(lfoGain);
      lfoGain.connect(this.oscLow.frequency);

      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.35;

      this.oscLow.connect(filter);
      this.oscSub.connect(subGain);
      subGain.connect(filter);
      filter.connect(this.masterGain);

      this.oscLow.start();
      this.oscSub.start();
      this.lfo.start();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  setEnabled(nextEnabled, level = 1) {
    this.enabled = nextEnabled;
    this.currentLevel = level;
    if (!nextEnabled) {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return false;
    }
    if (!this.ensureContext()) return false;
    this.updateForLevel(level, true);
    return true;
  }

  updateForLevel(level = 1, playChime = false) {
    this.currentLevel = level;
    if (!this.enabled || !this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const gainByLevel = { 1: 0.03, 2: 0.055, 3: 0.085, 4: 0.13 };
    const freqByLevel = { 1: 38, 2: 44, 3: 52, 4: 60 };
    const lfoRateByLevel = { 1: 0.3, 2: 0.7, 3: 1.5, 4: 2.8 };

    this.masterGain.gain.setTargetAtTime(gainByLevel[level] || 0.04, t, 0.18);
    this.oscLow.frequency.setTargetAtTime(freqByLevel[level] || 44, t, 0.2);
    this.lfo.frequency.setTargetAtTime(lfoRateByLevel[level] || 0.6, t, 0.2);

    if (playChime) {
      this.playTelemetryPulse(level);
    }
  }

  playTelemetryPulse(level = 1) {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = level >= 4 ? 'sawtooth' : 'sine';
    const baseFreq = level >= 4 ? 440 : level === 3 ? 330 : 260;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * (level >= 4 ? 1.25 : 0.9), t + 0.16);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(level >= 4 ? 0.07 : 0.04, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  }
}

export const seismicAudio = new SeismicAudioEngine();
