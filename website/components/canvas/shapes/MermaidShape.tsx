'use client';

import React, { useEffect, useState } from 'react';
import { Rect, Group, Image } from 'react-konva';
import useImage from 'use-image';
import mermaid from 'mermaid';
import { MermaidShape as MermaidShapeType } from '@/lib/shapes/types';

// Initialize mermaid
mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
  fontFamily: 'Inter, system-ui, sans-serif',
});

interface MermaidShapeProps {
  shape: MermaidShapeType;
  draggable?: boolean;
  onSelect?: (e: import('konva/lib/Node').KonvaEventObject<MouseEvent>) => void;
  onChange?: (updates: Partial<MermaidShapeType>) => void;
  dragBoundFunc?: (pos: { x: number; y: number }) => { x: number; y: number };
}

export const MermaidShape = ({ shape, draggable, onSelect, onChange, dragBoundFunc }: MermaidShapeProps) => {
  const [svgDataUrl, setSvgDataUrl] = useState<string | null>(null);
  const [image] = useImage(svgDataUrl || '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    let currentUrl: string | null = null;
    
    const renderDiagram = async () => {
      if (!shape.code) return;
      
      try {
        const id = `mermaid-${shape.id.replace(/[^a-zA-Z0-9]/g, '')}`;
        const { svg } = await mermaid.render(id, shape.code);
        
        if (isMounted) {
          const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          currentUrl = url;
          setSvgDataUrl(url);
          setError(null);
        }
      } catch (err) {
        console.error('Mermaid render error:', err);
        if (isMounted) {
          setError('Failed to render diagram');
        }
      }
    };

    renderDiagram();

    return () => {
      isMounted = false;
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [shape.code, shape.id]);

  const handleTransformEnd = (e: import('konva/lib/Node').KonvaEventObject<Event>) => {
    const node = e.target;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    // Reset scale
    node.scaleX(1);
    node.scaleY(1);

    onChange?.({
      x: node.x(),
      y: node.y(),
      width: Math.max(5, node.width() * scaleX),
      height: Math.max(5, node.height() * scaleY),
      rotation: node.rotation(),
    });
  };

  return (
    <Group
      id={shape.id}
      x={shape.x}
      y={shape.y}
      width={shape.width}
      height={shape.height}
      rotation={shape.rotation}
      draggable={draggable}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        onChange?.({ x: e.target.x(), y: e.target.y() });
      }}
      onTransformEnd={handleTransformEnd}
      dragBoundFunc={dragBoundFunc}
    >
      {/* Background */}
      <Rect
        width={shape.width}
        height={shape.height}
        fill="white"
        stroke={shape.stroke === 'transparent' ? '#e2e8f0' : shape.stroke}
        strokeWidth={shape.strokeWidth}
        cornerRadius={8}
        shadowBlur={10}
        shadowColor="rgba(0,0,0,0.05)"
        shadowOffset={{ x: 2, y: 2 }}
        shadowOpacity={0.5}
      />
      
      {/* Mermaid Image */}
      {image && !error && (
        <Image
          image={image}
          width={shape.width - 20}
          height={shape.height - 20}
          x={10}
          y={10}
          listening={false}
        />
      )}

      {/* Error State */}
      {error && (
        <Group x={10} y={10}>
          <Rect
            width={shape.width - 20}
            height={shape.height - 20}
            fill="#fef2f2"
            cornerRadius={4}
          />
          {/* Simple error text representation would go here if needed, 
              but for now just a red box is fine or we can omit */}
        </Group>
      )}
    </Group>
  );
};
