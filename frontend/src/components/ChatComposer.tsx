import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, KeyboardEvent } from 'react';
import {
  ArrowUp,
  AudioLines,
  FileText,
  Image as ImageIcon,
  Mic,
  Paperclip,
  Plus,
  Square,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { AttachmentItem } from '../types';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (attachments: AttachmentItem[]) => void;
  onStop?: () => void;
  onOpenVoice: () => void;
  isGenerating: boolean;
  centered?: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ChatComposer({
  value,
  onChange,
  onSend,
  onStop,
  onOpenVoice,
  isGenerating,
  centered = false,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  // Auto-expand textarea height up to 200px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const next: AttachmentItem[] = Array.from(fileList).map((file) => ({
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      size: file.size,
      type: file.type,
      previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
    }));
    setAttachments((prev) => [...prev, ...next]);
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files);
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const canSend = value.trim().length > 0 || attachments.length > 0;

  const triggerSend = () => {
    if (!canSend || isGenerating) return;
    const currentAttachments = attachments;
    setAttachments([]);
    onSend(currentAttachments);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      triggerSend();
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`mx-auto w-full max-w-[950px] rounded-[28px] border transition-all duration-200 ${
        isDragging ? 'border-[#FF5A00] ring-4 ring-[#FF5A00]/15' : ''
      }`}
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: isDragging ? '#FF5A00' : 'var(--border-warm)',
        boxShadow: 'var(--shadow-composer)',
      }}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload attachment"
      />

      {/* Drag-and-drop overlay message */}
      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="px-5 pt-3 text-xs font-medium text-[#FF5A00]"
          >
            Drop files here to attach to your message
          </motion.div>
        )}
      </AnimatePresence>

      {/* Attachment previews */}
      <AnimatePresence>
        {attachments.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-wrap gap-2 px-4 pt-3.5 sm:px-5"
          >
            {attachments.map((file) => (
              <motion.div
                key={file.id}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs"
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
                    className="h-7 w-7 rounded-md object-cover"
                  />
                ) : file.type.startsWith('image/') ? (
                  <ImageIcon size={14} className="text-[#FF5A00]" />
                ) : (
                  <FileText size={14} className="text-[#FF5A00]" />
                )}
                <div className="max-w-[160px]">
                  <div className="truncate font-medium">{file.name}</div>
                  <div className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                    {formatFileSize(file.size)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeAttachment(file.id)}
                  aria-label={`Remove ${file.name}`}
                  className="rounded-md p-0.5 transition-colors hover:bg-[var(--bg-hover)]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X size={13} />
                </button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Auto-expanding textarea */}
      <div className={`${centered ? 'px-5 pt-4 pb-2 sm:px-6 sm:pt-5' : 'px-4 pt-3.5 pb-1.5 sm:px-5'}`}>
        <textarea
          ref={textareaRef}
          rows={centered ? 2 : 1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask Arvion anything..."
          aria-label="Message Arvion"
          className="w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none placeholder:text-[var(--text-secondary)] sm:text-[15.5px]"
          style={{
            color: 'var(--text-body)',
            minHeight: centered ? '54px' : '28px',
            maxHeight: '200px',
          }}
        />
      </div>

      {/* Controls row */}
      <div className="flex items-center justify-between px-3.5 pb-3 sm:px-4 sm:pb-3.5">
        {/* Bottom-left controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach file"
            title="Attach file"
            className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Paperclip size={18} />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Add item"
            title="Add files or images"
            className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Plus size={19} />
          </button>
        </div>

        {/* Bottom-right controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenVoice}
            aria-label="Microphone"
            title="Start voice input (demo)"
            className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Mic size={18} />
          </button>

          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              title="Stop generating"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#111111] text-white shadow-sm transition-transform hover:scale-105 active:scale-95 dark:bg-[#F7F3F0] dark:text-[#111111]"
            >
              <Square size={14} fill="currentColor" />
            </button>
          ) : canSend ? (
            <>
              <button
                type="button"
                onClick={onOpenVoice}
                aria-label="Open voice assistant"
                title="Voice conversation"
                className="flex h-10 w-10 items-center justify-center rounded-full text-white shadow-sm transition-transform hover:scale-105 active:scale-95"
                style={{
                  background: 'linear-gradient(135deg, #FF8A3D 0%, #FF5A00 100%)',
                }}
              >
                <AudioLines size={18} />
              </button>
              <button
                type="button"
                onClick={triggerSend}
                aria-label="Send message"
                title="Send message"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FF5A00] text-white shadow-sm transition-transform hover:scale-105 hover:bg-[#E85200] active:scale-95"
              >
                <ArrowUp size={18} strokeWidth={2.4} />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenVoice}
              aria-label="Open voice assistant"
              title="Voice conversation"
              className="flex h-10 w-10 items-center justify-center rounded-full text-white shadow-md transition-transform hover:scale-105 active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #FF8A3D 0%, #FF5A00 100%)',
                boxShadow: '0 6px 18px -4px rgba(255, 90, 0, 0.45)',
              }}
            >
              <AudioLines size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
