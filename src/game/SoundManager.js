/**
 * Procedural Web Audio sound effects manager.
 * Unlocks automatically on the first user gesture.
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    const unlock = () => {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  #tone({ type = 'triangle', startFreq = 440, endFreq = 220, duration = 0.12, gain = 0.12 }) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const vol = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    vol.gain.setValueAtTime(gain, now);
    vol.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(vol);
    vol.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playAttack(chargeRatio = 0) {
    const pitchBoost = 1 + chargeRatio * 0.45;
    this.#tone({
      type: 'sawtooth',
      startFreq: 260 * pitchBoost,
      endFreq: 95,
      duration: 0.14 + chargeRatio * 0.08,
      gain: 0.08 + chargeRatio * 0.05,
    });
  }

  playHit(isHeavy = false, isCharged = false) {
    this.#tone({
      type: isCharged ? 'square' : 'triangle',
      startFreq: isHeavy ? 140 : 210,
      endFreq: isHeavy ? 55 : 85,
      duration: isCharged ? 0.18 : 0.11,
      gain: isCharged ? 0.14 : 0.1,
    });
  }

  playChainHit() {
    this.#tone({
      type: 'triangle',
      startFreq: 320,
      endFreq: 140,
      duration: 0.09,
      gain: 0.09,
    });
  }

  playHazardKO(type = 'pit') {
    if (type === 'lava') {
      this.#tone({ type: 'sawtooth', startFreq: 190, endFreq: 55, duration: 0.35, gain: 0.12 });
      this.#tone({ type: 'triangle', startFreq: 520, endFreq: 180, duration: 0.25, gain: 0.06 });
    } else {
      this.#tone({ type: 'sine', startFreq: 380, endFreq: 90, duration: 0.28, gain: 0.12 });
    }
  }

  playWaveStart() {
    this.#tone({ type: 'triangle', startFreq: 330, endFreq: 440, duration: 0.18, gain: 0.08 });
  }

  playLevelComplete() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.#tone({ type: 'triangle', startFreq: freq, endFreq: freq, duration: 0.22, gain: 0.09 });
      }, i * 95);
    });
  }
}
