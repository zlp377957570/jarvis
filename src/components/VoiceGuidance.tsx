import React, { useEffect, useRef } from 'react';

export const VoiceGuidance: React.FC<{ text: string }> = ({ text }) => {
  const lastText = useRef('');

  useEffect(() => {
    if (!text || text === lastText.current) return;
    
    const speak = () => {
        const synth = window.speechSynthesis;
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Try to get a good English voice
        let voices = synth.getVoices();
        
        // Retry getting voices if empty (Chrome issue)
        if (voices.length === 0) {
            setTimeout(speak, 100);
            return;
        }

        // Prefer "Daniel" (British) or "Google US English" or similar
        const preferredVoice = voices.find(v => v.name.includes('Daniel') || v.name.includes('Google US English')) || voices.find(v => v.lang.startsWith('en')) || voices[0];
        if (preferredVoice) utterance.voice = preferredVoice;
        
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
        
        synth.cancel(); // Stop previous
        synth.speak(utterance);
        
        lastText.current = text;
    };

    speak();
    
    // Cleanup
    return () => {
        // window.speechSynthesis.cancel(); // Don't cancel on unmount immediately, let it finish? Or cancel?
        // Usually better to let it finish unless context switches abruptly.
    };
  }, [text]);

  return null;
};
