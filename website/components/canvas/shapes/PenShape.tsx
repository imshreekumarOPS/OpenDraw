'use client';

import React from 'react';
import { Line } from 'react-konva';
import type { PenShape as PenShapeType, HighlighterShape } from '@/lib/shapes/types';
import { hexToRgba } from '@/lib/utils/hex-utils';
import { getSmoothingTension } from '@/lib/utils/points';

interface PenShapeProps {
  shape: PenShapeType | HighlighterShape;
  onSelect: (e?: any) => void;
  onChange: (updates: Partial<PenShapeType | HighlighterShape>) => void;
  [key: string]: any;
}

export function PenShape({ shape, onSelect, onChange, ...props }: PenShapeProps) {
  const fill = hexToRgba(shape.fill || 'transparent', shape.fillOpacity);
  const tension = getSmoothingTension(shape.smoothing ?? 1);

  return (
    <Line
      {...shape}
      fill={fill}
      x={0}
      y={0}
      tension={tension}
      lineCap="round"
      lineJoin="round"
      {...props}
      opacity={shape.strokeOpacity ?? (shape.type === 'highlighter' ? 0.4 : 1)}
      globalCompositeOperation={
        shape.isEraser 
          ? 'destination-out' 
          : (shape.type === 'highlighter' ? 'multiply' : 'source-over')
      }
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
