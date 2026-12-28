// Granite Glow Curling Club — sound, all synthesized with WebAudio.
// No audio files: the ice rumble is filtered noise whose gain follows the
// stone's speed, granite clicks are short resonant pings, sweeping is a
// soft whoosh, and scoring gets a little two-note chime.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.iceGain = null;
    this.iceFilter = null;
    this.sweepGain = null;
    this.muted = false;
  }

  /** Browsers only allow audio after a gesture; call this on first input. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.context.destination);
    this.startIceLoop();
    this.startSweepLoop();
  }

  makeNoiseBuffer(seconds) {
    const rate = this.context.sampleRate;
    const buffer = this.context.createBuffer(1, rate * seconds, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  startIceLoop() {
    const source = this.context.createBufferSource();
    source.buffer = this.makeNoiseBuffer(2);
    source.loop = true;
    this.iceFilter = this.context.createBiquadFilter();
    this.iceFilter.type = 'lowpass';
    this.iceFilter.frequency.value = 420;
    this.iceGain = this.context.createGain();
    this.iceGain.gain.value = 0;
    source.connect(this.iceFilter).connect(this.iceGain).connect(this.master);
    source.start();
  }

  startSweepLoop() {
    const source = this.context.createBufferSource();
    source.buffer = this.makeNoiseBuffer(2);
    source.loop = true;
    source.playbackRate.value = 0.7;
    const band = this.context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1600;
    band.Q.value = 0.8;
    this.sweepGain = this.context.createGain();
    this.sweepGain.gain.value = 0;
    source.connect(band).connect(this.sweepGain).connect(this.master);
    source.start();
  }

  /** Call every frame with the fastest stone speed and the sweep state. */
  updateIce(speed, sweeping) {
    if (!this.context) return;
    const t = this.context.currentTime;
    const iceLevel = Math.min(0.22, speed / 1600);
    this.iceGain.gain.setTargetAtTime(iceLevel, t, 0.08);
    this.iceFilter.frequency.setTargetAtTime(300 + speed * 1.4, t, 0.1);
    this.sweepGain.gain.setTargetAtTime(sweeping ? 0.07 : 0, t, 0.06);
  }

  graniteClick(impactSpeed) {
    if (!this.context || impactSpeed < 12) return;
    const t = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180 + Math.min(700, impactSpeed * 2), t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.09);
    gain.gain.setValueAtTime(Math.min(0.5, impactSpeed / 420), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  releaseWhoosh() {
    if (!this.context) return;
    const t = this.context.currentTime;
    const source = this.context.createBufferSource();
    source.buffer = this.makeNoiseBuffer(0.4);
    const band = this.context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(500, t);
    band.frequency.exponentialRampToValueAtTime(1800, t + 0.25);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    source.connect(band).connect(gain).connect(this.master);
    source.start(t);
  }

  scoreChime(points) {
    if (!this.context) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const count = Math.min(notes.length, 1 + points);
    for (let i = 0; i < count; i++) {
      const t = this.context.currentTime + i * 0.13;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'triangle';
      osc.frequency.value = notes[i];
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.55);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.9;
    return this.muted;
  }
}
