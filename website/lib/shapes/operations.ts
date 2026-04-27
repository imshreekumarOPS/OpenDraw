import * as Y from 'yjs';
import { Shape } from './types';

export function addShape(ydoc: Y.Doc, shape: Shape) {
  const shapes = ydoc.getArray('shapes');
  const shapeMap = new Y.Map();
  
  Object.entries(shape).forEach(([key, value]) => {
    shapeMap.set(key, value);
  });
  
  shapes.push([shapeMap]);
}

export function updateShape(ydoc: Y.Doc, shapeId: string, updates: Partial<Shape>) {
  const shapes = ydoc.getArray('shapes');
  
  for (let i = 0; i < shapes.length; i++) {
    const shapeMap = shapes.get(i) as Y.Map<unknown>;
    if (shapeMap.get('id') === shapeId) {
      ydoc.transact(() => {
        Object.entries(updates).forEach(([key, value]) => {
          shapeMap.set(key, value);
        });
      });
      break;
    }
  }
}

export function deleteShape(ydoc: Y.Doc, shapeId: string) {
  const shapes = ydoc.getArray('shapes');
  
  for (let i = 0; i < shapes.length; i++) {
    const shapeMap = shapes.get(i) as Y.Map<unknown>;
    if (shapeMap.get('id') === shapeId) {
      shapes.delete(i, 1);
      break;
    }
  }
}

export function getShapes(ydoc: Y.Doc): Shape[] {
  const shapes = ydoc.getArray('shapes');
  return shapes.toArray().map((s: unknown) => (s as Y.Map<unknown>).toJSON() as unknown as Shape);
}

export function clearCanvas(ydoc: Y.Doc) {
  const shapes = ydoc.getArray('shapes');
  ydoc.transact(() => {
    shapes.delete(0, shapes.length);
  });
}
