import React, { useRef, useState, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useHandTracking } from '../context/HandTrackingContext';

const KEY_LAYOUT = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'DEL'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'ENTER'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '?']
];

interface KeyProps {
  label: string;
  position: [number, number, number];
  width?: number;
  isHovered: boolean;
  isPressed: boolean;
  hoverProgress?: number; // 0 to 1 for Enter key progress
}

const Key = ({ label, position, width = 0.8, isHovered, isPressed, hoverProgress = 0 }: KeyProps) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  // Use simple color switching instead of Lerp for performance
  const color = useMemo(() => {
      if (isPressed) return '#00ff00';
      if (label === 'ENTER' && hoverProgress > 0) return '#ffff00'; // Simplified yellow
      if (isHovered) return '#00aa00';
      return '#003300';
  }, [isPressed, isHovered, label, hoverProgress]);

  return (
    <group position={[position[0], position[1], 0]}>
      {/* Reverted to PlaneGeometry for maximum performance */}
      <mesh
        ref={meshRef}
        position={[0, 0, position[2]]}
      >
        <planeGeometry args={[width, 0.8]} /> 
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.8}
          side={THREE.DoubleSide}
        />
      </mesh>
      
      {/* Simple border using Line or just wireframe? Let's use a wireframe box helper or just a border mesh */}
      {/* For absolute performance, skip border or use texture. Let's use a slightly larger plane behind for border effect */}
      <mesh position={[0, 0, position[2] - 0.01]}>
           <planeGeometry args={[width + 0.05, 0.85]} />
           <meshBasicMaterial color="#00ff00" transparent opacity={0.2} />
      </mesh>

      <Text
        position={[0, 0, position[2] + 0.02]}
        fontSize={0.3}
        color={isPressed ? "#000000" : "#00ff00"}
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Text>
      
      {/* Progress Bar for Enter */}
      {label === 'ENTER' && hoverProgress > 0 && (
          <mesh position={[0, -0.35, position[2] + 0.01]}>
              <planeGeometry args={[width * hoverProgress, 0.05]} />
              <meshBasicMaterial color="#ffff00" />
          </mesh>
      )}
    </group>
  );
};

