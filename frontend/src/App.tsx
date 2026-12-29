import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { ArvionBackgroundGlow } from './components/ArvionBackgroundGlow';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { ChatPage } from './pages/ChatPage';
import { MemoriesPage } from './pages/MemoriesPage';
import { SettingsPage } from './pages/SettingsPage';
import { useAppStore } from './store/useAppStore';

function AppShell() {
  const { settings, voiceModalOpen, setVoiceModalOpen, orbState, searchQuery } = useAppStore();

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  return (
    <div
      className="flex h-dvh w-full overflow-hidden"
      style={{ backgroundColor: 'var(--bg-main)' }}
    >
      <Sidebar />

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <ArvionBackgroundGlow
          orbState={orbState}
          isSearching={searchQuery.trim().length > 0}
        />
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <TopNav />
          <Routes>
            <Route path="/" element={<ChatPage />} />
            <Route path="/memories" element={<MemoriesPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<ChatPage />} />
          </Routes>
        </div>
      </main>

      <VoiceAssistantModal open={voiceModalOpen} onClose={() => setVoiceModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
