/**
 * rag.js
 * Draws the Resource Allocation Graph on a <canvas>.
 *
 * Conventions:
 *   Circles   = processes
 *   Rectangles = file resources (only those actively locked or waited on)
 *   Solid arrow   process → file  : process holds the file
 *   Dashed arrow  file → process  : process is waiting for the file
 *   Red highlight : nodes/edges involved in a detected deadlock cycle
 */

function drawRAG() {
  const canvas = document.getElementById('rag-canvas');
  const W = canvas.offsetWidth || 640;
  canvas.width  = W;
  canvas.height = 200;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, 200);

  /* ── Theme colours ──────────────────────────────────── */
  const dark      = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const textColor = dark ? '#c2c0b6' : '#3d3d3a';
  const mutedColor= dark ? '#6a6a62' : '#9a9a92';

  /* ── Collect only "active" file nodes ───────────────── */
  const activeFiles = allFiles().filter(f =>
    f.locked || processes.some(p => p.waiting === f.id)
  );

  const pCount = processes.length;
  const fCount = activeFiles.length;
  if (pCount === 0) return;

  /* ── Position nodes ─────────────────────────────────── */
  const margin   = 50;
  const usableW  = W - margin * 2;

  const procY = 65;
  const fileY = 155;

  const pGap = pCount > 1 ? usableW / (pCount - 1) : 0;
  const fGap = fCount > 1 ? usableW / (fCount - 1) : 0;

  const pX = processes.map((_, i) =>
    pCount === 1 ? W / 2 : margin + i * pGap
  );
  const fX = activeFiles.map((_, j) =>
    fCount === 0 ? 0 :
    fCount === 1 ? W / 2 : margin + j * fGap
  );

  /* ── Helper: draw arrow ─────────────────────────────── */
  function drawArrow(x1, y1, x2, y2, color, dashed) {
    ctx.beginPath();
    ctx.setLineDash(dashed ? [5, 4] : []);
    ctx.strokeStyle = color;
    ctx.lineWidth   = 1.5;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    /* Arrowhead */
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 9 * Math.cos(angle - 0.38), y2 - 9 * Math.sin(angle - 0.38));
    ctx.lineTo(x2 - 9 * Math.cos(angle + 0.38), y2 - 9 * Math.sin(angle + 0.38));
    ctx.closePath();
    ctx.fill();
  }

  /* ── Draw edges ─────────────────────────────────────── */
  processes.forEach((p, i) => {
    /* Held-lock edges: process → file (solid) */
    p.locks.forEach(lid => {
      const j = activeFiles.findIndex(f => f.id === lid);
      if (j < 0) return;
      const inDead = deadlockNodes.includes(lid);
      drawArrow(pX[i], procY + 20, fX[j], fileY - 15,
        inDead ? '#E24B4A' : p.color, false);
    });

    /* Wait edges: file → process (dashed) */
    if (p.waiting) {
      const j = activeFiles.findIndex(f => f.id === p.waiting);
      if (j < 0) return;
      const inDead = deadlockNodes.includes(p.waiting);
      drawArrow(fX[j], fileY + 15, pX[i], procY + 20,
        inDead ? '#E24B4A' : mutedColor, true);
    }
  });

  /* ── Draw process nodes (circles) ───────────────────── */
  processes.forEach((p, i) => {
    const inCycle = p.locks.some(l => deadlockNodes.includes(l)) ||
                    (p.waiting && deadlockNodes.includes(p.waiting));

    ctx.beginPath();
    ctx.arc(pX[i], procY, 20, 0, Math.PI * 2);
    ctx.fillStyle   = inCycle
      ? (dark ? '#2e1010' : '#FCEBEB')
      : (dark ? '#0c1e30' : '#E6F1FB');
    ctx.fill();
    ctx.strokeStyle = inCycle ? '#E24B4A' : p.color;
    ctx.lineWidth   = inCycle ? 2 : 1.5;
    ctx.stroke();

    ctx.fillStyle   = inCycle ? '#E24B4A' : p.color;
    ctx.font        = '500 12px ' + (getComputedStyle(document.body).fontFamily || 'system-ui');
    ctx.textAlign   = 'center';
    ctx.textBaseline= 'middle';
    ctx.fillText(p.name, pX[i], procY);
  });

  /* ── Draw file resource nodes (rounded rects) ───────── */
  activeFiles.forEach((f, j) => {
    const inDead = deadlockNodes.includes(f.id);
    const rw = 52, rh = 28, rx = fX[j] - rw / 2, ry = fileY - rh / 2;

    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 5);
    ctx.fillStyle   = inDead
      ? (dark ? '#2e1010' : '#FCEBEB')
      : (dark ? '#1a2e10' : '#EAF3DE');
    ctx.fill();
    ctx.strokeStyle = inDead ? '#E24B4A' : '#639922';
    ctx.lineWidth   = inDead ? 2 : 1;
    ctx.stroke();

    ctx.fillStyle   = inDead ? '#E24B4A' : '#3B6D11';
    ctx.font        = '11px ' + (getComputedStyle(document.body).fontFamily || 'system-ui');
    ctx.textAlign   = 'center';
    ctx.textBaseline= 'middle';
    const label = f.name.length > 8 ? f.name.slice(0, 7) + '…' : f.name;
    ctx.fillText(label, fX[j], fileY);
  });

  /* ── Legend ─────────────────────────────────────────── */
  ctx.setLineDash([]);
  ctx.fillStyle   = mutedColor;
  ctx.font        = '11px ' + (getComputedStyle(document.body).fontFamily || 'system-ui');
  ctx.textAlign   = 'center';
  ctx.textBaseline= 'top';
  ctx.fillText('━━ holds lock     - - - waiting for', W / 2, 185);
}

/* Redraw on window resize */
window.addEventListener('resize', drawRAG);
