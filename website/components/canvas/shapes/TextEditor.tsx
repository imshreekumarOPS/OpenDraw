'use client';

import React, { useState, useEffect, useRef } from 'react';
import type { TextShape } from '@/lib/shapes/types';

interface TextEditorProps {
  shape: TextShape;
  stageScale: number;
  containerRect: DOMRect;
  absPos: { x: number; y: number };
  onClose: (newText: string) => void;
}

export function TextEditor({ shape, stageScale, containerRect, absPos, onClose }: TextEditorProps) {
  const [text, setText] = useState(shape.text ?? '');
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textAreaRef.current) {
      textAreaRef.current.focus();
      // Place cursor at end instead of selecting all
      const len = textAreaRef.current.value.length;
      textAreaRef.current.setSelectionRange(len, len);
    }
  }, []);

  const handleBlur = () => {
    onClose(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      e.preventDefault();
      onClose(text);
    }
    if (e.key === 'Escape') {
      // Revert to original text on escape
      onClose(shape.text ?? '');
    }
  };

  // Auto-resize textarea
  useEffect(() => {
    if (textAreaRef.current) {
      textAreaRef.current.style.height = '0px';
      textAreaRef.current.style.height = textAreaRef.current.scrollHeight + 'px';
    }
  }, [text]);

  const editorWidth = Math.max(shape.width * stageScale, 120);

  return (
    <textarea
      ref={textAreaRef}
      value={text}
      placeholder="write here"
      onChange={(e) => setText(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className="fixed shadow-2xl animate-in zoom-in-95 duration-200"
      style={{
        left: `${containerRect.left + absPos.x}px`,
        top: `${containerRect.top + absPos.y}px`,
        width: `${editorWidth}px`,
        minWidth: '120px',
        fontSize: `${shape.fontSize * stageScale}px`,
        fontFamily: 'Inter, sans-serif',
        fontWeight: shape.fontStyle?.includes('bold') ? 'bold' : 'normal',
        fontStyle: shape.fontStyle?.includes('italic') ? 'italic' : 'normal',
        textDecoration: shape.textDecoration || 'none',
        background: 'white',
        color: (shape.fill && shape.fill !== 'transparent') ? shape.fill : (shape.stroke !== 'transparent' ? shape.stroke : '#1E1E1E'),
        WebkitTextStroke: shape.strokeWidth && shape.strokeWidth > 0 ? `${shape.strokeWidth * stageScale}px ${shape.stroke}` : 'none',
        textShadow: shape.strokeWidth && shape.strokeWidth > 0 ? `0 0 ${shape.strokeWidth * stageScale}px ${shape.stroke}` : 'none',
        border: 'none',
        padding: '0',
        margin: 0,
        outline: 'none',
        resize: 'none',
        overflow: 'hidden',
        zIndex: 10000,
        boxShadow: '0 0 0 2px #6366f1',
        lineHeight: 1.2,
      }}
    />
  );
}
