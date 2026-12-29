import type { AssistantLanguage, UserSettings } from '../types';

export interface ChatRequestPayload {
  prompt: string;
  conversationId: string;
  language: AssistantLanguage;
  responseStyle: UserSettings['responseStyle'];
}

export interface StreamOptions {
  signal: AbortSignal;
  onChunk: (partialText: string) => void;
}

/**
 * Abstract chat service layer.
 *
 * Right now this returns curated frontend mock responses with simulated
 * streaming so the UI can be tested end-to-end without a backend.
 * Later, replace `generateMockResponse` with a call to your ArvionLM
 * FastAPI endpoint using `fetch` / SSE.
 */
export function buildMockResponse({ prompt, language, responseStyle }: ChatRequestPayload): string {
  const lower = prompt.toLowerCase();

  if (lower.includes('plan my day') || lower.includes('schedule') || lower.includes('routine')) {
    return `Here is a calm, focused plan for your day, **Aravindhan**:

| Block | Time | Focus |
| --- | --- | --- |
| Morning | 9:00 – 11:00 | Deep work on your top priority |
| Midday | 11:15 – 12:30 | Practice problems or reading |
| Afternoon | 2:00 – 3:30 | Review notes and test what you built |
| Wrap-up | 5:00 – 5:20 | Write 3 wins and tomorrow's first task |

> *Tip:* Start with the single task that will make the rest of the day feel easier.

*(Demo preview — connect your ArvionLM backend later for live personalized responses.)*`;
  }

  if (lower.includes('quiz')) {
    return `Let's do a quick **3-question warm-up**. Reply with your answers (for example, \`1A, 2C, 3B\`)!

1. **Why do clean, modular components help in frontend engineering?**
   - A) They are easier to read, test, and reuse
   - B) They always eliminate the need for CSS
   - C) They prevent browsers from caching files

2. **Which hook is best for keeping a reference to a DOM element like a textarea?**
   - A) \`useMemo\`
   - B) \`useState\`
   - C) \`useRef\`

3. **What is the main benefit of \`Enter\` to send and \`Shift + Enter\` for newline?**
   - A) Faster keyboard-first conversation flow
   - B) Smaller bundle size
   - C) Automatic dark mode

*(Demo preview — interactive scoring will be even richer once connected to ArvionLM.)*`;
  }

  if (lower.includes('pick up where') || lower.includes('left off') || lower.includes('continue')) {
    return `Here is a quick recap of what you were exploring recently:

- **Voice assistant UX:** Making multilingual switching and short confirmations effortless.
- **Interview preparation:** Clean \`HashMap\` patterns in Java with clear complexity explanations.
- **Visual design:** Keeping the Arvion AI workspace warm, quiet, and distraction-free.

Which thread would you like to jump back into first?

*(Demo preview — powered by local mock data.)*`;
  }

  if (lower.includes('code') || lower.includes('python') || lower.includes('javascript') || lower.includes('react')) {
    return `Here is a clean, readable starter snippet:

\`\`\`typescript
interface GreetingOptions {
  name: string;
  hour: number;
}

export function getGreeting({ name, hour }: GreetingOptions): string {
  if (hour < 12) return \`Good morning, \${name}\`;
  if (hour < 18) return \`Good afternoon, \${name}\`;
  return \`Good evening, \${name}\`;
}
\`\`\`

### Why this is nice
- **Typed inputs:** Mistakes are caught early before the app runs.
- **Pure function:** Easy to test with any hour of the day.
- **Readable:** Anyone can understand it in two seconds.

*(Demo preview — response style: ${responseStyle}, language: ${language}.)*`;
  }

  const languageNote =
    language !== 'English'
      ? `\n\n*Language preference set to **${language}** — live multilingual generation will be active once your ArvionLM backend is connected.*`
      : '';

  return `I hear you: **"${prompt.trim()}"**

Here is a clear way to think about it:

- **Start small:** Break the idea into one concrete next step you can finish today.
- **Keep it visible:** Write down what success looks like in a single sentence.
- **Iterate calmly:** Review what worked, trim what felt noisy, and build from there.

If you'd like, I can turn this into a checklist, a short table, or a code example.${languageNote}

> *This is a frontend demo response from **Arvion AI** (no live model backend is connected yet).*`;
}

export async function streamMockResponse(
  payload: ChatRequestPayload,
  { signal, onChunk }: StreamOptions
): Promise<string> {
  const fullText = buildMockResponse(payload);

  // Brief thinking pause so the orb glow & loading state feel natural
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, 420);
    signal.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true }
    );
  });

  const chunks = fullText.match(/.{1,4}(\s|$)|\s|./gs) ?? [fullText];
  let accumulated = '';

  for (const chunk of chunks) {
    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    accumulated += chunk;
    onChunk(accumulated);

    await new Promise<void>((resolve, reject) => {
      const delay = 18 + Math.random() * 20;
      const timer = window.setTimeout(resolve, delay);
      signal.addEventListener(
        'abort',
        () => {
          window.clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true }
      );
    });
  }

  return accumulated;
}

export function createConversationTitle(firstPrompt: string): string {
  const cleaned = firstPrompt.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New conversation';
  return cleaned.length > 36 ? `${cleaned.slice(0, 36).trim()}…` : cleaned;
}
