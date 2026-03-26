/**
 * processes.js
 * Process creation, termination, rendering, and selection.
 */

/** Return the process whose id matches the dropdown */
function getSelectedProc() {
  const id = parseInt(document.getElementById('proc-sel').value);
  return processes.find(p => p.id === id) || null;
}

/** Highlight a process row and track selectedProcId */
function selectProc(id) {
  selectedProcId = id;
  renderProcList();
}

/** Rebuild the process list UI + stats + dropdown */
function renderProcList() {
  /* Dropdown */
  const sel = document.getElementById('proc-sel');
  const prev = sel.value;
  sel.innerHTML = processes.map(p =>
    `<option value="${p.id}">${p.name}</option>`
  ).join('');
  if (prev) sel.value = prev;

  /* Process rows */
  document.getElementById('proc-list').innerHTML = processes.map(p => {
    const lockNames = p.locks
      .map(lid => { const n = findNode(lid); return n ? n.name : '?'; })
      .join(', ') || '—';

    const waitName = p.waiting
      ? (() => { const n = findNode(p.waiting); return n ? n.name : '?'; })()
      : null;

    const isSelected = selectedProcId === p.id;
    const outline = isSelected
      ? `outline: 1.5px solid ${p.color}; outline-offset: 1px;`
      : '';

    return `
      <div class="proc-row" onclick="selectProc(${p.id})" style="${outline}">
        <div class="proc-dot" style="background:${p.color}"></div>
        <span class="proc-name">${p.name}</span>
        <span class="proc-locks">holds: ${lockNames}</span>
        ${waitName
          ? `<span class="badge waiting">waiting: ${waitName}</span>`
          : ''}
      </div>`;
  }).join('');

  /* Stats */
  document.getElementById('stat-procs').textContent = processes.length;
  document.getElementById('stat-locks').textContent = allFiles().filter(f => f.locked).length;
  document.getElementById('stat-wait').textContent  = processes.filter(p => p.waiting).length;
}

/** Spawn a new process (max 6) */
function addProcess() {
  if (processes.length >= 6) { addLog('Maximum 6 processes', 'warn'); return; }
  const id = pidCtr++;
  processes.push({
    id,
    name:    'P' + id,
    color:   PROC_COLORS[(id - 1) % PROC_COLORS.length],
    locks:   [],
    waiting: null,
  });
  addLog(`Process P${id} started`);
  renderProcList();
  drawRAG();
}

/** Kill the currently selected process and release its locks */
function killSelected() {
  const proc = getSelectedProc();
  if (!proc) { addLog('No process selected', 'warn'); return; }

  /* Release held locks */
  proc.locks.forEach(lid => {
    const n = findNode(lid);
    if (n) n.locked = null;
  });
  /* Unblock processes that were waiting on this proc's files */
  processes.forEach(p => {
    if (p.waiting && proc.locks.includes(p.waiting)) p.waiting = null;
  });

  processes = processes.filter(p => p.id !== proc.id);
  selectedProcId = null;
  deadlockNodes  = [];
  addLog(`Killed ${proc.name}`, 'warn');

  renderTree();
  renderProcList();
  drawRAG();
}
