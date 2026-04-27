'use client';

import React from 'react';
import { Text } from 'react-konva';
import type { TextShape as TextShapeType } from '@/lib/shapes/types';

interface TextShapeProps {
  shape: TextShapeType;
  onSelect: () => void;
  onChange: (updates: Partial<TextShapeType>) => void;
  draggable: boolean;
}

export function TextShape({ shape, onSelect, onChange, draggable }: TextShapeProps) {  const handleDoubleClick = () => {
    if (!draggable) return; // Only allow editing if in select mode
    // For Phase 1 simplified: use prompt
    const newText = window.prompt('Enter text:', shape.text);
    if (newText !== null) {
      onChange({ text: newText });
    }
  };

  return (
    <Text
      {...shape}
      draggable={draggable}
      onClick={onSelect}
      onTap={onSelect}
      onDblClick={handleDoubleClick}
      onDblTap={handleDoubleClick}
      onDragEnd={(e) => {
        onChange({ x: e.target.x(), y: e.target.y() });
      }}
      onTransformEnd={(e) => {
        const node = e.target;
        onChange({
          x: node.x(),
          y: node.y(),
          width: node.width() * node.scaleX(),
          rotation: node.rotation(),
        });
        node.scaleX(1);
      }}
    />
  );
}
