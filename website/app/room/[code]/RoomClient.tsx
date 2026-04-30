'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { createYjsProvider } from '@/lib/yjs/provider';
import { useUserStore } from '@/lib/store/user-store';
import { useToolStore } from '@/lib/store/tool-store';
import { useViewportStore } from '@/lib/store/viewport-store';
import { useFollowStore } from '@/lib/store/follow-store';
import { CanvasStage } from '@/components/canvas/CanvasStage';
import { Toolbar } from '@/components/canvas/Toolbar';
import { SharePopover } from '@/components/room/SharePopover';
import { PresenceBar } from '@/components/canvas/PresenceBar';
import { ZoomControls } from '@/components/canvas/ZoomControls';
import { CanvasSettings } from '@/components/canvas/CanvasSettings';
import { RoomMenu } from '@/components/room/RoomMenu';
import { FollowBanner } from '@/components/canvas/FollowBanner';
import { ShortcutsDialog } from '@/components/canvas/ShortcutsDialog';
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

  // Follow mode
  const { followingUserId, isPresenting, startFollowing, stopFollowing, stopPresenting } = useFollowStore();
  const { setViewport } = useViewportStore();
  const followIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [followedUser, setFollowedUser] = useState<{ displayName: string; color: string } | null>(null);
  const [isFollowFromPresentation, setIsFollowFromPresentation] = useState(false);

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
      viewport: { x: 0, y: 0, scale: 1 },
      isPresenting: false,
    });

    return () => {
      newProvider.destroy();
      newYdoc.destroy();
    };
  }, [roomCode, userId, displayName, color]);

  // ─── Broadcast local viewport to awareness ─────────────────────────────────
  useEffect(() => {
    if (!provider) return;
    const unsub = useViewportStore.subscribe((state) => {
      // Only broadcast if we're NOT following someone (avoid feedback loop)
      if (!useFollowStore.getState().followingUserId) {
        provider.awareness.setLocalStateField('viewport', {
          x: state.x,
          y: state.y,
          scale: state.scale,
        });
      }
    });
    return unsub;
  }, [provider]);

  // ─── Listen for presenter in awareness → auto-follow ───────────────────────
  useEffect(() => {
    if (!provider) return;

    const handleAwarenessChange = () => {
      const states = Array.from(provider.awareness.getStates().entries()) as [number, any][];
      
      // Find if anyone is presenting (not us)
      const presenterEntry = states.find(
        ([clientId, state]) =>
          clientId !== provider.awareness.clientID &&
          state.isPresenting === true &&
          state.userId !== userId
      );

      const followStore = useFollowStore.getState();

      if (presenterEntry) {
        const [, presenterState] = presenterEntry;
        // Auto-follow the presenter (unless we are presenting ourselves)
        if (!followStore.isPresenting && followStore.followingUserId !== presenterState.userId) {
          useFollowStore.getState().startFollowing(presenterState.userId);
          setIsFollowFromPresentation(true);
          toast.info(`📺 ${presenterState.displayName || 'Someone'} started presenting`);
        }
      } else {
        // No one is presenting anymore
        if (isFollowFromPresentation && followStore.followingUserId) {
          useFollowStore.getState().stopFollowing();
          setIsFollowFromPresentation(false);
          toast.info('Presentation ended');
        }
      }
    };

    provider.awareness.on('change', handleAwarenessChange);
    return () => provider.awareness.off('change', handleAwarenessChange);
  }, [provider, userId, isFollowFromPresentation]);

  // ─── Sync viewport from followed user ──────────────────────────────────────
  useEffect(() => {
    if (!provider || !followingUserId) {
      // Clean up interval
      if (followIntervalRef.current) {
        clearInterval(followIntervalRef.current);
        followIntervalRef.current = null;
      }
      setFollowedUser(null);
      return;
    }

    // Poll awareness at ~30fps for smooth viewport tracking
    const syncViewport = () => {
      const states = Array.from(provider.awareness.getStates().values()) as any[];
      const target = states.find((s) => s.userId === followingUserId);
      
      if (target) {
        // Update followed user info for the banner
        setFollowedUser({
          displayName: target.displayName || 'Anonymous',
          color: target.color || '#6366f1',
        });

        // Sync viewport
        if (target.viewport) {
          setViewport({
            x: target.viewport.x,
            y: target.viewport.y,
            scale: target.viewport.scale,
          });
        }
      } else {
        // Followed user left — stop following
        useFollowStore.getState().stopFollowing();
        setFollowedUser(null);
        toast.info('User left the room — stopped following');
      }
    };

    // Initial sync
    syncViewport();
    // Continuous sync
    followIntervalRef.current = setInterval(syncViewport, 33); // ~30fps

    return () => {
      if (followIntervalRef.current) {
        clearInterval(followIntervalRef.current);
        followIntervalRef.current = null;
      }
    };
  }, [provider, followingUserId, setViewport]);

  // ─── Escape key to stop following ──────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const store = useFollowStore.getState();
        if (store.followingUserId) {
          store.stopFollowing();
          setIsFollowFromPresentation(false);
          toast.info('Stopped following');
        }
        if (store.isPresenting) {
          store.stopPresenting();
          if (provider) {
            provider.awareness.setLocalStateField('isPresenting', false);
          }
          toast.info('Stopped presenting');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [provider]);

  // ─── Cleanup presenting state on unmount ───────────────────────────────────
  useEffect(() => {
    return () => {
      if (provider && useFollowStore.getState().isPresenting) {
        provider.awareness.setLocalStateField('isPresenting', false);
      }
    };
  }, [provider]);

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
          <SharePopover roomCode={roomCode} provider={provider} />
          <RoomMenu roomCode={roomCode} ydoc={ydoc} />
        </div>
      </div>

      <div className="absolute bottom-10 right-6 z-50 flex flex-col gap-2 items-end">
        <CanvasSettings />
        <ZoomControls />
      </div>

      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-50">
        <Toolbar ydoc={ydoc} undoManager={undoManager} />
      </div>

      {/* Follow Mode Banner */}
      {followingUserId && followedUser && (
        <FollowBanner
          followedUserName={followedUser.displayName}
          followedUserColor={followedUser.color}
          isPresentation={isFollowFromPresentation}
        />
      )}

      {/* Keyboard Shortcuts Cheat Sheet */}
      <ShortcutsDialog />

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
