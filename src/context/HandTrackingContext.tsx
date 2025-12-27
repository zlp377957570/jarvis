import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { HandLandmarkerResult } from '@mediapipe/tasks-vision';
import { getAssetPath, CDN_LIST, getModelUrl } from '../config';

interface HandTrackingContextType {
  results: HandLandmarkerResult | null;
  isLoaded: boolean;
}

const HandTrackingContext = createContext<HandTrackingContextType>({ results: null, isLoaded: false });

export const useHandTracking = () => useContext(HandTrackingContext);

export const HandTrackingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [results, setResults] = useState<HandLandmarkerResult | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(document.createElement("video"));
  const lastVideoTimeRef = useRef(-1);
  const requestRef = useRef<number>(0);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;

    const initMediaPipe = async () => {
      console.log("Initializing MediaPipe...");
      
      // 1. Build candidate list (CDNs + Local)
      const candidates = [
        ...CDN_LIST,
        getAssetPath("models")
      ];

      // 2. Speed Test Function: Race to fetch the small JS file
      const findFastestMirror = async () => {
        console.log("Starting CDN speed test race...");
        
        const checks = candidates.map(async (baseUrl) => {
          try {
            const testUrl = getModelUrl(baseUrl, "vision_wasm_internal.js");
            const start = performance.now();
            // Use GET instead of HEAD as some CDNs/Environments block HEAD or CORS preflight varies
            const response = await fetch(testUrl, { method: 'GET', mode: 'cors' }); 
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const duration = performance.now() - start;
            console.log(`CDN ${baseUrl} took ${Math.round(duration)}ms`);
            return baseUrl;
          } catch (e) {
            // Ignore errors here, just don't return
            return new Promise<string>(() => {}); // Never resolve
          }
        });

        // Add a fallback timeout to local if everything fails/hangs
        const timeoutFallback = new Promise<string>((resolve) => {
             setTimeout(() => {
                 console.warn("CDN race timed out, falling back to local.");
                 resolve(getAssetPath("models"));
             }, 3000);
        });

        return Promise.race([...checks, timeoutFallback]);
      };

      try {
        // Find the winner
        const fastestBaseUrl = await findFastestMirror();
        console.log(`🏆 Fastest Mirror Selected: ${fastestBaseUrl}`);
        
        if (!isMounted.current) return;

        // 3. Load full model using the winner
        const vision = await FilesetResolver.forVisionTasks(fastestBaseUrl);
             
        if (!isMounted.current) return;
             
        const modelPath = getModelUrl(fastestBaseUrl, "hand_landmarker.task");
             
        const landmarker = await HandLandmarker.createFromOptions(vision, {
           baseOptions: {
             modelAssetPath: modelPath,
             delegate: "GPU"
           },
           runningMode: "VIDEO",
           numHands: 2,
           minHandDetectionConfidence: 0.5,
           minHandPresenceConfidence: 0.5,
           minTrackingConfidence: 0.5
        });

        if (!isMounted.current) return;

        handLandmarkerRef.current = landmarker;

        console.log("MediaPipe Initialized Successfully");
        setIsLoaded(true);
        startWebcam();

      } catch (error) {
        console.error("Critical Error: Failed to initialize MediaPipe from any source.", error);
      }
    };

    const startWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 1280 }, 
            height: { ideal: 720 },
            facingMode: "user"
          } 
        });
        
        if (!isMounted.current) {
             stream.getTracks().forEach(track => track.stop());
             return;
        }

        videoRef.current.srcObject = stream;
        videoRef.current.addEventListener("loadeddata", predictWebcam);
        
        // Handle play interruption safely
        videoRef.current.play().catch(e => {
             if (e.name !== 'AbortError') {
                 console.error("Video play failed:", e);
             }
        });

      } catch (err) {
        console.error("Error accessing webcam for MediaPipe:", err);
      }
    };

    initMediaPipe();

    return () => {
      isMounted.current = false;
      if (videoRef.current && videoRef.current.srcObject) {
         const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
         tracks.forEach(track => track.stop());
      }
      cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const predictWebcam = () => {
    if (!isMounted.current) return;
    
    if (handLandmarkerRef.current && videoRef.current && videoRef.current.readyState >= 2) { 
        let startTimeMs = performance.now();
        if (lastVideoTimeRef.current !== videoRef.current.currentTime) {
            lastVideoTimeRef.current = videoRef.current.currentTime;
            const detections = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);
            setResults(detections);
        }
        requestRef.current = requestAnimationFrame(predictWebcam);
    } else {
        requestRef.current = requestAnimationFrame(predictWebcam);
    }
  };

  return (
    <HandTrackingContext.Provider value={{ results, isLoaded }}>
      {children}
    </HandTrackingContext.Provider>
  );
};
