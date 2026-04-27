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
  const { 
    activeTool, setTool, eraserMode, setEraserMode, 
    stroke, setStroke, strokeWidth, setStrokeWidth,
    fill, setFill, fillOpacity, setFillOpacity 
  } = useToolStore();
  const [hoveredTool, setHoveredTool] = React.useState<string | null>(null);
  const hoverTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = (id: string) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setHoveredTool(id);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredTool(null);
    }, 300);
  };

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
          fillOpacity: 1,
          createdBy: 'system', // TODO: get from store
          createdAt: Date.now(),
        });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isShapeTool = ['rect', 'ellipse', 'pen', 'line', 'arrow', 'select'].includes(activeTool);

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
      <div className="bg-white/80 backdrop-blur-xl p-1.5 rounded-2xl shadow-2xl border border-stone-200 flex items-center gap-1 max-w-[95vw] overflow-x-auto no-scrollbar">
        <TooltipProvider>
          {tools.map((tool) => (
            <div 
              key={tool.id} 
              className="relative"
              onMouseEnter={() => handleMouseEnter(tool.id)}
              onMouseLeave={handleMouseLeave}
            >
              <Tooltip>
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
                <TooltipContent side="top" sideOffset={14} className={tool.id === 'eraser' ? 'hidden' : ''}>
                  <p>{tool.label}</p>
                </TooltipContent>
              </Tooltip>
              
              {/* Eraser Options Popover on Hover */}
              {tool.id === 'eraser' && hoveredTool === 'eraser' && (
                <div className="absolute left-1/2 -translate-x-1/2 bottom-[110%] mb-2 bg-white/90 backdrop-blur-xl p-1.5 rounded-xl shadow-xl border border-stone-200 flex flex-col gap-1 min-w-[max-content] animate-in fade-in zoom-in-95 duration-200">
                  <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider px-2 pt-0.5 text-center">
                    Eraser (E)
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`h-8 px-3 rounded-lg text-xs font-medium ${eraserMode === 'object' ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-stone-100 text-stone-600'}`}
                      onClick={() => {
                        setEraserMode('object');
                        setTool('eraser');
                      }}
                    >
                      Object
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`h-8 px-3 rounded-lg text-xs font-medium ${eraserMode === 'brush' ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-stone-100 text-stone-600'}`}
                      onClick={() => {
                        setEraserMode('brush');
                        setTool('eraser');
                      }}
                    >
                      Brush
                    </Button>
                  </div>
                </div>
              )}
            </div>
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
      <div className={`bg-white/80 backdrop-blur-xl p-3 rounded-2xl shadow-2xl border border-stone-200 flex flex-col gap-3 transition-all duration-300 max-w-[95vw] overflow-x-auto no-scrollbar ${isShapeTool ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
        {/* Stroke Row */}
        <div className="flex items-center gap-6">
          <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider w-10">Stroke</div>
          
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

          <div className="w-px h-6 bg-stone-100"></div>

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

        {/* Fill Row */}
        <div className="h-px bg-stone-100/50 mx-1"></div>
        
        <div className="flex items-center gap-6">
          <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider w-10">Fill</div>
          
          <div className="flex items-center bg-stone-100 p-0.5 rounded-lg">
            <Button
              variant="ghost"
              size="sm"
              className={`h-7 px-3 rounded-md text-[10px] font-bold uppercase transition-all ${fill === 'transparent' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
              onClick={() => setFill('transparent')}
            >
              None
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={`h-7 px-3 rounded-md text-[10px] font-bold uppercase transition-all ${fill !== 'transparent' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
              onClick={() => {
                if (fill === 'transparent') {
                  setFill(stroke === 'transparent' ? '#6965DB' : stroke);
                }
              }}
            >
              Solid
            </Button>
          </div>

          {fill !== 'transparent' && (
            <div className="flex items-center gap-1.5 animate-in fade-in slide-in-from-left-2 duration-300">
              {SHAPE_COLORS.filter(c => c !== 'transparent').map((color) => (
                <button
                  key={color}
                  className={`w-6 h-6 rounded-full border-2 transition-all hover:scale-125 ${
                    fill === color ? 'border-indigo-600 scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: color }}
                  onClick={() => setFill(color)}
                />
              ))}
            </div>
          )}

          {fill !== 'transparent' && (
            <div className="flex items-center gap-3 ml-auto animate-in fade-in slide-in-from-right-2 duration-300">
              <span className="text-[10px] font-bold text-stone-400 w-8 text-right">{Math.round(fillOpacity * 100)}%</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={fillOpacity}
                onChange={(e) => setFillOpacity(parseFloat(e.target.value))}
                className="w-24 h-1.5 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 hover:bg-stone-300 transition-colors"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
