import React, { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom, Scanline, Noise, Vignette } from '@react-three/postprocessing';
import { Stars } from '@react-three/drei';
import { VirtualKeyboard } from './VirtualKeyboard';
import { Group, Vector3, MathUtils } from 'three';
import { VoiceGuidance } from './VoiceGuidance';

interface HackerSceneProps {
  onEnter: () => void;
  showKeyboard: boolean;
}

const KeyboardContainer: React.FC<{ show: boolean, onKeyPress: (key: string) => void, isExiting: boolean }> = ({ show, onKeyPress, isExiting }) => {
    const groupRef = useRef<Group>(null);
    
    useFrame((_, delta) => {
        if (!groupRef.current) return;
        
        // Target Scale: 1 if show, 0.01 if hidden (avoid 0 to prevent matrix singularity)
        // If exiting, disperse effect:
        // Instead of flying out, let's scale UP massively but fade opacity (handled in material potentially, but here we move Z)
        // Or scale down to zero quickly with a spin?
        // User requested: "Holographic shrink/disappear" or "Particle disperse"
        // Let's do a "Digital Collapse": Scale X to 0 (thin line), then Scale Y to 0.
        
        let targetScale = new Vector3(1, 1, 1);
        let targetZ = 0;
        
        if (!show) {
            targetScale.setScalar(0.01);
        } else if (isExiting) {
            // Holographic Collapse Effect
            // Flatten to a horizontal line, then vanish
            // We can animate scale non-uniformly
            
            // Phase 1: Flatten Y (0-0.5s of exit)
            // Phase 2: Shrink X (0.5-1.0s of exit)
            // Since we don't have exact time here easily without tracking start time, 
            // we'll use a continuous lerp to a target of (0,0,0) but with different speeds for axes.
            
            targetScale.set(0, 0, 0); 
            // We want Y to collapse faster than X to look like a "TV switch off" or "Data compression"
        }
        
        // Lerp scale
        // Normal show/hide
        if (!isExiting) {
             const s = MathUtils.lerp(groupRef.current.scale.x, targetScale.x, delta * 3);
             groupRef.current.scale.setScalar(s);
             groupRef.current.position.z = MathUtils.lerp(groupRef.current.position.z, targetZ, delta * 2);
             groupRef.current.rotation.y = MathUtils.lerp(groupRef.current.rotation.y, show ? 0 : groupRef.current.rotation.y + delta, delta * 5);
        } else {
             // Exiting Animation: Digital Collapse
             // Lerp Y faster
             groupRef.current.scale.y = MathUtils.lerp(groupRef.current.scale.y, 0.01, delta * 10);
             // Lerp X slower
             groupRef.current.scale.x = MathUtils.lerp(groupRef.current.scale.x, 0.01, delta * 5);
             groupRef.current.scale.z = MathUtils.lerp(groupRef.current.scale.z, 0.01, delta * 5);
             
             // No rotation, just collapse
             groupRef.current.rotation.z = 0; 
        }
        
        groupRef.current.visible = groupRef.current.scale.x > 0.05 || groupRef.current.scale.y > 0.05; 
    });

    return (
        <group ref={groupRef} position={[0, 0, 0]}>
            <VirtualKeyboard onKeyPress={onKeyPress} />
        </group>
    );
};

const MatrixRain = ({ paused }: { paused: boolean }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    if (paused) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const fontSize = 16;
    const columns = Math.floor(canvas.width / fontSize);
    const drops: number[] = [];
    
    for (let i = 0; i < columns; i++) {
        drops[i] = Math.random() * -100; // Start above
    }
    
    const chars = "0123456789ABCDEFﾊﾐﾋｰｳｼﾅﾓﾆｻﾜﾂｵﾘｱﾎﾃﾏｹﾒｴｶｷﾑﾕﾗｾﾈｽﾀﾇﾍ"; 
    
    const draw = () => {
        // Throttle: Skip frames if needed, or just reduce resolution
        // But here we use requestAnimationFrame, so let's just use a counter or time check
        // Simple optimization: Draw every 2nd frame? 
        // Or better: Use setTimeout inside rAF? No, that's jittery.
        // Let's just reduce the clear/fill ops.
        
        // Optimization: Reduce resolution by factor of 2? No, looks bad.
        // Optimization: Reduce frequency.
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.05)'; // Fade effect
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#0F0';
        ctx.font = `${fontSize}px monospace`;
        
        // Loop through drops
        for (let i = 0; i < drops.length; i++) {
            // Randomly skip updates for some columns to reduce load? No, looks glitchy.
            // Just ensure we don't do too much logic.
            
            const text = chars[Math.floor(Math.random() * chars.length)];
            ctx.fillText(text, i * fontSize, drops[i] * fontSize);
            
            if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
                drops[i] = 0;
            }
            drops[i]++;
        }
    };

    // Throttle Wrapper
    let lastTime = 0;
    const fps = 30; // Limit to 30 FPS
    const interval = 1000 / fps;

    const animate = (time: number) => {
        if (paused) return;

        if (time - lastTime > interval) {
            lastTime = time;
            draw();
        }
        animId = requestAnimationFrame(animate);
    };
    
    let animId = requestAnimationFrame(animate);
    
    const handleResize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    
    return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener('resize', handleResize);
    };
  }, [paused]);
  
  return <canvas ref={canvasRef} className="absolute inset-0 z-[-1] opacity-30 pointer-events-none" />;
};

