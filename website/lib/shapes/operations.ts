import * as Y from 'yjs';
import { Shape, ArrowShape } from './types';
import { getPointFromBinding } from '../utils/binding';
import { nanoid } from 'nanoid';

/**
 * Recursively find a shape by ID in a Y.Array (including nested groups)
 * and perform an action on its Y.Map.
 */
function findShapeMap(
  array: Y.Array<any>, 
  shapeId: string, 
  action: (map: Y.Map<any>, index: number, parent: Y.Array<any>) => void
): boolean {
  for (let i = 0; i < array.length; i++) {
    const sMap = array.get(i) as Y.Map<any>;
    if (sMap.get('id') === shapeId) {
      action(sMap, i, array);
      return true;
    }
    const children = sMap.get('children');
    if (children instanceof Y.Array) {
      if (findShapeMap(children, shapeId, action)) return true;
    }
  }
  return false;
}

export function addShape(ydoc: Y.Doc, shape: Shape) {
  const shapes = ydoc.getArray('shapes');
  const shapeMap = new Y.Map();
  
  Object.entries(shape).forEach(([key, value]) => {
    if (key === 'children' && Array.isArray(value)) {
      const childrenArray = new Y.Array();
      value.forEach(child => {
        const childMap = new Y.Map();
        Object.entries(child).forEach(([ck, cv]) => {
          if (ck === 'children' && Array.isArray(cv)) {
            // Support nested groups during addShape
            const subChildren = new Y.Array();
            cv.forEach(sc => {
              const scMap = new Y.Map();
              Object.entries(sc).forEach(([sck, scv]) => scMap.set(sck, scv));
              subChildren.push([scMap]);
            });
            childMap.set(ck, subChildren);
          } else {
            childMap.set(ck, cv);
          }
        });
        childrenArray.push([childMap]);
      });
      shapeMap.set(key, childrenArray);
    } else {
      shapeMap.set(key, value);
    }
  });
  
  shapes.push([shapeMap]);
}

export function updateShape(ydoc: Y.Doc, shapeId: string, updates: Partial<Shape>) {
  const shapes = ydoc.getArray('shapes');
  
  findShapeMap(shapes, shapeId, (shapeMap) => {
    ydoc.transact(() => {
      Object.entries(updates).forEach(([key, value]) => {
        shapeMap.set(key, value);
      });
    });
  });
}

