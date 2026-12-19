//Storage.js
const STORAGE_KEY = "chimney_dropper_best_v1";

export function loadBestScore() {
    try{
        const saved = localStorage.getItem(STORAGE_KEY);
        const parsed = Number.parseInt(saved || "O", 10);
        return Number.isFinite(parsed) && parsed > 0 ? parsed :0;
    }  catch{
        return 0;
    }
}
 export function saveBestScore(value) {
    try{
        localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
        // lol
    }
 }
//Sound.js
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }
   playTone(freq, endFreq, duration, type = "triangle", gainPeak = 0.12)
  {
    const audio = this.ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain  = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq , now);
    if (endFreq !== null){
        osc.frequency.exponentialRampToValueAtTime(Math.max(40 , endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now)
    osc.stop(now+duration + 0.02);
  } 
  drop() {
    this.playTone(520,210,0.14,"sine",0.1);
  }

  score(combo) {
    const boost = Math.min(combo - 1 , 8) * 55;
    this.playTone(580 + boost, 880+boost, 0.18,"triangle", 0.13);
  }
  miss() {
    this.playTone(210,85,0.25,"sawtooth",0.11);
  }
}                         