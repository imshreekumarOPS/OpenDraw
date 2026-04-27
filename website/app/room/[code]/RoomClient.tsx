'use client';

import React, { useEffect, useState, useRef } from 'react';
import { createYjsProvider } from '@/lib/yjs/provider';
import { useUserStore } from '@/lib/store/user-store';
import { useToolStore } from '@/lib/store/tool-store';
import { useViewportStore } from '@/lib/store/viewport-store';
import { CanvasStage } from '@/components/canvas/CanvasStage';
import { Toolbar } from '@/components/canvas/Toolbar';
import { SharePopover } from '@/components/room/SharePopover';
import { PresenceBar } from '@/components/canvas/PresenceBar';
import { ZoomControls } from '@/components/canvas/ZoomControls';
import { RoomMenu } from '@/components/room/RoomMenu';
import { createUndoManager } from '@/lib/yjs/undo';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import * as Y from 'yjs';
import { toast } from 'sonner';

interface RoomClientProps {
  roomCode: string;
  initialRoomData: any;
}

export function RoomClient({ roomCode, initialRoomData }: RoomClientProps) {
  const { userId, displayName, color } = useUserStore();
  const [ydoc, setYdoc] = useState<Y.Doc | null>(null);
  const [provider, setProvider] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [undoManager, setUndoManager] = useState<any>(null);

  useKeyboardShortcuts(undoManager);

  useEffect(() => {
    if (!displayName) {
      // Redirect or show prompt if name missing
      return;
    }

    const { ydoc: newYdoc, provider: newProvider } = createYjsProvider(roomCode, userId);
    
    setYdoc(newYdoc);
    setProvider(newProvider);
    setUndoManager(createUndoManager(newYdoc));

    newProvider.on('status', ({ status }: { status: string }) => {
      setIsConnected(status === 'connected');
      if (status === 'connected') {
        toast.success('Connected to room');
      } else if (status === 'disconnected') {
        toast.error('Disconnected from room');
      }
    });

    // Set initial awareness state
    newProvider.awareness.setLocalState({
      userId,
      displayName,
      color,
      cursor: null,
      activeTool: 'select',
    });

    return () => {
      newProvider.destroy();
      newYdoc.destroy();
    };
  }, [roomCode, userId, displayName, color]);

  if (!displayName) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-stone-50">
        <div className="bg-white p-8 rounded-2xl shadow-xl border border-stone-100 max-w-sm w-full">
          <h2 className="text-2xl font-bold mb-4">What's your name?</h2>
          <p className="text-stone-500 mb-6">Others in the room will see this name.</p>
          {/* Simple form to set name if missing */}
          <input 
            type="text" 
            className="w-full h-12 px-4 rounded-lg border border-stone-200 mb-4 focus:ring-2 focus:ring-indigo-500"
            placeholder="Your name"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                useUserStore.getState().setDisplayName((e.target as HTMLInputElement).value);
              }
            }}
          />
          <Button 
            className="w-full h-12 bg-indigo-600"
            onClick={() => {
              const input = document.querySelector('input');
              if (input) useUserStore.getState().setDisplayName(input.value);
            }}
          >
            Continue
          </Button>
        </div>
      </div>
    );
  }

  if (!ydoc || !provider) return null;

  return (
    <div className="bg-[#FEFCF8]" style={{ position: 'fixed', inset: 0, overflow: 'hidden', touchAction: 'none' }}>
      {/* Canvas */}
      <CanvasStage ydoc={ydoc} provider={provider} />

      {/* Header Overlay */}
      <div className="absolute top-4 left-4 right-4 z-50 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto overflow-hidden">
          <div className="bg-white/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-stone-200 shadow-sm flex items-center gap-2 min-w-0">
            <div className="font-bold text-indigo-600 text-xs sm:text-base">#{roomCode}</div>
            <div className="w-px h-3 bg-stone-200"></div>
            <div className="text-xs sm:text-sm font-medium text-stone-600 truncate max-w-[80px] sm:max-w-[200px]">
              {initialRoomData.title}
            </div>
          </div>
          <PresenceBar provider={provider} />
        </div>

        <div className="flex items-center gap-2 pointer-events-auto shrink-0">
          <SharePopover roomCode={roomCode} />
          <RoomMenu roomCode={roomCode} ydoc={ydoc} />
        </div>
      </div>

      <div className="absolute bottom-10 right-6 z-50">
        <ZoomControls />
      </div>

      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-50">
        <Toolbar ydoc={ydoc} undoManager={undoManager} />
      </div>

      {/* Connection Indicator */}
      {!isConnected && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/90 backdrop-blur px-6 py-4 rounded-2xl border border-stone-200 shadow-2xl flex flex-col items-center gap-4 z-[100]">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="font-bold text-stone-700">Connecting to Room...</p>
          <p className="text-sm text-stone-400">Make sure you're on the same WiFi as the host.</p>
        </div>
      )}
    </div>
  );
}

// Minimal Button for the name prompt
function Button({ children, className = '', onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className={`px-4 py-2 rounded-lg font-bold text-white transition-all active:scale-95 ${className}`}
    >
      {children}
    </button>
  );
}
