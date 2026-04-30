'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Stage, Layer, Rect, Transformer, Group } from 'react-konva';
import * as Y from 'yjs';
import { useYArray } from '@/hooks/useYArray';
import { useToolStore } from '@/lib/store/tool-store';
import { useViewportStore } from '@/lib/store/viewport-store';
import { useUserStore } from '@/lib/store/user-store';
import { useFollowStore } from '@/lib/store/follow-store';
import { addShape, updateShape, deleteShape, updateBoundArrows, groupShapes, ungroupShapes, duplicateShapes } from '@/lib/shapes/operations';
import { Shape } from '@/lib/shapes/types';
import { findBestBinding, getPointFromBinding } from '@/lib/utils/binding';
import { RectShape } from './shapes/RectShape';
import { EllipseShape } from './shapes/EllipseShape';
import { LineShape } from './shapes/LineShape';
import { PenShape } from './shapes/PenShape';
import { TextShape } from './shapes/TextShape';
import { TextEditor } from './shapes/TextEditor';
import { TextToolbar } from './TextToolbar';
import { ImageShape } from './shapes/ImageShape';
import { StickyShape } from './shapes/StickyShape';
import { StickyEditor } from './shapes/StickyEditor';
import { PolygonShape } from './shapes/PolygonShape';
import { MermaidShape } from './shapes/MermaidShape';
import { MermaidEditor } from './shapes/MermaidEditor';
import { toast } from 'sonner';
import { nanoid } from 'nanoid';
import { CursorLayer } from './CursorLayer';
import { simplifyPoints, getSmoothingTolerance } from '@/lib/utils/points';
import { Grid } from './Grid';
import { AlignToolbar } from './AlignToolbar';
import { calculateAlignment, getNewPositionAfterAlign, calculateDistribution, AlignType, DistributeType } from '@/lib/utils/alignment';

