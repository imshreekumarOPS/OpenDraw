'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Bold, Italic, Underline } from 'lucide-react';
import type { TextShape } from '@/lib/shapes/types';

interface TextToolbarProps {
  shape: TextShape;
  stageScale: number;
  containerRect: DOMRect;
  absPos: { x: number; y: number };
  onToggleBold: () => void;
  onToggleItalic: () => void;
  onToggleUnderline: () => void;
}

export function TextToolbar({
  shape,
  stageScale,
  containerRect,
  absPos,
  onToggleBold,
  onToggleItalic,
  onToggleUnderline,
}: TextToolbarProps) {
  const isBold = shape.fontStyle?.includes('bold');
  const isItalic = shape.fontStyle?.includes('italic');
  const isUnderline = shape.textDecoration === 'underline';

  return (
    <div
      className="fixed flex items-center gap-1 p-1 bg-white rounded-lg shadow-xl border border-stone-200 animate-in fade-in slide-in-from-bottom-2 duration-200"
      style={{
        left: `${containerRect.left + absPos.x}px`,
        top: `${containerRect.top + absPos.y - 50}px`, // Position above the text
        zIndex: 10000,
      }}
    >
      <Button
        variant="ghost"
        size="icon"
        className={`w-8 h-8 rounded-md transition-all ${isBold ? 'bg-indigo-100 text-indigo-600' : 'text-stone-600 hover:bg-stone-100'}`}
        onClick={onToggleBold}
      >
        <Bold className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={`w-8 h-8 rounded-md transition-all ${isItalic ? 'bg-indigo-100 text-indigo-600' : 'text-stone-600 hover:bg-stone-100'}`}
        onClick={onToggleItalic}
      >
        <Italic className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={`w-8 h-8 rounded-md transition-all ${isUnderline ? 'bg-indigo-100 text-indigo-600' : 'text-stone-600 hover:bg-stone-100'}`}
        onClick={onToggleUnderline}
      >
        <Underline className="w-4 h-4" />
      </Button>
    </div>
  );
}
