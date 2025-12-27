import React, { useEffect, useRef } from 'react';

export const CameraBackground: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            facingMode: "user" 
          } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
      }
    };

    startCamera();
  }, []);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      // Reduced filters for clarity:
      // brightness-50 -> brightness-75 (brighter)
      // contrast-125 -> contrast-110 (less harsh)
      // Added grayscale-0 to ensure full color
      className="absolute top-0 left-0 w-full h-full object-cover brightness-90 contrast-105 scale-x-[-1] pointer-events-none"
    />
  );
};
