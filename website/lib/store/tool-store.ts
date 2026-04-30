import { create } from 'zustand';
import { ShapeType, ShapeStrokeWidth } from '@/lib/shapes/types';

export type ToolType = ShapeType | 'select' | 'eraser' | 'hand';

interface ToolState {
  activeTool: ToolType;
  eraserMode: 'object' | 'brush';
  stroke: string;
  strokeWidth: ShapeStrokeWidth;
  strokeOpacity: number;
  fill: string;
  fillOpacity: number;
  fontSize: number;
  fontStyle: 'normal' | 'bold' | 'italic' | 'bold italic';
  textDecoration: 'none' | 'underline';
  polygonSides: number;
  smoothing: number;
  gridEnabled: boolean;
  gridType: 'dot' | 'line';
  gridInterval: 8 | 16 | 32;
  snapToGrid: boolean;
  setTool: (tool: ToolState['activeTool']) => void;
  setEraserMode: (mode: 'object' | 'brush') => void;
  setStroke: (color: string) => void;
  setStrokeWidth: (width: ShapeStrokeWidth) => void;
  setStrokeOpacity: (opacity: number) => void;
  setFill: (color: string) => void;
  setFillOpacity: (opacity: number) => void;
  setFontSize: (size: number) => void;
  setFontStyle: (style: ToolState['fontStyle']) => void;
  setTextDecoration: (decoration: ToolState['textDecoration']) => void;
  setPolygonSides: (sides: number) => void;
  setSmoothing: (level: number) => void;
  setGridEnabled: (enabled: boolean) => void;
  setGridType: (type: 'dot' | 'line') => void;
  setGridInterval: (interval: 8 | 16 | 32) => void;
  setSnapToGrid: (snap: boolean) => void;
}

export const useToolStore = create<ToolState>((set) => ({
  activeTool: 'select',
  eraserMode: 'object',
  stroke: '#1E1E1E',
  strokeWidth: 2,
  strokeOpacity: 1,
  fill: 'transparent',
  fillOpacity: 1,
  fontSize: 16,
  fontStyle: 'normal',
  textDecoration: 'none',
  polygonSides: 3,
  smoothing: 1, // Default to Medium
  gridEnabled: false,
  gridType: 'dot',
  gridInterval: 16,
  snapToGrid: false,
  setTool: (tool) => set({ activeTool: tool }),
  setEraserMode: (mode) => set({ eraserMode: mode }),
  setStroke: (color) => set({ stroke: color }),
  setStrokeWidth: (width) => set({ strokeWidth: width }),
  setStrokeOpacity: (opacity) => set({ strokeOpacity: opacity }),
  setFill: (color) => set({ fill: color }),
  setFillOpacity: (opacity) => set({ fillOpacity: opacity }),
  setFontSize: (size) => set({ fontSize: size }),
  setFontStyle: (style) => set({ fontStyle: style }),
  setTextDecoration: (decoration) => set({ textDecoration: decoration }),
  setPolygonSides: (sides) => set({ polygonSides: sides }),
  setSmoothing: (level) => set({ smoothing: level }),
  setGridEnabled: (enabled) => set({ gridEnabled: enabled }),
  setGridType: (type) => set({ gridType: type }),
  setGridInterval: (interval) => set({ gridInterval: interval }),
  setSnapToGrid: (snap) => set({ snapToGrid: snap }),
}));
