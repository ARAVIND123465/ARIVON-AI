export type ThemeMode = 'light' | 'dark';

export type AssistantLanguage = 'English' | 'Tamil' | 'Hindi' | 'Kannada';

export type MemoryCategory =
  | 'Personal information'
  | 'Education'
  | 'Career goals'
  | 'Projects'
  | 'Learning preferences'
  | 'Daily activities';

export type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface AttachmentItem {
  id: string;
  name: string;
  size: number;
  type: string;
  previewUrl?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  attachments?: AttachmentItem[];
  feedback?: 'like' | 'dislike' | null;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  pinned: boolean;
  updatedAt: string;
  createdAt: string;
}

export interface MemoryItem {
  id: string;
  title: string;
  content: string;
  category: MemoryCategory;
  enabled: boolean;
  updatedAt: string;
}

export interface UserSettings {
  name: string;
  initials: string;
  email: string;
  role: string;
  workspaceName: string;
  theme: ThemeMode;
  language: AssistantLanguage;
  voiceEnabled: boolean;
  voiceName: string;
  voiceSpeed: number;
  memoryEnabled: boolean;
  responseStyle: 'Balanced' | 'Concise' | 'Detailed' | 'Teacher';
  customInstructions: string;
  saveLocalHistory: boolean;
}
