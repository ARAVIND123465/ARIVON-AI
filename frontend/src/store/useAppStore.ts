import { create } from 'zustand';
import { INITIAL_CONVERSATIONS, INITIAL_MEMORIES, INITIAL_SETTINGS } from '../data/mockData';
import type { OrbState } from '../components/orb/useOrbAnimation';
import type {
  AttachmentItem,
  ChatMessage,
  Conversation,
  MemoryItem,
  ThemeMode,
  UserSettings,
} from '../types';
import { createConversationTitle } from '../services/chatService';

const STORAGE_KEYS = {
  conversations: 'arvion_ai_conversations_v1',
  memories: 'arvion_ai_memories_v1',
  settings: 'arvion_ai_settings_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface AppState {
  conversations: Conversation[];
  activeConversationId: string | null;
  memories: MemoryItem[];
  settings: UserSettings;

  // UI state
  sidebarCollapsed: boolean;
  mobileDrawerOpen: boolean;
  voiceModalOpen: boolean;
  searchQuery: string;
  composerDraft: string;
  isGenerating: boolean;
  orbState: OrbState;

  // Conversation actions
  setActiveConversation: (id: string | null) => void;
  startNewChat: () => void;
  ensureConversation: (firstPrompt: string) => string;
  addMessage: (
    conversationId: string,
    role: ChatMessage['role'],
    content: string,
    attachments?: AttachmentItem[]
  ) => ChatMessage;
  updateMessageContent: (conversationId: string, messageId: string, content: string) => void;
  setMessageFeedback: (
    conversationId: string,
    messageId: string,
    feedback: 'like' | 'dislike' | null
  ) => void;
  truncateAfterMessage: (conversationId: string, messageId: string) => void;
  renameConversation: (id: string, title: string) => void;
  togglePinConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  clearAllConversations: () => void;

  // Memory actions
  addMemory: (memory: Omit<MemoryItem, 'id' | 'updatedAt'>) => void;
  updateMemory: (id: string, updates: Partial<Omit<MemoryItem, 'id'>>) => void;
  deleteMemory: (id: string) => void;
  toggleMemory: (id: string) => void;

  // Settings & UI actions
  updateSettings: (updates: Partial<UserSettings>) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileDrawerOpen: (open: boolean) => void;
  setVoiceModalOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;
  setComposerDraft: (draft: string) => void;
  setIsGenerating: (generating: boolean) => void;
  setOrbState: (state: OrbState) => void;
}

const initialSettings = readStorage<UserSettings>(STORAGE_KEYS.settings, INITIAL_SETTINGS);
const initialConversations = initialSettings.saveLocalHistory
  ? readStorage<Conversation[]>(STORAGE_KEYS.conversations, INITIAL_CONVERSATIONS)
  : INITIAL_CONVERSATIONS;
const initialMemories = readStorage<MemoryItem[]>(STORAGE_KEYS.memories, INITIAL_MEMORIES);

