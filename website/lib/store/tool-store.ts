import { create } from 'zustand';
import { ShapeType, ShapeStrokeWidth } from '@/lib/shapes/types';

export type ToolType = ShapeType | 'select' | 'eraser' | 'hand';

interface ToolState {
  activeTool: ToolType;
  eraserMode: 'object' | 'brush';
  stroke: string;
  strokeWidth: ShapeStrokeWidth;
  fill: string;
  fillOpacity: number;
  fontSize: number;
  setTool: (tool: ToolState['activeTool']) => void;
  setEraserMode: (mode: 'object' | 'brush') => void;
  setStroke: (color: string) => void;
  setStrokeWidth: (width: ShapeStrokeWidth) => void;
  setFill: (color: string) => void;
  setFillOpacity: (opacity: number) => void;
  setFontSize: (size: number) => void;
}

export const useToolStore = create<ToolState>((set) => ({
  activeTool: 'select',
  eraserMode: 'object',
  stroke: '#1E1E1E',
  strokeWidth: 2,
  fill: 'transparent',
  fillOpacity: 1,
  fontSize: 16,
  setTool: (tool) => set({ activeTool: tool }),
  setEraserMode: (mode) => set({ eraserMode: mode }),
  setStroke: (color) => set({ stroke: color }),
  setStrokeWidth: (width) => set({ strokeWidth: width }),
  setFill: (color) => set({ fill: color }),
  setFillOpacity: (opacity) => set({ fillOpacity: opacity }),
  setFontSize: (size) => set({ fontSize: size }),
}));