export function deleteShape(ydoc: Y.Doc, shapeId: string) {
  const shapes = ydoc.getArray('shapes');
  findShapeMap(shapes, shapeId, (map, index, parent) => {
    parent.delete(index, 1);
  });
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

export function updateBoundArrows(ydoc: Y.Doc, shapeId: string, updatedShape: Shape) {
  const shapes = ydoc.getArray('shapes');
  const updateArrowsInArray = (array: Y.Array<any>) => {
    for (let i = 0; i < array.length; i++) {
      const sMap = array.get(i) as Y.Map<unknown>;
      const s = sMap.toJSON() as Shape;
      
      if (s.type === 'arrow') {
        let changed = false;
        const points = [...s.points] as [number, number, number, number];
        
        if (s.startBinding?.shapeId === shapeId) {
          const p = getPointFromBinding(s.startBinding, updatedShape);
          points[0] = p.x;
          points[1] = p.y;
          changed = true;
        }
        
        if (s.endBinding?.shapeId === shapeId) {
          const p = getPointFromBinding(s.endBinding, updatedShape);
          points[2] = p.x;
          points[3] = p.y;
          changed = true;
        }
        
        if (changed) {
          sMap.set('points', points);
        }
      } else if (s.type === 'group') {
        const children = sMap.get('children');
        if (children instanceof Y.Array) {
          updateArrowsInArray(children);
        }
      }
    }
  };

  ydoc.transact(() => {
    updateArrowsInArray(shapes);
  });
}

export function groupShapes(ydoc: Y.Doc, shapeIds: string[], userId: string) {
  const shapes = ydoc.getArray('shapes');
  
  let targetArray: Y.Array<any> | null = null;
  let targetIndices: number[] = [];
  let targetMaps: Y.Map<any>[] = [];

  const findParent = (array: Y.Array<any>) => {
    let found: {map: Y.Map<any>, index: number}[] = [];
    for (let i = 0; i < array.length; i++) {
      const sMap = array.get(i) as Y.Map<any>;
      if (shapeIds.includes(sMap.get('id'))) {
        found.push({map: sMap, index: i});
      }
      const children = sMap.get('children');
      if (children instanceof Y.Array) {
        findParent(children);
      }
    }
    if (found.length === shapeIds.length) {
      targetArray = array;
      targetIndices = found.map(f => f.index);
      targetMaps = found.map(f => f.map);
    }
  };

  findParent(shapes);

  if (!targetArray || targetMaps.length < 2) return null;

  let id = '';
  const array = targetArray as Y.Array<any>;
  
  ydoc.transact(() => {
    const groupMap = new Y.Map();
    const childrenArray = new Y.Array();
    
    targetMaps.forEach(m => {
      const clone = new Y.Map();
      m.forEach((v, k) => {
        if (k === 'children' && v instanceof Y.Array) {
          const childArrayClone = new Y.Array();
          v.forEach(c => {
             const cMap = new Y.Map();
             c.forEach((cv, ck) => cMap.set(ck, cv));
             childArrayClone.push([cMap]);
          });
          clone.set(k, childArrayClone);
        } else {
          clone.set(k, v);
        }
      });
      childrenArray.push([clone]);
    });

    id = `group-${Math.random().toString(36).substr(2, 9)}`;
    groupMap.set('id', id);
    groupMap.set('type', 'group');
    groupMap.set('children', childrenArray);
    groupMap.set('x', 0);
    groupMap.set('y', 0);
    groupMap.set('rotation', 0);
    groupMap.set('stroke', 'transparent');
    groupMap.set('strokeWidth', 1);
    groupMap.set('createdBy', userId);
    groupMap.set('createdAt', Date.now());
    
    targetIndices.sort((a, b) => b - a).forEach(idx => array.delete(idx, 1));
    array.push([groupMap]);
  });

  return id;
}

export function ungroupShapes(ydoc: Y.Doc, groupId: string) {
  const shapes = ydoc.getArray('shapes');
  
  findShapeMap(shapes, groupId, (sMap, index, parent) => {
    const children = sMap.get('children') as Y.Array<Y.Map<any>>;
    if (!children) return;

    ydoc.transact(() => {
      const childrenToPush = children.toArray().map(m => {
        const clone = new Y.Map();
        m.forEach((v, k) => {
          if (k === 'children' && v instanceof Y.Array) {
            const childArrayClone = new Y.Array();
            v.forEach(c => {
               const cMap = new Y.Map();
               c.forEach((cv, ck) => cMap.set(ck, cv));
               childArrayClone.push([cMap]);
            });
            clone.set(k, childArrayClone);
          } else {
            clone.set(k, v);
          }
        });
        return clone;
      });
      
      parent.delete(index, 1);
      parent.push(childrenToPush);
    });
  });
}

function cloneShapeWithNewIds(shape: any, offset: number): any {
  const newId = nanoid(12);
  const clone = { 
    ...shape, 
    id: newId, 
    x: (shape.x || 0) + offset, 
    y: (shape.y || 0) + offset 
  };
  
  if (shape.type === 'group' && Array.isArray(shape.children)) {
    clone.children = shape.children.map(child => cloneShapeWithNewIds(child, 0));
  }
  
  return clone;
}

export function duplicateShapes(ydoc: Y.Doc, shapeIds: string[], userId: string, offset = 16) {
  const allShapes = getShapes(ydoc);
  const shapesToDup = allShapes.filter(s => shapeIds.includes(s.id));
  
  const duplicatedIds: string[] = [];

  ydoc.transact(() => {
    shapesToDup.forEach(shape => {
      const cloned = cloneShapeWithNewIds(shape, offset);
      cloned.createdBy = userId;
      cloned.createdAt = Date.now();
      addShape(ydoc, cloned);
      duplicatedIds.push(cloned.id);
    });
  });
  
  return duplicatedIds;
}
