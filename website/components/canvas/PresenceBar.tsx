'use client';

import React, { useEffect, useState } from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useFollowStore } from '@/lib/store/follow-store';
import { useUserStore } from '@/lib/store/user-store';

interface PresenceBarProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  provider: any;
}

interface UserPresence {
  userId?: string;
  displayName?: string;
  color?: string;
  isPresenting?: boolean;
}

export function PresenceBar({ provider }: PresenceBarProps) {
  const [users, setUsers] = useState<UserPresence[]>([]);
  const { followingUserId, startFollowing, stopFollowing } = useFollowStore();
  const localUserId = useUserStore((s) => s.userId);

  useEffect(() => {
    const updatePresence = () => {
      const states = Array.from(provider.awareness.getStates().values()) as UserPresence[];
      setUsers(states);
    };

    provider.awareness.on('change', updatePresence);
    updatePresence();

    return () => provider.awareness.off('change', updatePresence);
  }, [provider]);

  const handleAvatarClick = (user: UserPresence) => {
    // Don't allow following yourself
    if (user.userId === localUserId) return;

    // Toggle follow
    if (followingUserId === user.userId) {
      stopFollowing();
    } else if (user.userId) {
      startFollowing(user.userId);
    }
  };

  return (
    <div className="flex -space-x-2 overflow-hidden">
      <TooltipProvider>
        {users.map((user, idx) => {
          const isLocal = user.userId === localUserId;
          const isFollowing = followingUserId === user.userId;
          const isPresenting = user.isPresenting;

          return (
            <Tooltip key={user.userId || idx}>
              <TooltipTrigger 
                render={
                  <div 
                    className={`
                      inline-block h-10 w-10 rounded-full ring-2 ring-white transition-all duration-200
                      ${isLocal ? 'cursor-default opacity-80' : 'cursor-pointer hover:-translate-y-1 hover:ring-indigo-300'}
                      ${isFollowing ? 'presence-avatar-following -translate-y-1' : ''}
                    `}
                    style={{ backgroundColor: user.color || '#ccc' }}
                    onClick={() => handleAvatarClick(user)}
                  >
                    <div className="flex items-center justify-center h-full w-full text-white font-bold text-sm relative">
                      {(user.displayName || '?')[0].toUpperCase()}
                      {/* Presenting indicator */}
                      {isPresenting && (
                        <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-violet-500 border-2 border-white rounded-full" />
                      )}
                    </div>
                  </div>
                }
              />
              <TooltipContent side="bottom">
                <p>
                  {isLocal ? `${user.displayName || 'Anonymous'} (you)` : (
                    isFollowing 
                      ? `Stop following ${user.displayName || 'Anonymous'}`
                      : `Follow ${user.displayName || 'Anonymous'}`
                  )}
                  {isPresenting && ' 📺'}
                </p>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </TooltipProvider>
      
      {users.length > 5 && (
        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-stone-100 ring-2 ring-white text-xs font-medium text-stone-500">
          +{users.length - 5}
        </div>
      )}
    </div>
  );
}
