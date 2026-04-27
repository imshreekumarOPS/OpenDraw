import { create } from 'zustand';
import { ShapeType, ShapeStrokeWidth } from '@/lib/shapes/types';

export type ToolType = ShapeType | 'select' | 'eraser' | 'hand';

interface ToolState {
  activeTool: ToolType;
  stroke: string;
  strokeWidth: ShapeStrokeWidth;
  fill: string;
  fontSize: number;
  setTool: (tool: ToolState['activeTool']) => void;
  setStroke: (color: string) => void;
  setStrokeWidth: (width: ShapeStrokeWidth) => void;
  setFill: (color: string) => void;
  setFontSize: (size: number) => void;
}

export const useToolStore = create<ToolState>((set) => ({
  activeTool: 'select',
  stroke: '#1E1E1E',
  strokeWidth: 2,
  fill: 'transparent',
  fontSize: 16,
  setTool: (tool) => set({ activeTool: tool }),
  setStroke: (color) => set({ stroke: color }),
  setStrokeWidth: (width) => set({ strokeWidth: width }),
  setFill: (color) => set({ fill: color }),
  setFontSize: (size) => set({ fontSize: size }),
}));
