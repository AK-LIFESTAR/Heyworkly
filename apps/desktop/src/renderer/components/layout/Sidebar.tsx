import React from 'react';
import { motion } from 'framer-motion';
import { useAppStore, type Page } from '../../stores/app-store';
import { LayoutDashboard, MessageSquare, Settings, PanelLeftClose, Sparkles, Bot, GitBranch, FileText, Store } from 'lucide-react';
import { cn } from '../../lib/utils';

const navItems: { page: Page; label: string; icon: React.ReactNode }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { page: 'chat', label: 'Agent Chat', icon: <MessageSquare size={18} /> },
  { page: 'agents', label: 'Agents', icon: <Bot size={18} /> },
  { page: 'workflows', label: 'Workflows', icon: <GitBranch size={18} /> },
  { page: 'audit', label: 'Audit Log', icon: <FileText size={18} /> },
  { page: 'skillStore', label: 'Skill Store', icon: <Store size={18} /> },
  { page: 'settings', label: 'Settings', icon: <Settings size={18} /> },
];

export function Sidebar() {
  const { currentPage, setPage, toggleSidebar } = useAppStore();

  return (
    <div className="flex flex-col h-full bg-hw-bg-secondary w-[260px]">
      <div className="flex items-center justify-between px-4 pt-10 pb-4">
        <div className="flex items-center gap-2">
          <Sparkles size={20} className="text-hw-accent" />
          <span className="text-sm font-semibold text-hw-text tracking-tight">HeyWorkly</span>
        </div>
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-md text-hw-text-tertiary hover:text-hw-text hover:bg-hw-surface transition-colors"
        >
          <PanelLeftClose size={16} />
        </button>
      </div>

      <nav className="flex-1 px-2 space-y-0.5">
        {navItems.map((item) => (
          <button
            key={item.page}
            onClick={() => setPage(item.page)}
            className={cn(
              'flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm transition-all duration-150',
              currentPage === item.page
                ? 'bg-hw-surface text-hw-text'
                : 'text-hw-text-secondary hover:text-hw-text hover:bg-hw-surface-hover',
            )}
          >
            {item.icon}
            <span>{item.label}</span>
            {currentPage === item.page && (
              <motion.div
                layoutId="sidebar-indicator"
                className="absolute left-0 w-0.5 h-5 bg-hw-accent rounded-r"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-hw-border">
        <div className="text-xs text-hw-text-tertiary">
          HeyWorkly v0.1.0
        </div>
      </div>
    </div>
  );
}
