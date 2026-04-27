'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Stage, Layer, Rect, Transformer } from 'react-konva';
import { useYArray } from '@/hooks/useYArray';
import { useToolStore } from '@/lib/store/tool-store';
import { useViewportStore } from '@/lib/store/viewport-store';
import { useUserStore } from '@/lib/store/user-store';
import { addShape, updateShape } from '@/lib/shapes/operations';
import { RectShape } from './shapes/RectShape';
import { EllipseShape } from './shapes/EllipseShape';
import { LineShape } from './shapes/LineShape';
import { PenShape } from './shapes/PenShape';
import { TextShape } from './shapes/TextShape';
import { ImageShape } from './shapes/ImageShape';
import { toast } from 'sonner';
import { nanoid } from 'nanoid';
import { CursorLayer } from './CursorLayer';
interface CanvasStageProps {
  ydoc: Y.Doc;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  provider: any; // y-websocket provider
}

export function CanvasStage({ ydoc, provider }: CanvasStageProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stageRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const transformerRef = useRef<any>(null);
  const shapes = useYArray(ydoc.getArray('shapes'));
  const { activeTool, stroke, strokeWidth, fill, fontSize } = useToolStore();
  const { x, y, scale, setViewport } = useViewportStore();
  const { userId } = useUserStore();
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [newShape, setNewShape] = useState<import('@/lib/shapes/types').Shape | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Handle Selection Transformer
  useEffect(() => {
    if (activeTool !== 'select') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedId(null);
    }
  }, [activeTool]);

  useEffect(() => {
    if (transformerRef.current) {
      if (selectedId) {
        const stage = stageRef.current;
        const selectedNode = stage.findOne('#' + selectedId);
        if (selectedNode) {
          transformerRef.current.nodes([selectedNode]);
          transformerRef.current.getLayer().batchDraw();
        } else {
          transformerRef.current.nodes([]);
        }
      } else {
        transformerRef.current.nodes([]);
      }
    }
  }, [selectedId, shapes]);

  // Handle Paste
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (!file) continue;

          if (file.size > 2 * 1024 * 1024) {
            toast.error('Image too large. Max 2MB allowed.');
            continue;
          }

          const reader = new FileReader();
          reader.onload = (event) => {
            const src = event.target?.result as string;
            const img = new Image();
            img.onload = () => {
              const id = nanoid(12);
              const pos = stageRef.current.getPointerPosition() || { x: 100, y: 100 };
              const stagePos = {
                x: (pos.x - x) / scale,
                y: (pos.y - y) / scale,
              };
              
              addShape(ydoc, {
                id,
                type: 'image',
                x: stagePos.x,
                y: stagePos.y,
                rotation: 0,
                src,
                width: img.width > 800 ? 800 : img.width,
                height: img.width > 800 ? (img.height * (800 / img.width)) : img.height,
                stroke: 'transparent',
                strokeWidth: 1,
                createdBy: userId,
                createdAt: Date.now(),
              });
            };
            img.src = src;
          };
          reader.readAsDataURL(file);
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [ydoc, x, y, scale, userId]);

  // Handle Zooming
  const handleWheel = (e: { evt: WheelEvent }) => {
    e.evt.preventDefault();
    const scaleBy = 1.1;
    const stage = stageRef.current;
    const oldScale = stage.scaleX();

    const pointer = stage.getPointerPosition();

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    const clampedScale = Math.max(0.1, Math.min(newScale, 10));

    setViewport({
      scale: clampedScale,
      x: pointer.x - mousePointTo.x * clampedScale,
      y: pointer.y - mousePointTo.y * clampedScale,
    });
  };

  // Handle Drawing
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleMouseDown = (e: any) => {
    if (activeTool === 'select' || activeTool === 'hand') {
      const clickedOnEmpty = e.target === e.target.getStage();
      if (clickedOnEmpty) {
        setSelectedId(null);
      }
      return;
    }

    setIsDrawing(true);
    const pos = stageRef.current.getPointerPosition();
    const stagePos = {
      x: (pos.x - x) / scale,
      y: (pos.y - y) / scale,
    };

    const id = nanoid(12);
    const base = {
      id,
      x: stagePos.x,
      y: stagePos.y,
      rotation: 0,
      stroke,
      strokeWidth,
      fill,
      createdBy: userId,
      createdAt: Date.now(),
    };

    let shape: import('@/lib/shapes/types').Shape | null = null;
    if (activeTool === 'rect') {
      shape = { ...base, type: 'rect', width: 0, height: 0 };
    } else if (activeTool === 'ellipse') {
      shape = { ...base, type: 'ellipse', width: 0, height: 0 };
    } else if (activeTool === 'pen') {
      shape = { ...base, type: 'pen', points: [stagePos.x, stagePos.y] };
    } else if (activeTool === 'line' || activeTool === 'arrow') {
      shape = { ...base, type: activeTool, points: [stagePos.x, stagePos.y, stagePos.x, stagePos.y] };
    } else if (activeTool === 'text') {
      shape = { ...base, type: 'text', text: 'Type here...', fontSize, width: 200, rotation: 0 };
      addShape(ydoc, shape);
      setIsDrawing(false);
      return;
    }

    setNewShape(shape);
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleMouseMove = (e: any) => {
    // Update cursor position in awareness
    const pos = stageRef.current.getPointerPosition();
    provider.awareness.setLocalStateField('cursor', {
      x: (pos.x - x) / scale,
      y: (pos.y - y) / scale,
    });

    if (!isDrawing || !newShape) return;

    const pointerPos = stageRef.current.getPointerPosition();
    const stagePos = {
      x: (pointerPos.x - x) / scale,
      y: (pointerPos.y - y) / scale,
    };

    if (newShape.type === 'rect' || newShape.type === 'ellipse') {
      setNewShape({
        ...newShape,
        width: stagePos.x - newShape.x,
        height: stagePos.y - newShape.y,
      });
    } else if (newShape.type === 'pen') {
      setNewShape({
        ...newShape,
        points: [...newShape.points, stagePos.x, stagePos.y],
      });
    } else if (newShape.type === 'line' || newShape.type === 'arrow') {
      setNewShape({
        ...newShape,
        points: [newShape.points[0], newShape.points[1], stagePos.x, stagePos.y],
      });
    }
  };

  const handleMouseUp = () => {
    if (isDrawing && newShape) {
      addShape(ydoc, newShape);
      setNewShape(null);
      setIsDrawing(false);
    }
  };

  const renderShape = (s: import('@/lib/shapes/types').Shape) => {
    const commonProps = {
      onSelect: () => activeTool === 'select' && setSelectedId(s.id),
      onChange: (updates: Partial<import('@/lib/shapes/types').Shape>) => updateShape(ydoc, s.id, updates),
      draggable: activeTool === 'select',
    };

    switch (s.type) {
      case 'rect': 
        return <RectShape key={s.id} shape={s as import('@/lib/shapes/types').RectShape} {...commonProps} />;
      case 'ellipse': 
        return <EllipseShape key={s.id} shape={s as import('@/lib/shapes/types').EllipseShape} {...commonProps} />;
      case 'line':
      case 'arrow': 
        return <LineShape key={s.id} shape={s as import('@/lib/shapes/types').LineShape | import('@/lib/shapes/types').ArrowShape} {...commonProps} />;
      case 'pen': 
        return <PenShape key={s.id} shape={s as import('@/lib/shapes/types').PenShape} {...commonProps} />;
      case 'text': 
        return <TextShape key={s.id} shape={s as import('@/lib/shapes/types').TextShape} {...commonProps} />;
      case 'image': 
        return <ImageShape key={s.id} shape={s as import('@/lib/shapes/types').ImageShape} {...commonProps} />;
      default: return null;
    }
  };

  useEffect(() => {
    if (stageRef.current) {
      // @ts-expect-error - global access for debugging
      window.stage = stageRef.current;
    }
  }, []);

  return (
    <Stage
      width={window.innerWidth}
      height={window.innerHeight}
      ref={stageRef}
      scaleX={scale}
      scaleY={scale}
      x={x}
      y={y}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onTouchStart={handleMouseDown}
      onTouchMove={handleMouseMove}
      onTouchEnd={handleMouseUp}
      className="cursor-crosshair"
      style={{ cursor: activeTool === 'hand' ? 'grab' : activeTool === 'select' ? 'default' : 'crosshair' }}
    >
      <Layer>
        {/* Background Grid (Optional) */}
        <Rect 
          x={-5000} y={-5000} width={10000} height={10000} 
          fill="#FEFCF8" 
          listening={false}
        />
        
        {/* Render all shapes from Yjs — useYArray returns plain JSON objects */}
        {shapes.map((s: unknown) => renderShape(s as import('@/lib/shapes/types').Shape))}

        {/* Render currently drawing shape */}
        {newShape && renderShape(newShape)}

        {/* Remote User Cursors Layer */}
        <CursorLayer provider={provider} />

        {/* Transformer for selection */}
        {selectedId && (
          <Transformer
            ref={transformerRef}
            boundBoxFunc={(oldBox, newBox) => {
              // limit minimum size
              if (newBox.width < 5 || newBox.height < 5) {
                return oldBox;
              }
              return newBox;
            }}
          />
        )}
      </Layer>
    </Stage>
  );
}
