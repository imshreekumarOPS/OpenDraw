'use client';

import React from 'react';
import { Rect } from 'react-konva';
import type { RectShape as RectShapeType } from '@/lib/shapes/types';

interface RectShapeProps {
  shape: RectShapeType;
  onSelect: () => void;
  onChange: (updates: Partial<RectShapeType>) => void;
  draggable: boolean;
}

export function RectShape({ shape, onSelect, onChange, draggable }: RectShapeProps) {
  return (
    <Rect
      {...shape}
      draggable={draggable}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        onChange({ x: e.target.x(), y: e.target.y() });
      }}
      onTransformEnd={(e) => {
        const node = e.target;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();

        node.scaleX(1);
        node.scaleY(1);

        onChange({
          x: node.x(),
          y: node.y(),
          width: Math.max(5, node.width() * scaleX),
          height: Math.max(5, node.height() * scaleY),
          rotation: node.rotation(),
        });
      }}
    />
  );
}
