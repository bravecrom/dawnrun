// 고정 타임스텝 루프: 물리는 항상 1/120초 단위로 진행 → 기기 주사율(60/90/120/144Hz)과 무관하게 동일한 판정.
export function createLoop(step, render, dt = 1 / 120) {
  let acc = 0, last = 0, raf = 0, running = false;
  function frame(t) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    let d = (t - last) / 1000;
    last = t;
    if (d > 0.1) d = 0.1; // 탭 전환 등으로 큰 지연이 와도 '죽음의 나선' 방지
    acc += d;
    let n = 0;
    // step 안에서 stop() 될 수 있다(질주 종료) → 남은 스텝·렌더를 건너뛴다
    while (running && acc >= dt && n < 12) { step(dt); acc -= dt; n++; }
    if (running) render();
  }
  return {
    start() { if (running) return; running = true; last = performance.now(); acc = 0; raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
    get running() { return running; },
  };
}
