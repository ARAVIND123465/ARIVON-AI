import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Download, Moon, Sun, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAppStore } from '../store/useAppStore';
import type { AssistantLanguage, UserSettings } from '../types';

const LANGUAGES: AssistantLanguage[] = ['English', 'Tamil', 'Hindi', 'Kannada'];
const RESPONSE_STYLES: UserSettings['responseStyle'][] = [
  'Balanced',
  'Concise',
  'Detailed',
  'Teacher',
];

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="rounded-2xl border p-5 sm:p-6"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-warm)',
      }}
    >
      <div className="mb-4">
        <h2 className="text-base font-semibold" style={{ color: 'var(--text-heading)' }}>
          {title}
        </h2>
        <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

export function SettingsPage() {
  const navigate = useNavigate();
  const { settings, conversations, memories, updateSettings, clearAllConversations } =
    useAppStore();

  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [exported, setExported] = useState(false);

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      product: 'Arvion AI (ArvionLM v0.1 Frontend Demo)',
      conversations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'arvion-ai-chat-history.json';
    link.click();
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 2200);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-2 pb-12 sm:px-8">
      <div className="mx-auto flex w-full max-w-[820px] flex-col gap-5">
        <div>
          <h1
            className="font-serif text-[36px] leading-tight tracking-tight sm:text-[44px]"
            style={{ color: 'var(--text-heading)' }}
          >
            Workspace <span className="italic text-[#FF5A00]">settings</span>
          </h1>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Customize how Arvion AI looks, sounds, and stores demo data locally on your device.
          </p>
        </div>

        {/* Profile */}
        <SectionCard title="Profile" description="How Arvion greets and displays your workspace.">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FF5A00] text-lg font-semibold text-white">
              {settings.initials}
            </div>
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  className="mb-1 block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Display name
                </label>
                <input
                  type="text"
                  value={settings.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    const parts = name.trim().split(/\s+/).filter(Boolean);
                    const initials =
                      parts.length >= 2
                        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
                        : (name.trim().slice(0, 2) || 'AS').toUpperCase();
                    updateSettings({ name, initials });
                  }}
                  className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-[#FF5A00]"
                  style={{
                    backgroundColor: 'var(--bg-main)',
                    borderColor: 'var(--border-warm)',
                    color: 'var(--text-body)',
                  }}
                />
              </div>
              <div>
                <label
                  className="mb-1 block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Workspace label
                </label>
                <input
                  type="text"
                  value={settings.workspaceName}
                  onChange={(e) => updateSettings({ workspaceName: e.target.value })}
                  className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-[#FF5A00]"
                  style={{
                    backgroundColor: 'var(--bg-main)',
                    borderColor: 'var(--border-warm)',
                    color: 'var(--text-body)',
                  }}
                />
              </div>
            </div>
          </div>
        </SectionCard>

        {/* Appearance */}
        <SectionCard title="Appearance" description="Switch between warm light and calm dark themes.">
          <div className="grid grid-cols-2 gap-3">
            {[
              { mode: 'light' as const, label: 'Light mode', icon: Sun, desc: 'Warm paper canvas' },
              { mode: 'dark' as const, label: 'Dark mode', icon: Moon, desc: 'Soft charcoal calm' },
            ].map(({ mode, label, icon: Icon, desc }) => {
              const active = settings.theme === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updateSettings({ theme: mode })}
                  className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
                    active ? 'border-[#FF5A00] bg-[var(--bg-hover)]' : 'hover:bg-[var(--bg-subtle)]'
                  }`}
                  style={{ borderColor: active ? '#FF5A00' : 'var(--border-warm)' }}
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      active ? 'bg-[#FF5A00] text-white' : 'bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <Icon size={18} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold" style={{ color: 'var(--text-heading)' }}>
                      {label}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </SectionCard>

        {/* Personalization */}
        <SectionCard
          title="Personalization"
          description="Set the tone and instructions for future responses."
        >
          <div className="flex flex-wrap gap-2">
            {RESPONSE_STYLES.map((style) => {
              const active = settings.responseStyle === style;
              return (
                <button
                  key={style}
                  type="button"
                  onClick={() => updateSettings({ responseStyle: style })}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#FF5A00] text-white'
                      : 'border hover:border-[#FF8A3D] hover:bg-[var(--bg-hover)]'
                  }`}
                  style={
                    active
                      ? undefined
                      : {
                          borderColor: 'var(--border-warm)',
                          color: 'var(--text-body)',
                        }
                  }
                >
                  {style}
                </button>
              );
            })}
          </div>
          <div className="mt-4">
            <label
              className="mb-1.5 block text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Custom instructions
            </label>
            <textarea
              rows={3}
              value={settings.customInstructions}
              onChange={(e) => updateSettings({ customInstructions: e.target.value })}
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[#FF5A00]"
              style={{
                backgroundColor: 'var(--bg-main)',
                borderColor: 'var(--border-warm)',
                color: 'var(--text-body)',
              }}
            />
          </div>
        </SectionCard>

        {/* Language preferences */}
        <SectionCard
          title="Language preferences"
          description="Choose your preferred conversation language."
        >
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {LANGUAGES.map((lang) => {
              const active = settings.language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => updateSettings({ language: lang })}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                    active ? 'border-[#FF5A00] bg-[var(--bg-hover)] text-[#FF5A00]' : 'hover:bg-[var(--bg-subtle)]'
                  }`}
                  style={
                    active
                      ? undefined
                      : { borderColor: 'var(--border-warm)', color: 'var(--text-body)' }
                  }
                >
                  {lang}
                </button>
              );
            })}
          </div>
        </SectionCard>

        {/* Voice preferences */}
        <SectionCard
          title="Voice preferences"
          description="Configure simulated voice mode options (live speech requires backend integration)."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                className="mb-1 block text-xs font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Assistant voice
              </label>
              <select
                value={settings.voiceName}
                onChange={(e) => updateSettings({ voiceName: e.target.value })}
                className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-[#FF5A00]"
                style={{
                  backgroundColor: 'var(--bg-main)',
                  borderColor: 'var(--border-warm)',
                  color: 'var(--text-body)',
                }}
              >
                <option value="Warm Studio">Warm Studio</option>
                <option value="Calm Clear">Calm Clear</option>
                <option value="Bright Assistant">Bright Assistant</option>
              </select>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Speaking speed</span>
                <span style={{ color: 'var(--text-heading)' }}>{settings.voiceSpeed.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.5}
                step={0.1}
                value={settings.voiceSpeed}
                onChange={(e) => updateSettings({ voiceSpeed: Number(e.target.value) })}
                className="mt-2 w-full accent-[#FF5A00]"
              />
            </div>
          </div>
        </SectionCard>

        {/* Memory management shortcut */}
        <SectionCard
          title="Memory management"
          description={`${memories.filter((m) => m.enabled).length} of ${memories.length} memories currently enabled.`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-3 text-sm" style={{ color: 'var(--text-body)' }}>
              <input
                type="checkbox"
                checked={settings.memoryEnabled}
                onChange={(e) => updateSettings({ memoryEnabled: e.target.checked })}
                className="h-4 w-4 accent-[#FF5A00]"
              />
              Enable saved memories
            </label>
            <button
              type="button"
              onClick={() => navigate('/memories')}
              className="rounded-xl border px-4 py-2 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
              style={{ borderColor: 'var(--border-warm)', color: 'var(--text-body)' }}
            >
              Manage memories
            </button>
          </div>
        </SectionCard>

        {/* Privacy & Data Controls */}
        <SectionCard
          title="Privacy & data controls"
          description="All chats and preferences stay inside your browser's localStorage in demo mode."
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b">
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--text-heading)' }}>
                Save local chat history
              </div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Persist demo conversations across browser reloads.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.saveLocalHistory}
              onClick={() => updateSettings({ saveLocalHistory: !settings.saveLocalHistory })}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                settings.saveLocalHistory ? 'bg-[#FF5A00]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.saveLocalHistory ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--bg-hover)]"
              style={{ borderColor: 'var(--border-warm)', color: 'var(--text-body)' }}
            >
              {exported ? <Check size={16} className="text-[#FF5A00]" /> : <Download size={16} />}
              {exported ? 'Exported JSON' : 'Export local chat history'}
            </button>

            <button
              type="button"
              onClick={() => setShowClearConfirm(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-medium text-[#D9381E] transition-colors hover:bg-red-50 dark:border-red-900/60 dark:hover:bg-red-950/30"
            >
              <Trash2 size={16} />
              Clear local conversations
            </button>
          </div>
        </SectionCard>
      </div>

      <ConfirmDialog
        open={showClearConfirm}
        title="Clear all conversations?"
        description="This will permanently delete all local demo conversations from your browser. This action cannot be undone."
        confirmLabel="Clear all"
        onCancel={() => setShowClearConfirm(false)}
        onConfirm={() => {
          clearAllConversations();
          setShowClearConfirm(false);
        }}
      />
    </div>
  );
}
