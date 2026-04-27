'use client';

import React from 'react';
import { Image as KonvaImage } from 'react-konva';
import type { ImageShape as ImageShapeType } from '@/lib/shapes/types';
import useImage from 'use-image';

interface ImageShapeProps {
  shape: ImageShapeType;
  onSelect: () => void;
  onChange: (updates: Partial<ImageShapeType>) => void;
  draggable: boolean;
}

export function ImageShape({ shape, onSelect, onChange, draggable }: ImageShapeProps) {
  const [image] = useImage(shape.src);

  return (
    <KonvaImage
      {...shape}
      image={image}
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
          width: node.width() * scaleX,
          height: node.height() * scaleY,
          rotation: node.rotation(),
        });
      }}
    />
  );
}
