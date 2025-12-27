import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useHandTracking } from '../context/HandTrackingContext';
import { VoiceGuidance } from './VoiceGuidance';

export const HUDOverlay: React.FC = () => {
  const { isLoaded } = useHandTracking();
  const [time, setTime] = useState(new Date());
  const [hexCode, setHexCode] = useState('');
  
  // Voice Instruction State
  const [instruction, setInstruction] = useState("");

  useEffect(() => {
    // Trigger instruction after a short delay when HUD mounts (which happens when entering Earth scene)
    const t = setTimeout(() => {
        setInstruction("Access granted. Welcome to the Global Surveillance System. Use your left hand to rotate the earth, and your right hand to access data panels.");
    }, 1000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const hexInterval = setInterval(() => {
      setHexCode(Math.random().toString(16).substring(2, 14).toUpperCase());
    }, 100);
    return () => clearInterval(hexInterval);
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none p-8 flex flex-col justify-between z-10">
      {/* Top Left */}
      <div className="flex flex-col gap-2">
        <div className="border border-jarvis-cyan/50 p-2 bg-jarvis-dark/50 backdrop-blur-sm w-64">
          <h3 className="text-jarvis-cyan font-bold text-sm tracking-widest mb-1">SYSTEM STATUS</h3>
          <div className="h-1 bg-jarvis-cyan/20 w-full mb-1">
            <div className="h-full bg-jarvis-cyan w-[85%] animate-pulse"></div>
          </div>
          <p className="text-xs text-jarvis-cyan/80 font-mono">CORE: ONLINE</p>
          <p className="text-xs text-jarvis-cyan/80 font-mono">NET: SECURE</p>
        </div>
        <div className="text-[10px] text-jarvis-cyan/60 font-mono overflow-hidden h-20">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i}>{hexCode} :: {Math.random().toString(16).substring(2, 8).toUpperCase()}</div>
          ))}
        </div>
      </div>

      {/* Top Right */}
      <div className="absolute top-8 right-8 text-right">
        <h1 className="text-4xl font-bold text-jarvis-cyan tracking-[0.2em] text-shadow-glow mb-2">
          J.A.R.V.I.S
        </h1>
        <div className="flex items-center justify-end gap-4">
           <div className="w-24 h-1 bg-jarvis-cyan/30 relative overflow-hidden">
             <div className="absolute inset-0 bg-jarvis-cyan animate-[pulse_2s_ease-in-out_infinite] w-1/2 translate-x-full"></div>
           </div>
           <p className="text-xl font-mono text-jarvis-cyan">
             {format(time, 'HH:mm:ss')}
           </p>
        </div>
        <p className="text-xs text-jarvis-cyan/70 tracking-widest mt-1">
          {format(time, 'yyyy-MM-dd').toUpperCase()}
        </p>
      </div>

      {/* Bottom Left - Hand Tracking Status */}
      <div className="absolute bottom-8 left-8">
         <div className="border-l-2 border-jarvis-cyan pl-4">
            <p className="text-sm text-jarvis-cyan font-bold tracking-widest">HAND TRACKING</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-2 h-2 rounded-full bg-jarvis-cyan animate-pulse"></span>
              <span className="text-xs text-jarvis-cyan/80">ACTIVE SENSOR</span>
            </div>
            {/* Placeholder for dynamic status from MediaPipe */}
            <div className="mt-2 text-[10px] font-mono text-jarvis-cyan/60">
              L: WAITING... <br/>
              R: WAITING...
            </div>
         </div>
      </div>
      
      {/* Decorative Borders */}
      <div className="absolute top-0 left-0 w-32 h-32 border-l-2 border-t-2 border-jarvis-cyan/30 rounded-tl-3xl"></div>
      <div className="absolute top-0 right-0 w-32 h-32 border-r-2 border-t-2 border-jarvis-cyan/30 rounded-tr-3xl"></div>
      <div className="absolute bottom-0 left-0 w-32 h-32 border-l-2 border-b-2 border-jarvis-cyan/30 rounded-bl-3xl"></div>
      <div className="absolute bottom-0 right-0 w-32 h-32 border-r-2 border-b-2 border-jarvis-cyan/30 rounded-br-3xl"></div>

      {/* Loading Overlay */}
      {!isLoaded && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-auto">
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-24 h-24">
              <div className="absolute inset-0 border-4 border-jarvis-cyan/30 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-t-jarvis-cyan rounded-full animate-spin"></div>
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-bold text-jarvis-cyan tracking-[0.2em] animate-pulse">INITIALIZING</h2>
              <p className="text-xs text-jarvis-cyan/70 font-mono mt-2">LOADING NEURAL NETWORK MODELS...</p>
              <p className="text-[10px] text-jarvis-cyan/50 font-mono mt-1">This may take a moment (approx. 20MB)</p>
            </div>
          </div>
        </div>
      )}

      {/* Instructions Overlay */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-center pointer-events-none">
          <div className="bg-jarvis-dark/80 border border-jarvis-cyan/30 p-4 rounded-lg backdrop-blur-md">
              <div className="text-jarvis-cyan font-bold tracking-widest text-sm mb-2">OPERATIONAL CONTROLS</div>
              <div className="flex gap-8 text-xs font-mono text-jarvis-cyan/80">
                  <div className="flex flex-col items-center">
                      <span className="text-xl mb-1">👈</span>
                      <span>LEFT HAND</span>
                      <span className="text-jarvis-cyan/50">ROTATE EARTH</span>
                  </div>
                  <div className="w-px bg-jarvis-cyan/20"></div>
                  <div className="flex flex-col items-center">
                      <span className="text-xl mb-1">👉</span>
                      <span>RIGHT HAND</span>
                      <span className="text-jarvis-cyan/50">DRAG PANELS</span>
                  </div>
              </div>
          </div>
      </div>
      
      <VoiceGuidance text={instruction} />
    </div>
  );
};

