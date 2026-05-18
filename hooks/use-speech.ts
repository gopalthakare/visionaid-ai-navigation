'use client';

import { useRef, useCallback, useState } from 'react';

interface UseSpeechOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  cooldownMs?: number;
}

export function useSpeech({
  rate = 1.0,
  pitch = 1.0,
  volume = 1.0,
  cooldownMs = 2000,
}: UseSpeechOptions = {}) {
  const lastSpokenRef = useRef<Map<string, number>>(new Map());
  const [isEnabled, setIsEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speak = useCallback(
    (text: string, key?: string) => {
      if (!isEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }

      // Check cooldown for this key
      if (key) {
        const lastSpoken = lastSpokenRef.current.get(key);
        if (lastSpoken && Date.now() - lastSpoken < cooldownMs) {
          return;
        }
        lastSpokenRef.current.set(key, Date.now());
      }

      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.pitch = pitch;
      utterance.volume = volume;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [isEnabled, rate, pitch, volume, cooldownMs]
  );

  const speakImmediate = useCallback(
    (text: string) => {
      if (!isEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.pitch = pitch;
      utterance.volume = volume;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [isEnabled, rate, pitch, volume]
  );

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  const toggleEnabled = useCallback(() => {
    setIsEnabled((prev) => {
      if (prev) {
        // If disabling, stop current speech
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      }
      return !prev;
    });
  }, []);

  return {
    speak,
    speakImmediate,
    stop,
    isEnabled,
    isSpeaking,
    toggleEnabled,
    setIsEnabled,
  };
}
