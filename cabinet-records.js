/* Cabinet challenges are earned by gameplay and shared with the arcade on this origin. */
(() => {
  const definitions = {
    'pepper-pinball': ['Secret sauce', 'Knock an ingredient into the pot.', 4],
    'fishing-frenzy': ['Creel keeper', 'Land a fish and bring it to the creel.', 3],
    'klaus': ['Signed and sealed', 'Deliver a letter to a marked window.', 5],
    'lucky-seven-open': ['Bank shot', 'Sink the coin on the arcade practice green.', 3],
    'terra-cognita': ['Field correspondent', 'Identify a place from its geographic clues.', 5],
    'noir-palace-casino': ['In the black', 'Finish a table round with a net gain in play chips.', 3],
    'beamwright': ['First light', 'Light every receiver and finish a bench.', 3],
    'yolk-flip': ['Sunny side', 'Land an intact turnover in Flip School.', 3],
    'murchison-hill': ['Bottom of the hill', 'Finish a timed downhill split.', 3],
    'brangus-ropin': ['Two wraps and a hooey', 'Rope a calf and tie it for a legal time.', 3],
    'goldwing': ['Home with honey', 'Carry pollen back to the hive.', 4],
    'penny-pusher': ['Into the tray', 'Push a piece off the shelf into the payout tray.', 5],
    'boso86': ['Street style', 'Land and bank a scoring combo.', 3],
    'drifters-quest': ['First spoils', 'Win an encounter and collect the spoils.', 3],
    'backfire': ['Safe passage', 'Reach a civilian and rescue them from the fire.', 3],
    'zero-day': ['Clean landing', 'Bank a trick combo without bailing.', 3],
    'last-cell': ['Orb runner', 'Collect a neural orb in a lobe.', 5]
  };
  const prefix = 'seed-arcade:record:1:';
  const game = location.pathname.match(/\/games\/([^/]+)/)?.[1];
  const memory = {};
  function total(id) {
    let saved = 0;
    try { saved = Number(localStorage.getItem(prefix + id)) || 0; } catch {}
    return Math.max(memory[id] || 0, saved);
  }
  function score(units = 1) {
    if (!definitions[game] || !Number.isSafeInteger(units) || units < 1) return;
    const previous = total(game), count = previous + units;
    memory[game] = count;
    try { localStorage.setItem(prefix + game, String(count)); } catch {}
    if (parent !== window) parent.postMessage({type:'seed-arcade-score', game, count}, location.origin);
    const [title,,target] = definitions[game];
    if (previous >= target || (previous > 0 && count < target)) return;
    let toast = document.getElementById('seed-record-toast');
    if (!toast) {
      toast = document.createElement('aside');
      toast.id = 'seed-record-toast';
      toast.setAttribute('role','status');
      toast.style.cssText = 'position:fixed;left:50%;top:max(10%,env(safe-area-inset-top));transform:translateX(-50%);z-index:99999;background:#15221ff5;color:#f8f3df;border:1px solid #e8c477;border-radius:8px;padding:9px 16px;box-shadow:0 4px 24px #0008;font:600 14px/1.35 system-ui;text-align:center;pointer-events:none;max-width:90vw;width:max-content';

    }
    const surface = document.querySelector('dialog[open]') || document.body;
    if (toast.parentNode !== surface) surface.append(toast);
    toast.textContent = title + ' · ' + (count >= target ? 'Gold stamp' : 'First stamp');
    toast.hidden = false;
    clearTimeout(toast.hideTimer);
    toast.hideTimer = setTimeout(() => toast.hidden = true, 2400);
  }
  window.CabinetRecords = {definitions, total, score, circuit: new URLSearchParams(location.search).get('stamp') === '1'};
})();
