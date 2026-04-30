'use client';

import React, { useState, useEffect, useRef } from 'react';
import { MermaidShape } from '@/lib/shapes/types';

interface MermaidEditorProps {
  shape: MermaidShape;
  stageScale: number;
  absPos: { x: number; y: number };
  onClose: (newCode: string) => void;
}

export const MermaidEditor = ({ shape, stageScale, absPos, onClose }: MermaidEditorProps) => {
  const [code, setCode] = useState(shape.code);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, []);

  const handleBlur = () => {
    onClose(code);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      onClose(code);
    }
    if (e.key === 'Escape') {
      onClose(shape.code); // Revert
    }
  };

  // Calculate position and size
  // We want the editor to be at least as big as the shape, but maybe bigger for better editing
  const width = Math.max(300, shape.width * stageScale);
  const height = Math.max(200, shape.height * stageScale);

  return (
    <div
      style={{
        position: 'absolute',
        top: absPos.y,
        left: absPos.x,
        width: width,
        height: height,
        zIndex: 1000,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <textarea
        ref={textareaRef}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="w-full h-full p-4 rounded-lg shadow-2xl border-2 border-indigo-500 bg-white/90 backdrop-blur-sm text-sm font-mono resize-none focus:outline-none"
        placeholder="Enter Mermaid code here... (e.g. graph TD; A-->B;)"
        spellCheck={false}
      />
      <div className="absolute bottom-2 right-2 text-[10px] text-stone-400 font-medium bg-white/50 px-1.5 py-0.5 rounded">
        Ctrl + Enter to Save
      </div>
    </div>
  );
};
