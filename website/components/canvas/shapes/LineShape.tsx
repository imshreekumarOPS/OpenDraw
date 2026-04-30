'use client';

import React from 'react';
import { Line, Arrow, Circle, Group } from 'react-konva';
import type { LineShape, ArrowShape, Shape } from '@/lib/shapes/types';
import { findBestBinding, getPointFromBinding } from '@/lib/utils/binding';
import { hexToRgba } from '@/lib/utils/hex-utils';

interface LineShapeProps {
  shape: LineShape | ArrowShape;
  onSelect: (e?: any) => void;
  onChange: (updates: Partial<LineShape | ArrowShape>) => void;
  allShapes: Shape[];
  isSelected: boolean;
  [key: string]: any;
}

export function LineShape({ 
  shape, 
  onSelect, 
  onChange, 
  allShapes = [], 
  isSelected,
  ...props 
}: LineShapeProps) {
  const Component = shape.type === 'arrow' ? Arrow : Line;

  const handlePointDragMove = (index: 0 | 1, e: any) => {
    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();
    const scale = stage.scaleX();
    const stagePos = {
      x: (pos.x - stage.x()) / scale,
      y: (pos.y - stage.y()) / scale,
    };

    const newPoints = [...shape.points] as [number, number, number, number];
    let binding = undefined;

    if (shape.type === 'arrow') {
      const b = findBestBinding(stagePos, allShapes, shape.id);
      if (b) {
        const boundShape = allShapes.find((s) => s.id === b.shapeId);
        if (boundShape) {
          const p = getPointFromBinding(b, boundShape);
          stagePos.x = p.x;
          stagePos.y = p.y;
          binding = b;
        }
      }
    }

    newPoints[index * 2] = stagePos.x;
    newPoints[index * 2 + 1] = stagePos.y;

    const updates: Partial<ArrowShape> = { points: newPoints };
    if (shape.type === 'arrow') {
      if (index === 0) updates.startBinding = binding;
      else updates.endBinding = binding;
    }

    onChange(updates as any);
  };

  return (
    <Group>
      <Component
        {...shape}
        stroke={hexToRgba(shape.stroke, shape.strokeOpacity)}
        x={0}
        y={0}
        {...props}
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={(e) => {
          const dx = e.target.x();
          const dy = e.target.y();
          const newPoints = shape.points.map((p, i) => (i % 2 === 0 ? p + dx : p + dy)) as [number, number, number, number];
          
          e.target.x(0);
          e.target.y(0);
          
          // Dragging the whole arrow unbinds it
          onChange({ 
            points: newPoints, 
            startBinding: undefined, 
            endBinding: undefined 
          } as any);
        }}
      />
      {isSelected && (
        <>
          <Circle
            x={shape.points[0]}
            y={shape.points[1]}
            radius={6}
            fill="white"
            stroke="#3b82f6"
            strokeWidth={2}
            draggable
            onDragMove={(e) => handlePointDragMove(0, e)}
          />
          <Circle
            x={shape.points[2]}
            y={shape.points[3]}
            radius={6}
            fill="white"
            stroke="#3b82f6"
            strokeWidth={2}
            draggable
            onDragMove={(e) => handlePointDragMove(1, e)}
          />
        </>
      )}
    </Group>
  );
}
