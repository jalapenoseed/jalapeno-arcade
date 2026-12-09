(() => {
  const records = CabinetRecords;
  const ids = games.map(entry => entry[0]);
  const params = new URLSearchParams(location.search);
  const selected = params.get('circuit');
  const count = id => Math.min(records.total(id), records.definitions[id][2]);
  const route = id => '?circuit=' + encodeURIComponent(id);
  function next(id) {
    const start = ids.indexOf(id) + 1;
    const order = ids.slice(start).concat(ids.slice(0,start));
    return order.find(key => count(key) < records.definitions[key][2]) || order[0];
  }
  if (!selected || !ids.includes(selected)) {
    const gold = ids.filter(id => count(id) === records.definitions[id][2]).length;
    const stamped = ids.filter(id => count(id) > 0).length;
    document.getElementById('circuitCount').textContent = stamped + ' / ' + ids.length + ' stamped · ' + gold + ' gold';
    const link = document.getElementById('startCircuit');
    link.href = route(ids.find(id => !count(id)) || next(ids.at(-1)));
    if (stamped) link.textContent = 'Continue circuit →';
    for (const btn of document.querySelectorAll('[data-filter]')) btn.addEventListener('click',decorate);
    function decorate() {
      document.querySelectorAll('#rack .card').forEach(card => {
        const id = card.dataset.game;
        if (!id || card.parentNode.classList.contains('cabinet-entry')) return;
        const box = document.createElement('article'), link = document.createElement('a');
        box.className = 'cabinet-entry';
        link.className = 'record-link';
        link.href = route(id);
        link.textContent = records.definitions[id][0] + '  ·  ' + count(id) + '/' + records.definitions[id][2] + '  →';
        card.replaceWith(box); box.append(card,link);
      });
    }
    decorate();
    window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
    return;
  }
  const [name, task, target] = records.definitions[selected];
  const info = games.find(g => g[0] === selected);
  const shell = document.getElementById('circuitPlayer');
  document.getElementById('lobby').hidden = true;
  document.getElementById('player').hidden = true;
  shell.hidden = false;
  document.title = name + ' · Seed Arcade';
  document.getElementById('circuitTitle').textContent = info[1];
  document.getElementById('challenge').textContent = task;
  const frame = document.getElementById('circuitFrame');
  frame.title = info[1];
  const mini = ['terra-cognita','lucky-seven-open'].includes(selected);
  const fullGame = document.getElementById('fullGame');
  fullGame.hidden = !mini;
  fullGame.href = 'games/' + selected + '/';
  const progress = document.getElementById('recordCount'), meter = document.getElementById('stampMeter');
  function update(record = count(selected)) {
    const n = Math.min(record,target);
    progress.textContent = n === target ? '★ Gold stamp' : n + ' / ' + target;
    meter.max = target; meter.value = n;
    document.getElementById('nextCabinet').href = route(next(selected));
  }
  update();
  const finishSprint = setupSprint(frame, selected);
  window.addEventListener('message',event => {
    if (event.origin === location.origin && event.source === frame.contentWindow &&
      event.data?.type === 'seed-arcade-score' && event.data.game === selected) { update(event.data.count); finishSprint(); }
  });
  frame.onload = () => { document.getElementById("sprint").disabled = false; frame.focus(); };
  frame.src = 'games/' + selected + '/' + (mini ? 'practice.html' : '?stamp=1');
})();
