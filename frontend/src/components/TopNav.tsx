import { History, Menu, Moon, Sun } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';

export function TopNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { settings, conversations, toggleTheme, setMobileDrawerOpen, setActiveConversation } =
    useAppStore();

  const handleHistoryClick = () => {
    if (conversations.length > 0) {
      setActiveConversation(conversations[0].id);
    }
    navigate('/');
  };

  const pageLabel =
    location.pathname === '/memories'
      ? 'Saved memories'
      : location.pathname === '/settings'
        ? 'Settings'
        : settings.workspaceName;

  return (
    <header className="flex h-16 shrink-0 items-center justify-between px-4 sm:px-6">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Open navigation menu"
          className="rounded-xl p-2 transition-colors hover:bg-[var(--bg-hover)] md:hidden"
          style={{ color: 'var(--text-body)' }}
        >
          <Menu size={20} />
        </button>

        <span
          className="text-sm font-medium tracking-tight"
          style={{ color: 'var(--text-secondary)' }}
        >
          {pageLabel}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleHistoryClick}
          aria-label="Open recent conversation history"
          title="Recent conversation"
          className="rounded-xl p-2 transition-colors hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <History size={18} />
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={settings.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          title={settings.theme === 'light' ? 'Dark mode' : 'Light mode'}
          className="rounded-xl p-2 transition-colors hover:bg-[var(--bg-hover)]"
          style={{ color: 'var(--text-secondary)' }}
        >
          {settings.theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
      </div>
    </header>
  );
}
