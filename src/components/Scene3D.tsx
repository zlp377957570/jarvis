import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { AdditiveBlending, Mesh, MathUtils, TextureLoader, DoubleSide, Group, Vector3 } from 'three';
import { Stars, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { EffectComposer, Bloom, Noise, Scanline, Vignette } from '@react-three/postprocessing';
import { useHandTracking } from '../context/HandTrackingContext';
import { getAssetPath } from '../config';
import { VirtualKeyboard } from './VirtualKeyboard';

const CONTINENTS = [
  { name: "SECTOR: AMERICAS", min: -100, max: -30 },
  { name: "SECTOR: EUR/AFR", min: -20, max: 50 },
  { name: "SECTOR: ASIA", min: 60, max: 140 },
  { name: "SECTOR: PACIFIC", min: 150, max: 180 },
  { name: "SECTOR: PACIFIC", min: -180, max: -150 }
];

// New Component: Target Beacon (Satellite + Beam + Rings)
const TargetBeacon = () => {
    const groupRef = useRef<Group>(null);
    const ringRef = useRef<Mesh>(null);
    const beamRef = useRef<Mesh>(null);
    
    // Satellite Orbit State
    const orbitAngle = useRef(0);

    useFrame((state, delta) => {
        if (!groupRef.current) return;
        
        // Always show satellite, but maybe beam depends on 'show'?
        // User said "Satellite should fly around... and emit red light". 
        // Let's make it always active for now as a cool element.
        groupRef.current.scale.lerp(new Vector3(1, 1, 1), 0.1);
        
        // Orbit Logic
        orbitAngle.current += delta * 0.5; // Orbit speed
        const radius = 1.6; // Slightly above surface (Earth r=1.2)
        const x = Math.cos(orbitAngle.current) * radius;
        const z = Math.sin(orbitAngle.current) * radius;
        const y = Math.sin(orbitAngle.current * 0.5) * 0.8; // Inclined orbit
        
        groupRef.current.position.set(x, y, z);
        groupRef.current.lookAt(0, 0, 0); // Point to Earth Center

        const t = state.clock.elapsedTime;
        
        // Pulse Rings
        if (ringRef.current) {
            const scale = 1 + Math.sin(t * 4) * 0.2;
            ringRef.current.scale.set(scale, scale, 1);
            (ringRef.current.material as any).opacity = 0.5 + Math.sin(t * 4) * 0.3;
        }

        // Beam Pulse
        if (beamRef.current) {
            (beamRef.current.material as any).opacity = 0.3 + Math.sin(t * 8) * 0.2;
        }
    });

    return (
        <group ref={groupRef} scale={[0,0,0]}>
            {/* Satellite Body */}
            <mesh position={[0, 0, 0]} rotation={[0, Math.PI/2, 0]}>
                 <boxGeometry args={[0.08, 0.08, 0.15]} />
                 <meshBasicMaterial color="#ff3333" wireframe />
            </mesh>
            {/* Solar Panels */}
            <mesh position={[0.15, 0, 0]}>
                 <boxGeometry args={[0.2, 0.01, 0.08]} />
                 <meshBasicMaterial color="#333" />
            </mesh>
            <mesh position={[-0.15, 0, 0]}>
                 <boxGeometry args={[0.2, 0.01, 0.08]} />
                 <meshBasicMaterial color="#333" />
            </mesh>

            {/* Laser Beam (Points to -Z in local space because lookAt uses +Z? No, lookAt +Z points to target. 
                We positioned at orbit, lookAt(0,0,0). So +Z points to Earth.
                Beam should extend along +Z.) 
            */}
            <mesh ref={beamRef} position={[0, 0, 0.6]} rotation={[Math.PI/2, 0, 0]}>
                <cylinderGeometry args={[0.01, 0.02, 1.2]} />
                <meshBasicMaterial color="#ff0000" transparent opacity={0.4} blending={AdditiveBlending} />
            </mesh>

            {/* Impact Rings on Ground (Approximate at end of beam) */}
            <mesh ref={ringRef} position={[0, 0, 1.2]} rotation={[0, 0, 0]}>
                <ringGeometry args={[0.05, 0.1, 32]} />
                <meshBasicMaterial color="#ff0000" transparent opacity={0.8} side={DoubleSide} blending={AdditiveBlending} />
            </mesh>
        </group>
    );
};

// Spaceship Component
const Spaceship = () => {
  const shipRef = useRef<any>(null);
  const engineRef = useRef<any>(null);

  useFrame(({ clock }) => {
    if (!shipRef.current) return;
    
    const t = clock.getElapsedTime() * 0.5; 
    const radius = 2.1; 
    
    shipRef.current.position.x = Math.cos(t) * radius;
    shipRef.current.position.z = Math.sin(t) * radius;
    shipRef.current.position.y = Math.sin(t * 2) * 0.8; 
    
    shipRef.current.lookAt(
        Math.cos(t + 0.1) * radius,
        Math.sin((t + 0.1) * 2) * 0.8,
        Math.sin(t + 0.1) * radius
    );
    
    if (engineRef.current) {
        engineRef.current.intensity = 2 + Math.random();
    }
  });

  return (
    <group ref={shipRef}>
        <group rotation={[0, 0, -Math.PI / 4]}> 
            <mesh rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.06, 0.4, 8]} />
                <meshStandardMaterial color="#eeeeee" roughness={0.2} metalness={0.9} />
            </mesh>
            <mesh position={[0, 0, 0]}>
                 <boxGeometry args={[0.5, 0.02, 0.2]} />
                 <meshStandardMaterial color="#cccccc" roughness={0.3} metalness={0.8} />
            </mesh>
            <mesh position={[0, 0.1, -0.15]} rotation={[Math.PI/4, 0, 0]}>
                <boxGeometry args={[0.02, 0.2, 0.1]} />
                <meshStandardMaterial color="#cccccc" />
            </mesh>
            <mesh position={[0, 0.08, 0.1]}>
                <boxGeometry args={[0.08, 0.04, 0.15]} />
                <meshBasicMaterial color="#00FFFF" />
            </mesh>
            <group position={[0, 0, -0.2]}>
                <pointLight ref={engineRef} distance={0.8} decay={2} color="#00FFFF" />
                <mesh>
                    <sphereGeometry args={[0.04]} />
                    <meshBasicMaterial color="#00FFFF" />
                </mesh>
                <Sparkles count={15} scale={1} size={3} speed={2} opacity={0.8} color="#00FFFF" position={[0, 0, -0.5]} />
            </group>
        </group>
    </group>
  );
}

