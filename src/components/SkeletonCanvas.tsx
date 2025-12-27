import React, { useRef, useEffect } from 'react';
import { useHandTracking } from '../context/HandTrackingContext';
import { HandLandmarker } from '@mediapipe/tasks-vision';

export const SkeletonCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { results } = useHandTracking();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Resize canvas to match window
    if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    if (!results || !results.landmarks || results.landmarks.length === 0) return;

    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#00FFFF';

    results.landmarks.forEach((landmarks) => {
      // Draw Connections
      ctx.strokeStyle = '#00FFFF';
      for (const connection of HandLandmarker.HAND_CONNECTIONS) {
        const start = landmarks[connection.start];
        const end = landmarks[connection.end];
        
        // Mirror X coords because video is mirrored
        // MediaPipe coords: x [0,1], y [0,1]. (0,0) is top-left.
        const startX = (1 - start.x) * canvas.width;
        const startY = start.y * canvas.height;
        const endX = (1 - end.x) * canvas.width;
        const endY = end.y * canvas.height;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      }

      // Draw Landmarks
      ctx.fillStyle = '#FFFFFF';
      landmarks.forEach((landmark) => {
        const x = (1 - landmark.x) * canvas.width;
        const y = landmark.y * canvas.height;
        
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2 * Math.PI);
        ctx.fill();
      });
    });

  }, [results]);

  return (
    <canvas 
      ref={canvasRef}
      className="absolute inset-0 z-40 pointer-events-none"
    />
  );
};
