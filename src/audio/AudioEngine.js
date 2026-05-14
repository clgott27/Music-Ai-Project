import { VIBES } from '../data/vibes.js';

export class AudioEngine {
  constructor() {
    this.ctx        = null;
    this.source     = null;
    this.buffer     = null;
    this.analyser   = null;
    this.nodes      = {};
    this.startedAt  = 0;
    this.pausedAt   = 0;
    this.isPaused   = false;
    this.isFileMode = false;
    this.pitchLock  = false;
    this.onEnded    = null;
    this.live       = { ...VIBES.neutral.audio };
    this.trackName  = 'OFFLINE';
  }

  async initFromFile(file) {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const ab = await file.arrayBuffer();
    this.buffer = await this.ctx.decodeAudioData(ab);
    this.isFileMode = true;
    this._buildGraph(false);
    this._playBuffer(0);
    this.trackName = file.name.slice(0, 14).toUpperCase();
  }

  async initFromMic() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.source = this.ctx.createMediaStreamSource(stream);
    this.isFileMode = false;
    this._buildGraph(true);
    this.trackName = 'LIVE MIC';
  }

  _buildGraph(micMode = false) {
    const ctx = this.ctx;

    this.nodes.highpass = ctx.createBiquadFilter();
    this.nodes.highpass.type = 'highpass';

    this.nodes.lowpass = ctx.createBiquadFilter();
    this.nodes.lowpass.type = 'lowpass';

    this.nodes.bassEQ = ctx.createBiquadFilter();
    this.nodes.bassEQ.type = 'lowshelf';
    this.nodes.bassEQ.frequency.value = 200;

    this.nodes.midEQ = ctx.createBiquadFilter();
    this.nodes.midEQ.type = 'peaking';
    this.nodes.midEQ.frequency.value = 1000;
    this.nodes.midEQ.Q.value = 1;

    this.nodes.highEQ = ctx.createBiquadFilter();
    this.nodes.highEQ.type = 'highshelf';
    this.nodes.highEQ.frequency.value = 4000;

    this.nodes.distortion = ctx.createWaveShaper();
    this.nodes.distortion.oversample = '4x';

    this.nodes.compressor = ctx.createDynamicsCompressor();
    this.nodes.compressor.threshold.value = -24;
    this.nodes.compressor.ratio.value = 1;
    this.nodes.compressor.attack.value = 0.003;
    this.nodes.compressor.release.value = 0.25;

    this.nodes.reverb = ctx.createConvolver();
    this.nodes.reverb.buffer = this._makeIR(3.0, 2.5);

    this.nodes.reverbWet = ctx.createGain();
    this.nodes.reverbWet.gain.value = 0;

    this.nodes.reverbDry = ctx.createGain();
    this.nodes.reverbDry.gain.value = 1;

    this.nodes.vinylGain = ctx.createGain();
    this.nodes.vinylGain.gain.value = 0;
    this._createVinylNoise();

    this.nodes.master = ctx.createGain();
    this.nodes.master.gain.value = micMode ? 0 : 0.9;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.75;

    // Signal chain
    this.nodes.highpass.connect(this.nodes.lowpass);
    this.nodes.lowpass.connect(this.nodes.bassEQ);
    this.nodes.bassEQ.connect(this.nodes.midEQ);
    this.nodes.midEQ.connect(this.nodes.highEQ);
    this.nodes.highEQ.connect(this.nodes.distortion);
    this.nodes.distortion.connect(this.nodes.compressor);
    this.nodes.compressor.connect(this.nodes.reverbDry);
    this.nodes.compressor.connect(this.nodes.reverb);
    this.nodes.reverb.connect(this.nodes.reverbWet);
    this.nodes.reverbDry.connect(this.nodes.master);
    this.nodes.reverbWet.connect(this.nodes.master);
    this.nodes.vinylNoise.connect(this.nodes.vinylGain);
    this.nodes.vinylGain.connect(this.nodes.master);
    this.nodes.master.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    if (micMode) this.source.connect(this.nodes.highpass);
    this._applyLive();
  }

  _playBuffer(offset = 0) {
    if (!this.buffer) return;
    if (this.source && this.source.stop) {
      try { this.source.stop(); } catch (_) {}
      try { this.source.disconnect(); } catch (_) {}
    }
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffer;
    const tempo = this.live.tempo;
    src.playbackRate.value = tempo;
    if (this.pitchLock && tempo !== 1.0 && src.detune !== undefined) {
      src.detune.value = -1200 * (Math.log(tempo) / Math.log(2));
    }
    src.connect(this.nodes.highpass);
    src.onended = () => { if (!this.isPaused && this.onEnded) this.onEnded(); };
    src.start(0, offset);
    this.source = src;
    this.startedAt = this.ctx.currentTime - offset;
    this.pausedAt = 0;
    this.isPaused = false;
  }

  pause() {
    if (!this.isFileMode || !this.source) return;
    this.pausedAt = this.ctx.currentTime - this.startedAt;
    try { this.source.stop(); } catch (_) {}
    this.isPaused = true;
  }

  resume() {
    if (this.isFileMode && this.isPaused) this._playBuffer(this.pausedAt);
  }

  togglePlayback() {
    if (!this.isFileMode) return;
    this.isPaused ? this.resume() : this.pause();
  }

  applyVibe(name) {
    const v = VIBES[name];
    if (!v) return;
    this.live = { ...v.audio };
    this.pitchLock = v.pitchLock;
    this._applyLive(true);
  }

  setParam(k, v) {
    if (!(k in this.live)) return;
    const oldTempo = this.live.tempo;
    this.live[k] = v;
    this._applyLive(k === 'tempo' && oldTempo !== v);
  }

  setPitchLock(locked) {
    this.pitchLock = locked;
    if (this.isFileMode && this.source && !this.isPaused) {
      const pos = this.ctx.currentTime - this.startedAt;
      this._playBuffer(pos);
    }
  }

  getAnalyser() { return this.analyser; }

  resumeCtx() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _applyLive(restart = false) {
    if (!this.ctx) return;
    const a = this.live, t = this.ctx.currentTime, r = 0.15;
    this.nodes.highpass.frequency.setTargetAtTime(a.highpass, t, r);
    this.nodes.lowpass.frequency.setTargetAtTime(a.lowpass, t, r);
    this.nodes.bassEQ.gain.setTargetAtTime(a.bassGain, t, r);
    this.nodes.midEQ.gain.setTargetAtTime(a.midGain, t, r);
    this.nodes.highEQ.gain.setTargetAtTime(a.highGain, t, r);
    this.nodes.reverbWet.gain.setTargetAtTime(a.reverbWet, t, r);
    this.nodes.reverbDry.gain.setTargetAtTime(1 - a.reverbWet * 0.5, t, r);
    this.nodes.vinylGain.gain.setTargetAtTime(a.vinyl, t, r);
    this.nodes.distortion.curve = this._distCurve(a.distortion);
    this.nodes.compressor.threshold.setTargetAtTime(-24 - a.compression * 20, t, r);
    this.nodes.compressor.ratio.setTargetAtTime(1 + a.compression * 10, t, r);

    if (restart && this.isFileMode && this.source && !this.isPaused) {
      const pos = this.ctx.currentTime - this.startedAt;
      this.nodes.master.gain.setTargetAtTime(0, t, 0.02);
      setTimeout(() => {
        this._playBuffer(pos);
        this.nodes.master.gain.setTargetAtTime(0.9, this.ctx.currentTime, 0.05);
      }, 60);
    }
  }

  _makeIR(dur, decay) {
    const rate = this.ctx.sampleRate, len = rate * dur;
    const imp = this.ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = imp.getChannelData(c);
      for (let i = 0; i < len; i++)
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return imp;
  }

  _distCurve(amt) {
    const n = 2048, c = new Float32Array(n), k = amt * 100;
    if (amt < 0.001) {
      for (let i = 0; i < n; i++) c[i] = (i * 2) / n - 1;
      return c;
    }
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      c[i] = ((3 + k) * x * 20 * Math.PI / 180) / (Math.PI + k * Math.abs(x));
    }
    return c;
  }

  _createVinylNoise() {
    const size = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < size; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.96300 * b1 + w * 0.2965164;
      b2 = 0.57000 * b2 + w * 1.0526913;
      let p = b0 + b1 + b2 + w * 0.1848;
      if (Math.random() < 0.0008) p += (Math.random() - 0.5) * 4;
      d[i] = p * 0.08;
    }
    const n = this.ctx.createBufferSource();
    n.buffer = buf; n.loop = true; n.start();
    this.nodes.vinylNoise = n;
  }
}
