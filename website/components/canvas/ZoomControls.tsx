'use client';

import React from 'react';
import { useViewportStore } from '@/lib/store/viewport-store';
import { Button } from '@/components/ui/button';
import { Plus, Minus } from 'lucide-react';

export function ZoomControls() {
  const { scale, setViewport, x, y } = useViewportStore();

  const zoomIn = () => {
    const newScale = Math.min(scale * 1.2, 10);
    setViewport({ x, y, scale: newScale });
  };

  const zoomOut = () => {
    const newScale = Math.max(scale / 1.2, 0.1);
    setViewport({ x, y, scale: newScale });
  };

  const resetZoom = () => {
    setViewport({ x: 0, y: 0, scale: 1 });
  };

  return (
    <div className="bg-white/80 backdrop-blur-md p-1 rounded-2xl border border-stone-200 shadow-lg flex items-center gap-1">
      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl" onClick={zoomOut}>
        <Minus className="w-4 h-4 text-stone-600" />
      </Button>
      
      <Button 
        variant="ghost" 
        className="h-8 px-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100"
        onClick={resetZoom}
      >
        {Math.round(scale * 100)}%
      </Button>
      
      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl" onClick={zoomIn}>
        <Plus className="w-4 h-4 text-stone-600" />
      </Button>
    </div>
  );
}
