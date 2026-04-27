import { useState, useEffect } from 'react';
import * as Y from 'yjs';

/**
 * Subscribes to a Y.Array and re-renders whenever any element inside it changes.
 * Uses observeDeep so nested Y.Map mutations (e.g. shape property updates from
 * remote peers) are also picked up — not just push/delete on the array itself.
 * Returns a plain-object snapshot so React can diff correctly.
 */
export function useYArray<T>(yarray: Y.Array<T>): T[] {
  const snapshot = () =>
    yarray.toArray().map((item) =>
      item instanceof Y.Map ? (item.toJSON() as T) : item
    );

  const [items, setItems] = useState<T[]>(snapshot);

  useEffect(() => {
    const observer = () => {
      setItems(snapshot());
    };

    // observeDeep catches:
    //   • Y.Array push / delete (shallow changes)
    //   • Y.Map.set / delete inside array elements (deep changes)
    yarray.observeDeep(observer);
    return () => yarray.unobserveDeep(observer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yarray]);

  return items;
}
