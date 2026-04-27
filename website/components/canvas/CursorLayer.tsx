'use client';

import React, { useEffect, useState } from 'react';
import { Group, Path, Text, Rect } from 'react-konva';
import { getContrastColor } from '@/lib/utils/colors';

interface CursorLayerProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  provider: any;
}

interface RemoteUser {
  cursor: { x: number; y: number } | null;
  color?: string;
  displayName?: string;
  userId?: string;
}

export function CursorLayer({ provider }: CursorLayerProps) {
  const [remoteUsers, setRemoteUsers] = useState<RemoteUser[]>([]);

  useEffect(() => {
    const updateCursors = () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const states = (Array.from(provider.awareness.getStates().entries()) as [number, any][])
        .filter(([clientId]) => clientId !== provider.awareness.clientID)
        .map(([, state]) => state as RemoteUser);
      setRemoteUsers(states);
    };

    provider.awareness.on('change', updateCursors);
    updateCursors();

    return () => provider.awareness.off('change', updateCursors);
  }, [provider]);

  return (
    <Group>
      {remoteUsers.map((user, idx) => {
        if (!user.cursor) return null;

        const { x, y } = user.cursor;
        const color = user.color || '#6965DB';
        const name = user.displayName || 'Anonymous';
        const contrastColor = getContrastColor(color);

        return (
          <Group key={user.userId || idx} x={x} y={y}>
            {/* Cursor Arrow */}
            <Path
              data="M0,0 L0,15 L4,11 L8,19 L10,18 L6,10 L11,10 Z"
              fill={color}
              stroke="white"
              strokeWidth={1}
            />
            {/* Name Tag */}
            <Group x={12} y={12}>
              <Rect
                width={name.length * 8 + 12}
                height={20}
                fill={color}
                cornerRadius={4}
                shadowBlur={4}
                shadowOpacity={0.1}
              />
              <Text
                text={name}
                fontSize={12}
                fill={contrastColor}
                padding={4}
                fontStyle="bold"
              />
            </Group>
          </Group>
        );
      })}
    </Group>
  );
}
