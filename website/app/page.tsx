'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useUserStore } from '@/lib/store/user-store';
import { Plus, Users, ArrowRight, Zap, Wifi, Shield } from 'lucide-react';
import { Logo } from '@/components/shared/Logo';
import Image from 'next/image';

export default function LandingPage() {
  const router = useRouter();
  const { displayName, setDisplayName } = useUserStore();
  const [isCreating, setIsCreating] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const handleCreateRoom = async () => {
    if (!displayName) {
      alert('Please enter your name first');
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostDisplayName: displayName }),
      });
      const json = await res.json();
      if (json.success) {
        router.push(`/room/${json.data.room.code}`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to create room');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode) return;
    if (!displayName) {
      alert('Please enter your name first');
      return;
    }
    router.push(`/room/${joinCode.toUpperCase()}`);
  };

  return (
    <div className="min-h-screen bg-[#FEFCF8] text-[#1E1E1E] selection:bg-indigo-100 selection:text-indigo-900">
      {/* Header */}
      <header className="container mx-auto px-6 py-8 flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-4">
          <Input
            placeholder="Your name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-48 bg-white/50 backdrop-blur border-stone-200 focus:border-indigo-500 focus:ring-indigo-500/20"
          />
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-6 pt-12 pb-24">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-sm font-medium border border-indigo-100">
              <Zap className="w-3.5 h-3.5" />
              <span>Phase 1 Local MVP Live</span>
            </div>
            
            <h1 className="text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.1]">
              Collaborate <br />
              <span className="text-indigo-600">Instantly</span> on <br />
              Your Local Network.
            </h1>
            
            <p className="text-xl text-stone-600 max-w-lg leading-relaxed">
              Zero friction, zero setup. Scan a QR code and start drawing together on your WiFi. No accounts, no cloud, no lag.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button 
                size="lg" 
                className="h-14 px-8 text-lg bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
                onClick={handleCreateRoom}
                disabled={isCreating}
              >
                {isCreating ? 'Creating...' : (
                  <>
                    <Plus className="w-5 h-5 mr-2" />
                    Create New Room
                  </>
                )}
              </Button>

              <Dialog>
                <DialogTrigger 
                  render={
                    <Button 
                      variant="outline" 
                      size="lg" 
                      className="h-14 px-8 text-lg border-stone-200 hover:bg-stone-50 transition-all hover:scale-[1.02] active:scale-[0.98]"
                    >
                      <Users className="w-5 h-5 mr-2" />
                      Join Existing Room
                    </Button>
                  }
                />
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Join a Room</DialogTitle>
                    <DialogDescription>
                      Enter the 6-character room code from the host's screen.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleJoinRoom} className="space-y-4 pt-4">
                    <Input
                      placeholder="e.g. 4F2A9K"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      maxLength={6}
                      className="text-center text-2xl font-mono tracking-[0.5em] uppercase h-14"
                    />
                    <Button type="submit" className="w-full h-12 bg-indigo-600" disabled={!joinCode || joinCode.length !== 6}>
                      Join Room
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-3 gap-8 pt-12 border-t border-stone-100">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-indigo-600 font-semibold">
                  <Wifi className="w-4 h-4" />
                  <span>LAN First</span>
                </div>
                <p className="text-sm text-stone-500">All traffic stays on your local network.</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-indigo-600 font-semibold">
                  <Users className="w-4 h-4" />
                  <span>Real-time</span>
                </div>
                <p className="text-sm text-stone-500">Live cursors and multi-user drawing.</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-indigo-600 font-semibold">
                  <Shield className="w-4 h-4" />
                  <span>Private</span>
                </div>
                <p className="text-sm text-stone-500">No accounts or data collection.</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 bg-indigo-500/5 blur-3xl rounded-full"></div>
            <div className="relative bg-white rounded-3xl p-4 shadow-2xl border border-stone-100 overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <Image 
                src="/hero-illustration.png" 
                alt="Collaborative Whiteboard Illustration" 
                width={800} 
                height={600}
                className="rounded-2xl shadow-inner w-full h-auto"
              />
            </div>
            
            {/* Floating UI Badges */}
            <div className="absolute -top-6 -right-6 bg-white p-4 rounded-2xl shadow-xl border border-stone-50 animate-bounce transition-all duration-1000">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold">P</div>
                <div>
                  <div className="text-xs text-stone-400 font-medium">Pat is drawing...</div>
                  <div className="w-24 h-1.5 bg-stone-100 rounded-full overflow-hidden mt-1">
                    <div className="w-2/3 h-full bg-indigo-500 rounded-full"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="container mx-auto px-6 py-12 border-t border-stone-100 flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-stone-400 font-medium">
        <p>© 2026 LanBoard. Built with Next.js & Yjs.</p>
        <div className="flex items-center gap-8">
          <a href="#" className="hover:text-indigo-600 transition-colors">Documentation</a>
          <a href="#" className="hover:text-indigo-600 transition-colors">GitHub</a>
          <a href="#" className="hover:text-indigo-600 transition-colors">Privacy Policy</a>
        </div>
      </footer>
    </div>
  );
}
