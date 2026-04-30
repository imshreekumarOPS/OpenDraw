'use client';

import React, { useRef } from 'react';
import { Group, Rect, Text } from 'react-konva';
import type { StickyShape as StickyShapeType } from '@/lib/shapes/types';
import { getContrastColor } from '@/lib/utils/colors';

interface StickyShapeProps {
  shape: StickyShapeType;
  onSelect: (e?: any) => void;
  onChange: (updates: Partial<StickyShapeType>) => void;
  onEdit: (id: string) => void;
  isEditing: boolean;
  [key: string]: any;
}

export function StickyShape({ shape, onSelect, onChange, onEdit, isEditing, ...props }: StickyShapeProps) {
  const groupRef = useRef<any>(null);

  const handleDoubleClick = () => {
    if (!props.draggable) return;
    onEdit(shape.id);
  };

  return (
    <Group
      ref={groupRef}
      id={shape.id}
      x={shape.x}
      y={shape.y}
      rotation={shape.rotation}
      {...props}
      onClick={onSelect}
      onTap={onSelect}
      onDblClick={handleDoubleClick}
      onDblTap={handleDoubleClick}
      onDragEnd={(e) => {
        onChange({ x: e.target.x(), y: e.target.y() });
      }}
      onTransformEnd={(e) => {
        const node = e.target;
        onChange({
          x: node.x(),
          y: node.y(),
          width: Math.abs(node.width() * node.scaleX()),
          height: Math.abs(node.height() * node.scaleY()),
          rotation: node.rotation(),
        });
        node.scaleX(1);
        node.scaleY(1);
      }}
    >
      <Rect
        width={Math.abs(shape.width)}
        height={Math.abs(shape.height)}
        fill={shape.bgColor}
        cornerRadius={4}
        shadowColor="rgba(0,0,0,0.1)"
        shadowBlur={10}
        shadowOffset={{ x: 2, y: 2 }}
        shadowOpacity={0.5}
        stroke="#00000010"
        strokeWidth={1}
      />
      <Text
        text={isEditing ? '' : shape.text}
        width={Math.abs(shape.width)}
        height={Math.abs(shape.height)}
        padding={15}
        fontSize={shape.fontSize}
        fontFamily="Inter, sans-serif"
        fill={getContrastColor(shape.bgColor)}
        align="center"
        verticalAlign="middle"
        wrap="char"
      />
    </Group>
  );
}