const HologramEarth = ({ onContinentChange, flyToTarget, mode }: { onContinentChange: (name: string) => void, flyToTarget: boolean, mode: 'HOLOGRAM' | 'REAL' }) => {
  const pivotRef = useRef<Group>(null); 
  const earthRef = useRef<Mesh>(null);
  const gridRef = useRef<Mesh>(null);
  const atmosphereRef = useRef<Mesh>(null);
  const ringRef1 = useRef<Mesh>(null);
  const ringRef2 = useRef<Mesh>(null);
  const ringRef3 = useRef<Mesh>(null);
  
  const [map] = useLoader(TextureLoader, [getAssetPath('textures/earth_map.jpg')]);
  const { results } = useHandTracking();
  const { gl } = useThree();
  
  const targetRotation = useRef({ y: 0, x: 0 });
  const currentRotation = useRef({ y: 0, x: 0 });
  const zoomLevel = useRef(1.4);
  const spinSpeed = useRef(0.02);
  
  const isDragging = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  
  // Hand Tracking State
  const isHandInteracting = useRef(false);
  const lastHandPos = useRef({ x: 0, y: 0 });

  // FlyTo Logic
  const isFlying = useRef(false);
  
  // Material Transition Refs
  const materialRef = useRef<any>(null);

  useEffect(() => {
    if (flyToTarget) {
        isFlying.current = true;
        // Target Rotation for Japan
        targetRotation.current = { y: -2.0, x: 0.5 }; 
        zoomLevel.current = 2.2; // Zoom in closer
    } else {
        isFlying.current = false;
        zoomLevel.current = 1.4; // Reset zoom
    }
  }, [flyToTarget]);

  useEffect(() => {
    const canvas = gl.domElement;
    
    const handlePointerDown = (e: PointerEvent) => {
        if (isFlying.current) return; // Disable manual interaction during fly
        isDragging.current = true;
        lastMousePos.current = { x: e.clientX, y: e.clientY };
        canvas.setPointerCapture(e.pointerId);
        canvas.style.cursor = 'grabbing';
    };

    const handlePointerMove = (e: PointerEvent) => {
        if (!isDragging.current || isFlying.current) return;
        const deltaX = e.clientX - lastMousePos.current.x;
        const deltaY = e.clientY - lastMousePos.current.y;
        targetRotation.current.y += deltaX * 0.005;
        targetRotation.current.x += deltaY * 0.005;
        lastMousePos.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
        isDragging.current = false;
        canvas.releasePointerCapture(e.pointerId);
        canvas.style.cursor = 'grab';
    };

    const handleWheel = (e: WheelEvent) => {
        if (isFlying.current) return;
        zoomLevel.current += e.deltaY * 0.001;
        zoomLevel.current = MathUtils.clamp(zoomLevel.current, 0.8, 3.0);
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('wheel', handleWheel);
    canvas.style.cursor = 'grab';

    return () => {
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerup', handlePointerUp);
        canvas.removeEventListener('wheel', handleWheel);
    };
  }, [gl]);

  useFrame((state, delta) => {
    if (!pivotRef.current) return;

    // --- Material Transition Logic ---
    if (materialRef.current) {
        const mat = materialRef.current;
        const t = delta * 2;
        
        if (mode === 'REAL') {
            // Transition to Real Earth
            mat.color.lerp(new THREE.Color('#ffffff'), t);
            mat.emissiveIntensity = MathUtils.lerp(mat.emissiveIntensity, 0.1, t); // Low emissive for night lights maybe, or just dark
            mat.opacity = MathUtils.lerp(mat.opacity, 1.0, t);
            
            // Switch blending to Normal for solid look
            if (mat.blending !== THREE.NormalBlending) {
                 mat.blending = THREE.NormalBlending;
                 mat.transparent = false; // Make it solid
                 mat.needsUpdate = true;
            }
        } else {
            // Hologram
            mat.color.lerp(new THREE.Color('#0044aa'), t);
            mat.emissiveIntensity = MathUtils.lerp(mat.emissiveIntensity, 0.6, t);
            mat.opacity = MathUtils.lerp(mat.opacity, 0.9, t);
            
             if (mat.blending !== AdditiveBlending) {
                 mat.blending = AdditiveBlending;
                 mat.transparent = true;
                 mat.needsUpdate = true;
            }
        }
    }

    const damping = isHandInteracting.current ? 8 * delta : (isFlying.current ? 2 * delta : 5 * delta); // Reduced sensitivity to 8 for smoother control
    let handActive = false;
    
    // Check global hand interaction to avoid conflicts
    // BUT in Scene3D, we WANT to control the earth.
    // The issue might be that isFlying is true?
    // flyToTarget prop sets isFlying.
    // When coming from Hacker Scene, we set earthMode='LOCATING', which sets flyToTarget=true.
    // So isFlying is true, which disables hand control.
    
    // We should only disable hand control during the "Fly In" animation, 
    // but once arrived (or if user wants to override), we should allow it?
    // Or maybe 'LOCATING' mode means "Locked on Target"?
    
    // User said: "原有的手势控制地球不生效了"
    // If they want to control it after arrival, we need to know when arrival happens.
    // Or just allow control even if flyToTarget is true? 
    // No, flyToTarget overrides rotation.
    
    // Solution: Only set flyToTarget for the initial animation duration.
    // Or, allow manual override to cancel flying.
    
    // Let's modify the condition:
    // If user tries to interact, we cancel isFlying?
    // But isFlying is driven by prop flyToTarget.
    
    // Maybe we should check if we are close to target?
    // Or simply: App.tsx sets flyToTarget=true initially, then maybe should set it false?
    // But 'LOCATING' mode implies focusing on a point.
    
    // Let's allow hand interaction to override spin, but maybe not zoom if flying?
    // Actually, if we look at the code:
    // if (!isFlying.current && results ...)
    
    // So yes, isFlying blocks it.
    // If we want to allow control, we must be in 'NORMAL' mode or make 'LOCATING' mode interactive.
    // But 'LOCATING' is for the "Impact" effect.
    
    // Let's assume after the fly-in animation (e.g. 2-3 seconds), we should regain control.
    // But that logic belongs in App.tsx to change state back to NORMAL?
    // Or we can just allow interaction here.
    
    // Let's relax the check: Allow interaction even if flyToTarget is true, 
    // BUT interaction will fight with the auto-rotation.
    // Better: If hand is detected and interacting, pause auto-fly?
    
    const hasHand = results && results.landmarks && results.landmarks.length > 0;
    
    if (hasHand) {
      // Use Left Hand (x > 0.5) for Earth Control (assuming x<0.5 is Right Hand as per App.tsx)
      const controlHand = results.landmarks.find(l => l[9].x > 0.5);
      
      if (controlHand) {
         const palm = controlHand[9];
         const thumb = controlHand[4];
         const index = controlHand[8];
         const distance = Math.hypot(thumb.x - index.x, thumb.y - index.y);
         
         // Check if trying to interact (pinch or move)
         // If pinching, we assume intent to control
         if (distance < 0.05 || isHandInteracting.current) {
             // Override flying if interacting
             // We can't change prop, but we can ignore it locally for rotation
             // But zoom might still fight.
             
             handActive = true;
             
             if (!isHandInteracting.current) {
                 isHandInteracting.current = true;
                 lastHandPos.current = { x: palm.x, y: palm.y };
             } else {
                 const deltaX = palm.x - lastHandPos.current.x;
                 const deltaY = palm.y - lastHandPos.current.y;
                 
                 const noiseThreshold = 0.002; 

                 if (Math.abs(deltaX) > noiseThreshold || Math.abs(deltaY) > noiseThreshold) {
                     if (!isDragging.current) {
                         // Sensitivity reduced from 12 to 8 to avoid jitter
                         // Also added low-pass filter to current rotation logic below via damping
                         targetRotation.current.y -= deltaX * 8; 
                         targetRotation.current.x -= deltaY * 8; 
                     }
                     lastHandPos.current = { x: palm.x, y: palm.y };
                 }
             }
             
             // Zoom Logic
             if (distance < 0.05) {
                zoomLevel.current = MathUtils.lerp(zoomLevel.current, 1.0, damping * 2);
             } else if (distance > 0.12) {
                zoomLevel.current = MathUtils.lerp(zoomLevel.current, 2.0, damping * 2);
             }
         }
      }
    }
    
    if (!handActive) {
        isHandInteracting.current = false;
    }

    // Auto Rotation / Fly Logic
    // Only apply auto rotation if NOT interacting
    if (!handActive && !isDragging.current) {
        if (isFlying.current) {
             // Fly to target logic (Japan)
             // We already set targetRotation in useEffect when flyToTarget changed.
             // So we just let the lerp below handle it.
             // But we need to ensure we don't spin.
             spinSpeed.current = MathUtils.lerp(spinSpeed.current, 0, damping);
        } else {
             // Idle Spin
             spinSpeed.current = MathUtils.lerp(spinSpeed.current, 0.05, damping * 0.5);
             targetRotation.current.y += spinSpeed.current * delta;
             targetRotation.current.x = MathUtils.lerp(targetRotation.current.x, 0, damping * 0.2);
        }
    }

    // Apply Rotation
    currentRotation.current.y = MathUtils.lerp(currentRotation.current.y, targetRotation.current.y, damping * 2);
    currentRotation.current.x = MathUtils.lerp(currentRotation.current.x, targetRotation.current.x, damping * 2);

    pivotRef.current.rotation.y = currentRotation.current.y;
    pivotRef.current.rotation.x = currentRotation.current.x;

    const time = state.clock.elapsedTime;
    
    // Fade out rings in Real Mode but keep them visible
    const ringOpacityFactor = mode === 'REAL' ? 0.3 : 1; // Changed from 0 to 0.3

    if (ringRef1.current) {
        ringRef1.current.rotation.z += delta * 0.1;
        ringRef1.current.rotation.x = Math.PI / 2 + Math.sin(time * 0.2) * 0.1;
        (ringRef1.current.material as any).opacity = MathUtils.lerp((ringRef1.current.material as any).opacity, 0.15 * ringOpacityFactor, delta);
    }
    if (ringRef2.current) {
        ringRef2.current.rotation.z -= delta * 0.15;
        ringRef2.current.rotation.x = Math.PI / 2.2 + Math.cos(time * 0.15) * 0.15;
        ringRef2.current.rotation.y = Math.sin(time * 0.1) * 0.1;
        (ringRef2.current.material as any).opacity = MathUtils.lerp((ringRef2.current.material as any).opacity, 0.1 * ringOpacityFactor, delta);
    }
    if (ringRef3.current) {
        ringRef3.current.rotation.z += delta * 0.05;
        ringRef3.current.rotation.x = Math.PI / 1.8 + Math.sin(time * 0.1) * 0.2;
        (ringRef3.current.material as any).opacity = MathUtils.lerp((ringRef3.current.material as any).opacity, 0.05 * ringOpacityFactor, delta);
    }

    // Grid opacity also fades
    if (gridRef.current) {
         (gridRef.current.material as any).opacity = MathUtils.lerp((gridRef.current.material as any).opacity, 0.15 * ringOpacityFactor, delta);
    }

    const scale = MathUtils.lerp(pivotRef.current.scale.x, zoomLevel.current, damping * 2);
    pivotRef.current.scale.set(scale, scale, scale);

    let deg = (pivotRef.current.rotation.y * 180 / Math.PI) % 360;
    deg = -deg; 
    if (deg > 180) deg -= 360;
    if (deg < -180) deg += 360;
    const found = CONTINENTS.find(c => deg >= c.min && deg <= c.max);
    onContinentChange(found ? found.name : "SECTOR: UNKNOWN");
  });

  return (
    <group position={[-1.5, -0.2, 0]} ref={pivotRef}> 
      <mesh ref={earthRef}>
        <sphereGeometry args={[1.2, 64, 64]} />
        <meshStandardMaterial 
          ref={materialRef}
          map={map}
          color="#0044aa"
          transparent
          opacity={0.9}
          emissive="#0088ff"
          emissiveMap={map}
          emissiveIntensity={0.6}
          roughness={0.4}
          metalness={0.8}
          blending={AdditiveBlending}
        />
        <Spaceship />
        <TargetBeacon />
      </mesh>


      <mesh ref={gridRef}>
        <sphereGeometry args={[1.2, 48, 48]} />
        <meshBasicMaterial 
          color="#00FFFF"
          wireframe
          transparent
          opacity={0.15}
          blending={AdditiveBlending}
        />
      </mesh>

      <mesh ref={atmosphereRef}>
         <sphereGeometry args={[1.2, 64, 64]} />
         <meshPhongMaterial
            color="#0066ff"
            emissive="#0066ff"
            emissiveIntensity={0.5}
            transparent
            opacity={0.1}
            side={DoubleSide}
            blending={AdditiveBlending}
            depthWrite={false}
         />
      </mesh>

      <mesh ref={ringRef1} rotation={[Math.PI / 2, 0, 0]}>
         <ringGeometry args={[1.6, 2.0, 128]} />
         <meshBasicMaterial color="#00FFFF" side={DoubleSide} transparent opacity={0.15} blending={AdditiveBlending} />
      </mesh>
      
      <mesh ref={ringRef2} rotation={[Math.PI / 2.2, 0, 0]}>
         <ringGeometry args={[2.2, 2.25, 128]} />
         <meshBasicMaterial color="#00FFFF" side={DoubleSide} transparent opacity={0.1} blending={AdditiveBlending} />
      </mesh>

      <mesh ref={ringRef3} rotation={[Math.PI / 1.8, 0, 0]}>
         <ringGeometry args={[2.5, 3.0, 128]} />
         <meshBasicMaterial color="#00FFFF" side={DoubleSide} transparent opacity={0.05} blending={AdditiveBlending} wireframe />
      </mesh>
      
      <Sparkles count={40} scale={4} size={4} speed={0.3} opacity={0.6} color="#00FFFF" />
    </group>
  );
};

export const Scene3D: React.FC<{ 
    onContinentChange: (name: string) => void, 
    flyToTarget?: boolean,
    earthMode?: 'NORMAL' | 'TERMINAL_OPENING' | 'TERMINAL' | 'LOCATING',
    showKeyboard?: boolean,
    onKeyboardPress?: (key: string) => void
}> = ({ onContinentChange, flyToTarget = false, earthMode = 'NORMAL', showKeyboard = false, onKeyboardPress }) => {
  
  // Calculate Target Mode for Earth Material
  const materialMode = earthMode === 'LOCATING' ? 'REAL' : 'HOLOGRAM';

  return (
    <div className="absolute inset-0 z-10"> 
      <Canvas 
        className="pointer-events-auto" 
        camera={{ position: [0, 0, 6], fov: 40 }} 
        gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
      >
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1.0} color="#00FFFF" />
        <pointLight position={[-10, -10, 10]} intensity={0.5} color="#0044ff" />
        
        <React.Suspense fallback={null}>
           <HologramEarth onContinentChange={onContinentChange} flyToTarget={flyToTarget} mode={materialMode} />
        </React.Suspense>
        
        {/* Render Virtual Keyboard in 3D Space if needed */}
        {showKeyboard && onKeyboardPress && (
            <group position={[2.5, 0, 1.5]} rotation={[0, -0.3, 0]} scale={[0.6, 0.6, 0.6]}>
                <VirtualKeyboard onKeyPress={onKeyboardPress} />
            </group>
        )}
        
        <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={1} />
        
        <EffectComposer>
          <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} height={300} intensity={1.5} />
          <Scanline density={1.2} opacity={0.1} />
          <Noise opacity={0.05} />
          <Vignette eskil={false} offset={0.1} darkness={0.8} />
        </EffectComposer>
      </Canvas>
    </div>
  );
};
