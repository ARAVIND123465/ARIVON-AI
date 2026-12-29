import type { Conversation, MemoryCategory, MemoryItem, UserSettings } from '../types';

export const MEMORY_CATEGORIES: MemoryCategory[] = [
  'Personal information',
  'Education',
  'Career goals',
  'Projects',
  'Learning preferences',
  'Daily activities',
];

export const INITIAL_SETTINGS: UserSettings = {
  name: 'Aravindhan',
  initials: 'AS',
  email: 'aravindhan@arvion.local',
  role: 'Personal Workspace',
  workspaceName: 'Personal workspace',
  theme: 'light',
  language: 'English',
  voiceEnabled: true,
  voiceName: 'Warm Studio',
  voiceSpeed: 1.0,
  memoryEnabled: true,
  responseStyle: 'Balanced',
  customInstructions:
    'Explain ideas in clear, friendly language with practical examples and clean formatting.',
  saveLocalHistory: true,
};

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-fleetvoice',
    title: 'FleetVoice AI ideas',
    pinned: true,
    createdAt: '2026-12-28T09:30:00.000Z',
    updatedAt: '2026-12-28T14:20:00.000Z',
    messages: [
      {
        id: 'msg-fv-1',
        role: 'user',
        content: 'Can you help me brainstorm 3 focused features for a voice assistant demo?',
        timestamp: '2026-12-28T14:15:00.000Z',
      },
      {
        id: 'msg-fv-2',
        role: 'assistant',
        content: `Here are three high-impact features that make a voice assistant demo feel genuinely useful right away:

| Feature | Why it stands out | Demo tip |
| --- | --- | --- |
| **Multilingual Switching** | Shows real accessibility across languages | Switch naturally between English and Tamil mid-demo |
| **Action Confirmation** | Builds trust before taking an action | Read back a short summary before saving |
| **Smart Summaries** | Saves users time immediately | Convert a 30-second voice update into 3 clean bullets |

Would you like to sketch a short demo script around one of these?`,
        timestamp: '2026-12-28T14:16:00.000Z',
      },
    ],
  },
  {
    id: 'conv-java',
    title: 'Java interview practice',
    pinned: false,
    createdAt: '2026-12-27T11:00:00.000Z',
    updatedAt: '2026-12-27T19:10:00.000Z',
    messages: [
      {
        id: 'msg-java-1',
        role: 'user',
        content: 'Give me a clean Java example for counting character frequencies.',
        timestamp: '2026-12-27T19:05:00.000Z',
      },
      {
        id: 'msg-java-2',
        role: 'assistant',
        content: `Here is a concise Java approach using \`HashMap\`:

\`\`\`java
import java.util.HashMap;
import java.util.Map;

public class CharFrequency {
    public static Map<Character, Integer> countChars(String input) {
        Map<Character, Integer> freq = new HashMap<>();
        for (char c : input.toCharArray()) {
            freq.put(c, freq.getOrDefault(c, 0) + 1);
        }
        return freq;
    }

    public static void main(String[] args) {
        System.out.println(countChars("arvion"));
    }
}
\`\`\`

### Key talking points
- **Time complexity:** \`O(n)\` where \`n\` is the length of the string.
- **Space complexity:** \`O(k)\` where \`k\` is the number of unique characters.
- **Why \`getOrDefault\`?** It keeps the loop clean and avoids an extra \`containsKey\` check.`,
        timestamp: '2026-12-27T19:06:00.000Z',
      },
    ],
  },
  {
    id: 'conv-weekly-plan',
    title: 'My weekly study plan',
    pinned: false,
    createdAt: '2026-12-26T08:00:00.000Z',
    updatedAt: '2026-12-26T20:00:00.000Z',
    messages: [
      {
        id: 'msg-wp-1',
        role: 'user',
        content: 'Create a calm, realistic weekly routine for learning and building.',
        timestamp: '2026-12-26T19:55:00.000Z',
      },
      {
        id: 'msg-wp-2',
        role: 'assistant',
        content: `Here is a balanced schedule designed for steady progress without burnout:

- **Mon – Wed (Deep Build):** One focused 90-minute block on your main project in the morning.
- **Thu (Problem Solving):** Practice 3–4 coding problems and write down what tripped you up.
- **Fri (Review & Polish):** Clean up notes, test your UI on mobile, and document one takeaway.
- **Sat (Exploration):** Watch a technical talk or try one new tool just for curiosity.
- **Sun (Rest & Plan):** Light review and pick your top 3 priorities for next week.

> Consistency beats intensity. Small daily wins compound faster than weekend marathons.`,
        timestamp: '2026-12-26T19:56:00.000Z',
      },
    ],
  },
  {
    id: 'conv-arvion-notes',
    title: 'Arvion project notes',
    pinned: false,
    createdAt: '2026-12-25T10:15:00.000Z',
    updatedAt: '2026-12-25T17:40:00.000Z',
    messages: [
      {
        id: 'msg-an-1',
        role: 'user',
        content: 'What makes a personal AI assistant feel calm and trustworthy?',
        timestamp: '2026-12-25T17:35:00.000Z',
      },
      {
        id: 'msg-an-2',
        role: 'assistant',
        content: `Great personal assistants feel less like a busy dashboard and more like a quiet, thoughtful workspace:

1. **Generous whitespace** — the screen breathes so your ideas stay front and center.
2. **Clear visual hierarchy** — one focal point, one main action, zero clutter.
3. **Predictable feedback** — subtle animations show when the assistant is listening, thinking, or answering.
4. **User control** — memories, theme, and conversation history are always transparent and editable.`,
        timestamp: '2026-12-25T17:36:00.000Z',
      },
    ],
  },
  {
    id: 'conv-token-embeddings',
    title: 'Token embeddings',
    pinned: false,
    createdAt: '2026-12-24T16:00:00.000Z',
    updatedAt: '2026-12-24T16:30:00.000Z',
    messages: [
      {
        id: 'msg-te-1',
        role: 'user',
        content: 'Can you explain token embeddings with a simple real-world analogy?',
        timestamp: '2026-12-24T16:20:00.000Z',
      },
      {
        id: 'msg-te-2',
        role: 'assistant',
        content: `Think of an **embedding** like placing every word on a giant map of meanings:

- Words used in similar situations—like *"coffee"*, *"tea"*, and *"espresso"*—live in the **same neighborhood**.
- Unrelated words—like *"mountain"* and *"keyboard"*—live **far apart**.
- Instead of street addresses, each word gets a list of numbers called **coordinates**.

### Why this matters
Computers cannot feel what words mean, but they are great at measuring **distance and direction** between numbers. Once ideas are placed on that map, comparing them becomes simple math!

Want a quick 3-question quiz to lock this in?`,
        timestamp: '2026-12-24T16:22:00.000Z',
      },
    ],
  },
];

