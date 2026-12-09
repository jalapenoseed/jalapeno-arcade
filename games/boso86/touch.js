/* The bike uses the same action bindings for touch and keyboard. */
(() => {
  if (!matchMedia('(any-pointer:coarse)').matches && !navigator.maxTouchPoints) return;
  const dock = document.createElement('nav');
  dock.className = 'ride-pad';
  dock.setAttribute('aria-label','Ride controls');
  document.body.append(dock);
  const groups = [
    ['nav', [['↑','ArrowUp','Previous option'],['↓','ArrowDown','Next option'],['←','ArrowLeft','Previous'],['→','ArrowRight','Next'],['OK','Enter','Confirm'],['Back','Escape','Go back']]],
    ['ride', [['◀','ArrowLeft','Steer left'],['▶','ArrowRight','Steer right'],['Brake','ArrowDown','Brake'],['Gas','ArrowUp','Accelerate'],['Drift','ShiftLeft','Drift'],['Boost','Space','Boost'],['Wheelie','KeyI','Wheelie'],['Punch','KeyJ','Punch'],['Kick','KeyK','Kick'],['Pause','Escape','Pause']]]
  ];
  const active = new Map();
  function key(type,code) { window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true})); }
  function release(id) {
    const b = active.get(id);
    if (!b) return;
    active.delete(id);
    if (![...active.values()].includes(b)) { b.classList.remove('held'); key('keyup',b.dataset.code); }
  }
  for (const [name,keys] of groups) {
    const panel = document.createElement('div'); panel.dataset.pad = name; dock.append(panel);
    for (const [label,code,description] of keys) {
      const b = document.createElement('button'); b.textContent = label; b.dataset.code=code; b.setAttribute('aria-label',description);panel.append(b);
      b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); active.set(e.pointerId,b); b.classList.add('held');key('keydown',code); };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => release(e.pointerId);
      b.onclick = e => { if (e.detail===0) { key('keydown',code); key('keyup',code); } };
    }
  }
  function clear() { for (const id of [...active.keys()]) release(id); }
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  let current;
  function sync() {
    const mode = window.BOSO?.scene === 'race' && !window.BOSO?.paused ? 'ride':'nav';
    if(mode!==current){clear();current=mode;for(const panel of dock.children)panel.hidden=panel.dataset.pad!==mode}
    requestAnimationFrame(sync);
  }
  sync();
})();
