'use client';

import React from 'react';
import { useToolStore } from '@/lib/store/tool-store';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  MousePointer2, Pencil, Square, Circle, Minus, 
  ArrowRight, Type, ImageIcon, Eraser, Hand,
  Undo2, Redo2, StickyNote, Highlighter,
  Star, Triangle, Pentagon, Hexagon,
  Bold, Italic, Underline, Shapes, ChevronDown,
  Workflow
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuPortal,
} from '@/components/ui/dropdown-menu';
import * as Y from 'yjs';
import { SHAPE_COLORS, STICKY_COLORS } from '@/lib/utils/colors';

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
    stroke, setStroke, strokeWidth, setStrokeWidth, strokeOpacity, setStrokeOpacity,
    fill, setFill, fillOpacity, setFillOpacity,
    fontSize, setFontSize, fontStyle, setFontStyle, textDecoration, setTextDecoration,
    polygonSides, setPolygonSides,
    smoothing, setSmoothing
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

  const mainTools = [
    { id: 'select', icon: MousePointer2, label: 'Select (V)' },
    { id: 'hand', icon: Hand, label: 'Hand (H)' },
    { id: 'pen', icon: Pencil, label: 'Pen (P)' },
    { id: 'highlighter', icon: Highlighter, label: 'Highlighter (Shift+H)' },
  ];

  const shapeTools = [
    { id: 'rect', icon: Square, label: 'Rectangle (R)' },
    { id: 'ellipse', icon: Circle, label: 'Ellipse (O)' },
    { id: 'triangle', icon: Triangle, label: 'Triangle' },
    { id: 'regularPolygon', icon: Pentagon, label: 'Polygon (G)' },
    { id: 'star', icon: Star, label: 'Star' },
    { id: 'line', icon: Minus, label: 'Line (L)' },
    { id: 'arrow', icon: ArrowRight, label: 'Arrow (A)' },
  ];

  const otherTools = [
    { id: 'text', icon: Type, label: 'Text (T)' },
    { id: 'sticky', icon: StickyNote, label: 'Sticky Note (S)' },
    { id: 'mermaid', icon: Workflow, label: 'Mermaid Diagram (M)' },
    { id: 'image', icon: ImageIcon, label: 'Image (I)' },
    { id: 'eraser', icon: Eraser, label: 'Eraser (E)' },
  ];

  const allTools = [...mainTools, ...shapeTools, ...otherTools];

  const activeShapeTool = shapeTools.find(t => {
    if (t.id === 'triangle') return activeTool === 'regularPolygon' && polygonSides === 3;
    return t.id === activeTool;
  });
  const ShapeIcon = activeShapeTool ? activeShapeTool.icon : Shapes;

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
          strokeOpacity: 1,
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

  const isStyleableTool = activeTool !== 'select' && activeTool !== 'hand' && activeTool !== null;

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
          {mainTools.map((tool) => (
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
                        setTool(tool.id as import('@/lib/store/tool-store').ToolType);
                      }}
                    >
                      <tool.icon className="w-5 h-5" />
                    </Button>
                  }
                />
                <TooltipContent side="top" sideOffset={14}>
                  <p>{tool.label}</p>
                </TooltipContent>
              </Tooltip>
            </div>
          ))}

          {/* Shapes Dropdown */}
          <div className="relative">
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger render={
                  <DropdownMenuTrigger render={
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`w-10 h-10 rounded-xl transition-all flex items-center justify-center relative ${
                        activeShapeTool 
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700 hover:text-white shadow-lg shadow-indigo-500/30' 
                          : 'hover:bg-stone-100 text-stone-600'
                      }`}
                    >
                      <ShapeIcon className="w-5 h-5" />
                      <ChevronDown className={`w-2 h-2 absolute bottom-1 right-1 opacity-50 ${activeShapeTool ? 'text-white' : 'text-stone-400'}`} />
                    </Button>
                  } />
                } />
                <TooltipContent side="top" sideOffset={14}>
                  <p>Shapes</p>
                </TooltipContent>
              </Tooltip>
              <DropdownMenuPortal>
                <DropdownMenuContent align="center" side="top" sideOffset={14} className="bg-white/90 backdrop-blur-xl border border-stone-200 p-1 rounded-xl shadow-2xl min-w-[140px]">
                  {shapeTools.map((tool) => (
                    <DropdownMenuItem
                      key={tool.id}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                        activeTool === tool.id ? 'bg-indigo-50 text-indigo-600' : 'text-stone-600 hover:bg-stone-100'
                      }`}
                      onClick={() => {
                        if (tool.id === 'triangle') {
                          setTool('regularPolygon');
                          setPolygonSides(3);
                        } else {
                          setTool(tool.id as any);
                          if (tool.id === 'star') {
                            setPolygonSides(5);
                          }
                        }
                      }}
                    >
                      <tool.icon className="w-4 h-4" />
                      <span className="text-xs font-medium">{tool.label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenuPortal>
            </DropdownMenu>
          </div>

          {otherTools.map((tool) => (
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
                          if (tool.id === 'highlighter') {
                            if (strokeWidth < 12) {
                              setStrokeWidth(12 as any);
                            }
                            if (stroke === '#1E1E1E') {
                              setStroke('#F59E0B');
                            }
                          } else if (tool.id === 'pen' && strokeWidth >= 12) {
                            setStrokeWidth(2 as any);
                          }
                        }
                      }}
                    >
                      <tool.icon className="w-5 h-5" />
                    </Button>
                  }
                />
                <TooltipContent side="top" sideOffset={14}>
                  <p>{tool.label}</p>
                </TooltipContent>
              </Tooltip>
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
      <div className={`bg-white/80 backdrop-blur-xl p-3 rounded-2xl shadow-2xl border border-stone-200 flex flex-col gap-3 transition-all duration-300 max-w-[95vw] overflow-x-auto no-scrollbar ${isStyleableTool ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
        {/* Eraser Mode Row */}
        {activeTool === 'eraser' && (
          <div className="flex items-center gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider w-10">Mode</div>
            <div className="flex items-center bg-stone-100 p-0.5 rounded-lg">
              <Button
                variant="ghost"
                size="sm"
                className={`h-7 px-3 rounded-md text-[10px] font-bold uppercase transition-all ${eraserMode === 'object' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                onClick={() => setEraserMode('object')}
              >
                Object
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={`h-7 px-3 rounded-md text-[10px] font-bold uppercase transition-all ${eraserMode === 'brush' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                onClick={() => setEraserMode('brush')}
              >
                Brush
              </Button>
            </div>
          </div>
        )}

        {/* Polygon Shape Row */}
        {['regularPolygon', 'star'].includes(activeTool) && (
          <div className="flex items-center gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider w-10">Shape</div>
            <div className="flex items-center bg-stone-100 p-0.5 rounded-lg">
              <Button
                variant="ghost"
                size="sm"
                className={`h-7 px-3 rounded-md text-[10px] font-bold uppercase transition-all ${activeTool === 'regularPolygon' && polygonSides === 3 ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                onClick={() => {
                  setTool('regularPolygon');
                  setPolygonSides(3);
                }}
              >
                <Triangle className="w-3 h-3 mr-1" /> Triangle
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={`h-7 px-3 rounded-md text-[10px] font-bold uppercase transition-all ${activeTool === 'star' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                onClick={() => {
                  setTool('star');
                  setPolygonSides(5);
                }}
              >
                <Star className="w-3 h-3 mr-1" /> Star
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={`h-7 px-3 rounded-md text-[10px] font-bold uppercase transition-all ${activeTool === 'regularPolygon' && polygonSides === 6 ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                onClick={() => {
                  setTool('regularPolygon');
                  setPolygonSides(6);
                }}
              >
                <Hexagon className="w-3 h-3 mr-1" /> Hexagon
              </Button>
            </div>
          </div>
        )}

        {/* Freehand Smoothing Row */}
        {['pen', 'highlighter'].includes(activeTool) && (
          <div className="flex items-center gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider w-10">Smooth</div>
            <div className="flex items-center bg-stone-100 p-0.5 rounded-lg">
              <Button
                variant="ghost"
                size="sm"
                className={`h-7 px-3 rounded-md text-[10px] font-bold uppercase transition-all ${smoothing === 0 ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                onClick={() => setSmoothing(0)}
              >
                Low
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={`h-7 px-3 rounded-md text-[10px] font-bold uppercase transition-all ${smoothing === 1 ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                onClick={() => setSmoothing(1)}
              >
                Med
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={`h-7 px-3 rounded-md text-[10px] font-bold uppercase transition-all ${smoothing === 2 ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                onClick={() => setSmoothing(2)}
              >
                High
              </Button>
            </div>
          </div>
        )}

        {/* Font Size & Style Row */}
        {activeTool === 'text' && (
          <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-6">
              <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider w-10">Size</div>
              <div className="flex items-center gap-3 flex-1">
                <input
                  type="range"
                  min="8"
                  max="96"
                  step="1"
                  value={fontSize}
                  onChange={(e) => setFontSize(parseInt(e.target.value))}
                  className="flex-1 h-1.5 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 hover:bg-stone-300 transition-colors"
                />
                <span className="text-[10px] font-bold text-stone-400 w-8 text-right">{fontSize}px</span>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider w-10">Format</div>
              <div className="flex items-center gap-1 bg-stone-100 p-0.5 rounded-lg">
                <Button
                  variant="ghost"
                  size="icon"
                  className={`w-8 h-8 rounded-md transition-all ${fontStyle.includes('bold') ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                  onClick={() => {
                    const isBold = fontStyle.includes('bold');
                    const isItalic = fontStyle.includes('italic');
                    if (isBold) {
                      setFontStyle(isItalic ? 'italic' : 'normal');
                    } else {
                      setFontStyle(isItalic ? 'bold italic' : 'bold');
                    }
                  }}
                >
                  <Bold className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`w-8 h-8 rounded-md transition-all ${fontStyle.includes('italic') ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                  onClick={() => {
                    const isBold = fontStyle.includes('bold');
                    const isItalic = fontStyle.includes('italic');
                    if (isItalic) {
                      setFontStyle(isBold ? 'bold' : 'normal');
                    } else {
                      setFontStyle(isBold ? 'bold italic' : 'italic');
                    }
                  }}
                >
                  <Italic className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`w-8 h-8 rounded-md transition-all ${textDecoration === 'underline' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-500 hover:text-stone-700'}`}
                  onClick={() => setTextDecoration(textDecoration === 'underline' ? 'none' : 'underline')}
                >
                  <Underline className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="h-px bg-stone-100/50 mx-1"></div>
          </div>
        )}

        {/* Sticky Note Color Row */}
        {activeTool === 'sticky' && (
          <div className="flex items-center gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider w-10">Color</div>
            <div className="flex items-center gap-1.5">
              {STICKY_COLORS.map((color) => (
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
          </div>
        )}

        {/* Standard Shape Styles (Stroke & Fill) */}
        {!['eraser', 'sticky'].includes(activeTool) && (
          <>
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
                {(activeTool === 'highlighter' ? [12, 16, 24, 32] : [1, 2, 4, 8]).map((width) => (
                  <Button
                    key={width}
                    variant="ghost"
                    size="icon"
                    className={`w-8 h-8 rounded-lg ${
                      strokeWidth === width ? 'bg-stone-200' : 'hover:bg-stone-100'
                    }`}
                    onClick={() => setStrokeWidth(width as any)}
                  >
                    <div 
                      className="bg-stone-800 rounded-full" 
                      style={{ width: `${Math.min(24, width * (activeTool === 'highlighter' ? 0.5 : 2))}px`, height: `${Math.min(24, width * (activeTool === 'highlighter' ? 0.5 : 2))}px` }} 
                    />
                  </Button>
                ))}
              </div>
            </div>

            {/* Stroke Opacity Row */}
            <div className="flex items-center gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider w-10">Opacity</div>
              <div className="flex items-center gap-3 flex-1">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={strokeOpacity}
                  onChange={(e) => setStrokeOpacity(parseFloat(e.target.value))}
                  className="flex-1 h-1.5 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 hover:bg-stone-300 transition-colors"
                />
                <span className="text-[10px] font-bold text-stone-400 w-8 text-right">{Math.round(strokeOpacity * 100)}%</span>
              </div>
            </div>

            <div className="h-px bg-stone-100/50 mx-1"></div>
            
            {/* Fill Row */}
            {activeTool !== 'highlighter' && (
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
            )}
          </>
        )}
      </div>
    </div>
  );
}
