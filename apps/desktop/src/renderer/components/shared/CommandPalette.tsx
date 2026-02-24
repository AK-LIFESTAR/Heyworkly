import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore, type Page } from '../../stores/app-store';
import { Search, LayoutDashboard, MessageSquare, Settings, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactNode;
  action: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { setPage } = useAppStore();

  const commands: CommandItem[] = [
    { id: 'dashboard', label: 'Go to Dashboard', icon: <LayoutDashboard size={16} />, action: () => { setPage('dashboard'); onClose(); } },
    { id: 'chat', label: 'Go to Agent Chat', icon: <MessageSquare size={16} />, action: () => { setPage('chat'); onClose(); } },
    { id: 'settings', label: 'Go to Settings', icon: <Settings size={16} />, action: () => { setPage('settings'); onClose(); } },
    { id: 'new-task', label: 'New Agent Task', description: 'Start a new agent task', icon: <Zap size={16} />, action: () => { setPage('chat'); onClose(); } },
  ];

  const filtered = query
    ? commands.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()))
    : commands;

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        filtered[selectedIndex].action();
      } else if (e.key === 'Escape') {
        onClose();
      }
    },
    [filtered, selectedIndex, onClose],
  );

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.15 }}
            className="fixed top-[20%] left-1/2 -translate-x-1/2 w-[560px] bg-hw-bg-secondary border border-hw-border rounded-xl shadow-2xl z-50 overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-hw-border">
              <Search size={16} className="text-hw-text-tertiary" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
                onKeyDown={handleKeyDown}
                placeholder="Type a command..."
                className="flex-1 bg-transparent text-sm text-hw-text placeholder:text-hw-text-tertiary outline-none"
              />
              <kbd className="text-[10px] text-hw-text-tertiary bg-hw-surface px-1.5 py-0.5 rounded border border-hw-border">
                ESC
              </kbd>
            </div>

            <div className="py-2 max-h-[300px] overflow-y-auto">
              {filtered.map((cmd, index) => (
                <button
                  key={cmd.id}
                  onClick={cmd.action}
                  className={cn(
                    'flex items-center gap-3 w-full px-4 py-2.5 text-sm text-left transition-colors',
                    index === selectedIndex
                      ? 'bg-hw-surface text-hw-text'
                      : 'text-hw-text-secondary hover:bg-hw-surface-hover',
                  )}
                >
                  <span className="text-hw-text-tertiary">{cmd.icon}</span>
                  <div className="flex-1">
                    <div>{cmd.label}</div>
                    {cmd.description && (
                      <div className="text-xs text-hw-text-tertiary">{cmd.description}</div>
                    )}
                  </div>
                </button>
              ))}
              {filtered.length === 0 && (
                <div className="px-4 py-8 text-sm text-hw-text-tertiary text-center">
                  No matching commands
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
