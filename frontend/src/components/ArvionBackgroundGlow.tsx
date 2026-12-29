import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { OrbState } from './orb/useOrbAnimation';
import { useAppStore } from '../store/useAppStore';

interface ArvionBackgroundGlowProps {
  orbState: OrbState;
  isSearching?: boolean;
}

interface FloatingParticle {
  id: number;
  left: number;
  top: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  driftY: number;
  kind: 'orange' | 'darkOrange';
  opacity: number;
}

// Deterministic pseudo-random generator so particles never jump on re-render
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/**
 * Rich, living ambient background animation inspired by arvion-orb.png:
 * - Warm drifting orange & peach light waves
 * - Subtle rotating orbital rings behind the center
 * - Small floating dark & orange micro-particles across the workspace
 * - Reacts smoothly when the user searches, types, thinks, speaks, or listens
 */
export function ArvionBackgroundGlow({
  orbState,
  isSearching = false,
}: ArvionBackgroundGlowProps) {
  const prefersReducedMotion = useReducedMotion();
  const theme = useAppStore((s) => s.settings.theme);
  const isDark = theme === 'dark';

  const effectiveState: OrbState =
    orbState === 'idle' && isSearching ? 'typing' : orbState;

  const isListening = effectiveState === 'listening';
  const isSpeaking = effectiveState === 'speaking';
  const isThinking = effectiveState === 'thinking';
  const isTyping = effectiveState === 'typing';

  const primaryOpacity = isSpeaking
    ? 0.34
    : isListening
      ? 0.32
      : isThinking
        ? 0.28
        : isTyping
          ? 0.22
          : 0.16;

  const secondaryOpacity = isSpeaking || isListening ? 0.26 : isThinking ? 0.22 : isTyping ? 0.17 : 0.12;
  const duration = isSpeaking ? 2.2 : isThinking ? 3.8 : isListening ? 3.0 : isTyping ? 5.2 : 7.5;
  const speedMul = isSpeaking || isThinking ? 1.65 : isListening || isTyping ? 1.3 : 1;

  const particles = useMemo<FloatingParticle[]>(() => {
    const items: FloatingParticle[] = [];
    for (let i = 0; i < 42; i++) {
      const r1 = seededRandom(i + 1);
      const r2 = seededRandom(i + 101);
      const r3 = seededRandom(i + 201);
      const r4 = seededRandom(i + 301);
      const r5 = seededRandom(i + 401);
      const r6 = seededRandom(i + 501);
      const isDarkOrangeDot = i % 2 === 0; // Mix of dark orange and bright orange micro-particles

      items.push({
        id: i,
        left: 4 + r1 * 92,
        top: 6 + r2 * 88,
        size: 2 + r3 * 3.2,
        duration: 5 + r4 * 7,
        delay: r5 * 4,
        driftX: (r6 - 0.5) * 44,
        driftY: -22 - r4 * 46,
        kind: isDarkOrangeDot ? 'darkOrange' : 'orange',
        opacity: isDarkOrangeDot ? 0.45 + r5 * 0.42 : 0.38 + r5 * 0.42,
      });
    }
    return items;
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Primary drifting warm orange halo */}
      <motion.div
        className="absolute top-[28%] left-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[90px] sm:h-[740px] sm:w-[740px]"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 110, 0, 0.78) 0%, rgba(255, 170, 69, 0.46) 36%, rgba(255, 193, 154, 0.2) 64%, transparent 78%)',
        }}
        animate={
          prefersReducedMotion
            ? { opacity: primaryOpacity, scale: 1 }
            : {
                opacity: [primaryOpacity * 0.72, primaryOpacity, primaryOpacity * 0.72],
                scale: isSpeaking ? [0.95, 1.18, 0.96, 1.14, 0.95] : [0.92, 1.1, 0.92],
                x: ['-50%', '-46%', '-54%', '-50%'],
                y: ['-50%', '-54%', '-46%', '-50%'],
              }
        }
        transition={{
          duration,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Secondary peach wave counter-drifting for organic depth */}
      <motion.div
        className="absolute top-[60%] left-[42%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[96px] sm:h-[580px] sm:w-[580px]"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 90, 0, 0.62) 0%, rgba(255, 226, 204, 0.36) 48%, transparent 75%)',
        }}
        animate={
          prefersReducedMotion
            ? { opacity: secondaryOpacity }
            : {
                opacity: [secondaryOpacity * 0.58, secondaryOpacity, secondaryOpacity * 0.58],
                scale: [1.08, 0.9, 1.08],
                x: ['-50%', '-56%', '-44%', '-50%'],
              }
        }
        transition={{
          duration: duration * 1.2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Floating small orange & dark orange particles across the front page */}
      {particles.map((p) => {
        const dotColor =
          p.kind === 'darkOrange'
            ? isDark
              ? 'rgba(255, 102, 0, 0.85)'
              : 'rgba(196, 55, 0, 0.82)' // rich dark orange (#C43700)
            : isDark
              ? 'rgba(255, 148, 77, 0.88)'
              : 'rgba(255, 90, 0, 0.78)'; // bright Arvion orange (#FF5A00)

        return (
          <motion.span
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: dotColor,
              boxShadow:
                p.kind === 'darkOrange'
                  ? '0 0 6px rgba(196, 55, 0, 0.45)'
                  : '0 0 8px rgba(255, 90, 0, 0.55)',
            }}
            initial={{ opacity: p.opacity * 0.5 }}
            animate={
              prefersReducedMotion
                ? { opacity: p.opacity * 0.5 }
                : {
                    x: [0, p.driftX, -p.driftX * 0.5, 0],
                    y: [0, p.driftY, p.driftY * 0.35, 0],
                    opacity: [
                      p.opacity * 0.25,
                      p.opacity * (isSpeaking || isThinking ? 1.2 : 1),
                      p.opacity * 0.45,
                      p.opacity * 0.25,
                    ],
                    scale: [0.8, 1.28, 0.9, 0.8],
                  }
            }
            transition={{
              duration: p.duration / speedMul,
              delay: p.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        );
      })}

      {/* Expanding subtle pulse rings when listening, speaking, or thinking */}
      {(isListening || isSpeaking || isThinking) && !prefersReducedMotion && (
        <div className="absolute top-[33%] left-1/2 -translate-x-1/2 -translate-y-1/2">
          {[0, 0.9, 1.8].map((delay) => (
            <motion.div
              key={delay}
              className="absolute top-1/2 left-1/2 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#FF7800]/30 sm:h-[340px] sm:w-[340px]"
              initial={{ scale: 0.7, opacity: isListening ? 0.65 : 0.45 }}
              animate={{ scale: 2.5, opacity: 0 }}
              transition={{
                duration: isSpeaking ? 2.2 : 3.2,
                delay,
                repeat: Infinity,
                ease: 'easeOut',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
