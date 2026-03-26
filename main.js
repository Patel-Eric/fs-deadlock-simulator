/**
 * main.js
 * Entry point — initialise all UI panels on DOM ready.
 */

document.addEventListener('DOMContentLoaded', () => {
  renderTree();
  renderProcList();
  drawRAG();
  addLog('System initialised — select a file and lock it to a process.');
});
