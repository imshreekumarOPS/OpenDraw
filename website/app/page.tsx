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
import { 
  Plus, 
  Users, 
  ArrowRight, 
  Zap, 
  Wifi, 
  Shield, 
  MousePointer2, 
  Layers, 
  Monitor, 
  Smartphone, 
  CheckCircle2, 
  HelpCircle,
  MessageSquare,
  Sparkles,
  Lock,
  Globe
} from 'lucide-react';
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
    <div className="min-h-screen bg-white text-[#1E1E1E] selection:bg-indigo-100 selection:text-indigo-900 font-sans overflow-y-auto">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-stone-100">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <Logo />
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-stone-600">
            <a href="#features" className="hover:text-indigo-600 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-indigo-600 transition-colors">How it Works</a>
            <a href="#faq" className="hover:text-indigo-600 transition-colors">FAQ</a>
          </div>
          <div className="flex items-center gap-4">
            <Input
              placeholder="Your name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="hidden sm:block w-40 bg-stone-50 border-stone-200 focus:border-indigo-500 focus:ring-indigo-500/20"
            />
            <Dialog>
              <DialogTrigger render={<Button variant="ghost" className="text-stone-600 hover:text-indigo-600" />}>
                Join Room
              </DialogTrigger>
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
                  <Button type="submit" className="w-full h-12 bg-indigo-600 hover:bg-indigo-700" disabled={!joinCode || joinCode.length !== 6}>
                    Join Room
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-gradient-to-b from-indigo-50/50 to-transparent -z-10" />
        <div className="container mx-auto px-6">
          <div className="flex flex-col items-center text-center max-w-4xl mx-auto space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-sm font-semibold border border-indigo-100 animate-fade-in">
              <Sparkles className="w-4 h-4" />
              <span>Real-time Collaboration, Local Network Simplicity</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight leading-[1.05] font-heading">
              Collaborate <span className="text-indigo-600">Instantly</span> <br />
              Without the Cloud Lag.
            </h1>
            
            <p className="text-xl text-stone-600 max-w-2xl leading-relaxed">
              LanBoard turns your local network into a high-performance creative workspace. No accounts, no internet required, just pure real-time magic.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <Button 
                size="lg" 
                className="h-16 px-10 text-lg bg-indigo-600 hover:bg-indigo-700 shadow-2xl shadow-indigo-500/30 transition-all hover:scale-105 active:scale-95"
                onClick={handleCreateRoom}
                disabled={isCreating}
              >
                {isCreating ? 'Creating...' : (
                  <>
                    <Plus className="w-5 h-5 mr-2" />
                    Start a New Board
                  </>
                )}
              </Button>
            </div>

            <div className="flex items-center gap-6 text-sm text-stone-400 font-medium pt-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                No Internet Needed
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                Zero Configuration
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                Privacy by Default
              </div>
            </div>
          </div>

          {/* Hero Illustration */}
          <div className="mt-16 relative max-w-5xl mx-auto">
            <div className="absolute -inset-10 bg-indigo-500/10 blur-[100px] rounded-full -z-10" />
            <div className="relative bg-white rounded-3xl p-3 shadow-[0_0_50px_rgba(0,0,0,0.1)] border border-stone-100">
              <div className="overflow-hidden rounded-2xl aspect-[16/9] relative">
                <Image 
                  src="/lanboard-hero.png" 
                  alt="Creative team collaborating on LanBoard" 
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1000px"
                  className="object-cover transition-transform duration-700 hover:scale-105"
                  priority
                />
              </div>
            </div>
            
            {/* Floating UI Element */}
            <div className="absolute -bottom-6 -left-6 md:-left-12 bg-white p-5 rounded-2xl shadow-2xl border border-stone-100 flex items-center gap-4 animate-float">
              <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl">L</div>
              <div>
                <div className="text-sm font-bold">Local Sync Active</div>
                <div className="text-xs text-stone-500 flex items-center gap-1">
                  <Wifi className="w-3 h-3 text-green-500" /> 
                  Ping: 2ms
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Social Proof / Stats */}
      <section className="py-20 border-y border-stone-50 bg-stone-50/30">
        <div className="container mx-auto px-6 text-center">
          <p className="text-sm font-bold text-stone-400 uppercase tracking-widest mb-12">The fastest way to brainstorm together</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12">
            {[
              { label: 'Latency', value: '< 5ms', icon: Zap },
              { label: 'Security', value: 'Local Only', icon: Shield },
              { label: 'Setup Time', value: 'Zero', icon: Zap },
              { label: 'Privacy', value: '100%', icon: Lock },
            ].map((stat, i) => (
              <div key={i} className="space-y-2">
                <div className="flex justify-center">
                  <stat.icon className="w-6 h-6 text-indigo-600" />
                </div>
                <div className="text-3xl font-extrabold font-heading">{stat.value}</div>
                <div className="text-sm text-stone-500 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section id="features" className="py-24 container mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-6">
            <h2 className="text-4xl md:text-5xl font-bold font-heading leading-tight">
              Cloud tools are great, until they <span className="text-red-500 italic">lag</span>.
            </h2>
            <p className="text-lg text-stone-600 leading-relaxed">
              When you're in the creative flow, every millisecond counts. LanBoard eliminates the trip to a remote server and back, keeping your collaboration exactly where it belongs: on your local network.
            </p>
            <ul className="space-y-4 pt-4">
              {[
                'No "Saving..." delays or sync errors',
                'Works perfectly even when the internet is down',
                'Your data never leaves your building',
                'Unlimited boards, zero monthly fees'
              ].map((text, i) => (
                <li key={i} className="flex items-start gap-3">
                  <div className="mt-1 bg-red-50 p-1 rounded">
                    <Zap className="w-4 h-4 text-red-500" />
                  </div>
                  <span className="text-stone-700 font-medium">{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4 mt-12">
                <div className="bg-white p-6 rounded-2xl shadow-xl border border-stone-100 hover:-translate-y-1 transition-transform">
                  <Globe className="w-10 h-10 text-stone-300 mb-4" />
                  <div className="font-bold mb-2">The Cloud Way</div>
                  <div className="text-sm text-stone-500">Data travels 2,000 miles to a server and back. 150ms lag.</div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-xl border border-stone-100 border-l-4 border-l-indigo-600 hover:-translate-y-1 transition-transform">
                  <Wifi className="w-10 h-10 text-indigo-600 mb-4" />
                  <div className="font-bold mb-2">The LanBoard Way</div>
                  <div className="text-sm text-stone-500">Data stays on your WiFi. 2ms latency. feels like magic.</div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="bg-white p-6 rounded-2xl shadow-xl border border-stone-100 hover:-translate-y-1 transition-transform">
                  <Lock className="w-10 h-10 text-stone-300 mb-4" />
                  <div className="font-bold mb-2">Cloud Privacy</div>
                  <div className="text-sm text-stone-500">Your data is stored on someone else's computer.</div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-xl border border-stone-100 border-l-4 border-l-purple-600 hover:-translate-y-1 transition-transform">
                  <Shield className="w-10 h-10 text-purple-600 mb-4" />
                  <div className="font-bold mb-2">Local Privacy</div>
                  <div className="text-sm text-stone-500">Encrypted and strictly local. You own your data.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-24 bg-stone-900 text-white overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_20%,rgba(79,70,229,0.15),transparent)] pointer-events-none" />
        <div className="container mx-auto px-6 relative">
          <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
            <h2 className="text-4xl md:text-5xl font-bold font-heading">Start Collaborating in Seconds</h2>
            <p className="text-stone-400 text-lg">We've removed every barrier between your idea and the board.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            {[
              {
                step: '01',
                title: 'Create a Room',
                description: 'Just click "Start New Board". No sign-up, no email, no password. Instant access.',
                icon: Plus
              },
              {
                step: '02',
                title: 'Share the Code',
                description: 'Share your room code or QR with anyone on your local network to join.',
                icon: Users
              },
              {
                step: '03',
                title: 'Draw Together',
                description: 'See live cursors and draw with zero lag. It feels like you\'re on the same screen.',
                icon: MousePointer2
              }
            ].map((item, i) => (
              <div key={i} className="relative group">
                <div className="text-8xl font-black text-white/5 absolute -top-10 -left-4 pointer-events-none group-hover:text-indigo-500/10 transition-colors">{item.step}</div>
                <div className="space-y-6 relative">
                  <div className="w-16 h-16 bg-indigo-600/20 rounded-2xl flex items-center justify-center text-indigo-400 border border-indigo-500/30 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
                    <item.icon className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-bold font-heading">{item.title}</h3>
                  <p className="text-stone-400 leading-relaxed">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 container mx-auto px-6">
        <div className="flex flex-col md:flex-row items-end justify-between mb-16 gap-6">
          <div className="max-w-2xl space-y-4">
            <h2 className="text-4xl md:text-5xl font-bold font-heading">Built for Performance</h2>
            <p className="text-lg text-stone-600">Everything you need for professional brainstorming, without the complexity.</p>
          </div>
          <Button variant="outline" size="lg" className="h-14 px-8 border-stone-200">
            View All Features
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            { title: 'CRDT Sync', desc: 'Powered by Yjs for mathematically guaranteed conflict resolution.', icon: Layers },
            { title: 'Infinite Canvas', desc: 'Never run out of space for your ideas, no matter how big they get.', icon: Monitor },
            { title: 'Device Agnostic', desc: 'Works on tablets, laptops, and phones simultaneously.', icon: Smartphone },
            { title: 'Privacy First', desc: 'No trackers, no cookies, no data collection. Just your work.', icon: Shield },
            { title: 'Export Ready', desc: 'Export your boards as high-quality SVGs or PNGs in one click.', icon: ArrowRight },
            { title: 'Local Discovery', desc: 'Easily find boards on your network without typing codes.', icon: Wifi },
          ].map((feature, i) => (
            <div key={i} className="p-8 rounded-3xl bg-white border border-stone-100 hover:shadow-2xl hover:shadow-stone-200/50 transition-all group">
              <div className="w-12 h-12 bg-stone-50 rounded-xl flex items-center justify-center text-stone-600 mb-6 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                <feature.icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold font-heading mb-3">{feature.title}</h3>
              <p className="text-stone-500 text-sm leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-indigo-600 text-white">
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row gap-16 items-center">
            <div className="flex-1 space-y-8">
              <MessageSquare className="w-12 h-12 text-indigo-300" />
              <blockquote className="text-3xl md:text-4xl font-medium leading-tight">
                "We use LanBoard for all our in-person design sprints. Being able to just scan a code and start drawing together without any lag is a game changer."
              </blockquote>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-indigo-400" />
                <div>
                  <div className="font-bold">Alex Rivera</div>
                  <div className="text-indigo-200 text-sm">Design Lead at StudioX</div>
                </div>
              </div>
            </div>
            <div className="flex-1 grid grid-cols-2 gap-4">
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-2xl border border-white/20">
                <div className="text-3xl font-bold mb-1">10x</div>
                <div className="text-sm text-indigo-100">Faster than cloud tools</div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm p-6 rounded-2xl border border-white/20 mt-8">
                <div className="text-3xl font-bold mb-1">0ms</div>
                <div className="text-sm text-indigo-100">Setup configuration</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24 container mx-auto px-6 max-w-4xl">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-4xl font-bold font-heading">Common Questions</h2>
          <p className="text-stone-600">Everything you need to know about LanBoard.</p>
        </div>
        <div className="space-y-6">
          {[
            { q: 'Does this work without internet?', a: 'Yes! LanBoard is designed specifically for local networks. As long as you are on the same WiFi or Ethernet network, it works perfectly without an internet connection.' },
            { q: 'Is my data safe?', a: 'Your data stays on your local network. It is not sent to any central server or stored in the cloud. We don\'t even have a database of your drawings.' },
            { q: 'How many people can join a room?', a: 'Practically as many as your local network can handle. We\'ve tested with dozens of simultaneous users with zero performance degradation.' },
            { q: 'Is it really free?', a: 'Yes! This is currently a community-driven project. We believe the best creative tools should be accessible to everyone.' },
          ].map((faq, i) => (
            <div key={i} className="p-8 rounded-2xl bg-stone-50 border border-stone-100">
              <div className="flex items-start gap-4">
                <HelpCircle className="w-6 h-6 text-indigo-600 mt-1 shrink-0" />
                <div>
                  <h3 className="text-lg font-bold mb-2">{faq.q}</h3>
                  <p className="text-stone-600 leading-relaxed text-sm">{faq.a}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 container mx-auto px-6 text-center">
        <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-[3rem] p-12 md:p-20 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 blur-[100px] rounded-full -mr-32 -mt-32" />
          <div className="relative z-10 space-y-8 max-w-2xl mx-auto">
            <h2 className="text-4xl md:text-6xl font-extrabold font-heading tracking-tight leading-tight">
              Ready to draw <br />at light speed?
            </h2>
            <p className="text-indigo-100 text-lg">
              Experience the future of local collaboration. Start your first board in less than 5 seconds.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Button 
                size="lg" 
                className="h-16 px-10 text-lg bg-white text-indigo-600 hover:bg-stone-50 shadow-2xl transition-all hover:scale-105"
                onClick={handleCreateRoom}
                disabled={isCreating}
              >
                Start New Board
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-stone-100 bg-stone-50/50">
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8">
            <Logo />
            <div className="flex gap-8 text-sm text-stone-500 font-medium">
              <a href="#" className="hover:text-indigo-600 transition-colors">Twitter</a>
              <a href="#" className="hover:text-indigo-600 transition-colors">GitHub</a>
              <a href="#" className="hover:text-indigo-600 transition-colors">Privacy</a>
              <a href="#" className="hover:text-indigo-600 transition-colors">Terms</a>
            </div>
            <p className="text-sm text-stone-400">© 2026 LanBoard. Built with Yjs & Next.js</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
