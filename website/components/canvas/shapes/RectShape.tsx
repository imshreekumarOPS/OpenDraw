'use client';

import React from 'react';
import { Rect } from 'react-konva';
import type { RectShape as RectShapeType } from '@/lib/shapes/types';

import { hexToRgba } from '@/lib/utils/hex-utils';

interface RectShapeProps {
  shape: RectShapeType;
  onSelect: (e?: any) => void;
  onChange: (updates: Partial<RectShapeType>) => void;
  [key: string]: any;
}

export function RectShape({ shape, onSelect, onChange, ...props }: RectShapeProps) {
  const fill = hexToRgba(shape.fill || 'transparent', shape.fillOpacity);
  const stroke = hexToRgba(shape.stroke, shape.strokeOpacity);

  return (
    <Rect
      {...shape}
      stroke={stroke}
      width={Math.max(1, Math.abs(shape.width))}
      height={Math.max(1, Math.abs(shape.height))}
      fill={fill}
      {...props}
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
          width: Math.max(5, Math.abs(node.width() * scaleX)),
          height: Math.max(5, Math.abs(node.height() * scaleY)),
          rotation: node.rotation(),
        });
      }}
    />
  );
}
