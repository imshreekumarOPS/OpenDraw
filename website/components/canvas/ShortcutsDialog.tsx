'use client';

import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Keyboard } from 'lucide-react';

const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.userAgent);
const modKey = isMac ? '⌘' : 'Ctrl';

interface ShortcutGroup {
  title: string;
  shortcuts: { keys: string[]; label: string }[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Tools',
    shortcuts: [
      { keys: ['V'], label: 'Select' },
      { keys: ['P'], label: 'Pen' },
      { keys: ['R'], label: 'Rectangle' },
      { keys: ['O'], label: 'Ellipse' },
      { keys: ['L'], label: 'Line' },
      { keys: ['A'], label: 'Arrow' },
      { keys: ['T'], label: 'Text' },
      { keys: ['E'], label: 'Eraser' },
      { keys: ['H'], label: 'Hand (Pan)' },
      { keys: ['Shift', 'H'], label: 'Highlighter' },
    ],
  },
  {
    title: 'Edit',
    shortcuts: [
      { keys: [modKey, 'Z'], label: 'Undo' },
      { keys: [modKey, 'Shift', 'Z'], label: 'Redo' },
      { keys: [modKey, 'C'], label: 'Copy' },
      { keys: [modKey, 'V'], label: 'Paste' },
      { keys: [modKey, 'D'], label: 'Duplicate' },
      { keys: ['Del'], label: 'Delete selected' },
    ],
  },
  {
    title: 'Organize',
    shortcuts: [
      { keys: [modKey, 'G'], label: 'Group' },
      { keys: [modKey, 'Shift', 'G'], label: 'Ungroup' },
    ],
  },
  {
    title: 'View',
    shortcuts: [
      { keys: ['Scroll'], label: 'Zoom in / out' },
      { keys: ['Pinch'], label: 'Pinch to zoom' },
      { keys: ['Esc'], label: 'Stop following / Exit' },
      { keys: ['?'], label: 'This cheat sheet' },
    ],
  },
];

export function ShortcutsDialog() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger in inputs
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto shortcuts-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Keyboard className="w-5 h-5 text-indigo-500" />
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Press <kbd className="shortcuts-kbd">?</kbd> anytime to toggle this cheat sheet.
          </DialogDescription>
        </DialogHeader>

        <div className="shortcuts-grid">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="shortcuts-group">
              <h3 className="shortcuts-group-title">{group.title}</h3>
              <div className="shortcuts-list">
                {group.shortcuts.map((shortcut) => (
                  <div key={shortcut.label} className="shortcuts-row">
                    <span className="shortcuts-label">{shortcut.label}</span>
                    <span className="shortcuts-keys">
                      {shortcut.keys.map((key, i) => (
                        <span key={i}>
                          {i > 0 && <span className="shortcuts-plus">+</span>}
                          <kbd className="shortcuts-kbd">{key}</kbd>
                        </span>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Expose a way to open the dialog programmatically (e.g. from RoomMenu) */
export function useShortcutsDialog() {
  const [open, setOpen] = useState(false);
  return { open, setOpen };
}
