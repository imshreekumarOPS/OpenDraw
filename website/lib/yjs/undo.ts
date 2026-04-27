import * as Y from 'yjs';

export function createUndoManager(ydoc: Y.Doc) {
  const shapes = ydoc.getArray('shapes');
  const undoManager = new Y.UndoManager(shapes, {
    trackedOrigins: new Set([null]), // Track all changes by default
  });
  
  return undoManager;
}
