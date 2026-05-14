/**
 * ReactivityTracker — punch/expander curve for dramatic dynamic range.
 * Low values gated toward 0 (quiet feels quieter).
 * High values pushed toward 1 (loud feels louder).
 */
export class ReactivityTracker {
  constructor() {
    this.bass  = 0;
    this.mid   = 0;
    this.high  = 0;
    this.beat  = 0;
    this.bassHistory = new Array(43).fill(0);
    this.historyIdx  = 0;
    this.lastBeatTime = 0;
  }

  _punch(v) {
    if (v < 0.08) return v * 0.25;
    return Math.pow(Math.max(0, (v - 0.08) / 0.92), 0.6);
  }

  update(analyser) {
    if (!analyser) { this.beat *= 0.9; return; }
    const d = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(d);

    let b = 0, m = 0, h = 0;
    for (let i = 1;   i < 8;   i++) b += d[i];
    for (let i = 8;   i < 60;  i++) m += d[i];
    for (let i = 60;  i < 200; i++) h += d[i];

    const rawB = b / (7   * 255);
    const rawM = m / (52  * 255);
    const rawH = h / (140 * 255);

    const atk = 0.85, rel = 0.045;
    const smoothB = rawB > this.bass ? this.bass + (rawB - this.bass) * atk : this.bass + (rawB - this.bass) * rel;
    const smoothM = rawM > this.mid  ? this.mid  + (rawM - this.mid)  * atk : this.mid  + (rawM - this.mid)  * rel;
    const smoothH = rawH > this.high ? this.high + (rawH - this.high) * atk : this.high + (rawH - this.high) * rel;

    this.bass = this._punch(smoothB);
    this.mid  = this._punch(smoothM);
    this.high = this._punch(smoothH);

    const avg = this.bassHistory.reduce((a, b) => a + b, 0) / this.bassHistory.length;
    const now = performance.now();
    if (rawB > avg * 1.3 && rawB > 0.22 && now - this.lastBeatTime > 200) {
      this.beat = 1.0;
      this.lastBeatTime = now;
    } else {
      this.beat *= 0.85;
    }
    this.bassHistory[this.historyIdx] = rawB;
    this.historyIdx = (this.historyIdx + 1) % this.bassHistory.length;
  }
}
