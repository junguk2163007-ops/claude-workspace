// 소리는 파일 없이 Web Audio로 합성한다.
let ctx = null;
let muted = false;
let lastCoin = 0;

export const setMuted = (m) => { muted = m; };

// 브라우저는 손가락이 닿은 뒤에야 소리를 허락한다.
export function unlockAudio() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}

function tone(freq, delay, length, volume, type = 'triangle') {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length);
}

export const sounds = {
  coin() { // 은행·가게: 작은 짤랑 (너무 자주 울리지 않게)
    if (!ctx || ctx.currentTime - lastCoin < 0.12) return;
    lastCoin = ctx.currentTime;
    tone(1568, 0, 0.09, 0.04);
    tone(2093, 0.05, 0.14, 0.035);
  },
  payday() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.22, 0.08)); },
  build() { tone(160, 0, 0.18, 0.16, 'square'); tone(523, 0.1, 0.2, 0.07); },
  goal() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 0.09)); },
  no() { tone(180, 0, 0.14, 0.07, 'sawtooth'); },
};
