import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Mic, MicOff, PhoneOff } from 'lucide-react';
import { AnimatedOrb } from './AnimatedOrb';
import { ArvionBackgroundGlow } from './ArvionBackgroundGlow';
import type { VoiceState } from '../types';

interface VoiceAssistantModalProps {
  open: boolean;
  onClose: () => void;
}

const DEMO_SEQUENCE: Array<{ state: VoiceState; transcript: string; duration: number }> = [
  {
    state: 'listening',
    transcript: '“Hey Arvion, help me plan a focused two-hour session this evening.”',
    duration: 3200,
  },
  {
    state: 'thinking',
    transcript: 'Thinking through a calm, balanced schedule for you…',
    duration: 1900,
  },
  {
    state: 'speaking',
    transcript:
      '“Here is a simple plan: spend 50 minutes on your main task, take a 10-minute walk, then wrap up with 45 minutes of review.”',
    duration: 4200,
  },
];

export function VoiceAssistantModal({ open, onClose }: VoiceAssistantModalProps) {
  const [muted, setMuted] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!open) {
      setStepIndex(0);
      setMuted(false);
      return;
    }

    if (muted) return;

    const current = DEMO_SEQUENCE[stepIndex];
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => (prev + 1) % DEMO_SEQUENCE.length);
    }, current.duration);

    return () => window.clearTimeout(timer);
  }, [open, muted, stepIndex]);

  const currentStep = DEMO_SEQUENCE[stepIndex];
  const activeVoiceState: VoiceState = muted ? 'idle' : currentStep.state;

  const stateLabel =
    activeVoiceState === 'listening'
      ? 'Listening…'
      : activeVoiceState === 'thinking'
        ? 'Thinking…'
        : activeVoiceState === 'speaking'
          ? 'Speaking…'
          : 'Microphone muted';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-between px-6 py-8 backdrop-blur-xl"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-main) 94%, transparent)',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Arvion AI voice conversation"
        >
          {/* Ambient reactive background glow inside voice mode */}
          <ArvionBackgroundGlow orbState={activeVoiceState} />

          {/* Top badge */}
          <div className="relative z-10 flex flex-col items-center gap-2 text-center">
            <span
              className="rounded-full border px-3.5 py-1 text-xs font-medium"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-warm)',
                color: 'var(--text-secondary)',
              }}
            >
              Voice demo mode · Simulated until backend integration
            </span>
          </div>

          {/* Center Orb + State + Transcript */}
          <div className="relative z-10 flex max-w-xl flex-col items-center text-center">
            <AnimatedOrb
              size="voice"
              voiceState={activeVoiceState}
              orbState={activeVoiceState}
              showStatusLabel={false}
            />

            <motion.p
              key={stateLabel}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8 font-serif text-3xl tracking-tight sm:text-4xl"
              style={{ color: 'var(--text-heading)' }}
            >
              {stateLabel}
            </motion.p>

            {/* State pill switcher for easy demo exploration */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              {(['listening', 'thinking', 'speaking'] as VoiceState[]).map((state, idx) => (
                <button
                  key={state}
                  type="button"
                  onClick={() => {
                    setMuted(false);
                    setStepIndex(idx);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    activeVoiceState === state
                      ? 'bg-[#FF5A00] text-white'
                      : 'border hover:bg-[var(--bg-hover)]'
                  }`}
                  style={
                    activeVoiceState === state
                      ? undefined
                      : {
                          borderColor: 'var(--border-warm)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {state}
                </button>
              ))}
            </div>

            <motion.p
              key={currentStep.transcript}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 min-h-[60px] text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--text-secondary)' }}
            >
              {muted
                ? 'Microphone is muted. Tap the microphone button to resume the demo conversation.'
                : currentStep.transcript}
            </motion.p>
          </div>

          {/* Bottom controls */}
          <div className="relative z-10 flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMuted((prev) => !prev)}
              aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
              className="flex h-14 w-14 items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-105 active:scale-95"
              style={{
                backgroundColor: muted ? '#FF5A00' : 'var(--bg-surface)',
                borderColor: muted ? '#FF5A00' : 'var(--border-warm)',
                color: muted ? '#FFFFFF' : 'var(--text-heading)',
              }}
            >
              {muted ? <MicOff size={22} /> : <Mic size={22} />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="End voice conversation"
              className="flex h-14 items-center gap-2 rounded-full bg-[#D9381E] px-6 text-sm font-medium text-white shadow-md transition-transform hover:scale-105 active:scale-95"
            >
              <PhoneOff size={18} />
              End
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
