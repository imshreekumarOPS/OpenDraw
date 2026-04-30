import { useEffect } from 'react';
import { useToolStore } from '@/lib/store/tool-store';

export function useKeyboardShortcuts(undoManager?: { undo: () => void; redo: () => void }) {
  const { setTool } = useToolStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }

      const isMod = e.metaKey || e.ctrlKey;

      // Undo / Redo
      if (isMod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          undoManager?.redo();
        } else {
          undoManager?.undo();
        }
        return;
      }

      // Tool Selection
      switch (e.key.toLowerCase()) {
        case 'v': setTool('select'); break;
        case 'p': setTool('pen'); break;
        case 'r': setTool('rect'); break;
        case 'o': setTool('ellipse'); break;
        case 'l': setTool('line'); break;
        case 'a': setTool('arrow'); break;
        case 't': setTool('text'); break;
        case 'e': setTool('eraser'); break;
        case 'h': 
          if (e.shiftKey) setTool('highlighter');
          else setTool('hand');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setTool, undoManager]);
}
