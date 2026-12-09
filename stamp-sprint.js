/* A sprint starts on the player's command and ends on the next scored action. */
function setupSprint(frame, selected) {
  const button = document.getElementById('sprint'), readout = document.getElementById('sprintReadout');
  const key = 'seed-arcade:sprint:1:' + selected;
  const format = ms => (ms / 1000).toFixed(1) + 's';
  let best = 0, running = false, elapsed = 0, segmentStart = null, interval;
  try { best = Math.max(0,Number(localStorage.getItem(key)) || 0); } catch {}
  function time() { return elapsed + (segmentStart === null ? 0 : performance.now() - segmentStart); }
  function tick() { readout.textContent = format(time()); }
  function visibility() {
    if (!running) return;
    elapsed = time();
    segmentStart = document.hidden ? null : performance.now();
    tick();
  }
  document.addEventListener('visibilitychange', visibility);
  readout.textContent = best ? 'Best ' + format(best) : '';
  button.onclick = () => {
    running = !running;
    clearInterval(interval);
    elapsed = 0; segmentStart = running ? performance.now() : null;
    if (running) { button.textContent = 'Cancel sprint'; tick(); interval = setInterval(tick,100); frame.focus(); }
    else { button.textContent = 'Time a stamp'; readout.textContent = best ? 'Best ' + format(best) : ''; }
  };
  return () => {
    if (!running) return;
    const result = Math.max(1, Math.round(time()));
    running = false; clearInterval(interval);
    const improved = !best || result < best;
    if (improved) { best = result; try {localStorage.setItem(key,String(best));} catch {} }
    readout.textContent = format(result) + (improved ? ' · Best' : ' · Best '+format(best));
    button.textContent = 'Race again';
  };
}
