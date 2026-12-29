import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
  Check,
  Copy,
  FileText,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { ArvionLogo } from './ArvionLogo';
import type { ChatMessage } from '../types';

interface MessageBubbleProps {
  message: ChatMessage;
  isStreaming?: boolean;
  onRegenerate?: () => void;
  onFeedback?: (feedback: 'like' | 'dislike' | null) => void;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="my-3 overflow-hidden rounded-xl border"
      style={{
        borderColor: 'var(--border-warm)',
        backgroundColor: 'var(--bg-code)',
      }}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2 text-xs text-stone-300">
        <span className="font-mono uppercase tracking-wider text-[11px]">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-stone-200 transition-colors hover:bg-white/10"
        >
          {copied ? <Check size={13} className="text-[#FF8A3D]" /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="overflow-x-auto">
        <SyntaxHighlighter
          language={language || 'text'}
          style={oneDark}
          customStyle={{
            margin: 0,
            padding: '0.95rem 1rem',
            fontSize: '0.84rem',
            lineHeight: 1.6,
            background: 'transparent',
            fontFamily: 'var(--font-mono)',
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}

export function MessageBubble({
  message,
  isStreaming = false,
  onRegenerate,
  onFeedback,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleSpeak = () => {
    if (!canSpeak) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      message.content.replace(/[`*_>#-]/g, ' ').replace(/\s+/g, ' ').trim()
    );
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  if (message.role === 'user') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="flex flex-col items-end gap-2"
      >
        {message.attachments && message.attachments.length > 0 && (
          <div className="flex flex-wrap justify-end gap-2">
            {message.attachments.map((file) => (
              <div
                key={file.id}
                className="flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-warm)',
                  color: 'var(--text-body)',
                }}
              >
                {file.previewUrl ? (
                  <img
                    src={file.previewUrl}
                    alt={file.name}
                    className="h-6 w-6 rounded object-cover"
                  />
                ) : (
                  <FileText size={13} className="text-[#FF5A00]" />
                )}
                <span className="max-w-[160px] truncate">{file.name}</span>
              </div>
            ))}
          </div>
        )}

        {message.content && (
          <div
            className="max-w-[85%] rounded-[22px] rounded-br-md px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap sm:max-w-[74%] sm:px-5"
            style={{
              backgroundColor: 'var(--bg-user-bubble)',
              color: 'var(--text-heading)',
            }}
          >
            {message.content}
          </div>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="flex items-start gap-3.5"
    >
      <div className="mt-0.5 shrink-0">
        <ArvionLogo size={26} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="arvion-markdown">
          {message.content ? (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  const codeString = String(children).replace(/\n$/, '');
                  const isBlock = Boolean(match) || codeString.includes('\n');
                  if (isBlock) {
                    return <CodeBlock language={match?.[1] || 'text'} code={codeString} />;
                  }
                  return (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          ) : (
            <span
              className="inline-flex items-center gap-1.5 py-1 text-sm"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#FF5A00]" />
              <span
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#FF8A3D]"
                style={{ animationDelay: '0.12s' }}
              />
              <span
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#FF5A00]/70"
                style={{ animationDelay: '0.24s' }}
              />
            </span>
          )}
        </div>

        {/* Response actions */}
        {!isStreaming && message.content && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy response"
              aria-label="Copy response"
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {copied ? <Check size={14} className="text-[#FF5A00]" /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            {onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                title="Regenerate response"
                aria-label="Regenerate response"
                className="rounded-lg p-1.5 transition-colors hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <RotateCcw size={14} />
              </button>
            )}

            {onFeedback && (
              <>
                <button
                  type="button"
                  onClick={() => onFeedback(message.feedback === 'like' ? null : 'like')}
                  title="Helpful"
                  aria-label="Like response"
                  className={`rounded-lg p-1.5 transition-colors hover:bg-[var(--bg-hover)] ${
                    message.feedback === 'like' ? 'text-[#FF5A00]' : ''
                  }`}
                  style={{
                    color: message.feedback === 'like' ? '#FF5A00' : 'var(--text-secondary)',
                  }}
                >
                  <ThumbsUp size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => onFeedback(message.feedback === 'dislike' ? null : 'dislike')}
                  title="Not helpful"
                  aria-label="Dislike response"
                  className={`rounded-lg p-1.5 transition-colors hover:bg-[var(--bg-hover)] ${
                    message.feedback === 'dislike' ? 'text-[#FF5A00]' : ''
                  }`}
                  style={{
                    color: message.feedback === 'dislike' ? '#FF5A00' : 'var(--text-secondary)',
                  }}
                >
                  <ThumbsDown size={14} />
                </button>
              </>
            )}

            {canSpeak && (
              <button
                type="button"
                onClick={handleSpeak}
                title={speaking ? 'Stop reading aloud' : 'Read aloud'}
                aria-label={speaking ? 'Stop reading aloud' : 'Read aloud'}
                className={`rounded-lg p-1.5 transition-colors hover:bg-[var(--bg-hover)] ${
                  speaking ? 'text-[#FF5A00]' : ''
                }`}
                style={{
                  color: speaking ? '#FF5A00' : 'var(--text-secondary)',
                }}
              >
                {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
