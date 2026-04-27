'use client';

import React from 'react';
import { Line, Arrow } from 'react-konva';
import type { LineShape as LineShapeType, ArrowShape as ArrowShapeType } from '@/lib/shapes/types';

interface LineShapeProps {
  shape: LineShapeType | ArrowShapeType;
  onSelect: () => void;
  onChange: (updates: Partial<LineShapeType>) => void;
  draggable: boolean;
}

export function LineShape({ shape, onSelect, onChange, draggable }: LineShapeProps) {
  const Component = shape.type === 'arrow' ? Arrow : Line;

  return (
    <Component
      {...shape}
      x={0}
      y={0}
      draggable={draggable}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        const dx = e.target.x();
        const dy = e.target.y();
        const newPoints = shape.points.map((p, i) => (i % 2 === 0 ? p + dx : p + dy)) as [number, number, number, number];
        
        e.target.x(0);
        e.target.y(0);
        
        onChange({ points: newPoints });
      }}
    />
  );
}
