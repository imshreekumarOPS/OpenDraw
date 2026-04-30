'use client';

import React from 'react';
import { 
  AlignLeft, AlignCenterHorizontal, AlignRight,
  AlignStartVertical, AlignCenterVertical, AlignEndVertical,
  AlignHorizontalDistributeCenter, AlignVerticalDistributeCenter
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlignType, DistributeType } from '@/lib/utils/alignment';

interface AlignToolbarProps {
  onAlign: (type: AlignType) => void;
  onDistribute: (type: DistributeType) => void;
}

export function AlignToolbar({ onAlign, onDistribute }: AlignToolbarProps) {
  const alignTools = [
    { id: 'left', icon: AlignLeft, label: 'Align Left' },
    { id: 'center', icon: AlignCenterHorizontal, label: 'Align Center' },
    { id: 'right', icon: AlignRight, label: 'Align Right' },
    { id: 'top', icon: AlignStartVertical, label: 'Align Top' },
    { id: 'middle', icon: AlignCenterVertical, label: 'Align Middle' },
    { id: 'bottom', icon: AlignEndVertical, label: 'Align Bottom' },
  ] as const;

  const distributeTools = [
    { id: 'horizontal', icon: AlignHorizontalDistributeCenter, label: 'Distribute Horizontally' },
    { id: 'vertical', icon: AlignVerticalDistributeCenter, label: 'Distribute Vertically' },
  ] as const;

  return (
    <div className="bg-white/90 backdrop-blur-xl p-1.5 rounded-2xl shadow-2xl border border-stone-200 flex items-center gap-1">
      <TooltipProvider>
        <div className="flex items-center gap-0.5">
          {alignTools.map((tool) => (
            <Tooltip key={tool.id}>
              <TooltipTrigger render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 rounded-lg hover:bg-stone-100 text-stone-600"
                  onClick={() => onAlign(tool.id)}
                >
                  <tool.icon className="w-4 h-4" />
                </Button>
              } />
              <TooltipContent side="top" sideOffset={8}>
                <p>{tool.label}</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>

        <div className="w-px h-5 bg-stone-200 mx-1"></div>

        <div className="flex items-center gap-0.5">
          {distributeTools.map((tool) => (
            <Tooltip key={tool.id}>
              <TooltipTrigger render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 rounded-lg hover:bg-stone-100 text-stone-600"
                  onClick={() => onDistribute(tool.id)}
                >
                  <tool.icon className="w-4 h-4" />
                </Button>
              } />
              <TooltipContent side="top" sideOffset={8}>
                <p>{tool.label}</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </TooltipProvider>
    </div>
  );
}
