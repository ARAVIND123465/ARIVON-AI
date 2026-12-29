import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { OrbGlow } from './OrbGlow';
import { useAppStore } from '../../store/useAppStore';
import {
  useReducedMotionPref,
  useTabVisible,
  type OrbState,
} from './useOrbAnimation';

export interface AIOrbProps {
  state: OrbState;
  size?: 'welcome' | 'voice' | 'compact';
  showStatusLabel?: boolean;
  className?: string;
}

const STATUS_LABELS: Partial<Record<OrbState, string>> = {
  thinking: 'Thinking...',
  listening: 'Listening...',
};

const PLAYBACK_RATES: Record<OrbState, number> = {
  idle: 1.0,
  typing: 1.25,
  thinking: 1.65,
  speaking: 1.45,
  listening: 1.15,
};

/**
 * Arvion AI Orb powered by the user's actual uploaded ArvionAI_Orb.mp4 video.
 * Smoothly adjusts playback speed, breathing scale, and ambient glow across
 * idle, typing, thinking, speaking, and listening states.
 */
export function AIOrb({
  state,
  size = 'welcome',
  showStatusLabel = true,
  className = '',
}: AIOrbProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const tabVisible = useTabVisible();
  const reducedMotion = useReducedMotionPref();
  const theme = useAppStore((s) => s.settings.theme);
  const isLight = theme === 'light';

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.playbackRate = PLAYBACK_RATES[state];

    if (reducedMotion || !tabVisible) {
      video.pause();
    } else {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Autoplay may be deferred until user interaction on some browsers
        });
      }
    }
  }, [state, tabVisible, reducedMotion]);

  const sizeClasses =
    size === 'voice'
      ? 'w-72 h-72 sm:w-[340px] sm:h-[340px]'
      : size === 'compact'
        ? 'w-14 h-14'
        : 'w-[210px] h-[210px] sm:w-[268px] sm:h-[268px] lg:w-[320px] lg:h-[320px]';

  const statusText = showStatusLabel ? STATUS_LABELS[state] : undefined;
  const isSpeaking = state === 'speaking';
  const isThinking = state === 'thinking';
  const isListening = state === 'listening';

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <motion.div
        className={`relative flex items-center justify-center select-none ${sizeClasses}`}
        initial={reducedMotion ? false : { opacity: 0, scale: 0.88, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.65, ease: 'easeOut' }}
        aria-label={`Arvion AI orb (${state})`}
      >
        {/* Warm reactive ambient glow & listening ripples */}
        <OrbGlow orbState={state} reducedMotion={reducedMotion} />

        {/* Real uploaded ArvionAI_Orb.mp4 animation blended seamlessly without any white ring */}
        <motion.div
          className="relative z-10 h-full w-full overflow-hidden rounded-full"
          style={{
            mixBlendMode: isLight ? 'multiply' : 'screen',
            maskImage: 'radial-gradient(circle at center, #000 58%, transparent 71%)',
            WebkitMaskImage: 'radial-gradient(circle at center, #000 58%, transparent 71%)',
          }}
          animate={
            reducedMotion
              ? { y: 0, scale: 1 }
              : {
                  y: isSpeaking ? [0, -6, 0] : [0, -7, 0],
                  scale: isSpeaking
                    ? [1, 1.055, 0.99, 1.045, 1]
                    : isThinking || isListening
                      ? [1, 1.035, 1]
                      : [1, 1.018, 1],
                }
          }
          transition={{
            y: {
              duration: isSpeaking ? 2.1 : 5.6,
              repeat: Infinity,
              ease: 'easeInOut',
            },
            scale: {
              duration: isSpeaking ? 1.45 : isThinking ? 2.1 : 4.8,
              repeat: Infinity,
              ease: 'easeInOut',
            },
          }}
        >
          <video
            ref={videoRef}
            src="/arvion-orb.mp4"
            poster="/arvion-orb.png"
            autoPlay={!reducedMotion}
            loop
            muted
            playsInline
            preload="auto"
            className="h-full w-full scale-[1.16] object-cover select-none"
            style={{
              filter: isLight
                ? 'contrast(1.22) saturate(1.42) brightness(0.95)'
                : 'contrast(1.18) saturate(1.38) brightness(0.96)',
            }}
          />
        </motion.div>
      </motion.div>

      {/* Subtle status text for thinking / listening states */}
      <div className="mt-1 flex h-6 items-center justify-center">
        <AnimatePresence mode="wait">
          {statusText && (
            <motion.span
              key={statusText}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="text-xs font-medium tracking-wide"
              style={{ color: 'var(--orange-primary)' }}
            >
              {statusText}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
