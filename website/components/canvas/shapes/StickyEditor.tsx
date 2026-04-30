'use client';

import React, { useState, useEffect, useRef } from 'react';
import { getContrastColor } from '@/lib/utils/colors';
import type { StickyShape } from '@/lib/shapes/types';

interface StickyEditorProps {
  shape: StickyShape;
  stageScale: number;
  containerRect: DOMRect;
  absPos: { x: number; y: number };
  onClose: (newText: string) => void;
}

export function StickyEditor({ shape, stageScale, containerRect, absPos, onClose }: StickyEditorProps) {
  const [text, setText] = useState(shape.text);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textAreaRef.current) {
      textAreaRef.current.focus();
      textAreaRef.current.select();
    }
  }, []);

  const handleBlur = () => {
    onClose(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      onClose(text);
    }
    if (e.key === 'Escape') {
      onClose(shape.text);
    }
  };

  const editorWidth = shape.width * stageScale;
  const editorHeight = shape.height * stageScale;

  return (
    <textarea
      ref={textAreaRef}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className="fixed shadow-2xl animate-in zoom-in-95 duration-200"
      style={{
        left: `${containerRect.left + absPos.x}px`,
        top: `${containerRect.top + absPos.y}px`,
        width: `${editorWidth}px`,
        height: `${editorHeight}px`,
        fontSize: `${shape.fontSize * stageScale}px`,
        fontFamily: 'Inter, sans-serif',
        background: shape.bgColor,
        color: getContrastColor(shape.bgColor),
        border: 'none',
        padding: `${15 * stageScale}px`,
        margin: 0,
        outline: 'none',
        resize: 'none',
        overflow: 'hidden',
        borderRadius: '4px',
        zIndex: 10000,
        display: 'flex',
        textAlign: 'center',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 0 0 2px #6366f1',
      }}
    />
  );
}
