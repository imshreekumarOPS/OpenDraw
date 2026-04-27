import React from 'react';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 font-bold text-2xl tracking-tight ${className}`}>
      <div className="relative w-8 h-8 flex items-center justify-center bg-indigo-600 rounded-lg overflow-hidden rotate-3 shadow-lg shadow-indigo-500/20">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-400 to-indigo-700 opacity-50"></div>
        <div className="relative w-4 h-4 border-2 border-white rounded-sm rotate-12"></div>
        <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-white rounded-full"></div>
      </div>
      <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
        LanBoard
      </span>
    </div>
  );
}