const snapValue = (val: number, interval: number, enabled: boolean) => {
  if (!enabled) return val;
  return Math.round(val / interval) * interval;
};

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
  const shapes = useYArray(ydoc.getArray('shapes') as Y.Array<Shape>);
  const { 
    activeTool, eraserMode, stroke, strokeWidth, strokeOpacity, 
    fill, fillOpacity, fontSize, fontStyle, textDecoration, 
    polygonSides, smoothing, gridEnabled, gridType, gridInterval, snapToGrid 
  } = useToolStore();
  const { x, y, scale, setViewport } = useViewportStore();
  const { userId } = useUserStore();
  const followingUserId = useFollowStore((s) => s.followingUserId);

  const [isDrawing, setIsDrawing] = useState(false);
  const [newShape, setNewShape] = useState<import('@/lib/shapes/types').Shape | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [justCreatedId, setJustCreatedId] = useState<string | null>(null);
  const [editingStickyId, setEditingStickyId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingMermaidId, setEditingMermaidId] = useState<string | null>(null);
  const [isolatedGroupId, setIsolatedGroupId] = useState<string | null>(null);
  const clipboardRef = useRef<import('@/lib/shapes/types').Shape[]>([]);
  const [selectionRect, setSelectionRect] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const lastEditorClosedRef = useRef<number>(0);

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
      setSelectedIds([]);
    }
    // Clear justCreatedId when switching tools
    setJustCreatedId(null);
    setEditingStickyId(null);
    setEditingTextId(null);
    setEditingMermaidId(null);
  }, [activeTool]);

  useEffect(() => {
    if (transformerRef.current) {
      if (selectedIds.length > 0) {
        const stage = stageRef.current;
        const nodes = selectedIds.map(id => stage.findOne('#' + id)).filter(Boolean);
        
        // Don't show transformer for lines/arrows as they use custom handles
        const filteredNodes = nodes.filter(node => {
          const shape = shapes.find(s => s && (s as any).id === node.id());
          return shape && shape.type !== 'line' && shape.type !== 'arrow';
        });

        transformerRef.current.nodes(filteredNodes);
        transformerRef.current.getLayer().batchDraw();
      } else {
        transformerRef.current.nodes([]);
      }
    }
  }, [selectedIds, shapes]);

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
                strokeOpacity: 1,
                fillOpacity: 1,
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

  // ─── Handle Grouping Shortcuts ─────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      if (isMod && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.shiftKey) {
          // Ungroup
          if (selectedIds.length === 1) {
            ungroupShapes(ydoc, selectedIds[0]);
            setSelectedIds([]);
          }
        } else {
          // Group
          if (selectedIds.length > 1) {
            const newGroupId = groupShapes(ydoc, selectedIds, userId);
            if (newGroupId) setSelectedIds([newGroupId]);
          }
        }
      } else if (e.key === 'Escape' && isolatedGroupId) {
        setIsolatedGroupId(null);
      }
      
      // Copy / Paste / Duplicate
      if (isMod && e.key.toLowerCase() === 'c') {
        if (selectedIds.length > 0) {
          const shapesToCopy = selectedIds.map(id => shapes.find(s => s && (s as any).id === id)).filter(Boolean);
          clipboardRef.current = shapesToCopy as import('@/lib/shapes/types').Shape[];
        }
      }

      if (isMod && e.key.toLowerCase() === 'v') {
        // Only trigger shape paste if not pasting a file/image (handled by handlePaste)
        if (clipboardRef.current.length > 0) {
          const pastedIds = duplicateShapes(ydoc, clipboardRef.current.map(s => s.id), userId, 16);
          if (pastedIds.length > 0) setSelectedIds(pastedIds);
        }
      }

      if (isMod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (selectedIds.length > 0) {
          const dupIds = duplicateShapes(ydoc, selectedIds, userId, 16);
          if (dupIds.length > 0) setSelectedIds(dupIds);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIds, ydoc, userId, isolatedGroupId]);

  // ─── Handle Zooming (wheel) ────────────────────────────────────────────────
  const handleWheel = (e: { evt: WheelEvent }) => {
    e.evt.preventDefault();
    // Suppress viewport changes when following another user
    if (followingUserId) return;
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
      x: snapValue((pos.x - x) / scale, gridInterval, snapToGrid),
      y: snapValue((pos.y - y) / scale, gridInterval, snapToGrid),
    };
  }, [x, y, scale, gridInterval, snapToGrid]);

  const startDrawing = useCallback((stagePos: { x: number; y: number }, effectiveStrokeWidth: number) => {
    const id = nanoid(12);
    const base = {
      id,
      x: stagePos.x,
      y: stagePos.y,
      rotation: 0,
      stroke,
      strokeWidth: strokeWidth as import('@/lib/shapes/types').ShapeStrokeWidth,
      strokeOpacity,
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
    } else if (activeTool === 'pen' || activeTool === 'highlighter') {
      shape = { 
        ...base, 
        type: activeTool, 
        points: [stagePos.x, stagePos.y],
        smoothing,
        strokeWidth: activeTool === 'highlighter' ? (strokeWidth < 12 ? 12 : strokeWidth) as any : base.strokeWidth 
      };
    } else if (activeTool === 'line' || activeTool === 'arrow') {
      let startX = stagePos.x;
      let startY = stagePos.y;
      let startBinding = undefined;

      if (activeTool === 'arrow') {
        const binding = findBestBinding(stagePos, shapes);
        if (binding) {
          const boundShape = shapes.find(s => s && (s as any).id === binding.shapeId);
          if (boundShape) {
            const p = getPointFromBinding(binding, boundShape);
            startX = p.x;
            startY = p.y;
            startBinding = binding;
          }
        }
      }

      shape = { 
        ...base, 
        type: activeTool, 
        x: startX, 
        y: startY, 
        points: [startX, startY, startX, startY],
        startBinding 
      } as any;
    } else if (activeTool === 'text') {
            shape = { ...base, type: 'text', text: '', fontSize, width: 0, rotation: 0, fontStyle, textDecoration };

    } else if (activeTool === 'sticky') {
      shape = { 
        ...base, 
        type: 'sticky', 
        text: '', 
        fontSize: 20, 
        width: 150, 
        height: 150, 
        bgColor: fill === 'transparent' ? '#fef08a' : fill,
        rotation: 0 
      };
      setJustCreatedId(id);
      setEditingStickyId(id);
      setSelectedIds([id]);
      addShape(ydoc, shape);
      return null;
    } else if (activeTool === 'mermaid') {
      shape = {
        ...base,
        type: 'mermaid',
        code: 'graph TD\n  A[Start] --> B{Is it working?}\n  B -- Yes --> C[Great!]\n  B -- No --> D[Keep trying]',
        width: 0,
        height: 0,
      };
    } else if (activeTool === 'regularPolygon') {
      shape = { ...base, type: 'regularPolygon', sides: polygonSides, radius: 0 };
    } else if (activeTool === 'star') {
      shape = { ...base, type: 'star', numPoints: polygonSides, innerRadius: 0, outerRadius: 0 };
    }
    return shape;
  }, [activeTool, stroke, strokeWidth, strokeOpacity, fill, fillOpacity, userId, fontSize, polygonSides, smoothing, ydoc, setEditingTextId, setEditingStickyId, setSelectedIds]);

  const handleAlign = (type: AlignType) => {
    if (selectedIds.length < 2) return;
    const stage = stageRef.current;
    if (!stage) return;
    
    const nodes = selectedIds.map(id => stage.findOne('#' + id)).filter(Boolean);
    const boxes = nodes.map(node => node.getClientRect({ relativeTo: stage }));
    
    const alignValue = calculateAlignment(type, boxes);
    
    ydoc.transact(() => {
      nodes.forEach((node, i) => {
        const id = node.id();
        const box = boxes[i];
        const updates = getNewPositionAfterAlign(type, box, alignValue);
        
        if (updates.x !== undefined) {
          const delta = updates.x - box.x;
          updateShape(ydoc, id, { x: node.x() + delta });
        }
        if (updates.y !== undefined) {
          const delta = updates.y - box.y;
          updateShape(ydoc, id, { y: node.y() + delta });
        }
      });
    });
  };

  const handleDistribute = (type: DistributeType) => {
    if (selectedIds.length < 3) return;
    const stage = stageRef.current;
    if (!stage) return;

    const nodes = selectedIds.map(id => stage.findOne('#' + id)).filter(Boolean);
    const nodesWithBoxes = nodes.map(node => ({
      id: node.id(),
      node,
      box: node.getClientRect({ relativeTo: stage })
    }));

    const distributions = calculateDistribution(type, nodesWithBoxes);
    
    ydoc.transact(() => {
      distributions.forEach(dist => {
        const item = nodesWithBoxes.find(n => n.id === dist.id)!;
        if (dist.x !== undefined) {
          const delta = dist.x - item.box.x;
          updateShape(ydoc, dist.id, { x: item.node.x() + delta });
        }
        if (dist.y !== undefined) {
          const delta = dist.y - item.box.y;
          updateShape(ydoc, dist.id, { y: item.node.y() + delta });
        }
      });
    });
  };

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

    if (Date.now() - lastEditorClosedRef.current < 200) {
      return;
    }

    if (activeTool === 'select' || activeTool === 'hand') {
      if (clickedOnEmpty) {
        setSelectedIds([]);
        if (activeTool === 'select') {
          const pos = stageRef.current.getPointerPosition()!;
          setSelectionRect({
            x1: (pos.x - x) / scale,
            y1: (pos.y - y) / scale,
            x2: (pos.x - x) / scale,
            y2: (pos.y - y) / scale,
          });
        }
      } else if (activeTool === 'select') {
        const isShift = e.evt.shiftKey;
        // Find the selectable parent (top-most group or the shape itself)
        let target = e.target;
        while (target.getParent() && target.getParent().getType() === 'Group' && target.getParent().id() !== isolatedGroupId) {
          target = target.getParent();
        }
        
        const clickedId = target.id() || target.attrs.id;
        if (clickedId) {
          if (isShift) {
            setSelectedIds(prev => prev.includes(clickedId) ? prev.filter(id => id !== clickedId) : [...prev, clickedId]);
          } else {
            setSelectedIds([clickedId]);
          }
        }
      }
      return;
    }

    if (!clickedOnEmpty) {
      const target = e.target;
      const targetName = target.name?.() || target.attrs?.name;
      const targetId = target.id?.() || target.attrs?.id;
      
      if (activeTool === 'text' && (targetName === 'text' || target.getType() === 'Text')) {
        setEditingTextId(targetId);
        return;
      }
      if (activeTool === 'sticky' && (targetName === 'sticky' || targetId?.includes('sticky'))) {
        setEditingStickyId(targetId);
        return;
      }
      if (activeTool === 'mermaid' && (targetName === 'mermaid' || targetId?.includes('mermaid'))) {
        setEditingMermaidId(targetId);
        return;
      }
    }

    if (activeTool === 'eraser') {
      setIsDrawing(true);
      if (eraserMode === 'object') {
        if (!clickedOnEmpty) {
          // Find the shape ID by traversing up the tree (for complex shapes like Sticky)
          let current = e.target;
          let shapeId = null;
          while (current && current !== e.target.getStage()) {
            shapeId = current.id?.() || current.attrs?.id;
            if (shapeId) break;
            current = current.getParent();
          }
          
          if (shapeId) {
            deleteShape(ydoc, shapeId);
          }
        }
        return;
      }

      const pos = stageRef.current.getPointerPosition();
      const stagePos = {
        x: snapValue((pos.x - x) / scale, gridInterval, snapToGrid),
        y: snapValue((pos.y - y) / scale, gridInterval, snapToGrid),
      };

      const id = nanoid(12);
      const shape: import('@/lib/shapes/types').Shape = {
        id,
        type: 'pen',
        x: stagePos.x,
        y: stagePos.y,
        rotation: 0,
        stroke: '#ffffff',
        strokeWidth: (strokeWidth * 4) as import('@/lib/shapes/types').ShapeStrokeWidth,
        strokeOpacity: 1,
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

    const stagePos = getStagePointerPos();
    if (!stagePos) return;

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

    if (selectionRect) {
      const pos = stageRef.current.getPointerPosition()!;
      setSelectionRect(prev => prev ? { 
        ...prev, 
        x2: (pos.x - x) / scale, 
        y2: (pos.y - y) / scale 
      } : null);
      return;
    }

    if (activeTool === 'eraser' && isDrawing) {
      if (eraserMode === 'object') {
        const isNotStage = e.target !== e.target.getStage();
        if (isNotStage) {
          let current = e.target;
          let shapeId = null;
          while (current && current !== e.target.getStage()) {
            shapeId = current.id?.() || current.attrs?.id;
            if (shapeId) break;
            current = current.getParent();
          }
          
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
      x: snapValue((pointerPos.x - x) / scale, gridInterval, snapToGrid),
      y: snapValue((pointerPos.y - y) / scale, gridInterval, snapToGrid),
    };

    if (newShape.type === 'rect' || newShape.type === 'ellipse' || newShape.type === 'text') {
      setNewShape({
        ...newShape,
        width: stagePos.x - newShape.x,
        height: newShape.type === 'text' ? newShape.height : stagePos.y - newShape.y,
      });
    } else if (newShape.type === 'pen' || newShape.type === 'highlighter') {
      setNewShape({
        ...newShape,
        points: [...newShape.points, stagePos.x, stagePos.y],
      });
    } else if (newShape.type === 'line' || newShape.type === 'arrow') {
      let endX = stagePos.x;
      let endY = stagePos.y;
      let endBinding = undefined;

      if (newShape.type === 'arrow') {
        const binding = findBestBinding(stagePos, shapes, newShape.id);
        if (binding) {
          const boundShape = shapes.find(s => s && (s as any).id === binding.shapeId);
          if (boundShape) {
            const p = getPointFromBinding(binding, boundShape);
            endX = p.x;
            endY = p.y;
            endBinding = binding;
          }
        }
      }

      setNewShape({
        ...newShape,
        points: [newShape.points[0], newShape.points[1], endX, endY],
        endBinding,
      } as any);
    } else if (newShape.type === 'regularPolygon') {
      const dist = Math.sqrt(Math.pow(stagePos.x - (newShape as any).x, 2) + Math.pow(stagePos.y - (newShape as any).y, 2));
      setNewShape({
        ...newShape,
        radius: dist,
      } as any);
    } else if (newShape.type === 'star') {
      const dist = Math.sqrt(Math.pow(stagePos.x - (newShape as any).x, 2) + Math.pow(stagePos.y - (newShape as any).y, 2));
      setNewShape({
        ...newShape,
        outerRadius: dist,
        innerRadius: dist / 2,
      } as any);
    }
  };

  const handleMouseUp = (e: any) => {
    if (selectionRect) {
      const { x1, y1, x2, y2 } = selectionRect;
      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);

      const stage = stageRef.current!;
      const selected: string[] = [];

      // Find all shapes and groups. 
      const possibleNodes = stage.find('.group, Shape');
      
      possibleNodes.forEach((node: any) => {
        // Skip nodes that don't have an ID
        if (!node.id()) return;

        // Only select top-level shapes or direct children of isolated group
        const parent = node.getParent();
        if (isolatedGroupId) {
          if (parent.id() !== isolatedGroupId) return;
        } else {
          if (parent.getType() !== 'Layer') return;
        }

        const box = node.getClientRect({ relativeTo: stage });
        const nodeX = box.x;
        const nodeY = box.y;
        const nodeW = box.width;
        const nodeH = box.height;

        // Check for containment
        if (
          nodeX >= minX && nodeX + nodeW <= maxX &&
          nodeY >= minY && nodeY + nodeH <= maxY
        ) {
          selected.push(node.id());
        }
      });

      if (selected.length > 0) {
        const isShift = e.evt && e.evt.shiftKey;
        if (isShift) {
          setSelectedIds(prev => Array.from(new Set([...prev, ...selected])));
        } else {
          setSelectedIds(selected);
        }
      }
      setSelectionRect(null);
      return;
    }

    if (activeTool === 'eraser') {
      if (eraserMode === 'object') {
        setIsDrawing(false);
        return;
      }
    }

    if (isDrawing && newShape) {
      let finalShape = newShape;
      
      // Simplify points for pen/highlighter
      if ((newShape.type === 'pen' || newShape.type === 'highlighter') && !newShape.isEraser) {
        const tolerance = getSmoothingTolerance(smoothing);
        const simplifiedPoints = simplifyPoints(newShape.points, tolerance);
        finalShape = {
          ...newShape,
          points: simplifiedPoints
        } as typeof newShape;
      }

      if (finalShape.type === 'text') {
        if (Math.abs(finalShape.width) < 10) {
          finalShape = { ...finalShape, width: 200 };
        }
        setEditingTextId(finalShape.id);
      }

      if (finalShape.type === 'mermaid') {
        if (Math.abs(finalShape.width) < 10) {
          finalShape = { ...finalShape, width: 300, height: 200 };
        }
        setEditingMermaidId(finalShape.id);
      }

      addShape(ydoc, finalShape);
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
      x: snapValue((relX - x) / scale, gridInterval, snapToGrid),
      y: snapValue((relY - y) / scale, gridInterval, snapToGrid),
    };
  }, [x, y, scale, gridInterval, snapToGrid]);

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

    if (Date.now() - lastEditorClosedRef.current < 200) {
      return;
    }

    const stagePos = pointerToStageCoords(e.clientX, e.clientY);
    if (!stagePos) return;

    const stageNode = stageRef.current;
    const intersectedNode = stageNode?.getIntersection(stagePos);
    const isActuallyEmpty = !intersectedNode || intersectedNode === stageNode;

    if (!isActuallyEmpty) {
      const targetName = intersectedNode.name?.() || intersectedNode.attrs?.name;
      const targetId = intersectedNode.id?.() || intersectedNode.attrs?.id;

      if (activeTool === 'text' && (targetName === 'text' || intersectedNode.getType() === 'Text')) {
        setEditingTextId(targetId);
        return;
      }
      if (activeTool === 'sticky' && (targetName === 'sticky' || targetId?.includes('sticky'))) {
        setEditingStickyId(targetId);
        return;
      }
      if (activeTool === 'mermaid' && (targetName === 'mermaid' || targetId?.includes('mermaid'))) {
        setEditingMermaidId(targetId);
        return;
      }
    }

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
          strokeOpacity: 1,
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
      strokeOpacity,
      fill,
      fillOpacity,
      createdBy: userId,
      createdAt: Date.now(),
    };

    let shape: import('@/lib/shapes/types').Shape | null = null;
    if (activeTool === 'pen' || activeTool === 'highlighter') {
      shape = { 
        ...base, 
        type: activeTool, 
        points: [stagePos.x, stagePos.y],
        smoothing,
        strokeWidth: activeTool === 'highlighter' ? (strokeWidth < 12 ? 12 : strokeWidth) as any : pressureWidth
      };
    } else if (activeTool === 'rect') {
      shape = { ...base, type: 'rect', width: 0, height: 0 };
    } else if (activeTool === 'ellipse') {
      shape = { ...base, type: 'ellipse', width: 0, height: 0 };
    } else if (activeTool === 'line' || activeTool === 'arrow') {
      shape = { ...base, type: activeTool, points: [stagePos.x, stagePos.y, stagePos.x, stagePos.y] };
    } else if (activeTool === 'text') {
            shape = { ...base, type: 'text', text: '', fontSize, width: 0, rotation: 0, fontStyle, textDecoration };

    } else if (activeTool === 'sticky') {
      const stickyShape: import('@/lib/shapes/types').Shape = {
        ...base,
        type: 'sticky',
        text: '',
        fontSize: 20,
        width: 150,
        height: 150,
        bgColor: fill === 'transparent' ? '#fef08a' : fill,
        rotation: 0,
      };
      setJustCreatedId(id);
      setEditingStickyId(id);
      setSelectedIds([id]);
      addShape(ydoc, stickyShape);
      return;
    } else if (activeTool === 'mermaid') {
      shape = {
        ...base,
        type: 'mermaid',
        code: 'graph TD\n  A[Start] --> B{Is it working?}\n  B -- Yes --> C[Great!]\n  B -- No --> D[Keep trying]',
        width: 0,
        height: 0,
      };
    }

    if (shape) {
      stylusShapeRef.current = shape;
      setNewShape(shape);
      stylusDrawing.current = true;
    }
  }, [activeTool, eraserMode, stroke, strokeWidth, strokeOpacity, fill, fillOpacity, userId, fontSize, smoothing, ydoc, pointerToStageCoords, setEditingTextId, setEditingStickyId, setSelectedIds]);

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

    if (current.type === 'pen' || current.type === 'highlighter') {
      // Pressure-sensitive stroke width update
      const pressure = e.pointerType === 'pen' ? Math.max(0.1, e.pressure) : 1;
      const pressureWidth = Math.round(
        Math.max(1, Math.min(32, strokeWidth * pressure * 2))
      ) as import('@/lib/shapes/types').ShapeStrokeWidth;

      const updated = {
        ...current,
        points: [...current.points, stagePos.x, stagePos.y],
        strokeWidth: pressureWidth,
      } as import('@/lib/shapes/types').PenShape;
      stylusShapeRef.current = updated;
      setNewShape(updated);
    } else if (current.type === 'rect' || current.type === 'ellipse' || current.type === 'text' || current.type === 'mermaid') {
      const updated = {
        ...current,
        width: stagePos.x - current.x,
        height: current.type === 'text' ? (current as any).height : stagePos.y - current.y,
      };
      stylusShapeRef.current = updated;
      setNewShape(updated);
    } else if (current.type === 'line' || current.type === 'arrow') {
      let endX = stagePos.x;
      let endY = stagePos.y;
      let endBinding = undefined;

      if (current.type === 'arrow') {
        const binding = findBestBinding(stagePos, shapes, current.id);
        if (binding) {
          const boundShape = shapes.find(s => s && (s as any).id === binding.shapeId);
          if (boundShape) {
            const p = getPointFromBinding(binding, boundShape);
            endX = p.x;
            endY = p.y;
            endBinding = binding;
          }
        }
      }

      const updated = {
        ...current,
        points: [current.points[0], current.points[1], endX, endY] as [number, number, number, number],
        endBinding,
      } as any;
      stylusShapeRef.current = updated;
      setNewShape(updated);
    } else if (current.type === 'regularPolygon') {
      const dist = Math.sqrt(Math.pow(stagePos.x - current.x, 2) + Math.pow(stagePos.y - current.y, 2));
      const updated = {
        ...current,
        radius: dist,
      } as any;
      stylusShapeRef.current = updated;
      setNewShape(updated);
    } else if (current.type === 'star') {
      const dist = Math.sqrt(Math.pow(stagePos.x - current.x, 2) + Math.pow(stagePos.y - current.y, 2));
      const updated = {
        ...current,
        outerRadius: dist,
        innerRadius: dist / 2,
      } as any;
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
      let finalShape = shape;
      
      // Simplify points for pen/highlighter
      if ((shape.type === 'pen' || shape.type === 'highlighter') && !shape.isEraser) {
        const tolerance = getSmoothingTolerance(smoothing);
        const simplifiedPoints = simplifyPoints(shape.points, tolerance);
        finalShape = {
          ...shape,
          points: simplifiedPoints
        } as typeof shape;
      }

      if (finalShape.type === 'text') {
        if (Math.abs(finalShape.width) < 10) {
          finalShape = { ...finalShape, width: 200 };
        }
        setEditingTextId(finalShape.id);
      }

      if (finalShape.type === 'mermaid') {
        if (Math.abs(finalShape.width) < 10) {
          finalShape = { ...finalShape, width: 300, height: 200 };
        }
        setEditingMermaidId(finalShape.id);
      }

      addShape(ydoc, finalShape);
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
      // Suppress pinch zoom when following
      if (followingUserId) {
        lastPinchDistRef.current = dist;
        lastPinchMidRef.current = mid;
        return;
      }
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
  const renderShape = (s: import('@/lib/shapes/types').Shape, parentId?: string) => {
    if (!s) return null;
    const isIsolated = isolatedGroupId === parentId;
    
    const commonProps = {
      name: s.type,
      draggable: activeTool === 'select' && (parentId === undefined || isIsolated),
      onSelect: (e?: any) => {
        if (activeTool === 'select') {
          const isShift = e?.evt?.shiftKey;
          
          // If we are in isolation mode and this is a child of the isolated group, select it.
          // Otherwise, if this has a parent and we aren't isolated in it, tell the parent to be selected.
          if (parentId && !isIsolated) {
            // This is handled by the parent group's onClick usually, 
            // but for nested groups we need to be careful.
            return; 
          }

          if (isShift) {
            setSelectedIds(prev => prev.includes(s.id) ? prev.filter(id => id !== s.id) : [...prev, s.id]);
          } else {
            setSelectedIds([s.id]);
          }
        }
      },
      onChange: (updates: Partial<import('@/lib/shapes/types').Shape>) => {
        updateShape(ydoc, s.id, updates);
        updateBoundArrows(ydoc, s.id, { ...s, ...updates } as any);
      },
      dragBoundFunc: (pos: { x: number; y: number }) => {
        if (!snapToGrid) return pos;
        const stageX = (pos.x - x) / scale;
        const stageY = (pos.y - y) / scale;
        const snappedX = Math.round(stageX / gridInterval) * gridInterval;
        const snappedY = Math.round(stageY / gridInterval) * gridInterval;
        return {
          x: snappedX * scale + x,
          y: snappedY * scale + y
        };
      }
    };

    switch (s.type) {
      case 'rect':
        return <RectShape key={s.id} shape={s as import('@/lib/shapes/types').RectShape} {...commonProps} />;
      case 'ellipse':
        return <EllipseShape key={s.id} shape={s as import('@/lib/shapes/types').EllipseShape} {...commonProps} />;
      case 'line':
      case 'arrow':
        return (
          <LineShape 
            key={s.id} 
            shape={s as import('@/lib/shapes/types').LineShape | import('@/lib/shapes/types').ArrowShape} 
            isSelected={selectedIds.includes(s.id)}
            allShapes={shapes}
            {...commonProps} 
          />
        );
      case 'pen':
      case 'highlighter':
        return <PenShape key={s.id} shape={s as import('@/lib/shapes/types').PenShape} {...commonProps} />;
      case 'text':
        return (
          <TextShape 
            key={s.id} 
            shape={s as import('@/lib/shapes/types').TextShape} 
            onEdit={setEditingTextId}
            {...commonProps} 
          />
        );
      case 'image':
        return <ImageShape key={s.id} shape={s as import('@/lib/shapes/types').ImageShape} {...commonProps} />;
      case 'sticky':
        return (
          <StickyShape 
            key={s.id} 
            shape={s as import('@/lib/shapes/types').StickyShape} 
            onEdit={setEditingStickyId}
            isEditing={editingStickyId === s.id}
            {...commonProps} 
          />
        );
      case 'regularPolygon':
      case 'star':
        return (
          <PolygonShape
            key={s.id}
            shape={s as import('@/lib/shapes/types').RegularPolygonShape | import('@/lib/shapes/types').StarShape}
            {...commonProps}
          />
        );
      case 'mermaid':
        return (
          <MermaidShape 
            key={s.id} 
            shape={s as import('@/lib/shapes/types').MermaidShape} 
            {...commonProps} 
          />
        );
      case 'group':
        const isIsolated = isolatedGroupId === s.id;
        return (
          <Group 
            key={s.id} 
            id={s.id} 
            name="group"
            draggable={commonProps.draggable && !isIsolated}
            dragBoundFunc={commonProps.dragBoundFunc}
            onDblClick={(e) => {
              e.cancelBubble = true;
              setIsolatedGroupId(s.id);
            }}
            onClick={(e) => {
              if (isIsolated) return;
              commonProps.onSelect(e);
            }}
            onDragEnd={(e) => {
              if (isIsolated) return;
              commonProps.onChange({ x: e.target.x(), y: e.target.y() });
            }}
            opacity={isolatedGroupId && isolatedGroupId !== s.id && parentId !== isolatedGroupId ? 0.3 : 1}
          >
            {(s as any).children.map((child: any) => renderShape(child, s.id))}
          </Group>
        );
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
        draggable={activeTool === 'hand' && !followingUserId}
        onDragEnd={(e) => {
          if (followingUserId) return;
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
          {gridEnabled && (
            <Grid 
              type={gridType} 
              interval={gridInterval} 
              x={x} y={y} scale={scale} 
              width={stageSize.width} 
              height={stageSize.height} 
            />
          )}

          {/* Render all shapes from Yjs — useYArray returns plain JSON objects */}
          {shapes.map((s: unknown) => s && renderShape(s as import('@/lib/shapes/types').Shape))}

          {/* Exit Isolation Mode indicator */}
          {isolatedGroupId && (
            <Rect
              x={-5000} y={-5000} width={10000} height={10000}
              fill="transparent"
              onClick={() => setIsolatedGroupId(null)}
              onDblClick={() => setIsolatedGroupId(null)}
            />
          )}

          {/* Render currently drawing shape */}
          {newShape && renderShape(newShape)}

          {/* Selection Rect */}
          {selectionRect && (
            <Rect
              x={Math.min(selectionRect.x1, selectionRect.x2)}
              y={Math.min(selectionRect.y1, selectionRect.y2)}
              width={Math.abs(selectionRect.x2 - selectionRect.x1)}
              height={Math.abs(selectionRect.y2 - selectionRect.y1)}
              fill="rgba(79, 70, 229, 0.1)"
              stroke="#4f46e5"
              strokeWidth={1 / scale}
              dash={[5 / scale, 5 / scale]}
              listening={false}
            />
          )}

          {/* Remote User Cursors Layer */}
          <CursorLayer provider={provider} />

          {/* Transformer for selection */}
          {selectedIds.length > 0 && (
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

      {/* Sticky Note Editor Overlay */}
      {editingStickyId && containerRef.current && (
        (() => {
          const shape = shapes.find(s => s && (s as any).id === editingStickyId) as import('@/lib/shapes/types').StickyShape;
          if (!shape) return null;
          
          const stage = stageRef.current;
          const node = stage.findOne('#' + editingStickyId);
          if (!node) return null;

          const containerRect = containerRef.current.getBoundingClientRect();
          const absPos = node.getAbsolutePosition();

          return (
            <StickyEditor
              shape={shape}
              stageScale={scale}
              containerRect={containerRect}
              absPos={absPos}
              onClose={(newText) => {
                updateShape(ydoc, editingStickyId, { text: newText });
                setEditingStickyId(null);
                setJustCreatedId(null);
                lastEditorClosedRef.current = Date.now();
              }}
            />
          );
        })()
      )}

      {/* Text Editor Overlay */}
      {editingTextId && containerRef.current && (
        (() => {
          const shape = shapes.find(s => s && (s as any).id === editingTextId) as import('@/lib/shapes/types').TextShape;
          if (!shape) return null;
          
          const stage = stageRef.current;
          const node = stage?.findOne('#' + editingTextId);

          const containerRect = containerRef.current.getBoundingClientRect();
          // Use Konva node abs position when available; otherwise compute from shape + viewport
          const absPos = node
            ? node.getAbsolutePosition()
            : { x: shape.x * scale + x, y: shape.y * scale + y };

          return (
            <TextEditor
              shape={shape}
              stageScale={scale}
              containerRect={containerRect}
              absPos={absPos}
              onClose={(newText) => {
                if (!newText || newText.trim() === '') {
                  // Remove the shape if user left it empty
                  deleteShape(ydoc, editingTextId);
                } else {
                  updateShape(ydoc, editingTextId, { text: newText });
                }
                setEditingTextId(null);
                lastEditorClosedRef.current = Date.now();
              }}
            />
          );
        })()
      )}

      {/* Mermaid Editor Overlay */}
      {editingMermaidId && containerRef.current && (
        (() => {
          const shape = shapes.find(s => s && (s as any).id === editingMermaidId) as import('@/lib/shapes/types').MermaidShape;
          if (!shape) return null;
          
          const stage = stageRef.current;
          const node = stage?.findOne('#' + editingMermaidId);

          const absPos = node
            ? node.getAbsolutePosition()
            : { x: shape.x * scale + x, y: shape.y * scale + y };

          return (
            <MermaidEditor
              shape={shape}
              stageScale={scale}
              absPos={absPos}
              onClose={(newCode) => {
                if (!newCode || newCode.trim() === '') {
                  deleteShape(ydoc, editingMermaidId);
                } else {
                  updateShape(ydoc, editingMermaidId, { code: newCode });
                }
                setEditingMermaidId(null);
                lastEditorClosedRef.current = Date.now();
              }}
            />
          );
        })()
      )}

      {selectedIds.length === 1 && !editingTextId && containerRef.current && (
        (() => {
          const selectedId = selectedIds[0];
          const shape = shapes.find(s => s && (s as any).id === selectedId) as import('@/lib/shapes/types').Shape;
          if (!shape || shape.type !== 'text') return null;
          
          const stage = stageRef.current;
          const node = stage.findOne('#' + selectedId);
          if (!node) return null;

          const containerRect = containerRef.current.getBoundingClientRect();
          const absPos = node.getAbsolutePosition();

          const textShape = shape as import('@/lib/shapes/types').TextShape;

          const toggleStyle = (style: 'bold' | 'italic') => {
            let current = textShape.fontStyle || 'normal';
            if (current === 'normal') {
              updateShape(ydoc, selectedId, { fontStyle: style });
            } else if (current === style) {
              updateShape(ydoc, selectedId, { fontStyle: 'normal' });
            } else if (current.includes(style)) {
              const remaining = current.replace(style, '').trim();
              updateShape(ydoc, selectedId, { fontStyle: remaining || 'normal' });
            } else {
              updateShape(ydoc, selectedId, { fontStyle: `${current} ${style}` });
            }
          };

          return (
            <TextToolbar
              shape={textShape}
              stageScale={scale}
              containerRect={containerRect}
              absPos={absPos}
              onToggleBold={() => toggleStyle('bold')}
              onToggleItalic={() => toggleStyle('italic')}
              onToggleUnderline={() => {
                updateShape(ydoc, selectedId, { 
                  textDecoration: textShape.textDecoration === 'underline' ? 'none' : 'underline' 
                });
              }}
            />
          );
        })()
      )}

      {/* Align & Distribute Toolbar Overlay */}
      {selectedIds.length >= 2 && containerRef.current && (
        (() => {
          const stage = stageRef.current;
          if (!stage) return null;
          
          const nodes = selectedIds.map(id => stage.findOne('#' + id)).filter(Boolean);
          if (nodes.length < 2) return null;

          const boxes = nodes.map(node => node.getClientRect({ relativeTo: stage }));
          const minX = Math.min(...boxes.map(b => b.x));
          const minY = Math.min(...boxes.map(b => b.y));
          const maxX = Math.max(...boxes.map(b => b.x + b.width));

          const absPos = {
            x: ((minX + maxX) / 2) * scale + x,
            y: minY * scale + y
          };

          return (
            <div 
              className="absolute z-50 -translate-x-1/2 -translate-y-[120%]"
              style={{
                left: absPos.x,
                top: absPos.y,
              }}
            >
              <AlignToolbar 
                onAlign={handleAlign}
                onDistribute={handleDistribute}
              />
            </div>
          );
        })()
      )}
    </div>
  );

  // ─── Paste & Drop Handlers ────────────────────────────────────────────────
  useEffect(() => {
    const isMermaidCode = (text: string) => {
      const patterns = [
        /^graph\s/i, /^flowchart\s/i, /^sequenceDiagram/i, /^gantt/i,
        /^classDiagram/i, /^stateDiagram/i, /^erDiagram/i, /^journey/i,
        /^pie/i, /^quadrantChart/i, /^requirementDiagram/i, /^gitGraph/i,
        /^C4Context/i, /^mindmap/i, /^timeline/i, /^zenuml/i, /^sankey/i
      ];
      return patterns.some(p => p.test(text.trim()));
    };

    const handleGlobalPaste = (e: ClipboardEvent) => {
      if (editingTextId || editingStickyId || editingMermaidId) return;
      
      const text = e.clipboardData?.getData('text');
      if (text && isMermaidCode(text)) {
        e.preventDefault();
        const stage = stageRef.current;
        if (!stage) return;

        const pos = stage.getPointerPosition() || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
        const stagePos = {
          x: (pos.x - x) / scale,
          y: (pos.y - y) / scale,
        };

        const id = nanoid(12);
        addShape(ydoc, {
          id,
          type: 'mermaid',
          x: stagePos.x,
          y: stagePos.y,
          rotation: 0,
          code: text.trim(),
          width: 400,
          height: 300,
          stroke: '#1E1E1E',
          strokeWidth: 2,
          strokeOpacity: 1,
          createdBy: userId,
          createdAt: Date.now(),
        });
        toast.success('Mermaid diagram created from clipboard');
      }
    };

    const handleGlobalDrop = (e: DragEvent) => {
      e.preventDefault();
      const text = e.dataTransfer?.getData('text');
      if (text && isMermaidCode(text)) {
        const stage = stageRef.current;
        if (!stage) return;

        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;

        const stagePos = {
          x: (e.clientX - rect.left - x) / scale,
          y: (e.clientY - rect.top - y) / scale,
        };

        const id = nanoid(12);
        addShape(ydoc, {
          id,
          type: 'mermaid',
          x: stagePos.x,
          y: stagePos.y,
          rotation: 0,
          code: text.trim(),
          width: 400,
          height: 300,
          stroke: '#1E1E1E',
          strokeWidth: 2,
          strokeOpacity: 1,
          createdBy: userId,
          createdAt: Date.now(),
        });
        toast.success('Mermaid diagram created from drop');
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    window.addEventListener('drop', handleGlobalDrop);
    window.addEventListener('dragover', (e) => e.preventDefault());

    return () => {
      window.removeEventListener('paste', handleGlobalPaste);
      window.removeEventListener('drop', handleGlobalDrop);
    };
  }, [ydoc, x, y, scale, userId, editingTextId, editingStickyId, editingMermaidId]);
}
