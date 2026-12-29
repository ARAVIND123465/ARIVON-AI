import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CalendarCheck2, History, HelpCircle } from 'lucide-react';
import { AnimatedOrb } from '../components/AnimatedOrb';
import { ChatComposer } from '../components/ChatComposer';
import { MessageBubble } from '../components/MessageBubble';
import { streamMockResponse } from '../services/chatService';
import { useAppStore } from '../store/useAppStore';
import type { AttachmentItem } from '../types';

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

const QUICK_ACTIONS = [
  {
    label: 'Plan my day',
    icon: CalendarCheck2,
    prompt: 'Plan my day with focused deep work blocks and short breaks.',
  },
  {
    label: 'Pick up where I left off',
    icon: History,
    prompt: 'Help me pick up where I left off on my recent projects and notes.',
  },
  {
    label: 'Quiz me',
    icon: HelpCircle,
    prompt: 'Quiz me with 3 short questions to sharpen my fundamentals.',
  },
];

export function ChatPage() {
  const {
    conversations,
    activeConversationId,
    settings,
    composerDraft,
    isGenerating,
    orbState,
    setComposerDraft,
    setActiveConversation,
    ensureConversation,
    addMessage,
    updateMessageContent,
    setMessageFeedback,
    truncateAfterMessage,
    setVoiceModalOpen,
    setIsGenerating,
    setOrbState,
  } = useAppStore();

  const abortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const hasMessages = Boolean(activeConversation && activeConversation.messages.length > 0);
  const greeting = useMemo(() => getTimeGreeting(), []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeConversation?.messages.length, activeConversation?.messages.at(-1)?.content]);

  // Cancel any in-flight simulated stream on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const runAssistantStream = async (conversationId: string, prompt: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const assistantMsg = addMessage(conversationId, 'assistant', '');
    setIsGenerating(true);
    setOrbState('thinking');
    let startedSpeaking = false;

    try {
      await streamMockResponse(
        {
          prompt,
          conversationId,
          language: settings.language,
          responseStyle: settings.responseStyle,
        },
        {
          signal: controller.signal,
          onChunk: (partial) => {
            if (!startedSpeaking) {
              startedSpeaking = true;
              setOrbState('speaking');
            }
            updateMessageContent(conversationId, assistantMsg.id, partial);
          },
        }
      );
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        updateMessageContent(
          conversationId,
          assistantMsg.id,
          'Sorry, something interrupted this preview response. Please try again.'
        );
      }
    } finally {
      if (abortRef.current === controller) {
        setIsGenerating(false);
        setOrbState('idle');
        abortRef.current = null;
      }
    }
  };

  const handleSend = (attachments: AttachmentItem[]) => {
    const text = composerDraft.trim();
    if (!text && attachments.length === 0) return;

    const promptText =
      text || `I attached ${attachments.map((file) => file.name).join(', ')}.`;

    const convId = ensureConversation(promptText);
    addMessage(convId, 'user', promptText, attachments);
    setComposerDraft('');
    void runAssistantStream(convId, promptText);
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsGenerating(false);
    setOrbState('idle');
  };

  const handleRegenerate = (assistantMessageId: string) => {
    if (!activeConversation || isGenerating) return;
    const idx = activeConversation.messages.findIndex((m) => m.id === assistantMessageId);
    if (idx <= 0) return;

    // Find the preceding user message
    const userMsg = [...activeConversation.messages.slice(0, idx)]
      .reverse()
      .find((m) => m.role === 'user');
    if (!userMsg) return;

    truncateAfterMessage(activeConversation.id, userMsg.id);
    void runAssistantStream(activeConversation.id, userMsg.content);
  };

  const handleContinueLearning = () => {
    const target = conversations.find((c) => c.title.toLowerCase().includes('token embeddings'));
    if (target) {
      setActiveConversation(target.id);
    } else {
      setComposerDraft('Continue learning about token embeddings with a simple example.');
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AnimatePresence mode="wait">
        {!hasMessages ? (
          /* Personalized Welcome Screen */
          <motion.div
            key="welcome-screen"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 pt-2 pb-10 sm:px-8"
          >
            <div className="flex w-full max-w-[950px] flex-col items-center text-center">
              {/* Central Animated AI Orb */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              >
                <AnimatedOrb size="welcome" orbState={orbState} isGenerating={isGenerating} />
              </motion.div>

              {/* Time-based greeting */}
              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 font-serif text-[38px] leading-[1.08] tracking-tight sm:mt-6 sm:text-[52px] lg:text-[60px]"
                style={{ color: 'var(--text-heading)' }}
              >
                {greeting},{' '}
                <span className="italic" style={{ color: 'var(--orange-primary)' }}>
                  {settings.name}
                </span>
              </motion.h1>

              {/* Subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="mt-2.5 text-[16px] font-normal sm:text-[18px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                What’s on your mind?
              </motion.p>

              {/* Floating Chat Composer */}
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className="mt-8 w-full sm:mt-9"
              >
                <ChatComposer
                  value={composerDraft}
                  onChange={setComposerDraft}
                  onSend={handleSend}
                  onStop={handleStop}
                  onOpenVoice={() => setVoiceModalOpen(true)}
                  isGenerating={isGenerating}
                  centered
                />
              </motion.div>

              {/* Three outlined quick action pill buttons */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {QUICK_ACTIONS.map(({ label, icon: Icon, prompt }, idx) => (
                  <motion.button
                    key={label}
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      delay: 0.44 + idx * 0.07,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{ y: -2, scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setComposerDraft(prompt)}
                    className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors hover:border-[#FF8A3D] hover:bg-[var(--bg-hover)]"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-warm)',
                      color: 'var(--text-body)',
                    }}
                  >
                    <Icon size={15} className="text-[#FF5A00]" />
                    <span>{label}</span>
                  </motion.button>
                ))}
              </div>

              {/* Continue learning link */}
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.66, ease: [0.22, 1, 0.36, 1] }}
                onClick={handleContinueLearning}
                className="group mt-6 inline-flex items-center gap-1.5 text-[13.5px] transition-colors hover:text-[#FF5A00]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>Continue learning</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium underline-offset-4 group-hover:underline">
                  Token embeddings
                </span>
                <ArrowRight
                  size={14}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </motion.button>
            </div>
          </motion.div>
        ) : (
          /* Active Conversation Screen */
          <motion.div
            key="active-chat"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="flex min-h-0 flex-1 flex-col"
          >
            {/* Scrollable messages */}
            <div className="flex-1 overflow-y-auto px-4 pt-3 pb-6 sm:px-6">
              <div className="mx-auto flex w-full max-w-[820px] flex-col gap-6">
                {activeConversation?.messages.map((message, index) => {
                  const isLastMessage = index === activeConversation.messages.length - 1;
                  return (
                    <MessageBubble
                      key={message.id}
                      message={message}
                      isStreaming={isGenerating && isLastMessage && message.role === 'assistant'}
                      onRegenerate={
                        message.role === 'assistant'
                          ? () => handleRegenerate(message.id)
                          : undefined
                      }
                      onFeedback={
                        message.role === 'assistant'
                          ? (feedback) =>
                              setMessageFeedback(activeConversation.id, message.id, feedback)
                          : undefined
                      }
                    />
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Pinned bottom composer */}
            <div
              className="shrink-0 px-4 pt-2 pb-4 sm:px-6 sm:pb-5"
              style={{
                background:
                  'linear-gradient(to top, var(--bg-main) 78%, transparent)',
              }}
            >
              <ChatComposer
                value={composerDraft}
                onChange={setComposerDraft}
                onSend={handleSend}
                onStop={handleStop}
                onOpenVoice={() => setVoiceModalOpen(true)}
                isGenerating={isGenerating}
              />
              <p
                className="mt-2.5 text-center text-[11.5px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Arvion AI demo mode · Sample responses until ArvionLM backend is connected.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
