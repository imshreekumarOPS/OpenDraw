'use client';

import React from 'react';
import { Line } from 'react-konva';
import type { PenShape as PenShapeType } from '@/lib/shapes/types';
import { hexToRgba } from '@/lib/utils/hex-utils';

interface PenShapeProps {
  shape: PenShapeType;
  onSelect: () => void;
  onChange: (updates: Partial<PenShapeType>) => void;
  draggable: boolean;
}

export function PenShape({ shape, onSelect, onChange, draggable }: PenShapeProps) {
  const fill = hexToRgba(shape.fill || 'transparent', shape.fillOpacity);

  return (
    <Line
      {...shape}
      fill={fill}
      x={0}
      y={0}
      tension={0.5}
      lineCap="round"
      lineJoin="round"
      draggable={draggable}
      globalCompositeOperation={shape.isEraser ? 'destination-out' : 'source-over'}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        const dx = e.target.x();
        const dy = e.target.y();
        const newPoints = shape.points.map((p, i) => (i % 2 === 0 ? p + dx : p + dy));
        
        e.target.x(0);
        e.target.y(0);
        
        onChange({ points: newPoints });
      }}
    />
  );
}
