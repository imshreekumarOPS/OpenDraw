'use client';

import React from 'react';
import { Ellipse } from 'react-konva';
import type { EllipseShape as EllipseShapeType } from '@/lib/shapes/types';
import { hexToRgba } from '@/lib/utils/hex-utils';

interface EllipseShapeProps {
  shape: EllipseShapeType;
  onSelect: (e?: any) => void;
  onChange: (updates: Partial<EllipseShapeType>) => void;
  [key: string]: any;
}

export function EllipseShape({ shape, onSelect, onChange, ...props }: EllipseShapeProps) {
  const fill = hexToRgba(shape.fill || 'transparent', shape.fillOpacity);
  const stroke = hexToRgba(shape.stroke, shape.strokeOpacity);

  return (
    <Ellipse
      {...shape}
      stroke={stroke}
      fill={fill}
      radiusX={Math.abs(shape.width) / 2}
      radiusY={Math.abs(shape.height) / 2}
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
