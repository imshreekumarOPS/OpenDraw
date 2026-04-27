'use client';

import React, { useEffect, useState } from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface PresenceBarProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  provider: any;
}

interface UserPresence {
  userId?: string;
  displayName?: string;
  color?: string;
}

export function PresenceBar({ provider }: PresenceBarProps) {
  const [users, setUsers] = useState<UserPresence[]>([]);

  useEffect(() => {
    const updatePresence = () => {
      const states = Array.from(provider.awareness.getStates().values()) as UserPresence[];
      setUsers(states);
    };

    provider.awareness.on('change', updatePresence);
    updatePresence();

    return () => provider.awareness.off('change', updatePresence);
  }, [provider]);

  return (
    <div className="flex -space-x-2 overflow-hidden">
      <TooltipProvider>
        {users.map((user, idx) => (
          <Tooltip key={user.userId || idx}>
            <TooltipTrigger 
              render={
                <div 
                  className="inline-block h-10 w-10 rounded-full ring-2 ring-white cursor-help transition-transform hover:-translate-y-1"
                  style={{ backgroundColor: user.color || '#ccc' }}
                >
                  <div className="flex items-center justify-center h-full w-full text-white font-bold text-sm">
                    {(user.displayName || '?')[0].toUpperCase()}
                  </div>
                </div>
              }
            />
            <TooltipContent side="bottom">
              <p>{user.displayName || 'Anonymous'}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </TooltipProvider>
      
      {users.length > 5 && (
        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-stone-100 ring-2 ring-white text-xs font-medium text-stone-500">
          +{users.length - 5}
        </div>
      )}
    </div>
  );
}
