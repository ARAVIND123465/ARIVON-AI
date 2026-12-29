import { AIOrb } from './orb/AIOrb';
import type { OrbState } from './orb/useOrbAnimation';
import type { VoiceState } from '../types';

interface AnimatedOrbProps {
  size?: 'welcome' | 'voice' | 'compact';
  isGenerating?: boolean;
  voiceState?: VoiceState;
  orbState?: OrbState;
  showStatusLabel?: boolean;
  className?: string;
}

/**
 * Wrapper around the real-time 3D AIOrb component.
 * Preserves backwards compatibility with existing props while supporting OrbState.
 */
export function AnimatedOrb({
  size = 'welcome',
  isGenerating = false,
  voiceState = 'idle',
  orbState,
  showStatusLabel = true,
  className = '',
}: AnimatedOrbProps) {
  const resolvedState: OrbState =
    orbState ??
    (voiceState !== 'idle' ? voiceState : isGenerating ? 'thinking' : 'idle');

  return (
    <AIOrb
      state={resolvedState}
      size={size}
      showStatusLabel={showStatusLabel}
      className={className}
    />
  );
}
