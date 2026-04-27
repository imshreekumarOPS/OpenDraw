'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Menu, Download, Trash2, Home } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { exportStageAsPng } from '@/lib/utils/export';
import { clearCanvas } from '@/lib/shapes/operations';
import * as Y from 'yjs';

interface RoomMenuProps {
  roomCode: string;
  ydoc: Y.Doc;
}

export function RoomMenu({ roomCode, ydoc }: RoomMenuProps) {
  const router = useRouter();

  const handleExport = () => {
    // We need access to the stage. For now, we'll use a DOM selector 
    // or a global event, but better to pass a ref.
    // @ts-expect-error - stage is attached to window for export
    const stage = window.stage; 
    if (stage) {
      exportStageAsPng(stage, roomCode);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={
        <Button variant="ghost" size="icon" className="h-10 w-10 rounded-2xl bg-white/80 backdrop-blur border border-stone-200 shadow-sm">
          <Menu className="w-5 h-5 text-stone-600" />
        </Button>
      } />
      <DropdownMenuContent className="w-56 rounded-2xl shadow-2xl border-stone-100" align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Room Options</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => router.push('/')}>
            <Home className="mr-2 h-4 w-4" />
            Back to Home
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" />
            Export as PNG
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem 
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
            onClick={() => clearCanvas(ydoc)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Clear Canvas
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
