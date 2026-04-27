'use client';

import React from 'react';
import { useToolStore } from '@/lib/store/tool-store';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  MousePointer2, Pencil, Square, Circle, Minus, 
  ArrowRight, Type, ImageIcon, Eraser, Hand,
  Undo2, Redo2
} from 'lucide-react';
import * as Y from 'yjs';
import { SHAPE_COLORS } from '@/lib/utils/colors';

import { useRef } from 'react';
import { nanoid } from 'nanoid';
import { toast } from 'sonner';
import { addShape } from '@/lib/shapes/operations';
interface ToolbarProps {
  ydoc: Y.Doc;
  undoManager: { undo: () => void; redo: () => void };
}

export function Toolbar({ ydoc, undoManager }: ToolbarProps) {
  const { activeTool, setTool, stroke, setStroke, strokeWidth, setStrokeWidth } = useToolStore();

  const tools = [
    { id: 'select', icon: MousePointer2, label: 'Select (V)' },
    { id: 'hand', icon: Hand, label: 'Hand (H)' },
    { id: 'pen', icon: Pencil, label: 'Pen (P)' },
    { id: 'rect', icon: Square, label: 'Rectangle (R)' },
    { id: 'ellipse', icon: Circle, label: 'Ellipse (O)' },
    { id: 'line', icon: Minus, label: 'Line (L)' },
    { id: 'arrow', icon: ArrowRight, label: 'Arrow (A)' },
    { id: 'text', icon: Type, label: 'Text (T)' },
    { id: 'image', icon: ImageIcon, label: 'Image (I)' },
    { id: 'eraser', icon: Eraser, label: 'Eraser (E)' },
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image too large. Max 2MB allowed in Local Mode.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const id = nanoid(12);
        // Add image shape at center of viewport
        // For simplicity, we'll just add it at 100, 100
        addShape(ydoc, {
          id,
          type: 'image',
          x: 100,
          y: 100,
          rotation: 0,
          src,
          width: img.width > 800 ? 800 : img.width,
          height: img.width > 800 ? (img.height * (800 / img.width)) : img.height,
          stroke: 'transparent',
          strokeWidth: 1,
          createdBy: 'system', // TODO: get from store
          createdAt: Date.now(),
        });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col items-center gap-4">
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept="image/*" 
        onChange={handleImageUpload} 
      />
      {/* Main Toolbar */}
      <div className="bg-white/80 backdrop-blur-xl p-1.5 rounded-2xl shadow-2xl border border-stone-200 flex items-center gap-1">
        <TooltipProvider>
          {tools.map((tool) => (
            <Tooltip key={tool.id}>
              <TooltipTrigger 
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`w-10 h-10 rounded-xl transition-all ${
                      activeTool === tool.id 
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700 hover:text-white shadow-lg shadow-indigo-500/30' 
                        : 'hover:bg-stone-100 text-stone-600'
                    }`}
                    onClick={() => {
                      if (tool.id === 'image') {
                        fileInputRef.current?.click();
                      } else {
                        setTool(tool.id as import('@/lib/store/tool-store').ToolType);
                      }
                    }}
                  >
                    <tool.icon className="w-5 h-5" />
                  </Button>
                }
              />
              <TooltipContent side="top">
                <p>{tool.label}</p>
              </TooltipContent>
            </Tooltip>
          ))}
          
          <div className="w-px h-6 bg-stone-200 mx-1"></div>

          <Tooltip>
            <TooltipTrigger 
              render={
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="w-10 h-10 rounded-xl text-stone-600 hover:bg-stone-100"
                  onClick={() => undoManager.undo()}
                >
                  <Undo2 className="w-5 h-5" />
                </Button>
              }
            />
            <TooltipContent side="top"><p>Undo (Cmd+Z)</p></TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger 
              render={
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="w-10 h-10 rounded-xl text-stone-600 hover:bg-stone-100"
                  onClick={() => undoManager.redo()}
                >
                  <Redo2 className="w-5 h-5" />
                </Button>
              }
            />
            <TooltipContent side="top"><p>Redo (Cmd+Shift+Z)</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Style Bar */}
      <div className="bg-white/80 backdrop-blur-xl p-3 rounded-2xl shadow-2xl border border-stone-200 flex items-center gap-6">
        {/* Color Palette */}
        <div className="flex items-center gap-1.5">
          {SHAPE_COLORS.map((color) => (
            <button
              key={color}
              className={`w-6 h-6 rounded-full border-2 transition-all hover:scale-125 ${
                stroke === color ? 'border-indigo-600 scale-110' : 'border-transparent'
              }`}
              style={{ backgroundColor: color === 'transparent' ? 'white' : color, backgroundImage: color === 'transparent' ? 'linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%, #ccc), linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%, #ccc)' : 'none', backgroundSize: '8px 8px', backgroundPosition: '0 0, 4px 4px' }}
              onClick={() => setStroke(color)}
            />
          ))}
        </div>

        <div className="w-px h-6 bg-stone-200"></div>

        {/* Stroke Width */}
        <div className="flex items-center gap-1">
          {[1, 2, 4, 8].map((width) => (
            <Button
              key={width}
              variant="ghost"
              size="icon"
              className={`w-8 h-8 rounded-lg ${
                strokeWidth === width ? 'bg-stone-200' : 'hover:bg-stone-100'
              }`}
              onClick={() => setStrokeWidth(width as 1 | 2 | 4 | 8)}
            >
              <div 
                className="bg-stone-800 rounded-full" 
                style={{ width: `${width * 2}px`, height: `${width * 2}px` }} 
              />
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
