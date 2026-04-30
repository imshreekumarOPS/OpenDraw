'use client';

import React from 'react';
import { useFollowStore } from '@/lib/store/follow-store';
import { Eye, X } from 'lucide-react';

interface FollowBannerProps {
  followedUserName: string;
  followedUserColor: string;
  isPresentation: boolean;
}

export function FollowBanner({ followedUserName, followedUserColor, isPresentation }: FollowBannerProps) {
  const { stopFollowing } = useFollowStore();

  return (
    <div className="follow-banner-container">
      <div
        className="follow-banner"
        style={{
          '--user-color': followedUserColor,
        } as React.CSSProperties}
      >
        {/* Pulsing dot */}
        <span className="follow-banner-dot" style={{ backgroundColor: followedUserColor }} />

        {/* Icon */}
        <Eye className="w-4 h-4 text-white/80" />

        {/* Label */}
        <span className="follow-banner-text">
          {isPresentation ? 'Presentation Mode — ' : ''}Following{' '}
          <strong>{followedUserName}</strong>
        </span>

        {/* Stop Button */}
        <button
          className="follow-banner-stop"
          onClick={stopFollowing}
          title="Stop following (Esc)"
        >
          <X className="w-3.5 h-3.5" />
          <span>Stop</span>
        </button>

        {/* Keyboard Hint */}
        <kbd className="follow-banner-kbd">Esc</kbd>
      </div>
    </div>
  );
}
