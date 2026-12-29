import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MEMORY_CATEGORIES } from '../data/mockData';
import { useAppStore } from '../store/useAppStore';
import type { MemoryCategory, MemoryItem } from '../types';

export function MemoriesPage() {
  const { memories, settings, addMemory, updateMemory, deleteMemory, toggleMemory, updateSettings } =
    useAppStore();

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<MemoryCategory | 'All'>('All');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add / Edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('Personal information');
  const [pendingDelete, setPendingDelete] = useState<MemoryItem | null>(null);

  const filteredMemories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memories.filter((item) => {
      const matchesCat = activeCategory === 'All' || item.category === activeCategory;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [memories, activeCategory, search]);

  const resetForm = () => {
    setTitle('');
    setContent('');
    setCategory('Personal information');
    setEditingId(null);
    setShowAddForm(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    if (editingId) {
      updateMemory(editingId, {
        title: title.trim(),
        content: content.trim(),
        category,
      });
    } else {
      addMemory({
        title: title.trim(),
        content: content.trim(),
        category,
        enabled: true,
      });
    }
    resetForm();
  };

  const startEdit = (item: MemoryItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setCategory(item.category);
    setShowAddForm(true);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 pt-2 pb-12 sm:px-8">
      <div className="mx-auto w-full max-w-[920px]">
        {/* Page Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1
              className="font-serif text-[36px] leading-tight tracking-tight sm:text-[44px]"
              style={{ color: 'var(--text-heading)' }}
            >
              Saved <span className="italic text-[#FF5A00]">memories</span>
            </h1>
            <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              Review, edit, or turn off what Arvion remembers about you. Stored locally in demo mode.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowAddForm(true);
            }}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#FF5A00] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-transform hover:scale-[1.02] hover:bg-[#E85200]"
          >
            <Plus size={16} />
            Add memory
          </button>
        </div>

        {/* Global Memory Toggle */}
        <div
          className="mt-6 flex items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-warm)',
          }}
        >
          <div>
            <div className="text-sm font-semibold" style={{ color: 'var(--text-heading)' }}>
              Use saved memories in conversations
            </div>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              When enabled, Arvion keeps active memories ready for personalized assistance.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.memoryEnabled}
            onClick={() => updateSettings({ memoryEnabled: !settings.memoryEnabled })}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              settings.memoryEnabled ? 'bg-[#FF5A00]' : 'bg-[var(--border-strong)]'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                settings.memoryEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Add / Edit Form */}
        <AnimatePresence>
          {showAddForm && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleSave}
              className="mt-5 overflow-hidden rounded-2xl border p-5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: '#FF8A3D',
              }}
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold" style={{ color: 'var(--text-heading)' }}>
                  {editingId ? 'Edit memory' : 'Add a new memory'}
                </h2>
                <button
                  type="button"
                  onClick={resetForm}
                  aria-label="Close form"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    className="mb-1.5 block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Title
                  </label>
                  <input
                    required
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Favorite explanation style"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[#FF5A00]"
                    style={{
                      backgroundColor: 'var(--bg-main)',
                      borderColor: 'var(--border-warm)',
                      color: 'var(--text-body)',
                    }}
                  />
                </div>
                <div>
                  <label
                    className="mb-1.5 block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MemoryCategory)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[#FF5A00]"
                    style={{
                      backgroundColor: 'var(--bg-main)',
                      borderColor: 'var(--border-warm)',
                      color: 'var(--text-body)',
                    }}
                  >
                    {MEMORY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3.5">
                <label
                  className="mb-1.5 block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  What should Arvion remember?
                </label>
                <textarea
                  required
                  rows={3}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write a concise note..."
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[#FF5A00]"
                  style={{
                    backgroundColor: 'var(--bg-main)',
                    borderColor: 'var(--border-warm)',
                    color: 'var(--text-body)',
                  }}
                />
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border px-4 py-2 text-sm font-medium hover:bg-[var(--bg-hover)]"
                  style={{ borderColor: 'var(--border-warm)', color: 'var(--text-body)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A00] px-4 py-2 text-sm font-medium text-white hover:bg-[#E85200]"
                >
                  <Check size={15} />
                  {editingId ? 'Save changes' : 'Save memory'}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Search + Category Filter */}
        <div className="mt-6 flex flex-col gap-3">
          <div
            className="flex items-center gap-2.5 rounded-2xl border px-4 py-2.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-warm)',
            }}
          >
            <Search size={16} style={{ color: 'var(--text-secondary)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search memories..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-secondary)]"
              style={{ color: 'var(--text-body)' }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear memory search"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {(['All', ...MEMORY_CATEGORIES] as const).map((cat) => {
              const selected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    selected
                      ? 'bg-[#FF5A00] text-white'
                      : 'border hover:border-[#FF8A3D] hover:bg-[var(--bg-hover)]'
                  }`}
                  style={
                    selected
                      ? undefined
                      : {
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-warm)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Memory Cards */}
        <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
          {filteredMemories.length === 0 ? (
            <div
              className="col-span-full rounded-2xl border p-8 text-center text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-warm)',
                color: 'var(--text-secondary)',
              }}
            >
              No memories match this filter. Try clearing the search or adding a new memory.
            </div>
          ) : (
            filteredMemories.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition-opacity sm:p-5 ${
                  item.enabled && settings.memoryEnabled ? 'opacity-100' : 'opacity-60'
                }`}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-warm)',
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-[var(--bg-hover)] px-2.5 py-1 text-[11px] font-medium text-[#FF5A00]">
                      {item.category}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.enabled}
                      aria-label={`Toggle ${item.title}`}
                      onClick={() => toggleMemory(item.id)}
                      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                        item.enabled ? 'bg-[#FF5A00]' : 'bg-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                          item.enabled ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <h3
                    className="mt-3 text-[15px] font-semibold"
                    style={{ color: 'var(--text-heading)' }}
                  >
                    {item.title}
                  </h3>
                  <p
                    className="mt-1.5 text-sm leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {item.content}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-end gap-1 border-t pt-3">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <Pencil size={13} />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#D9381E] transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 size={13} />
                    Delete
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete memory?"
        description={
          pendingDelete
            ? `"${pendingDelete.title}" will be permanently removed from your local memories.`
            : ''
        }
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteMemory(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
