'use client';

import React from 'react';
import { Image as KonvaImage } from 'react-konva';
import type { ImageShape as ImageShapeType } from '@/lib/shapes/types';
import useImage from 'use-image';

interface ImageShapeProps {
  shape: ImageShapeType;
  onSelect: (e?: any) => void;
  onChange: (updates: Partial<ImageShapeType>) => void;
  [key: string]: any;
}

export function ImageShape({ shape, onSelect, onChange, ...props }: ImageShapeProps) {
  const [image] = useImage(shape.src);

  return (
    <KonvaImage
      {...shape}
      width={Math.abs(shape.width)}
      height={Math.abs(shape.height)}
      image={image}
      opacity={shape.strokeOpacity}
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
          width: Math.abs(node.width() * scaleX),
          height: Math.abs(node.height() * scaleY),
          rotation: node.rotation(),
        });
      }}
    />
  );
}
