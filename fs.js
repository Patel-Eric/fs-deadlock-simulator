/**
 * fs.js
 * File system tree: traversal, rendering, lock badges.
 */

/** Find a node by id using DFS */
function findNode(id, node = fsTree) {
  if (node.id === id) return node;
  if (node.children) {
    for (const child of node.children) {
      const result = findNode(id, child);
      if (result) return result;
    }
  }
  return null;
}

/** Collect all file-type nodes in the tree */
function allFiles(node = fsTree, arr = []) {
  if (node.type === 'file') arr.push(node);
  if (node.children) node.children.forEach(c => allFiles(c, arr));
  return arr;
}

/** Collect every node (dirs + files) */
function allNodes(node = fsTree, arr = []) {
  arr.push(node);
  if (node.children) node.children.forEach(c => allNodes(c, arr));
  return arr;
}

/** Render the full file tree into #fs-tree */
function renderTree() {
  document.getElementById('fs-tree').innerHTML = buildTreeHTML(fsTree, 0);
}

/** Recursively build tree HTML */
function buildTreeHTML(node, depth) {
  const isSelected = selectedNode === node.id;
  const proc       = node.locked ? processes.find(p => p.id === node.locked) : null;
  const isDead     = node.locked && deadlockNodes.includes(node.id);

  let cls = 'tree-node';
  if (isSelected)   cls += ' selected';
  else if (isDead)  cls += ' locked-deadlock';
  else if (proc)    cls += ' locked-safe';

  const icon = node.type === 'dir' ? (node.open ? '▾' : '▸') : '·';

  const badge = proc
    ? `<span class="badge ${isDead ? 'deadlk' : 'safe'}">${proc.name}</span>`
    : '';

  let html = `
    <div class="${cls}"
         onclick="selectNode('${node.id}')"
         style="padding-left:${8 + depth * 16}px">
      <span class="tree-icon">${icon}</span>
      <span class="tree-name">${node.name}</span>
      ${badge}
    </div>`;

  if (node.type === 'dir' && node.open && node.children) {
    node.children.forEach(child => { html += buildTreeHTML(child, depth + 1); });
  }
  return html;
}

/** Handle click on a tree row */
function selectNode(id) {
  const node = findNode(id);
  if (!node) return;
  if (node.type === 'dir') node.open = !node.open;
  selectedNode = id;
  renderTree();
}

/** Lock the selected file for the selected process */
function lockSelected() {
  if (!selectedNode) { addLog('Select a file first', 'warn'); return; }
  const node = findNode(selectedNode);
  if (!node || node.type === 'dir') { addLog('Select a file (not a folder)', 'warn'); return; }
  const proc = getSelectedProc();
  if (!proc) { addLog('No process selected', 'warn'); return; }

  if (node.locked === proc.id) {
    addLog(`${proc.name} already holds ${node.name}`, 'warn');
    return;
  }
  if (node.locked) {
    const holder = processes.find(p => p.id === node.locked);
    proc.waiting = node.id;
    addLog(`${proc.name} waiting for ${node.name} (held by ${holder ? holder.name : '?'})`, 'warn');
  } else {
    node.locked = proc.id;
    proc.locks.push(node.id);
    proc.waiting = null;
    addLog(`${proc.name} locked ${node.name}`, 'ok');
  }

  deadlockNodes = [];
  renderTree();
  renderProcList();
  drawRAG();
}

/** Release the lock on the selected file */
function unlockSelected() {
  if (!selectedNode) { addLog('Select a file first', 'warn'); return; }
  const node = findNode(selectedNode);
  if (!node || !node.locked) { addLog('File is not locked', 'warn'); return; }

  const holder = processes.find(p => p.id === node.locked);
  if (holder) holder.locks = holder.locks.filter(l => l !== node.id);
  node.locked = null;
  processes.forEach(p => { if (p.waiting === node.id) p.waiting = null; });

  addLog(`Unlocked ${node.name}`, 'ok');
  deadlockNodes = [];
  renderTree();
  renderProcList();
  drawRAG();
}

/** Add a random file to a random directory */
function addFile() {
  const names = ['notes.txt','index.js','style.css','image.png',
                 'log.txt','schema.sql','readme.md','app.py','data.json'];
  const name   = names[Math.floor(Math.random() * names.length)];
  const dirs   = allNodes().filter(n => n.type === 'dir');
  const parent = dirs[Math.floor(Math.random() * dirs.length)];
  if (!parent.children) parent.children = [];
  parent.children.push({ id: 'f' + fidCtr++, name, type: 'file', locked: null });
  parent.open = true;
  addLog(`Created ${name} in /${parent.name}`);
  renderTree();
}

/** Release all locks and clear waiting states */
function releaseAll() {
  allFiles().forEach(f => f.locked = null);
  processes.forEach(p => { p.locks = []; p.waiting = null; });
  deadlockNodes = [];
  addLog('All locks released');
  renderTree();
  renderProcList();
  drawRAG();
}
