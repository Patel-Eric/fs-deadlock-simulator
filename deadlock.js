/**
 * deadlock.js
 * Deadlock detection via DFS cycle-finding on the
 * Resource Allocation Graph (RAG).
 *
 * Nodes:
 *   - Process nodes  (circles)  — P1, P2 …
 *   - Resource nodes (rectangles) — locked files
 *
 * Edges:
 *   - Assignment edge : file → process  (process holds file)
 *   - Request edge    : process → file  (process waiting for file)
 *
 * A cycle in the RAG ⟹ deadlock.
 */

/**
 * Perform DFS to find a cycle.
 * Returns array of process ids forming the cycle, or [].
 */
function findCycle() {
  const visited  = {};
  const recStack = {};
  const path     = [];

  function dfs(pid) {
    visited[pid]  = true;
    recStack[pid] = true;
    path.push(pid);

    const proc = processes.find(p => p.id === pid);
    if (proc && proc.waiting) {
      const waitNode = findNode(proc.waiting);
      if (waitNode && waitNode.locked) {
        const holderId = waitNode.locked;
        if (!visited[holderId]) {
          const result = dfs(holderId);
          if (result.length) return result;
        } else if (recStack[holderId]) {
          /* Cycle found — slice out only the cycle portion */
          return [...path.slice(path.indexOf(holderId))];
        }
      }
    }

    recStack[pid] = false;
    path.pop();
    return [];
  }

  for (const p of processes) {
    if (!visited[p.id]) {
      const result = dfs(p.id);
      if (result.length) return result;
    }
  }
  return [];
}

/** Load a classic two-process deadlock scenario */
function simulateDeadlock() {
  releaseAll();

  const files = allFiles();
  if (files.length < 2 || processes.length < 2) {
    addLog('Need at least 2 files and 2 processes', 'warn');
    return;
  }

  const [f1, f2] = files;
  const [p1, p2] = processes;

  f1.locked = p1.id; p1.locks = [f1.id];
  f2.locked = p2.id; p2.locks = [f2.id];
  p1.waiting = f2.id;
  p2.waiting = f1.id;

  addLog('Deadlock scenario: P1 ⟷ P2 circular wait loaded', 'warn');
  deadlockNodes = [];
  renderTree();
  renderProcList();
  drawRAG();
}

/** Run cycle detection and update UI */
function detectDeadlock() {
  const cycle   = findCycle();
  const resEl   = document.getElementById('dl-result');

  if (cycle.length > 0) {
    /* Collect file ids involved in the cycle */
    deadlockNodes = [];
    cycle.forEach(pid => {
      const p = processes.find(x => x.id === pid);
      if (p) {
        p.locks.forEach(l => deadlockNodes.push(l));
        if (p.waiting) deadlockNodes.push(p.waiting);
      }
    });

    const names = cycle
      .map(id => (processes.find(p => p.id === id) || { name: '?' }).name)
      .join(' → ');

    resEl.className   = 'result deadlock';
    resEl.textContent = `Deadlock detected! Circular wait: ${names} → (back to start)`;
    addLog(`DEADLOCK: ${names}`, 'err');
  } else {
    deadlockNodes     = [];
    resEl.className   = 'result safe';
    resEl.textContent = 'System is in a safe state — no deadlock detected.';
    addLog('Safe state confirmed', 'ok');
  }

  renderTree();
  drawRAG();
}

/** Resolve deadlock by terminating the last process in the cycle (victim selection) */
function resolveDeadlock() {
  const cycle = findCycle();

  if (!cycle.length) {
    addLog('No deadlock to resolve', 'ok');
    return;
  }

  /* Pick the victim: process with fewest locks (least rollback cost) */
  const cycleProcs = cycle
    .map(id => processes.find(p => p.id === id))
    .filter(Boolean);

  cycleProcs.sort((a, b) => a.locks.length - b.locks.length);
  const victim = cycleProcs[0];

  /* Release victim's locks and unblock waiters */
  victim.locks.forEach(lid => {
    const n = findNode(lid);
    if (n) n.locked = null;
  });
  processes.forEach(p => {
    if (p.waiting && victim.locks.includes(p.waiting)) p.waiting = null;
  });
  victim.locks   = [];
  victim.waiting = null;
  processes = processes.filter(p => p.id !== victim.id);

  deadlockNodes = [];

  const resEl       = document.getElementById('dl-result');
  resEl.className   = 'result safe';
  resEl.textContent = `Deadlock resolved — terminated ${victim.name} (victim process).`;
  addLog(`Resolved: killed ${victim.name} (victim selection)`, 'ok');

  renderTree();
  renderProcList();
  drawRAG();
}

/** Hard reset — restore initial state */
function resetAll() {
  processes = [
    { id: 1, name: 'P1', color: PROC_COLORS[0], locks: [], waiting: null },
    { id: 2, name: 'P2', color: PROC_COLORS[1], locks: [], waiting: null },
    { id: 3, name: 'P3', color: PROC_COLORS[2], locks: [], waiting: null },
  ];
  pidCtr = 4;
  allFiles().forEach(f => f.locked = null);
  deadlockNodes  = [];
  selectedProcId = null;

  const resEl       = document.getElementById('dl-result');
  resEl.className   = 'result idle';
  resEl.textContent = 'No analysis run yet — click Run detection.';

  logLines = [];
  document.getElementById('log').innerHTML = '';
  addLog('System reset');

  renderTree();
  renderProcList();
  drawRAG();
}
