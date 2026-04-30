'use client';

import React from 'react';
import { RegularPolygon, Star } from 'react-konva';
import type { RegularPolygonShape, StarShape } from '@/lib/shapes/types';
import { hexToRgba } from '@/lib/utils/hex-utils';

interface PolygonShapeProps {
  shape: RegularPolygonShape | StarShape;
  onSelect: (e?: any) => void;
  onChange: (updates: Partial<RegularPolygonShape | StarShape>) => void;
  [key: string]: any;
}

export function PolygonShape({ shape, onSelect, onChange, ...props }: PolygonShapeProps) {
  const fill = hexToRgba(shape.fill || 'transparent', shape.fillOpacity);
  const stroke = hexToRgba(shape.stroke, shape.strokeOpacity);

  const commonProps = {
    id: shape.id,
    x: shape.x,
    y: shape.y,
    rotation: shape.rotation,
    stroke: stroke,
    strokeWidth: shape.strokeWidth,
    fill: fill,
    ...props,
    onClick: onSelect,
    onTap: onSelect,
    onDragEnd: (e: any) => {
      onChange({ x: e.target.x(), y: e.target.y() });
    },
    onTransformEnd: (e: any) => {
      const node = e.target;
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();

      node.scaleX(1);
      node.scaleY(1);

      if (shape.type === 'regularPolygon') {
        const s = shape as RegularPolygonShape;
        onChange({
          x: node.x(),
          y: node.y(),
          radius: Math.max(5, s.radius * Math.max(Math.abs(scaleX), Math.abs(scaleY))),
          rotation: node.rotation(),
        });
      } else {
        const s = shape as StarShape;
        onChange({
          x: node.x(),
          y: node.y(),
          outerRadius: Math.max(5, s.outerRadius * Math.max(Math.abs(scaleX), Math.abs(scaleY))),
          innerRadius: Math.max(2, s.innerRadius * Math.max(Math.abs(scaleX), Math.abs(scaleY))),
          rotation: node.rotation(),
        });
      }
    },
  };

  if (shape.type === 'regularPolygon') {
    return (
      <RegularPolygon
        {...commonProps}
        sides={(shape as RegularPolygonShape).sides}
        radius={(shape as RegularPolygonShape).radius}
      />
    );
  }

  return (
    <Star
      {...commonProps}
      numPoints={(shape as StarShape).numPoints}
      innerRadius={(shape as StarShape).innerRadius}
      outerRadius={(shape as StarShape).outerRadius}
    />
  );
}
