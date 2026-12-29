import { motion } from 'framer-motion';
import { ORB_STATE_CONFIG, type OrbState } from './useOrbAnimation';

interface OrbGlowProps {
  orbState: OrbState;
  reducedMotion: boolean;
}

/**
 * Renders the soft ambient orange glow beneath the 3D sphere and
 * expanding circular ripple rings when in listening mode.
 */
export function OrbGlow({ orbState, reducedMotion }: OrbGlowProps) {
  const cfg = ORB_STATE_CONFIG[orbState];
  const isListening = orbState === 'listening';
  const isSpeaking = orbState === 'speaking';

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      {/* Ground ambient glow underneath sphere */}
      <motion.div
        className="absolute -bottom-3 h-10 w-3/4 rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255, 90, 0, 0.58) 0%, rgba(255, 138, 61, 0.28) 52%, transparent 80%)',
        }}
        animate={
          reducedMotion
            ? { opacity: cfg.glowOpacity, scale: cfg.glowScale }
            : {
                opacity: [cfg.glowOpacity * 0.72, cfg.glowOpacity, cfg.glowOpacity * 0.72],
                scale: [cfg.glowScale * 0.92, cfg.glowScale * 1.08, cfg.glowScale * 0.92],
              }
        }
        transition={{
          duration: isSpeaking ? 1.2 : isListening ? 2.0 : orbState === 'thinking' ? 1.6 : 4.6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Soft halo behind the sphere */}
      <motion.div
        className="absolute inset-3 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 170, 69, 0.45) 0%, rgba(255, 90, 0, 0.25) 55%, transparent 78%)',
        }}
        animate={
          reducedMotion
            ? { opacity: cfg.glowOpacity * 0.65, scale: cfg.glowScale }
            : {
                opacity: [cfg.glowOpacity * 0.42, cfg.glowOpacity * 0.78, cfg.glowOpacity * 0.42],
                scale: [cfg.glowScale * 0.95, cfg.glowScale * 1.12, cfg.glowScale * 0.95],
              }
        }
        transition={{
          duration: isSpeaking ? 1.05 : 4.8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Expanding ripple waves in listening mode */}
      {isListening && !reducedMotion && (
        <>
          {[0, 0.9, 1.8].map((delay) => (
            <motion.div
              key={delay}
              className="absolute h-[78%] w-[78%] rounded-full border border-[#FF7800]/50"
              initial={{ scale: 0.92, opacity: 0.65 }}
              animate={{ scale: 1.48, opacity: 0 }}
              transition={{
                duration: 2.7,
                delay,
                repeat: Infinity,
                ease: 'easeOut',
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}
