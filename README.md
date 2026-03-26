# File System Explorer + Deadlock Detector

An interactive OS & Data Structures simulation built with vanilla HTML, CSS, and JavaScript.

## Concepts covered

| Module | OS concept | Data structure |
|--------|-----------|----------------|
| File system | Inodes, directories, file locking | N-ary tree |
| Processes | PCB, lock ownership, wait states | Array / linked list |
| Deadlock | Circular wait, victim selection | Directed graph (RAG) |
| Detection | DFS cycle finding | Stack (recursion) |

## File structure

```
fs_deadlock/
├── index.html   — markup & layout
├── style.css    — theming, dark-mode, components
├── data.js      — shared mutable state (fsTree, processes, globals)
├── fs.js        — file tree traversal, lock/unlock, render
├── processes.js — process spawn, kill, render
├── deadlock.js  — cycle detection (DFS), simulate, resolve
├── rag.js       — Resource Allocation Graph canvas renderer
└── main.js      — DOMContentLoaded bootstrap
```

## How to run

Open `index.html` in any modern browser — no build step required.

## How to use

1. **Select a file** in the left tree panel (click a file row).  
2. **Choose a process** from the dropdown.  
3. Click **Lock file** — the file is assigned to that process.  
4. Try locking the same file with a *different* process — it enters a *waiting* state.  
5. Create a circular wait manually or press **Simulate deadlock**.  
6. Click **Run detection** — the DFS algorithm highlights the cycle in red on the RAG.  
7. Click **Resolve deadlock** to terminate the victim process and break the cycle.

## Algorithm: cycle detection

The deadlock detector models the system as a **Resource Allocation Graph (RAG)**:

- **Process node** → **File node** : process holds the file (assignment edge)  
- **File node** → **Process node** : process is waiting for the file (request edge)

A cycle in this graph implies deadlock. The detector uses iterative DFS with a
recursion-stack set:

```
for each unvisited process P:
  DFS(P):
    mark P visited + in-stack
    if P.waiting:
      holder = file[P.waiting].locked_by
      if holder not visited → recurse
      elif holder in-stack → CYCLE FOUND
    unmark P from stack
```

Victim selection picks the process in the cycle with the fewest held locks
(minimum rollback cost).
