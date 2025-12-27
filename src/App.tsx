import React, { useState, useEffect, useRef } from 'react';
import { CameraBackground } from './components/CameraBackground';
import { HUDOverlay } from './components/HUDOverlay';
import { InfoPanel } from './components/InfoPanel';
import { Scene3D } from './components/Scene3D';
import { HackerScene } from './components/HackerScene';
import { SkeletonCanvas } from './components/SkeletonCanvas';
import { HandTrackingProvider, useHandTracking } from './context/HandTrackingContext';

// Inner component to consume context
const JarvisContent = () => {
  const { results } = useHandTracking();
  const [scene, setScene] = useState<'HACKER' | 'EARTH'>('HACKER');
  
  // Earth Scene Sub-states
  const [earthMode, setEarthMode] = useState<'NORMAL' | 'LOCATING'>('NORMAL');
  
  // Hacker Scene Sub-states
  // Default to true now (no swipe needed)
  const [showHackerKeyboard, setShowHackerKeyboard] = useState(true);
  
  const [activeContinent, setActiveContinent] = useState("Scanning...");
  const [panelPos, setPanelPos] = useState<{top: number, left: number} | null>(null);
  
  // Interaction States
  const [isHandDragging, setIsHandDragging] = useState(false);
  const [isMouseDragging, setIsMouseDragging] = useState(false);
  
  // Refs for smooth movement and logic
  const targetPanelPos = useRef({ x: window.innerWidth - 400, y: window.innerHeight * 0.3 });
  const currentPanelPos = useRef({ x: window.innerWidth - 400, y: window.innerHeight * 0.3 });
  const animationFrameRef = useRef<number>(0);
  const dragOffset = useRef({ x: 0, y: 0 });
  
  // Hand Logic Refs
  const pinchStart = useRef(0);
  const wasPinching = useRef(false);
  
  // Gesture Refs
  const lastHandPos = useRef<{x: number, y: number} | null>(null);
  const swipeStartTime = useRef(0);

  // Reset Earth Mode to NORMAL after fly-in to enable interaction
  useEffect(() => {
      if (earthMode === 'LOCATING') {
          const timer = setTimeout(() => {
              setEarthMode('NORMAL');
          }, 3000); // 3s fly duration
          return () => clearTimeout(timer);
      }
  }, [earthMode]);

  // --- Hand Tracking Logic ---
  useEffect(() => {
    if (!results || !results.landmarks) {
        setIsHandDragging(false);
        lastHandPos.current = null;
        return;
    }

    // Right Hand for Panel (Raw x < 0.5 means User's Right Hand in mirrored view)
    const rightScreenHand = results.landmarks.find(l => l[9].x < 0.5); 
    
    if (rightScreenHand) {
      const thumb = rightScreenHand[4];
      const index = rightScreenHand[8];
      const palm = rightScreenHand[9];
      const distance = Math.hypot(thumb.x - index.x, thumb.y - index.y);

      const now = performance.now();
      
      // --- Gesture Detection (Swipe) ---
      // Swipe Logic Removed - Terminal and Keyboard are always visible in Hacker Scene
      
      lastHandPos.current = { x: palm.x, y: palm.y };
      swipeStartTime.current = now;

      // --- Pinch Logic ---
      const isPinching = distance < 0.05;

      if (isPinching) {
         if (!wasPinching.current) {
             // Pinch Started
             pinchStart.current = now;
             wasPinching.current = true;
         }
         
         // Drag Logic (Only in Earth Normal Mode)
         if (scene === 'EARTH' && earthMode === 'NORMAL' && now - pinchStart.current > 200) {
             if (!isMouseDragging) setIsHandDragging(true);
             
             const screenX = (1 - rightScreenHand[9].x) * window.innerWidth;
             const screenY = rightScreenHand[9].y * window.innerHeight;
             targetPanelPos.current = { 
                 x: screenX - 350,
                 y: screenY - 150 
             };
         }

      } else {
         if (wasPinching.current) {
             // Pinch Released
             const duration = now - pinchStart.current;
             
             if (duration < 500) {
                 // Short Pinch (Click)
                 if (scene === 'HACKER') {
                     // Check if keyboard is showing
                     if (showHackerKeyboard) {
                         // Dispatch ENTER
                         const event = new CustomEvent('virtual-keypress', { detail: { key: 'ENTER' } });
                         window.dispatchEvent(event);
                     } else {
                         // Open Keyboard
                         setShowHackerKeyboard(true);
                     }
                 }
             }
             
             wasPinching.current = false;
             setIsHandDragging(false);
         }
      }
    } else {
        setIsHandDragging(false);
        wasPinching.current = false;
        lastHandPos.current = null;
    }
  }, [results, isMouseDragging, scene, earthMode]);

  // --- Mouse Dragging Logic ---
  const handleMouseDown = (e: React.MouseEvent) => {
      setIsMouseDragging(true);
      // Calculate offset from the actual panel position (currentPanelPos)
      // e.clientX is mouse position
      dragOffset.current = {
          x: e.clientX - currentPanelPos.current.x,
          y: e.clientY - currentPanelPos.current.y
      };
  };

  useEffect(() => {
      if (scene !== 'EARTH') return;

      const handleMouseMove = (e: MouseEvent) => {
          if (!isMouseDragging) return;
          
          targetPanelPos.current = {
              x: e.clientX - dragOffset.current.x,
              y: e.clientY - dragOffset.current.y
          };
      };

      const handleMouseUp = () => {
          setIsMouseDragging(false);
      };

      if (isMouseDragging) {
          window.addEventListener('mousemove', handleMouseMove);
          window.addEventListener('mouseup', handleMouseUp);
    }

      return () => {
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleMouseUp);
      };
  }, [isMouseDragging, scene]);

  // --- Animation Loop ---
  useEffect(() => {
    if (scene !== 'EARTH') return;

    const animate = () => {
        // Lerp current to target
        const ease = 0.15; // Smooth factor
        currentPanelPos.current.x += (targetPanelPos.current.x - currentPanelPos.current.x) * ease;
        currentPanelPos.current.y += (targetPanelPos.current.y - currentPanelPos.current.y) * ease;

        setPanelPos({
            left: currentPanelPos.current.x,
            top: currentPanelPos.current.y
        });
        
        animationFrameRef.current = requestAnimationFrame(animate);
    };
    
    // Initialize defaults if not set (though refs are init above)
    if (!panelPos) {
        // Set initial render position
        setPanelPos({
            left: currentPanelPos.current.x,
            top: currentPanelPos.current.y
        });
    }

    animate();
    return () => cancelAnimationFrame(animationFrameRef.current);
  }, [scene]); // Re-run when scene changes

  return (
    <div className="relative w-screen h-screen overflow-hidden font-mono select-none bg-black">
      {/* Camera Background - Always rendering for tracking, but maybe hidden visually or covered */}
      {/* Fix flicker: keep opacity 100 always, but overlay dark div if needed. 
          Or just simple transition. The flicker might be due to react unmounting/remounting components.
          We are not unmounting CameraBackground, so it should be fine. 
          The issue might be the state change causing a re-render where CSS transition isn't smooth or assets loading.
      */}
      <div className={`transition-opacity duration-1000 ${scene === 'HACKER' ? 'opacity-40' : 'opacity-100'}`}>
        <CameraBackground />
      </div>
      
      {/* Global Skeleton Overlay */}
      <SkeletonCanvas />

      {scene === 'HACKER' ? (
        <>
            <HackerScene 
                onEnter={() => {
                    setScene('EARTH');
                    setEarthMode('LOCATING');
                }} 
                showKeyboard={showHackerKeyboard}
            />
            
            {/* EarthTerminal Removed as requested */}
        </>
      ) : (
        <div className="animate-in fade-in duration-1000">
          {/* Pass onContinentChange to Scene3D to update UI */}
          <Scene3D 
            onContinentChange={setActiveContinent} 
            flyToTarget={earthMode === 'LOCATING'}
            earthMode={earthMode}
            showKeyboard={false} // Keyboard only in Hacker Scene now
          />
          
          {/* Only show HUD in Earth Mode */}
          <HUDOverlay />
          
          <div 
            className="absolute z-30 will-change-transform cursor-grab active:cursor-grabbing"
            style={panelPos ? { transform: `translate3d(${panelPos.left}px, ${panelPos.top}px, 0)` } : { display: 'none' }}
            onMouseDown={handleMouseDown}
          >
            {/* Combine dragging states for visual feedback */}
            <InfoPanel activeContinent={activeContinent} isDragging={isHandDragging || isMouseDragging} />
          </div>
        </div>
      )}

      {/* Cinematic Post-processing Overlay */}
      <div className="absolute inset-0 pointer-events-none z-50 bg-[radial-gradient(circle_at_center,transparent_50%,rgba(0,0,0,0.6)_100%)]"></div>
    </div>
  );
};

function App() {
  return (
    <HandTrackingProvider>
      <JarvisContent />
    </HandTrackingProvider>
  );
}

export default App;
