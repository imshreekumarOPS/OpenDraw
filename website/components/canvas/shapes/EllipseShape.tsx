'use client';

import React from 'react';
import { Circle } from 'react-konva';
import type { EllipseShape as EllipseShapeType } from '@/lib/shapes/types';
import { hexToRgba } from '@/lib/utils/hex-utils';

interface EllipseShapeProps {
  shape: EllipseShapeType;
  onSelect: () => void;
  onChange: (updates: Partial<EllipseShapeType>) => void;
  draggable: boolean;
}

export function EllipseShape({ shape, onSelect, onChange, draggable }: EllipseShapeProps) {
  const fill = hexToRgba(shape.fill || 'transparent', shape.fillOpacity);

  return (
    <Circle
      {...shape}
      fill={fill}
      radius={Math.abs(shape.width) / 2}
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
