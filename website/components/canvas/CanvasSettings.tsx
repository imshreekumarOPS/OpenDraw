'use client';

import React from 'react';
import { useToolStore } from '@/lib/store/tool-store';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Grid3X3, MousePointer2, Magnet, Settings2, Dot, Hash } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export function CanvasSettings() {
  const { 
    gridEnabled, setGridEnabled, 
    gridType, setGridType, 
    gridInterval, setGridInterval, 
    snapToGrid, setSnapToGrid 
  } = useToolStore();

  return (
    <div className="flex flex-col gap-2">
      <Popover>
        <PopoverTrigger 
          render={
            <Button 
              variant="ghost" 
              size="icon" 
              className={`w-10 h-10 rounded-2xl bg-white/80 backdrop-blur-md border border-stone-200 shadow-lg transition-all ${gridEnabled || snapToGrid ? 'text-indigo-600' : 'text-stone-600'}`}
            >
              <Settings2 className="w-5 h-5" />
            </Button>
          }
        />
        <PopoverContent side="left" align="end" className="w-64 p-4 bg-white/90 backdrop-blur-xl border-stone-200 shadow-2xl rounded-2xl">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-stone-700">Grid Overlay</span>
              <Button
                variant="ghost"
                size="sm"
                className={`h-8 px-3 rounded-lg text-[10px] font-bold uppercase ${gridEnabled ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-stone-100 text-stone-500'}`}
                onClick={() => setGridEnabled(!gridEnabled)}
              >
                {gridEnabled ? 'ON' : 'OFF'}
              </Button>
            </div>

            {gridEnabled && (
              <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-stone-400 uppercase">Type</span>
                  <div className="flex bg-stone-100 p-0.5 rounded-lg">
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`h-7 w-7 rounded-md ${gridType === 'dot' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-400'}`}
                      onClick={() => setGridType('dot')}
                    >
                      <Dot className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`h-7 w-7 rounded-md ${gridType === 'line' ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-400'}`}
                      onClick={() => setGridType('line')}
                    >
                      <Hash className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-stone-400 uppercase">Interval</span>
                  <div className="flex bg-stone-100 p-0.5 rounded-lg">
                    {[8, 16, 32].map((interval) => (
                      <Button
                        key={interval}
                        variant="ghost"
                        size="sm"
                        className={`h-7 px-2 rounded-md text-[10px] font-bold ${gridInterval === interval ? 'bg-white shadow-sm text-indigo-600' : 'text-stone-400'}`}
                        onClick={() => setGridInterval(interval as any)}
                      >
                        {interval}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="h-px bg-stone-100" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Magnet className={`w-4 h-4 ${snapToGrid ? 'text-indigo-600' : 'text-stone-400'}`} />
                <span className="text-sm font-bold text-stone-700">Snap to Grid</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className={`h-8 px-3 rounded-lg text-[10px] font-bold uppercase ${snapToGrid ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-stone-100 text-stone-500'}`}
                onClick={() => setSnapToGrid(!snapToGrid)}
              >
                {snapToGrid ? 'ON' : 'OFF'}
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