const HackerCode: React.FC<{ text: string, isExiting: boolean }> = ({ text, isExiting }) => {
    const endRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [text]);

    return (
        <div className="absolute inset-0 z-0 p-8 pt-20 font-mono text-green-500 overflow-hidden pointer-events-none opacity-80"
             style={{ 
                 textShadow: '0 0 5px #00ff00',
                 backgroundColor: 'transparent' // Transparent to show Matrix Rain
             }}>
            <MatrixRain paused={isExiting} /> 
            <div className="absolute inset-0 bg-black/70 z-[-1]"></div> {/* Darken layer */}
            
            <div className="max-w-4xl mx-auto break-words whitespace-pre-wrap text-lg leading-relaxed relative z-10">
                {text}
                <span className="animate-pulse inline-block w-3 h-6 bg-green-500 ml-1 align-middle"></span>
                <div ref={endRef} />
            </div>
        </div>
    );
};

export const HackerScene: React.FC<HackerSceneProps> = ({ onEnter, showKeyboard }) => {
  const [inputLog, setInputLog] = useState<string>("> INITIALIZING SYSTEM...\n> CONNECTING TO NEURAL NET...\n> ACCESS GRANTED.\n> WAITING FOR INPUT...\n> ");
  const [isExiting, setIsExiting] = useState(false); // Track exit animation
  
  // Voice Instruction State
  const [instruction] = useState("Welcome Agent. Please use gestures to input the override command, and long press the Enter key to confirm.");
  
  // Audio context for sound effects (optional, skipping for now)

  const handleKeyPress = (key: string) => {
    // If already exiting, ignore input to prevent double triggers
    if (isExiting) return;

    // Dispatch custom event for App.tsx to pick up if needed (for terminal overlay sync)
    const event = new CustomEvent('virtual-keypress', { detail: { key } });
    window.dispatchEvent(event);

    if (key === 'ENTER') {
        setInputLog(prev => prev + '\n> EXECUTING COMMAND...\n> SYSTEM OVERRIDE INITIATED...');
        
        // Start Exit Animation immediately
        setIsExiting(true);
        
        // Shortened wait time to 0.8s for snappier transition
        setTimeout(() => {
            onEnter();
        }, 800); 
        
        return;
    }

    if (key === 'DEL') {
        setInputLog(prev => prev.slice(0, -1));
        return;
    }

    setInputLog(prev => prev + key);
  };

  // Listen for physical keyboard too
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleKeyPress('ENTER');
        } else if (e.key === 'Backspace') {
            handleKeyPress('DEL');
        } else if (e.key.length === 1) {
            handleKeyPress(e.key.toUpperCase());
        }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="relative w-full h-full">
      {/* Background Terminal */}
      <HackerCode text={inputLog} isExiting={isExiting} />

      {/* 3D Keyboard Overlay */}
      <div className="absolute inset-0 z-10">
        <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
          <ambientLight intensity={0.5} />
          <pointLight position={[10, 10, 10]} intensity={1} color="#00ff00" />
          
          <KeyboardContainer show={showKeyboard} onKeyPress={handleKeyPress} isExiting={isExiting} />
          
          <Stars radius={100} depth={50} count={1000} factor={4} saturation={0} fade speed={1} />
          
          <EffectComposer>
             <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} height={300} intensity={1.5} />
             <Scanline density={1.5} opacity={0.15} />
             <Noise opacity={0.1} />
             <Vignette eskil={false} offset={0.1} darkness={0.9} />
          </EffectComposer>
        </Canvas>
      </div>

      {/* Instructions */}
      <div className="absolute bottom-12 left-1/2 transform -translate-x-1/2 text-center z-20 pointer-events-none">
        <div className="bg-black/80 border-2 border-yellow-500/50 p-6 rounded-xl backdrop-blur-md shadow-[0_0_20px_rgba(234,179,8,0.3)] animate-pulse">
            <div className="text-jarvis-cyan font-bold tracking-[0.2em] text-lg mb-2 text-yellow-400">MISSION CRITICAL</div>
            <div className="text-white font-mono text-sm">
                USE GESTURES TO TYPE COMMANDS
            </div>
            <div className="text-yellow-400 font-bold font-mono text-base mt-2 flex items-center justify-center gap-2">
                <span className="animate-bounce">⚠️</span> 
                HOVER "ENTER" TO CONFIRM 
                <span className="animate-bounce">⚠️</span>
            </div>
        </div>
      </div>
      
      <VoiceGuidance text={instruction} />
    </div>
  );
};
