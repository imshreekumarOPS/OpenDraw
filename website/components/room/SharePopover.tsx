'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { QrCode, Copy, Check, Share2, Info, Monitor, MonitorOff } from 'lucide-react';
import QRCode from 'qrcode';
import { toast } from 'sonner';
import Image from 'next/image';
import { useFollowStore } from '@/lib/store/follow-store';

interface SharePopoverProps {
  roomCode: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  provider?: any;
}

export function SharePopover({ roomCode, provider }: SharePopoverProps) {
  const [qrUrl, setQrUrl] = useState('');
  const [lanIps, setLanIps] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const { isPresenting, startPresenting, stopPresenting } = useFollowStore();

  useEffect(() => {
    // Get LAN IPs from API
    fetch('/api/lan-info')
      .then(res => res.json())
      .then(json => {
        if (json.success) {
          setLanIps(json.data.ips);
        }
      });
  }, []);

  useEffect(() => {
    if (lanIps.length > 0) {
      const primaryIp = lanIps[0];
      const url = `http://${primaryIp}:3000/room/${roomCode}`;
      QRCode.toDataURL(url, { width: 256, margin: 1 }, (err, url) => {
        if (!err) setQrUrl(url);
      });
    } else {
      // Fallback to localhost for host
      const url = `${window.location.origin}/room/${roomCode}`;
      QRCode.toDataURL(url, { width: 256, margin: 1 }, (err, url) => {
        if (!err) setQrUrl(url);
      });
    }
  }, [roomCode, lanIps]);

  const copyLink = () => {
    const primaryIp = lanIps[0] || window.location.hostname;
    const url = `http://${primaryIp}:3000/room/${roomCode}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success('Link copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTogglePresentation = () => {
    if (isPresenting) {
      stopPresenting();
      // Update awareness
      if (provider) {
        provider.awareness.setLocalStateField('isPresenting', false);
      }
      toast.info('Presentation mode ended');
    } else {
      startPresenting();
      // Update awareness so all clients see this user is presenting
      if (provider) {
        provider.awareness.setLocalStateField('isPresenting', true);
      }
      toast.success('Everyone is now following your viewport');
    }
  };

  return (
    <Popover>
      <PopoverTrigger 
        render={
          <Button 
            className="bg-white hover:bg-stone-50 text-stone-700 border-stone-200 shadow-sm rounded-2xl gap-2"
            variant="outline"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">Share Room</span>
          </Button>
        }
      />
      <PopoverContent className="w-80 p-0 overflow-hidden rounded-3xl shadow-2xl border-stone-100" align="end">
        {/* Presentation Mode Section */}
        <div className="p-4 border-b border-stone-100">
          <button
            id="toggle-presentation-mode"
            onClick={handleTogglePresentation}
            className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all duration-200 ${
              isPresenting
                ? 'bg-violet-100 border border-violet-200 text-violet-700 hover:bg-violet-50'
                : 'bg-stone-50 border border-stone-100 text-stone-700 hover:bg-indigo-50 hover:border-indigo-100 hover:text-indigo-700'
            }`}
          >
            {isPresenting ? (
              <MonitorOff className="w-5 h-5 shrink-0" />
            ) : (
              <Monitor className="w-5 h-5 shrink-0" />
            )}
            <div className="text-left">
              <div className="font-bold text-sm">
                {isPresenting ? 'Stop Presenting' : 'Everyone Follow Me'}
              </div>
              <div className="text-xs opacity-70">
                {isPresenting
                  ? 'Release everyone from your viewport'
                  : 'Lock all viewers to your screen'
                }
              </div>
            </div>
            {isPresenting && (
              <span className="ml-auto w-2.5 h-2.5 rounded-full bg-violet-500 animate-pulse shrink-0" />
            )}
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-1">
            <h3 className="font-bold text-lg">Invite Others</h3>
            <p className="text-sm text-stone-500">Others on this WiFi can scan or visit the link.</p>
          </div>

          <div className="flex justify-center bg-stone-50 p-4 rounded-2xl border border-stone-100">
            {qrUrl ? (
              <Image src={qrUrl} alt="QR Code" width={192} height={192} className="w-48 h-48 rounded-lg" unoptimized />
            ) : (
              <div className="w-48 h-48 bg-stone-100 animate-pulse rounded-lg flex items-center justify-center">
                <QrCode className="w-12 h-12 text-stone-200" />
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-100">
              <div className="font-mono font-bold text-xl tracking-widest text-indigo-600">
                {roomCode}
              </div>
              <Button size="sm" variant="ghost" className="h-8 text-stone-400" onClick={copyLink}>
                {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>

            <div className="flex items-start gap-2 p-3 bg-indigo-50/50 rounded-xl border border-indigo-100/50 text-xs text-indigo-700 leading-relaxed">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <p>
                Host IP: <span className="font-bold">{lanIps[0] || 'localhost'}</span>. 
                If the QR doesn&apos;t work, ensure you&apos;re on the same network.
              </p>
            </div>
          </div>
        </div>
        
        <Button 
          className="w-full rounded-none h-12 bg-indigo-600 hover:bg-indigo-700" 
          onClick={copyLink}
        >
          Copy Join Link
        </Button>
      </PopoverContent>
    </Popover>
  );
}
