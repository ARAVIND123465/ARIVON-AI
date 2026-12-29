import { useEffect, useState } from 'react';

export type OrbState = 'idle' | 'typing' | 'thinking' | 'speaking' | 'listening';

export interface OrbStateParams {
  rotationSpeed: number; // radians/sec (Earth-like ~25s/rev at 0.25)
  ribbonSpeed: number;
  deformAmp: number;
  intensity: number;
  energy: number;
  particleOpacity: number;
  particleSpeed: number;
  floatAmp: number;
  glowScale: number;
  glowOpacity: number;
}

export const ORB_STATE_CONFIG: Record<OrbState, OrbStateParams> = {
  idle: {
    rotationSpeed: (Math.PI * 2) / 25, // ~25 seconds per full Earth-like rotation
    ribbonSpeed: 0.22,
    deformAmp: 0.012,
    intensity: 0.52,
    energy: 0.15,
    particleOpacity: 0.22,
    particleSpeed: 0.18,
    floatAmp: 0.06, // ~6px visual floating motion
    glowScale: 1.0,
    glowOpacity: 0.52,
  },
  typing: {
    rotationSpeed: (Math.PI * 2) / 16,
    ribbonSpeed: 0.42,
    deformAmp: 0.02,
    intensity: 0.72,
    energy: 0.42,
    particleOpacity: 0.45,
    particleSpeed: 0.36,
    floatAmp: 0.068,
    glowScale: 1.08,
    glowOpacity: 0.68,
  },
  thinking: {
    rotationSpeed: (Math.PI * 2) / 8.5,
    ribbonSpeed: 0.85,
    deformAmp: 0.032,
    intensity: 0.92,
    energy: 0.85,
    particleOpacity: 0.9,
    particleSpeed: 0.92,
    floatAmp: 0.075,
    glowScale: 1.18,
    glowOpacity: 0.85,
  },
  speaking: {
    rotationSpeed: (Math.PI * 2) / 11,
    ribbonSpeed: 0.95,
    deformAmp: 0.045,
    intensity: 1.0,
    energy: 0.92,
    particleOpacity: 0.72,
    particleSpeed: 0.62,
    floatAmp: 0.072,
    glowScale: 1.24,
    glowOpacity: 0.92,
  },
  listening: {
    rotationSpeed: (Math.PI * 2) / 14,
    ribbonSpeed: 0.55,
    deformAmp: 0.026,
    intensity: 0.82,
    energy: 0.6,
    particleOpacity: 0.58,
    particleSpeed: 0.42,
    floatAmp: 0.065,
    glowScale: 1.16,
    glowOpacity: 0.82,
  },
};

export interface SimulatedAudioLevels {
  level: number;
  bass: number;
  mid: number;
  treble: number;
}

/**
 * Generates irregular, organic speech-like frequency bands with natural
 * syllable bursts and short pauses between words (no backend or real mic).
 */
export function sampleSimulatedAudio(state: OrbState, time: number): SimulatedAudioLevels {
  if (state === 'speaking') {
    // Word cadence envelope creates natural pauses between simulated words
    const phraseWave = Math.sin(time * 1.45) * 0.5 + 0.5;
    const wordPause =
      Math.sin(time * 3.15 + Math.sin(time * 0.85) * 1.6) * 0.5 + 0.5;
    const envelope = wordPause > 0.22 ? 0.35 + phraseWave * 0.65 : wordPause * 0.4;

    const bass =
      envelope *
      (0.45 + 0.35 * Math.sin(time * 5.8) + 0.2 * Math.sin(time * 2.7 + 1.1));
    const mid =
      envelope *
      (0.42 + 0.38 * Math.sin(time * 9.4 + 0.8) + 0.2 * Math.cos(time * 4.3));
    const treble =
      envelope *
      (0.32 + 0.42 * Math.sin(time * 14.2 + 2.1) + 0.26 * Math.sin(time * 7.1));

    const level = Math.min(1, Math.max(0, bass * 0.45 + mid * 0.35 + treble * 0.2));
    return {
      level,
      bass: Math.min(1, Math.max(0, bass)),
      mid: Math.min(1, Math.max(0, mid)),
      treble: Math.min(1, Math.max(0, treble)),
    };
  }

  if (state === 'listening') {
    const gentle = 0.22 + 0.16 * Math.sin(time * 2.4) * Math.sin(time * 0.9);
    return {
      level: gentle,
      bass: gentle * 0.75,
      mid: gentle * 0.9,
      treble: gentle * 0.55,
    };
  }

  if (state === 'thinking') {
    const pulse = 0.2 + 0.12 * (Math.sin(time * 3.8) * 0.5 + 0.5);
    return { level: pulse, bass: pulse * 0.5, mid: pulse * 0.85, treble: pulse * 0.7 };
  }

  if (state === 'typing') {
    return { level: 0.1, bass: 0.08, mid: 0.12, treble: 0.06 };
  }

  return { level: 0.03, bass: 0.02, mid: 0.03, treble: 0.02 };
}

export function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function useTabVisible(): boolean {
  const [visible, setVisible] = useState(
    () => (typeof document !== 'undefined' ? !document.hidden : true)
  );

  useEffect(() => {
    const handleVisibility = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  return visible;
}

export function useReducedMotionPref(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
