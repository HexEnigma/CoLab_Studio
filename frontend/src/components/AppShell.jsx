import { useState, useEffect } from 'react';
import Navbar from './Navbar';

export default function AppShell({ children }) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="relative min-h-screen bg-[#020e11] text-zinc-200 font-sans selection:bg-[#2dd4bf]/30 overflow-hidden">
      
      {/* 1. Ambient Nebula Glows */}
      <div className="absolute bottom-[-15%] left-[-10%] w-[60vw] h-[60vw] rounded-full bg-[#0a464c] blur-[140px] opacity-70 pointer-events-none" />
      <div className="absolute bottom-[-5%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-[#083a40] blur-[120px] opacity-60 pointer-events-none" />
      
      {/* 2. SVG Overlay for Orbital Lines, Nodes, and the Comet */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <svg 
          className="absolute w-full h-full opacity-70" 
          viewBox="0 0 100 100" 
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Large Outer Dotted Orbit */}
          <circle cx="50" cy="150" r="120" fill="none" stroke="rgba(45, 212, 191, 0.15)" strokeWidth="0.1" strokeDasharray="0.3 1" />
          
          {/* Upper Left Faint Orbit */}
          <circle cx="-10" cy="-10" r="60" fill="none" stroke="rgba(45, 212, 191, 0.08)" strokeWidth="0.1" />
          
          {/* Lower Right Solid Orbit */}
          <circle cx="110" cy="90" r="50" fill="none" stroke="rgba(45, 212, 191, 0.1)" strokeWidth="0.08" />

          {/* Tiny Circular Nodes */}
          <circle cx="12" cy="35" r="0.4" fill="none" stroke="rgba(45, 212, 191, 0.4)" strokeWidth="0.1" />
          <circle cx="82" cy="65" r="0.3" fill="none" stroke="rgba(45, 212, 191, 0.3)" strokeWidth="0.1" />
          <circle cx="45" cy="85" r="0.2" fill="none" stroke="rgba(45, 212, 191, 0.2)" strokeWidth="0.1" />

          {/* The Arced Comet Streak */}
          <path 
            d="M 60,5 Q 80,15 85,25" 
            fill="none" 
            stroke="url(#cometGradient)" 
            strokeWidth="0.3" 
            className="drop-shadow-[0_0_8px_rgba(45,212,191,0.8)]"
          />
          {/* The Comet Head/Core */}
          <circle cx="85" cy="25" r="0.4" fill="#ffffff" className="drop-shadow-[0_0_12px_rgba(255,255,255,1)]" />

          {/* SVG Definitions for the Comet Gradient */}
          <defs>
            <linearGradient id="cometGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(45,212,191,0)" />
              <stop offset="80%" stopColor="rgba(45,212,191,0.6)" />
              <stop offset="100%" stopColor="rgba(255,255,255,1)" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      
      {/* 3. Cinematic Noise Texture Overlay */}
      <div 
        className="absolute inset-0 z-0 pointer-events-none opacity-[0.12] mix-blend-overlay"
        style={{ 
          backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' 
        }}
      />

      {/* 4. Interactive Cursor Spotlight (Teal/Cyan Tint) */}
      <div 
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(800px circle at ${mousePos.x}px ${mousePos.y}px, rgba(45, 212, 191, 0.08), transparent 40%)`,
        }}
      />

      {/* Main Content Wrapper */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="animate-in fade-in zoom-in-95 duration-700 ease-out h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}