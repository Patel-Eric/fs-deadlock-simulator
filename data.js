/**
 * data.js
 * Initial state: file system tree and process list.
 */

const PROC_COLORS = [
  '#185FA5', '#3B6D11', '#854F0B',
  '#993556', '#533AB7', '#0F6E56'
];

/* Mutable globals — all modules share these references */
let fsTree = {
  id: 'root', name: 'root', type: 'dir', open: true, locked: null,
  children: [
    {
      id: 'f1', name: 'documents', type: 'dir', open: true, locked: null,
      children: [
        { id: 'f2', name: 'report.pdf',  type: 'file', locked: null },
        { id: 'f3', name: 'data.csv',    type: 'file', locked: null },
      ]
    },
    {
      id: 'f4', name: 'system', type: 'dir', open: false, locked: null,
      children: [
        { id: 'f5', name: 'config.sys',  type: 'file', locked: null },
        { id: 'f6', name: 'kernel.bin',  type: 'file', locked: null },
      ]
    },
    {
      id: 'f7', name: 'temp', type: 'dir', open: true, locked: null,
      children: [
        { id: 'f8', name: 'cache.tmp',   type: 'file', locked: null },
      ]
    }
  ]
};

let processes = [
  { id: 1, name: 'P1', color: PROC_COLORS[0], locks: [], waiting: null },
  { id: 2, name: 'P2', color: PROC_COLORS[1], locks: [], waiting: null },
  { id: 3, name: 'P3', color: PROC_COLORS[2], locks: [], waiting: null },
];

let selectedNode  = null;   // id of selected file/dir
let selectedProcId = null;  // id of selected process
let deadlockNodes  = [];    // file ids involved in deadlock
let pidCtr = 4;
let fidCtr = 100;

let logLines = [];

/** Append a message to the on-screen log */
function addLog(msg, cls = '') {
  logLines.unshift(`<span class="${cls}">${msg}</span>`);
  if (logLines.length > 30) logLines.pop();
  document.getElementById('log').innerHTML = logLines.join('<br>');
}
