// 효과음은 WebAudio 로 즉석 합성 → 오디오 파일 0바이트.
let ac = null;
let on = true;
const lastAt = {};

export function setSound(v) { on = v; }
export const soundOn = () => on;

function ctx() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { on = false; }
  }
  return ac;
}

// 모바일 브라우저는 첫 터치 이후에만 소리를 허용한다.
// iOS 는 'interrupted'(전화·잠금 후) 상태도 있고, 무음 버퍼를 한 번 재생해야 확실히 풀린다.
let primed = false;
export function unlockAudio() {
  const c = on && ctx();
  if (!c) return;
  if (c.state !== 'running') c.resume().catch(() => {});
  if (!primed) {
    primed = true;
    try { const src = c.createBufferSource(); src.buffer = c.createBuffer(1, 1, 22050); src.connect(c.destination); src.start(0); } catch { /* noop */ }
  }
}

function tone(name, freq, dur, type, vol, slide = 0, gap = 0) {
  if (!on) return;
  const c = ctx();
  if (!c || c.state !== 'running') return;
  const now = c.currentTime;
  if (gap && lastAt[name] && now - lastAt[name] < gap) return; // 연속 재생 제한
  lastAt[name] = now;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, now);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + dur);
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g).connect(c.destination);
  o.start(now);
  o.stop(now + dur);
}

export const sfx = {
  jump: () => tone('jump', 520, 0.12, 'square', 0.035, 300),
  coin: () => tone('coin', 1320, 0.07, 'triangle', 0.03, 0, 0.04),
  rune: () => tone('rune', 880, 0.05, 'triangle', 0.02, 0, 0.05),
  hit: () => tone('hit', 160, 0.25, 'sawtooth', 0.07, -100),
  smash: () => tone('smash', 240, 0.18, 'square', 0.05, -150, 0.05),
  item: () => tone('item', 660, 0.14, 'triangle', 0.05, 400),
  heal: () => tone('heal', 700, 0.2, 'sine', 0.05, 300),
  relay: () => tone('relay', 440, 0.4, 'square', 0.05, 440),
  clear: () => tone('clear', 523, 0.5, 'triangle', 0.06, 520),
  ui: () => tone('ui', 900, 0.04, 'triangle', 0.025),
  gacha: () => tone('gacha', 300, 0.6, 'triangle', 0.05, 900),
  riser: () => tone('riser', 180, 1.0, 'sawtooth', 0.022, 540), // 소환 빛기둥 충전
  chime: (f = 880) => tone('chime' + f, f, 0.55, 'triangle', 0.05), // 등급 공개 — f 를 바꿔 화음
  anvil: (f = 1000) => tone('anvil' + f, f, 0.16, 'square', 0.035, -f * 0.6), // 강화 망치
};
