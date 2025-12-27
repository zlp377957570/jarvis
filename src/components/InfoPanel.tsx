import React, { useState, useEffect } from 'react';
import { clsx } from 'clsx';

interface InfoPanelProps {
  position?: { x: number; y: number };
  activeContinent?: string;
  isDragging?: boolean;
}

export const InfoPanel: React.FC<InfoPanelProps> = ({ 
  activeContinent = "Scanning...",
  isDragging = false
}) => {
  // Simulate data stream
  const [dataStream, setDataStream] = useState<string[]>([]);
  
  useEffect(() => {
    const interval = setInterval(() => {
        const hex = Math.random().toString(16).substring(2, 10).toUpperCase();
        setDataStream(prev => [`0x${hex}`, ...prev.slice(0, 5)]);
    }, 200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div 
      className={clsx(
        "w-72 backdrop-blur-md p-1 transition-all duration-200",
        "border border-jarvis-cyan/30 bg-jarvis-dark/60",
        isDragging ? "scale-105 shadow-[0_0_30px_rgba(0,255,255,0.4)] border-jarvis-cyan" : "shadow-[0_0_15px_rgba(0,255,255,0.1)]"
      )}
      style={{ clipPath: "polygon(10% 0, 100% 0, 100% 90%, 90% 100%, 0 100%, 0 10%)" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between bg-jarvis-cyan/10 p-2 mb-2 border-b border-jarvis-cyan/50">
        <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${isDragging ? 'bg-red-500 animate-ping' : 'bg-jarvis-cyan animate-pulse'}`}></div>
            <h4 className="text-jarvis-cyan font-bold text-sm tracking-widest">GEO-INTEL</h4>
        </div>
        <span className="text-[10px] text-jarvis-cyan/60 font-mono">V.8.0.1</span>
      </div>
      
      <div className="p-3 space-y-4">
        {/* Main Metric */}
        <div className="text-center border border-jarvis-cyan/20 bg-black/40 p-2">
          <span className="text-[10px] text-jarvis-cyan/60 uppercase tracking-widest block mb-1">Target Sector</span>
          <p className="text-xl text-white font-mono font-bold text-shadow-glow">{activeContinent}</p>
        </div>

        {/* Graphs / Visuals */}
        <div className="flex gap-2 h-16">
            <div className="flex-1 border border-jarvis-cyan/20 bg-black/20 p-1 flex items-end gap-1">
                {[40, 70, 30, 80, 50, 90].map((_, i) => (
                    <div key={i} className="flex-1 bg-jarvis-cyan/50 transition-all duration-300" style={{ height: `${Math.random() * 100}%` }}></div>
                ))}
            </div>
            <div className="w-16 border border-jarvis-cyan/20 relative overflow-hidden">
                 <div className="absolute inset-0 border-2 border-jarvis-cyan/30 rounded-full scale-75 animate-spin-slow border-t-transparent"></div>
                 <div className="absolute inset-0 flex items-center justify-center text-[10px] text-jarvis-cyan font-bold">
                    {Math.floor(Math.random() * 100)}%
                 </div>
            </div>
        </div>

        {/* Data Stream */}
        <div className="font-mono text-[10px] text-jarvis-cyan/50 space-y-0.5 border-t border-jarvis-cyan/20 pt-2">
           {dataStream.map((line, i) => (
               <div key={i} className="flex justify-between">
                   <span>DATA_PKT_{i}</span>
                   <span className="text-jarvis-cyan/80">{line}</span>
               </div>
           ))}
        </div>
      </div>
      
      {/* Cyberpunk Decor */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-jarvis-cyan to-transparent opacity-50"></div>
      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-jarvis-cyan"></div>
    </div>
  );
};