export const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: 'mem-1',
    title: 'Preferred name',
    content: 'Prefers to be greeted as Aravindhan in the personal workspace.',
    category: 'Personal information',
    enabled: true,
    updatedAt: '2026-12-28T10:00:00.000Z',
  },
  {
    id: 'mem-2',
    title: 'Learning style',
    content: 'Prefers simple English explanations with one real-world example before deep details.',
    category: 'Learning preferences',
    enabled: true,
    updatedAt: '2026-12-27T15:30:00.000Z',
  },
  {
    id: 'mem-3',
    title: 'Postgraduate studies',
    content: 'Currently pursuing graduate studies in computer applications with a focus on AI.',
    category: 'Education',
    enabled: true,
    updatedAt: '2026-12-26T12:15:00.000Z',
  },
  {
    id: 'mem-4',
    title: 'Target role',
    content: 'Preparing for AI Software Engineer and Generative AI Engineering opportunities.',
    category: 'Career goals',
    enabled: true,
    updatedAt: '2026-12-25T18:45:00.000Z',
  },
  {
    id: 'mem-5',
    title: 'Active assistant project',
    content: 'Designing Arvion AI with a calm, warm, distraction-free personal assistant interface.',
    category: 'Projects',
    enabled: true,
    updatedAt: '2026-12-28T11:20:00.000Z',
  },
  {
    id: 'mem-6',
    title: 'Evening routine',
    content: 'Enjoys short daily coding practice and a quick logic puzzle before wrapping up.',
    category: 'Daily activities',
    enabled: false,
    updatedAt: '2026-12-24T21:00:00.000Z',
  },
];
