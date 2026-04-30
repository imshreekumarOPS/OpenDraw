'use client';

import React from 'react';
import { Text } from 'react-konva';
import type { TextShape as TextShapeType } from '@/lib/shapes/types';

interface TextShapeProps {
  shape: TextShapeType;
  onSelect: (e?: any) => void;
  onChange: (updates: Partial<TextShapeType>) => void;
  onEdit: (id: string) => void;
  [key: string]: any;
}

const PLACEHOLDER = 'write here';

export function TextShape({ shape, onSelect, onChange, onEdit, ...props }: TextShapeProps) {
  const isEmpty = !shape.text || shape.text.trim() === '';

  const handleClick = (e: any) => {
    onSelect(e);
    // If the text box is empty (freshly placed), open editor immediately on single click
    if (isEmpty) {
      onEdit(shape.id);
    }
  };

  const handleDoubleClick = () => {
    onEdit(shape.id);
  };

    const isHollow = shape.fill === 'transparent' && (shape.strokeWidth ?? 0) > 0;
    const isInvisible = shape.fill === 'transparent' && (shape.strokeWidth ?? 0) === 0;
    const finalFill = isInvisible ? shape.stroke : (isHollow ? 'transparent' : shape.fill);

    return (
      <Text
        {...shape}
        fill={finalFill}
        stroke={shape.stroke}
        strokeWidth={shape.strokeWidth}
      id={shape.id}
      width={Math.abs(shape.width)}
      {...props}
      text={isEmpty ? PLACEHOLDER : shape.text}
      opacity={isEmpty ? (props.opacity ?? shape.strokeOpacity ?? 1) * 0.4 : (shape.strokeOpacity ?? 1)}
      onClick={handleClick}
      onTap={handleClick}
      onDblClick={handleDoubleClick}
      onDblTap={handleDoubleClick}
      fontFamily="Inter, sans-serif"
      fontStyle={shape.fontStyle || 'normal'}
      textDecoration={shape.textDecoration || 'none'}
      onDragEnd={(e) => {
        onChange({ x: e.target.x(), y: e.target.y() });
      }}
      onTransformEnd={(e) => {
        const node = e.target;
        onChange({
          x: node.x(),
          y: node.y(),
          width: Math.abs(node.width() * node.scaleX()),
          rotation: node.rotation(),
        });
        node.scaleX(1);
      }}
    />
  );
}
