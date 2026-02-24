import React, { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useAppStore } from './stores/app-store';
import { useSettingsStore } from './stores/settings-store';
import { AppShell } from './components/layout/AppShell';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardPage } from './components/pages/DashboardPage';
import { ChatPage } from './components/pages/ChatPage';
import { AgentsPage } from './components/pages/AgentsPage';
import { WorkflowsPage } from './components/pages/WorkflowsPage';
import { AuditLogPage } from './components/pages/AuditLogPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { SkillStorePage } from './components/pages/SkillStorePage';
import { OnboardingPage } from './components/pages/OnboardingPage';
import { CommandPalette } from './components/shared/CommandPalette';
import { ErrorBoundary } from './components/shared/ErrorBoundary';

export function App() {
  const { currentPage, commandPaletteOpen, setCommandPaletteOpen } = useAppStore();
  const loadSettings = useSettingsStore((s) => s.loadFromBridge);
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    (async () => {
      try {
        const api = (window as any).heyworkly;
        const val = await api?.settings?.get('onboarding_completed');
        setOnboardingDone(val === 'true');
      } catch {
        setOnboardingDone(true);
      }
    })();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  if (onboardingDone === null) return null;
  if (onboardingDone === false) {
    return <OnboardingPage onComplete={() => setOnboardingDone(true)} />;
  }

  return (
    <ErrorBoundary fallbackTitle="Application Error">
      <AppShell sidebar={<Sidebar />}>
        <AnimatePresence mode="wait">
          {currentPage === 'dashboard' && <ErrorBoundary key="dashboard" fallbackTitle="Dashboard Error"><DashboardPage /></ErrorBoundary>}
          {currentPage === 'chat' && <ErrorBoundary key="chat" fallbackTitle="Chat Error"><ChatPage /></ErrorBoundary>}
          {currentPage === 'agents' && <ErrorBoundary key="agents" fallbackTitle="Agents Error"><AgentsPage /></ErrorBoundary>}
          {currentPage === 'workflows' && <ErrorBoundary key="workflows" fallbackTitle="Workflows Error"><WorkflowsPage /></ErrorBoundary>}
          {currentPage === 'audit' && <ErrorBoundary key="audit" fallbackTitle="Audit Log Error"><AuditLogPage /></ErrorBoundary>}
          {currentPage === 'skillStore' && <ErrorBoundary key="skillStore" fallbackTitle="Skill Store Error"><SkillStorePage /></ErrorBoundary>}
          {currentPage === 'settings' && <ErrorBoundary key="settings" fallbackTitle="Settings Error"><SettingsPage /></ErrorBoundary>}
        </AnimatePresence>
        <CommandPalette
          open={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
        />
      </AppShell>
    </ErrorBoundary>
  );
}
