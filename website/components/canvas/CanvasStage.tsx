'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Stage, Layer, Rect, Transformer } from 'react-konva';
import * as Y from 'yjs';
import { useYArray } from '@/hooks/useYArray';
import { useToolStore } from '@/lib/store/tool-store';
import { useViewportStore } from '@/lib/store/viewport-store';
import { useUserStore } from '@/lib/store/user-store';
import { addShape, updateShape, deleteShape } from '@/lib/shapes/operations';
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

/** Tracks if any stylus (pen pointer) is currently active — used for palm rejection */
let activeStylusPointerId: number | null = null;

export function CanvasStage({ ydoc, provider }: CanvasStageProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stageRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const transformerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const shapes = useYArray(ydoc.getArray('shapes'));
  const { activeTool, eraserMode, stroke, strokeWidth, fill, fillOpacity, fontSize } = useToolStore();
  const { x, y, scale, setViewport } = useViewportStore();
  const { userId } = useUserStore();

  const [isDrawing, setIsDrawing] = useState(false);
  const [newShape, setNewShape] = useState<import('@/lib/shapes/types').Shape | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // ─── Responsive canvas size ───────────────────────────────────────────────
  const [stageSize, setStageSize] = useState({ width: 800, height: 600 });

  useEffect(() => {
    const updateSize = () => {
      setStageSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // ─── Handle Selection Transformer ─────────────────────────────────────────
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

  // ─── Handle Paste ─────────────────────────────────────────────────────────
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

  // ─── Handle Zooming (wheel) ────────────────────────────────────────────────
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

  // ─── Shared drawing logic (used by both mouse and pointer events) ──────────

  const getStagePointerPos = useCallback(() => {
    const pos = stageRef.current?.getPointerPosition();
    if (!pos) return null;
    return {
      x: (pos.x - x) / scale,
      y: (pos.y - y) / scale,
    };
  }, [x, y, scale]);

  const startDrawing = useCallback((stagePos: { x: number; y: number }, effectiveStrokeWidth: number) => {
    const id = nanoid(12);
    const base = {
      id,
      x: stagePos.x,
      y: stagePos.y,
      rotation: 0,
      stroke,
      strokeWidth: effectiveStrokeWidth as import('@/lib/shapes/types').ShapeStrokeWidth,
      fill,
      fillOpacity,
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
      return null; // early return for text
    }
    return shape;
  }, [activeTool, stroke, strokeWidth, fill, userId, fontSize, ydoc]);

  // ─── Mouse Events (desktop) ────────────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleMouseDown = (e: any) => {
    // On devices that support pointer events, let the pointer handler take over for pen type
    // This mouse handler runs for pure mouse input only
    const nativeEvent = e.evt as MouseEvent | PointerEvent;
    if ('pointerType' in nativeEvent && (nativeEvent as PointerEvent).pointerType !== 'mouse') {
      return; // handled by pointer events
    }

    const clickedOnEmpty = e.target === e.target.getStage();

    if (activeTool === 'select' || activeTool === 'hand') {
      if (clickedOnEmpty) {
        setSelectedId(null);
      }
      return;
    }

    if (activeTool === 'eraser') {
      setIsDrawing(true);
      if (eraserMode === 'object') {
        if (!clickedOnEmpty) {
          const shapeId = e.target.id?.() || e.target.attrs?.id;
          if (shapeId) {
            deleteShape(ydoc, shapeId);
          }
        }
        return;
      }

      const pos = stageRef.current.getPointerPosition();
      const stagePos = {
        x: (pos.x - x) / scale,
        y: (pos.y - y) / scale,
      };

      const id = nanoid(12);
      const shape: import('@/lib/shapes/types').Shape = {
        id,
        type: 'pen',
        x: stagePos.x,
        y: stagePos.y,
        rotation: 0,
        stroke: '#ffffff',
        strokeWidth: strokeWidth * 4 as import('@/lib/shapes/types').ShapeStrokeWidth,
        fill: 'transparent',
        fillOpacity: 1,
        points: [stagePos.x, stagePos.y],
        createdBy: userId,
        createdAt: Date.now(),
        isEraser: true,
      };
      setNewShape(shape);
      setIsDrawing(true);
      return;
    }

    setIsDrawing(true);
    const pos = stageRef.current.getPointerPosition();
    const stagePos = {
      x: (pos.x - x) / scale,
      y: (pos.y - y) / scale,
    };

    const shape = startDrawing(stagePos, strokeWidth);
    if (shape) {
      setNewShape(shape);
      setIsDrawing(true);
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleMouseMove = (e: any) => {
    const nativeEvent = e.evt as MouseEvent | PointerEvent;
    if ('pointerType' in nativeEvent && (nativeEvent as PointerEvent).pointerType !== 'mouse') {
      return;
    }

    // Update cursor position in awareness
    const pos = stageRef.current.getPointerPosition();
    if (pos) {
      provider.awareness.setLocalStateField('cursor', {
        x: (pos.x - x) / scale,
        y: (pos.y - y) / scale,
      });
    }

    if (activeTool === 'eraser' && isDrawing) {
      if (eraserMode === 'object') {
        const isNotStage = e.target !== e.target.getStage();
        if (isNotStage) {
          const shapeId = e.target.id?.() || e.target.attrs?.id;
          if (shapeId) {
            deleteShape(ydoc, shapeId);
          }
        }
        return;
      }
    }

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
    if (activeTool === 'eraser') {
      if (eraserMode === 'object') {
        setIsDrawing(false);
        return;
      }
    }

    if (isDrawing && newShape) {
      addShape(ydoc, newShape);
      setNewShape(null);
      setIsDrawing(false);
    }
  };

  // ─── Stylus / Touch Pointer Events ────────────────────────────────────────
  // These run on the outer div (not Konva) so we get raw PointerEvents with
  // pressure and pointerType. We feed coordinates back into Konva's coordinate
  // space manually.

  const stylusDrawing = useRef(false);
  const stylusShapeRef = useRef<import('@/lib/shapes/types').Shape | null>(null);

  const pointerToStageCoords = useCallback((clientX: number, clientY: number) => {
    const stage = stageRef.current;
    if (!stage) return null;
    const container = stage.container();
    const rect = container.getBoundingClientRect();
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    return {
      x: (relX - x) / scale,
      y: (relY - y) / scale,
    };
  }, [x, y, scale]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    // Only handle stylus (pen) and touch here
    if (e.pointerType === 'mouse') return;

    // Palm rejection: if a stylus is already active, ignore touch inputs
    if (e.pointerType === 'touch' && activeStylusPointerId !== null) {
      e.preventDefault();
      return;
    }

    if (e.pointerType === 'pen') {
      activeStylusPointerId = e.pointerId;
    }

    // Capture the pointer so we get move/up even outside the element
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    if (activeTool === 'select' || activeTool === 'hand') return;

    const stagePos = pointerToStageCoords(e.clientX, e.clientY);
    if (!stagePos) return;

    e.preventDefault();

    // Pressure-sensitive stroke width for stylus
    const pressure = e.pointerType === 'pen' ? Math.max(0.1, e.pressure) : 1;
    // Map pressure [0.1..1] → strokeWidth multiplier [0.5..2]
    const pressureWidth = Math.round(
      Math.max(1, Math.min(8, strokeWidth * pressure * 2))
    ) as import('@/lib/shapes/types').ShapeStrokeWidth;

    if (activeTool === 'eraser') {
      stylusDrawing.current = true;
      if (eraserMode === 'brush') {
        const id = nanoid(12);
        const shape: import('@/lib/shapes/types').Shape = {
          id,
          type: 'pen',
          x: stagePos.x,
          y: stagePos.y,
          rotation: 0,
          stroke: '#ffffff',
          strokeWidth: (strokeWidth * 4) as import('@/lib/shapes/types').ShapeStrokeWidth,
          fill: 'transparent',
          fillOpacity: 1,
          points: [stagePos.x, stagePos.y],
          createdBy: userId,
          createdAt: Date.now(),
          isEraser: true,
        };
        stylusShapeRef.current = shape;
        setNewShape(shape);
      }
      return;
    }

    const id = nanoid(12);
    const base = {
      id,
      x: stagePos.x,
      y: stagePos.y,
      rotation: 0,
      stroke,
      strokeWidth: pressureWidth,
      fill,
      fillOpacity,
      createdBy: userId,
      createdAt: Date.now(),
    };

    let shape: import('@/lib/shapes/types').Shape | null = null;
    if (activeTool === 'pen') {
      shape = { ...base, type: 'pen', points: [stagePos.x, stagePos.y] };
    } else if (activeTool === 'rect') {
      shape = { ...base, type: 'rect', width: 0, height: 0 };
    } else if (activeTool === 'ellipse') {
      shape = { ...base, type: 'ellipse', width: 0, height: 0 };
    } else if (activeTool === 'line' || activeTool === 'arrow') {
      shape = { ...base, type: activeTool, points: [stagePos.x, stagePos.y, stagePos.x, stagePos.y] };
    } else if (activeTool === 'text') {
      const textShape: import('@/lib/shapes/types').Shape = {
        ...base,
        type: 'text',
        text: 'Type here...',
        fontSize,
        width: 200,
        rotation: 0,
      };
      addShape(ydoc, textShape);
      return;
    }

    if (shape) {
      stylusShapeRef.current = shape;
      setNewShape(shape);
      stylusDrawing.current = true;
    }
  }, [activeTool, eraserMode, stroke, strokeWidth, fill, userId, fontSize, ydoc, pointerToStageCoords]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;

    // Palm rejection
    if (e.pointerType === 'touch' && activeStylusPointerId !== null) {
      e.preventDefault();
      return;
    }

    if (!stylusDrawing.current || !stylusShapeRef.current) return;

    e.preventDefault();

    const stagePos = pointerToStageCoords(e.clientX, e.clientY);
    if (!stagePos) return;

    const current = stylusShapeRef.current;

    if (current.type === 'pen') {
      const updated = {
        ...current,
        points: [...current.points, stagePos.x, stagePos.y],
      };
      stylusShapeRef.current = updated;
      setNewShape(updated);
    } else if (current.type === 'rect' || current.type === 'ellipse') {
      const updated = {
        ...current,
        width: stagePos.x - current.x,
        height: stagePos.y - current.y,
      };
      stylusShapeRef.current = updated;
      setNewShape(updated);
    } else if (current.type === 'line' || current.type === 'arrow') {
      const updated = {
        ...current,
        points: [current.points[0], current.points[1], stagePos.x, stagePos.y] as [number, number, number, number],
      };
      stylusShapeRef.current = updated;
      setNewShape(updated);
    }
  }, [pointerToStageCoords]);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;

    if (e.pointerType === 'pen' && activeStylusPointerId === e.pointerId) {
      activeStylusPointerId = null;
    }

    if (!stylusDrawing.current) return;
    e.preventDefault();

    const shape = stylusShapeRef.current;
    if (shape) {
      addShape(ydoc, shape);
    }

    stylusShapeRef.current = null;
    stylusDrawing.current = false;
    setNewShape(null);
    setIsDrawing(false);
  }, [ydoc]);

  // ─── Pinch-to-Zoom (touch) ─────────────────────────────────────────────────
  const lastPinchDistRef = useRef<number | null>(null);
  const lastPinchMidRef = useRef<{ x: number; y: number } | null>(null);
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());

  const handleContainerTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    // Register all current touches
    for (const touch of Array.from(e.changedTouches)) {
      activeTouchesRef.current.set(touch.identifier, { x: touch.clientX, y: touch.clientY });
    }
  }, []);

  const handleContainerTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    // Update all current touches
    for (const touch of Array.from(e.changedTouches)) {
      activeTouchesRef.current.set(touch.identifier, { x: touch.clientX, y: touch.clientY });
    }

    const touchIds = Array.from(activeTouchesRef.current.keys());
    if (touchIds.length !== 2) {
      lastPinchDistRef.current = null;
      lastPinchMidRef.current = null;
      return;
    }

    // Two-finger pinch-to-zoom
    e.preventDefault();
    const [t1, t2] = touchIds.map((id) => activeTouchesRef.current.get(id)!);
    const dist = Math.hypot(t2.x - t1.x, t2.y - t1.y);
    const mid = { x: (t1.x + t2.x) / 2, y: (t1.y + t2.y) / 2 };

    if (lastPinchDistRef.current !== null && lastPinchMidRef.current !== null) {
      const stage = stageRef.current;
      if (!stage) return;
      const oldScale = stage.scaleX();
      const container = stage.container();
      const rect = container.getBoundingClientRect();
      const relMid = { x: mid.x - rect.left, y: mid.y - rect.top };

      const pinchScale = dist / lastPinchDistRef.current;
      const newScale = Math.max(0.1, Math.min(oldScale * pinchScale, 10));

      const midPointTo = {
        x: (relMid.x - stage.x()) / oldScale,
        y: (relMid.y - stage.y()) / oldScale,
      };

      setViewport({
        scale: newScale,
        x: relMid.x - midPointTo.x * newScale,
        y: relMid.y - midPointTo.y * newScale,
      });
    }

    lastPinchDistRef.current = dist;
    lastPinchMidRef.current = mid;
  }, [setViewport]);

  const handleContainerTouchEnd = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    for (const touch of Array.from(e.changedTouches)) {
      activeTouchesRef.current.delete(touch.identifier);
    }
    if (activeTouchesRef.current.size < 2) {
      lastPinchDistRef.current = null;
      lastPinchMidRef.current = null;
    }
  }, []);

  // ─── Render Shapes ─────────────────────────────────────────────────────────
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
    <div
      ref={containerRef}
      style={{ touchAction: 'none', position: 'fixed', inset: 0 }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onTouchStart={handleContainerTouchStart}
      onTouchMove={handleContainerTouchMove}
      onTouchEnd={handleContainerTouchEnd}
    >
      <Stage
        width={stageSize.width}
        height={stageSize.height}
        ref={stageRef}
        scaleX={scale}
        scaleY={scale}
        x={x}
        y={y}
        draggable={activeTool === 'hand'}
        onDragEnd={(e) => {
          if (e.target === e.target.getStage()) {
            setViewport({ x: e.target.x(), y: e.target.y(), scale });
          }
        }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        style={{ cursor: activeTool === 'hand' ? 'grab' : activeTool === 'select' ? 'default' : 'crosshair' }}
      >
        <Layer>
          {/* Background Grid */}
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
                if (newBox.width < 5 || newBox.height < 5) {
                  return oldBox;
                }
                return newBox;
              }}
            />
          )}
        </Layer>
      </Stage>
    </div>
  );
}
