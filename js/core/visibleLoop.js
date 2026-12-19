/* Phase 9: a requestAnimationFrame loop that only runs while `host` is on screen and the tab is
   visible. `tick(dt)` gets milliseconds since the previous frame (capped at 48). Returns
   { start, stop, isRunning, dispose }. Callers decide whether to start at all (reduced motion,
   quality tier); nothing here loops when the element is offscreen. */
export function visibleLoop(host, tick) {
  let raf = 0;
  let last = 0;
  let onScreen = false;
  let wanted = false;

  const frame = (now) => {
    raf = 0;
    if (!onScreen || document.hidden || !wanted) return;
    const dt = last ? Math.min(48, now - last) : 16;
    last = now;
    tick(dt);
    raf = requestAnimationFrame(frame);
  };
  const run = () => {
    if (raf || !wanted || !onScreen || document.hidden) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  };
  const halt = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const io = new IntersectionObserver((entries) => {
    onScreen = entries.some((e) => e.isIntersecting);
    if (onScreen) run();
    else halt();
  });
  io.observe(host);
  const onVis = () => (document.hidden ? halt() : run());
  document.addEventListener("visibilitychange", onVis);

  return {
    start() {
      wanted = true;
      run();
    },
    stop() {
      wanted = false;
      halt();
    },
    isRunning: () => Boolean(raf),
    dispose() {
      wanted = false;
      halt();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    },
  };
}
