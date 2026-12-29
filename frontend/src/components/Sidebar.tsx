import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  Check,
  MessageSquarePlus,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Pin,
  PinOff,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { ArvionLogo } from './ArvionLogo';
import { ConfirmDialog } from './ConfirmDialog';
import { useAppStore } from '../store/useAppStore';
import type { Conversation } from '../types';

export function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    conversations,
    activeConversationId,
    settings,
    sidebarCollapsed,
    mobileDrawerOpen,
    searchQuery,
    setActiveConversation,
    startNewChat,
    renameConversation,
    togglePinConversation,
    deleteConversation,
    setSidebarCollapsed,
    setMobileDrawerOpen,
    setSearchQuery,
  } = useAppStore();

  const [showSearch, setShowSearch] = useState(false);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Conversation | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (showSearch) {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [showSearch]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuOpenId &&
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setMenuOpenId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpenId]);

  const sortedConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? conversations.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.messages.some((m) => m.content.toLowerCase().includes(q))
        )
      : conversations;

    return [...filtered].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [conversations, searchQuery]);

  const handleNewChat = () => {
    startNewChat();
    navigate('/');
  };

  const handleOpenConversation = (id: string) => {
    setActiveConversation(id);
    navigate('/');
  };

  const startRename = (conv: Conversation) => {
    setRenamingId(conv.id);
    setRenameValue(conv.title);
    setMenuOpenId(null);
  };

  const commitRename = () => {
    if (renamingId && renameValue.trim()) {
      renameConversation(renamingId, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue('');
  };

  const renderSidebarBody = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;

    return (
      <div
        className="flex h-full flex-col border-r transition-colors"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--border-warm)',
        }}
      >
        {/* Top brand row */}
        <div
          className={`flex h-16 shrink-0 items-center ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={handleNewChat}
            className="flex items-center gap-2.5 rounded-xl px-1 py-1 text-left transition-opacity hover:opacity-85"
          >
            <ArvionLogo size={30} />
            {!collapsed && (
              <span
                className="font-serif text-[23px] leading-none tracking-tight"
                style={{ color: 'var(--text-heading)' }}
              >
                Arvion AI
              </span>
            )}
          </button>

          {!collapsed && !isMobile && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="rounded-lg p-1.5 transition-colors hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <PanelLeftClose size={18} />
            </button>
          )}

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 transition-colors hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Expand button when collapsed on desktop */}
        {collapsed && (
          <div className="mb-2 flex justify-center">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="rounded-lg p-2 transition-colors hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <PanelLeftOpen size={18} />
            </button>
          </div>
        )}

        {/* Primary navigation */}
        <nav className={`space-y-1 ${collapsed ? 'px-2' : 'px-3'}`} aria-label="Main navigation">
          <button
            type="button"
            onClick={handleNewChat}
            title="New chat"
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--bg-hover)] ${
              collapsed ? 'justify-center px-0' : ''
            } ${
              location.pathname === '/' && activeConversationId === null
                ? 'bg-[var(--bg-hover)] text-[#FF5A00]'
                : ''
            }`}
            style={{
              color:
                location.pathname === '/' && activeConversationId === null
                  ? 'var(--orange-primary)'
                  : 'var(--text-body)',
            }}
          >
            <MessageSquarePlus size={18} className="shrink-0" />
            {!collapsed && <span>New chat</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              if (collapsed) {
                setSidebarCollapsed(false);
                setShowSearch(true);
              } else {
                setShowSearch((prev) => !prev);
              }
            }}
            title="Search chats"
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--bg-hover)] ${
              collapsed ? 'justify-center px-0' : ''
            }`}
            style={{ color: 'var(--text-body)' }}
          >
            <Search size={18} className="shrink-0" />
            {!collapsed && <span>Search chats</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              navigate('/memories');
            }}
            title="Saved memories"
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--bg-hover)] ${
              collapsed ? 'justify-center px-0' : ''
            } ${location.pathname === '/memories' ? 'bg-[var(--bg-hover)]' : ''}`}
            style={{
              color:
                location.pathname === '/memories'
                  ? 'var(--orange-primary)'
                  : 'var(--text-body)',
            }}
          >
            <Bookmark size={18} className="shrink-0" />
            {!collapsed && <span>Saved memories</span>}
          </button>
        </nav>

        {/* Inline search input */}
        <AnimatePresence>
          {showSearch && !collapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden px-3 pt-2"
            >
              <div
                className="flex items-center gap-2 rounded-xl border px-3 py-2"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-warm)',
                }}
              >
                <Search size={14} style={{ color: 'var(--text-secondary)' }} />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter conversations..."
                  className="w-full bg-transparent text-xs outline-none placeholder:text-[var(--text-secondary)]"
                  style={{ color: 'var(--text-body)' }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Recent conversations list */}
        {!collapsed && (
          <div className="mt-5 flex min-h-0 flex-1 flex-col px-3" ref={menuContainerRef}>
            <div
              className="mb-2 px-3 text-[11px] font-medium tracking-wider uppercase"
              style={{ color: 'var(--text-secondary)' }}
            >
              Recent
            </div>

            <div className="flex-1 space-y-0.5 overflow-y-auto pr-0.5">
              {sortedConversations.length === 0 ? (
                <p
                  className="px-3 py-4 text-xs leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {searchQuery
                    ? 'No conversations match your search.'
                    : 'No conversations yet. Start a new chat above.'}
                </p>
              ) : (
                sortedConversations.map((conv) => {
                  const isActive =
                    location.pathname === '/' && activeConversationId === conv.id;
                  const isRenaming = renamingId === conv.id;

                  return (
                    <div
                      key={conv.id}
                      className={`group relative flex items-center rounded-xl transition-colors ${
                        isActive ? 'bg-[var(--bg-hover)]' : 'hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      {isRenaming ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitRename();
                          }}
                          className="flex w-full items-center gap-1.5 px-2.5 py-1.5"
                        >
                          <input
                            autoFocus
                            type="text"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onBlur={commitRename}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setRenamingId(null);
                                setRenameValue('');
                              }
                            }}
                            className="w-full rounded-lg border px-2 py-1 text-xs outline-none focus:border-[#FF5A00]"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--text-body)',
                            }}
                          />
                          <button
                            type="submit"
                            aria-label="Save name"
                            className="rounded-md p-1 text-[#FF5A00]"
                          >
                            <Check size={14} />
                          </button>
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenConversation(conv.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left text-[13.5px]"
                            style={{
                              color: isActive ? 'var(--text-heading)' : 'var(--text-body)',
                              fontWeight: isActive ? 500 : 400,
                            }}
                          >
                            {conv.pinned && (
                              <Pin
                                size={12}
                                className="shrink-0 rotate-45 text-[#FF5A00]"
                                aria-label="Pinned"
                              />
                            )}
                            <span className="truncate">{conv.title}</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuOpenId((prev) => (prev === conv.id ? null : conv.id));
                            }}
                            aria-label={`Options for ${conv.title}`}
                            className={`mr-1 rounded-lg p-1.5 transition-opacity hover:bg-black/5 dark:hover:bg-white/10 ${
                              menuOpenId === conv.id
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                            }`}
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <MoreHorizontal size={15} />
                          </button>
                        </>
                      )}

                      {/* Dropdown menu */}
                      <AnimatePresence>
                        {menuOpenId === conv.id && (
                          <motion.div
                            initial={{ opacity: 0, y: -4, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -4, scale: 0.97 }}
                            transition={{ duration: 0.14 }}
                            className="absolute top-full right-1 z-30 mt-1 w-40 rounded-xl border p-1 shadow-lg"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-warm)',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                togglePinConversation(conv.id);
                                setMenuOpenId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
                              style={{ color: 'var(--text-body)' }}
                            >
                              {conv.pinned ? <PinOff size={13} /> : <Pin size={13} />}
                              {conv.pinned ? 'Unpin' : 'Pin chat'}
                            </button>
                            <button
                              type="button"
                              onClick={() => startRename(conv)}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
                              style={{ color: 'var(--text-body)' }}
                            >
                              <Pencil size={13} />
                              Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPendingDelete(conv);
                                setMenuOpenId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#D9381E] transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
                            >
                              <Trash2 size={13} />
                              Delete
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {collapsed && <div className="flex-1" />}

        {/* Bottom user profile section */}
        <div
          className={`shrink-0 border-t p-3 ${collapsed ? 'flex justify-center' : ''}`}
          style={{ borderColor: 'var(--border-warm)' }}
        >
          <div
            className={`flex items-center ${
              collapsed ? 'flex-col gap-2' : 'justify-between gap-2'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false);
                navigate('/settings');
              }}
              className="flex min-w-0 items-center gap-2.5 rounded-xl p-1 text-left transition-colors hover:bg-[var(--bg-hover)]"
              title={settings.name}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF5A00] text-xs font-semibold text-white shadow-sm">
                {settings.initials}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <div
                    className="truncate text-sm font-medium"
                    style={{ color: 'var(--text-heading)' }}
                  >
                    {settings.name}
                  </div>
                  <div
                    className="truncate text-[11px]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    ArvionLM v0.1
                  </div>
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false);
                navigate('/settings');
              }}
              aria-label="Open settings"
              title="Settings"
              className={`rounded-xl p-2 transition-colors hover:bg-[var(--bg-hover)] ${
                location.pathname === '/settings' ? 'bg-[var(--bg-hover)] text-[#FF5A00]' : ''
              }`}
              style={{
                color:
                  location.pathname === '/settings'
                    ? 'var(--orange-primary)'
                    : 'var(--text-secondary)',
              }}
            >
              <Settings size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop / Tablet sidebar */}
      <aside
        className={`hidden h-full shrink-0 transition-[width] duration-250 ease-out md:block ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[280px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 h-full w-[280px] max-w-[85vw] shadow-2xl"
            >
              {renderSidebarBody(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Delete confirmation modal */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete conversation?"
        description={
          pendingDelete
            ? `"${pendingDelete.title}" will be permanently removed from your local chat history.`
            : ''
        }
        confirmLabel="Delete"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteConversation(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </>
  );
}