export const useAppStore = create<AppState>((set, get) => ({
  conversations: initialConversations,
  activeConversationId: null,
  memories: initialMemories,
  settings: initialSettings,

  sidebarCollapsed: false,
  mobileDrawerOpen: false,
  voiceModalOpen: false,
  searchQuery: '',
  composerDraft: '',
  isGenerating: false,
  orbState: 'idle',

  setActiveConversation: (id) => set({ activeConversationId: id, mobileDrawerOpen: false }),

  startNewChat: () =>
    set({
      activeConversationId: null,
      composerDraft: '',
      mobileDrawerOpen: false,
    }),

  ensureConversation: (firstPrompt) => {
    const { activeConversationId, conversations, settings } = get();
    if (activeConversationId && conversations.some((c) => c.id === activeConversationId)) {
      return activeConversationId;
    }

    const now = new Date().toISOString();
    const newConversation: Conversation = {
      id: createId('conv'),
      title: createConversationTitle(firstPrompt),
      messages: [],
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };

    const updated = [newConversation, ...conversations];
    if (settings.saveLocalHistory) writeStorage(STORAGE_KEYS.conversations, updated);
    set({ conversations: updated, activeConversationId: newConversation.id });
    return newConversation.id;
  },

  addMessage: (conversationId, role, content, attachments) => {
    const message: ChatMessage = {
      id: createId('msg'),
      role,
      content,
      timestamp: new Date().toISOString(),
      attachments: attachments && attachments.length > 0 ? attachments : undefined,
      feedback: null,
    };

    set((state) => {
      const updated = state.conversations.map((conv) => {
        if (conv.id !== conversationId) return conv;
        const shouldRename = conv.messages.length === 0 && role === 'user';
        return {
          ...conv,
          title: shouldRename ? createConversationTitle(content || 'Attachment chat') : conv.title,
          messages: [...conv.messages, message],
          updatedAt: new Date().toISOString(),
        };
      });
      if (state.settings.saveLocalHistory) writeStorage(STORAGE_KEYS.conversations, updated);
      return { conversations: updated };
    });

    return message;
  },

  updateMessageContent: (conversationId, messageId, content) => {
    set((state) => {
      const updated = state.conversations.map((conv) => {
        if (conv.id !== conversationId) return conv;
        return {
          ...conv,
          messages: conv.messages.map((msg) =>
            msg.id === messageId ? { ...msg, content } : msg
          ),
          updatedAt: new Date().toISOString(),
        };
      });
      if (state.settings.saveLocalHistory) writeStorage(STORAGE_KEYS.conversations, updated);
      return { conversations: updated };
    });
  },

  setMessageFeedback: (conversationId, messageId, feedback) => {
    set((state) => {
      const updated = state.conversations.map((conv) => {
        if (conv.id !== conversationId) return conv;
        return {
          ...conv,
          messages: conv.messages.map((msg) =>
            msg.id === messageId ? { ...msg, feedback } : msg
          ),
        };
      });
      if (state.settings.saveLocalHistory) writeStorage(STORAGE_KEYS.conversations, updated);
      return { conversations: updated };
    });
  },

  truncateAfterMessage: (conversationId, messageId) => {
    set((state) => {
      const updated = state.conversations.map((conv) => {
        if (conv.id !== conversationId) return conv;
        const idx = conv.messages.findIndex((m) => m.id === messageId);
        if (idx === -1) return conv;
        return {
          ...conv,
          messages: conv.messages.slice(0, idx + 1),
          updatedAt: new Date().toISOString(),
        };
      });
      if (state.settings.saveLocalHistory) writeStorage(STORAGE_KEYS.conversations, updated);
      return { conversations: updated };
    });
  },

  renameConversation: (id, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    set((state) => {
      const updated = state.conversations.map((conv) =>
        conv.id === id ? { ...conv, title: trimmed } : conv
      );
      if (state.settings.saveLocalHistory) writeStorage(STORAGE_KEYS.conversations, updated);
      return { conversations: updated };
    });
  },

  togglePinConversation: (id) => {
    set((state) => {
      const updated = state.conversations.map((conv) =>
        conv.id === id ? { ...conv, pinned: !conv.pinned } : conv
      );
      if (state.settings.saveLocalHistory) writeStorage(STORAGE_KEYS.conversations, updated);
      return { conversations: updated };
    });
  },

  deleteConversation: (id) => {
    set((state) => {
      const updated = state.conversations.filter((conv) => conv.id !== id);
      if (state.settings.saveLocalHistory) writeStorage(STORAGE_KEYS.conversations, updated);
      return {
        conversations: updated,
        activeConversationId:
          state.activeConversationId === id ? null : state.activeConversationId,
      };
    });
  },

  clearAllConversations: () => {
    set((state) => {
      if (state.settings.saveLocalHistory) writeStorage(STORAGE_KEYS.conversations, []);
      return { conversations: [], activeConversationId: null };
    });
  },

  addMemory: (memory) => {
    const item: MemoryItem = {
      ...memory,
      id: createId('mem'),
      updatedAt: new Date().toISOString(),
    };
    set((state) => {
      const updated = [item, ...state.memories];
      writeStorage(STORAGE_KEYS.memories, updated);
      return { memories: updated };
    });
  },

  updateMemory: (id, updates) => {
    set((state) => {
      const updated = state.memories.map((item) =>
        item.id === id ? { ...item, ...updates, updatedAt: new Date().toISOString() } : item
      );
      writeStorage(STORAGE_KEYS.memories, updated);
      return { memories: updated };
    });
  },

  deleteMemory: (id) => {
    set((state) => {
      const updated = state.memories.filter((item) => item.id !== id);
      writeStorage(STORAGE_KEYS.memories, updated);
      return { memories: updated };
    });
  },

  toggleMemory: (id) => {
    set((state) => {
      const updated = state.memories.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled, updatedAt: new Date().toISOString() } : item
      );
      writeStorage(STORAGE_KEYS.memories, updated);
      return { memories: updated };
    });
  },

  updateSettings: (updates) => {
    set((state) => {
      const updated = { ...state.settings, ...updates };
      writeStorage(STORAGE_KEYS.settings, updated);
      if (updates.saveLocalHistory === false) {
        try {
          window.localStorage.removeItem(STORAGE_KEYS.conversations);
        } catch {
          // Ignore
        }
      } else if (updates.saveLocalHistory === true) {
        writeStorage(STORAGE_KEYS.conversations, state.conversations);
      }
      return { settings: updated };
    });
  },

  setTheme: (theme) => get().updateSettings({ theme }),

  toggleTheme: () => {
    const next: ThemeMode = get().settings.theme === 'light' ? 'dark' : 'light';
    get().setTheme(next);
  },

  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setMobileDrawerOpen: (open) => set({ mobileDrawerOpen: open }),
  setVoiceModalOpen: (open) =>
    set({
      voiceModalOpen: open,
      orbState: open ? 'listening' : 'idle',
    }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setComposerDraft: (draft) =>
    set((state) => ({
      composerDraft: draft,
      orbState:
        state.isGenerating || state.voiceModalOpen
          ? state.orbState
          : draft.trim().length > 0
            ? 'typing'
            : 'idle',
    })),
  setIsGenerating: (generating) => set({ isGenerating: generating }),
  setOrbState: (orbState) => set({ orbState }),
}));
