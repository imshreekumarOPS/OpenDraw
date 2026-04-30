'use client';

import React from 'react';
import { Rect, Group, Circle, Line } from 'react-konva';

interface GridProps {
  type: 'dot' | 'line';
  interval: number;
  x: number;
  y: number;
  scale: number;
  width: number;
  height: number;
}

export function Grid({ type, interval, x, y, scale, width, height }: GridProps) {
  // Calculate visible range in canvas coordinates
  const startX = Math.floor((-x / scale) / interval) * interval;
  const endX = Math.ceil(((width - x) / scale) / interval) * interval;
  const startY = Math.floor((-y / scale) / interval) * interval;
  const endY = Math.ceil(((height - y) / scale) / interval) * interval;

  const elements = [];

  if (type === 'dot') {
    for (let i = startX; i <= endX; i += interval) {
      for (let j = startY; j <= endY; j += interval) {
        elements.push(
          <Circle
            key={`dot-${i}-${j}`}
            x={i}
            y={j}
            radius={0.5 / scale}
            fill="#E7E5E4"
            listening={false}
          />
        );
      }
    }
  } else {
    // Vertical lines
    for (let i = startX; i <= endX; i += interval) {
      elements.push(
        <Line
          key={`v-${i}`}
          points={[i, startY, i, endY]}
          stroke="#E7E5E4"
          strokeWidth={0.5 / scale}
          listening={false}
        />
      );
    }
    // Horizontal lines
    for (let j = startY; j <= endY; j += interval) {
      elements.push(
        <Line
          key={`h-${j}`}
          points={[startX, j, endX, j]}
          stroke="#E7E5E4"
          strokeWidth={0.5 / scale}
          listening={false}
        />
      );
    }
  }

  return <Group>{elements}</Group>;
}
