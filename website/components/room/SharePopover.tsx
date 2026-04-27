'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { QrCode, Copy, Check, Share2, Info } from 'lucide-react';
import QRCode from 'qrcode';
import { toast } from 'sonner';
import Image from 'next/image';

interface SharePopoverProps {
  roomCode: string;
}

export function SharePopover({ roomCode }: SharePopoverProps) {
  const [qrUrl, setQrUrl] = useState('');
  const [lanIps, setLanIps] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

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
