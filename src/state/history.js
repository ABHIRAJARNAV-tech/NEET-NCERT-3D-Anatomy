// Undo / Redo History Manager for NCERT 3D Anatomy Atlas
// Uses a registered snapshot adapter so modules remain decoupled and testable.

const MAX_HISTORY = 40;
const undoStack = [];
const redoStack = [];
const listeners = new Set();

let adapter = null;
let isApplying = false;

function emit() {
  const info = getHistoryState();
  listeners.forEach(cb => cb(info));
}

export function registerHistoryAdapter(nextAdapter) {
  adapter = nextAdapter;
}

export function subscribeHistory(cb) {
  listeners.add(cb);
  cb(getHistoryState());
  return () => listeners.delete(cb);
}

export function getHistoryState() {
  return {
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    undoLabel: undoStack.length > 0 ? undoStack[undoStack.length - 1].label : '',
    redoLabel: redoStack.length > 0 ? redoStack[redoStack.length - 1].label : '',
    undoCount: undoStack.length,
    redoCount: redoStack.length
  };
}

export function captureSnapshot() {
  if (!adapter?.capture) return null;
  return adapter.capture();
}

export function isApplyingHistory() {
  return isApplying;
}

// Call BEFORE mutating state with a human-readable label (e.g., "Color Ribs & Spine").
export function recordAction(label, explicitBefore = null) {
  if (isApplying || !adapter?.capture) return;
  const before = explicitBefore ?? adapter.capture();
  if (!before) return;

  undoStack.push({ label, snapshot: before });
  if (undoStack.length > MAX_HISTORY) {
    undoStack.shift();
  }
  // A fresh user action invalidates the redo branch.
  redoStack.length = 0;
  emit();
}

export function undo() {
  if (!adapter?.apply || !adapter?.capture || undoStack.length === 0) return false;
  const entry = undoStack.pop();
  const current = adapter.capture();

  isApplying = true;
  try {
    adapter.apply(entry.snapshot);
    if (current) redoStack.push({ label: entry.label, snapshot: current });
  } finally {
    isApplying = false;
  }
  emit();
  return true;
}

export function redo() {
  if (!adapter?.apply || !adapter?.capture || redoStack.length === 0) return false;
  const entry = redoStack.pop();
  const current = adapter.capture();

  isApplying = true;
  try {
    adapter.apply(entry.snapshot);
    if (current) undoStack.push({ label: entry.label, snapshot: current });
  } finally {
    isApplying = false;
  }
  emit();
  return true;
}

export function clearHistory() {
  undoStack.length = 0;
  redoStack.length = 0;
  emit();
}

export function initHistoryShortcuts() {
  const onKeyDown = e => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;

    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;

    const key = e.key.toLowerCase();
    if (key === 'z' && !e.shiftKey) {
      if (undoStack.length > 0) {
        e.preventDefault();
        undo();
      }
    } else if ((key === 'z' && e.shiftKey) || key === 'y') {
      if (redoStack.length > 0) {
        e.preventDefault();
        redo();
      }
    }
  };
  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}