interface VirtualKeyboardProps {
  onKeyPress: (key: string) => void;
}

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({ onKeyPress }) => {
  const { results } = useHandTracking();
  const { camera, raycaster } = useThree();
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  
  // Cooldown for key press to prevent spamming
  const lastPressTime = useRef<number>(0);
  const wasPinched = useRef<boolean>(false);
  const enterHoverStartTime = useRef<number>(0);
  const isConfirming = useRef<boolean>(false); // Lock state for confirmation

  // Generate keys configuration
  const keys = useMemo(() => {
    const k: { label: string; position: [number, number, number]; width: number }[] = [];
    const spacingX = 1.0;
    const spacingY = 1.0;
    
    KEY_LAYOUT.forEach((row, rowIndex) => {
      const rowWidth = row.length * spacingX;
      const startX = -rowWidth / 2 + spacingX / 2;
      const y = (KEY_LAYOUT.length - 1 - rowIndex) * spacingY; // Start from top
      
      row.forEach((char, colIndex) => {
        let width = 0.8;
        let x = startX + colIndex * spacingX;
        
        // Adjust for special keys
        if (char === 'SPACE') {
            width = 4;
        } else if (char === 'ENTER') {
            width = 1.5; // Make Enter wider visually
            x += 0.35; // Shift slightly right to avoid overlap
        }
        
        k.push({
          label: char,
          position: [x, y - 1.5, 0], // Center vertically roughly
          width
        });
      });
    });
    return k;
  }, []);

  // We need to access clock outside of useFrame for the render phase calculation
  // useThree gives us clock but it's better to use a ref for time that updates in useFrame
  const timeRef = useRef(0);
  
  useFrame((state) => {
    timeRef.current = state.clock.elapsedTime;
    
    // Reset state if no hand
    if (!results || !results.landmarks || results.landmarks.length === 0) {
        setHoveredKey(null);
        setPressedKey(null);
        return;
    }

    const hand = results.landmarks[0]; // Use first hand
    const indexTip = hand[8]; // Index finger tip

    // 1. Map Hand Coordinates to Screen/Raycaster
    // MediaPipe coords are normalized [0,1], y is down.
    // Three.js NDC is [-1, 1], y is up.
    const ndcX = (1 - indexTip.x) * 2 - 1; // Mirror horizontally
    const ndcY = -(indexTip.y * 2 - 1); // Invert Y

    // Update raycaster
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

    // 2. Check Intersections manually
    const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const target = new THREE.Vector3();
    raycaster.ray.intersectPlane(planeZ, target);

    // --- MULTI-HAND SUPPORT & RAYCAST FIX ---
    // Let's support both hands correctly.
    const activeHands = results.landmarks;
    let anyHovered = null;
    let anyPressed = null;
    
    // Track pinch state for all hands to allow multi-touch
    // But since we only have one hoveredKey state, we limit to one active key at a time for UI simplicity.
    // However, we can detect presses from any hand.
    
    const normal = new THREE.Vector3(0, -Math.sin(Math.PI/6), Math.cos(Math.PI/6));
    const point = new THREE.Vector3(0, -1, -2);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, point);
    
    // Flag to track if ANY hand is pinching, for global debounce
    let isAnyHandPinching = false;
    let anyHandHovered = null; // Local variable to accumulate hover state

    for (const hand of activeHands) {
        const indexTip = hand[8];
        const thumbTip = hand[4];
        
        // 1. Raycast
        const ndcX = (1 - indexTip.x) * 2 - 1;
        const ndcY = -(indexTip.y * 2 - 1);
        raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
        
        const target = new THREE.Vector3();
        const intersect = raycaster.ray.intersectPlane(plane, target);
        
        if (intersect) {
             // Convert intersection point (World) to Local Keyboard Space
             const localPos = target.clone().sub(point);
             localPos.applyAxisAngle(new THREE.Vector3(1,0,0), -Math.PI/6);
             
             // Check keys
             for (const key of keys) {
                 const dx = Math.abs(localPos.x - key.position[0]);
                 const dy = Math.abs(localPos.y - key.position[1]);
                 
                 const hitW = key.label === 'ENTER' ? key.width / 2 + 0.6 : key.width / 2 + 0.15;
                 const hitH = key.label === 'ENTER' ? 0.4 + 0.4 : 0.4 + 0.15;

                 if (dx < hitW && dy < hitH) {
                     // Priority: If we already found a hover, maybe keep it? 
                     // Use first found hover for visual feedback
                     if (!anyHandHovered) anyHandHovered = key.label;
                     
                     // ENTER Logic (Hover Trigger)
                     if (key.label === 'ENTER') {
                         if (!enterHoverStartTime.current) enterHoverStartTime.current = timeRef.current;
                         const duration = timeRef.current - enterHoverStartTime.current;
                         
                         // Reduced duration to 0.3s
                         // Also check if we already confirmed (isConfirming.current) to prevent double trigger
                         if (duration > 0.3 && !isConfirming.current) {
                              // Reduced cooldown check for ENTER to 0.2s to prevent blocking if typing fast
                              // Or simply remove it if we trust duration check
                              if (timeRef.current - lastPressTime.current > 0.2) {
                                  anyPressed = 'ENTER';
                                  isConfirming.current = true; // Lock immediately
                                  
                                  // Call onKeyPress exactly ONCE
                                  onKeyPress('ENTER'); 
                                  lastPressTime.current = timeRef.current;
                              }
                         }
                     } else {
                         // Standard Pinch Logic
                         const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
                         
                         if (pinchDist < 0.08) { // Increased threshold from 0.05 for easier pinch
                             isAnyHandPinching = true;
                             // Trigger press if not recently pressed
                             // Use local debounce check against global lastPressTime
                             // INCREASED DEBOUNCE TO 0.3s to prevent double typing
                             if (timeRef.current - lastPressTime.current > 0.3) { 
                                 anyPressed = key.label;
                                 onKeyPress(key.label);
                                 lastPressTime.current = timeRef.current;
                             }
                         }
                     }
                     break; 
                 }
             }
        }
    }
    
    // Update global hover state from local accumulator
    anyHovered = anyHandHovered;
    
    // Reset Enter hover if NOT hovering Enter anymore
    if (anyHovered !== 'ENTER') enterHoverStartTime.current = 0;
    
    setHoveredKey(anyHovered);
    if (anyPressed) setPressedKey(anyPressed);
    else if (pressedKey && pressedKey !== 'ENTER' && timeRef.current - lastPressTime.current > 0.15) setPressedKey(null);
    if (pressedKey === 'ENTER' && timeRef.current - lastPressTime.current > 0.2) setPressedKey(null);
    
    wasPinched.current = isAnyHandPinching;
  });

  return (
    <group position={[0, -1, -2]} rotation={[Math.PI / 6, 0, 0]}>
      {keys.map((key) => {
        // Larger hit box for Enter? Already handled in raycast check.
        // Pass progress to Enter key
        // const progress = key.label === 'ENTER' ? (hoveredKey === 'ENTER' ? Math.min((state.clock.elapsedTime - (enterHoverStartTime.current || state.clock.elapsedTime)) / 0.8, 1) : 0) : 0;
        
        let p = 0;
        if (key.label === 'ENTER' && hoveredKey === 'ENTER' && enterHoverStartTime.current > 0) {
             p = Math.min((timeRef.current - enterHoverStartTime.current) / 0.3, 1);
        }
        
        return (
        <Key
          key={key.label}
          label={key.label}
          position={key.position}
          width={key.width}
          isHovered={hoveredKey === key.label}
          isPressed={pressedKey === key.label}
          hoverProgress={p}
        />
      );
    })}
      
      {/* Visual Cursor for Index Finger Feedback */}
      {hoveredKey && (
          <pointLight position={[0, 0, 2]} intensity={2} distance={3} color="#00ff00" />
      )}
    </group>
  );
};
