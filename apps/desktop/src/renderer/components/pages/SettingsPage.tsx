import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useSettingsStore } from '../../stores/settings-store';
import { Eye, EyeOff, Save, Check, Plus, Trash2, Plug, PlugZap, Server, ExternalLink, Mic, Volume2 } from 'lucide-react';
import { cn } from '../../lib/utils';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

const MODELS = [
  { id: 'anthropic/claude-sonnet-4-6', name: 'Claude Sonnet 4.6' },
  { id: 'anthropic/claude-haiku-4-5', name: 'Claude Haiku 4.5' },
  { id: 'openai/gpt-4o', name: 'GPT-4o' },
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini' },
  { id: 'google/gemini-2.5-pro', name: 'Gemini 2.5 Pro' },
  { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash' },
];

const TIERS = [
  { tier: 0 as const, label: 'Tier 0 — Read Only', desc: 'Agent can only read and observe' },
  { tier: 1 as const, label: 'Tier 1 — Guided', desc: 'Human confirms each action' },
  { tier: 2 as const, label: 'Tier 2 — Scoped', desc: 'Auto-execute within boundaries' },
  { tier: 3 as const, label: 'Tier 3 — Autonomous', desc: 'Full access, everything logged' },
];

export function SettingsPage() {
  const settings = useSettingsStore();
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [mcpServers, setMcpServers] = useState<Array<{ id: string; name: string; transport: string; url: string | null; is_builtin: number; auto_start: number }>>([]);
  const [mcpStatus, setMcpStatus] = useState<Array<{ id: string; status: string; tools: number; error?: string }>>([]);
  const [newServerName, setNewServerName] = useState('');
  const [newServerUrl, setNewServerUrl] = useState('');
  const [showAddServer, setShowAddServer] = useState(false);

  useEffect(() => {
    loadMcpServers();
  }, []);

  const loadMcpServers = async () => {
    try {
      const api = (window as any).heyworkly;
      if (api?.mcpServers) {
        const servers = await api.mcpServers.list();
        setMcpServers(servers ?? []);
        const status = await api.mcpServers.status();
        setMcpStatus(status ?? []);
      }
    } catch { /* not available in test */ }
  };

  const handleAddServer = async () => {
    if (!newServerName || !newServerUrl) return;
    const api = (window as any).heyworkly;
    if (!api?.mcpServers) return;
    const id = newServerName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    await api.mcpServers.add({ id, name: newServerName, transport: 'streamable-http', url: newServerUrl, autoStart: false });
    setNewServerName('');
    setNewServerUrl('');
    setShowAddServer(false);
    await loadMcpServers();
  };

  const handleRemoveServer = async (id: string) => {
    const api = (window as any).heyworkly;
    if (!api?.mcpServers) return;
    await api.mcpServers.remove(id);
    await loadMcpServers();
  };

  const handleConnectServer = async (id: string) => {
    const api = (window as any).heyworkly;
    if (!api?.mcpServers) return;
    await api.mcpServers.connect(id);
    await loadMcpServers();
  };

  const handleDisconnectServer = async (id: string) => {
    const api = (window as any).heyworkly;
    if (!api?.mcpServers) return;
    await api.mcpServers.disconnect(id);
    await loadMcpServers();
  };

  const getServerStatus = (id: string) => mcpStatus.find((s) => s.id === id);

  const handleSave = async () => {
    await settings.saveAll();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.2 }}
      className="h-full p-6 overflow-y-auto"
    >
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-hw-text">Settings</h1>
            <p className="text-sm text-hw-text-secondary mt-1">Configure your AI workforce</p>
          </div>
          <button
            onClick={handleSave}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
              saved
                ? 'bg-hw-success/20 text-hw-success'
                : 'bg-hw-accent text-white hover:bg-hw-accent-hover'
            )}
          >
            {saved ? <Check size={16} /> : <Save size={16} />}
            {saved ? 'Saved' : 'Save'}
          </button>
        </div>

        <section className="space-y-4">
          <h2 className="text-sm font-medium text-hw-text-secondary uppercase tracking-wider">API Configuration</h2>
          <div className="bg-hw-surface border border-hw-border rounded-xl p-5 space-y-4">
            <div>
              <label className="text-sm text-hw-text mb-1.5 block">OpenRouter API Key</label>
              <div className="flex items-center gap-2">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={settings.apiKey}
                  onChange={(e) => settings.setApiKey(e.target.value)}
                  placeholder="sk-or-..."
                  className="flex-1 bg-hw-bg border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text placeholder:text-hw-text-tertiary outline-none focus:border-hw-accent transition-colors"
                />
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="p-2 text-hw-text-tertiary hover:text-hw-text transition-colors"
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm text-hw-text mb-1.5 block">Default Model</label>
              <select
                value={settings.defaultModel}
                onChange={(e) => settings.setDefaultModel(e.target.value)}
                className="w-full bg-hw-bg border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text outline-none focus:border-hw-accent transition-colors"
              >
                {MODELS.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-medium text-hw-text-secondary uppercase tracking-wider">Security</h2>
          <div className="bg-hw-surface border border-hw-border rounded-xl p-5">
            <div className="grid grid-cols-2 gap-3">
              {TIERS.map((t) => (
                <button
                  key={t.tier}
                  onClick={() => settings.setSecurityTier(t.tier)}
                  className={cn(
                    'p-4 rounded-lg border text-left transition-all',
                    settings.securityTier === t.tier
                      ? 'border-hw-accent bg-hw-accent/5'
                      : 'border-hw-border hover:border-hw-accent/50'
                  )}
                >
                  <div className="text-sm font-medium text-hw-text">{t.label}</div>
                  <div className="text-xs text-hw-text-tertiary mt-1">{t.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-medium text-hw-text-secondary uppercase tracking-wider">Budget Limits</h2>
          <div className="bg-hw-surface border border-hw-border rounded-xl p-5 space-y-4">
            {[
              { label: 'Daily Budget', type: 'daily' as const, value: settings.dailyBudget },
              { label: 'Per-Task Budget', type: 'perTask' as const, value: settings.perTaskBudget },
              { label: 'Monthly Budget', type: 'monthly' as const, value: settings.monthlyBudget },
            ].map((b) => (
              <div key={b.type}>
                <label className="text-sm text-hw-text mb-1.5 block">{b.label}</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-hw-text-tertiary">$</span>
                  <input
                    type="number"
                    step="0.01"
                    value={b.value}
                    onChange={(e) => settings.setBudget(b.type, parseFloat(e.target.value) || 0)}
                    className="flex-1 bg-hw-bg border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text outline-none focus:border-hw-accent transition-colors"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-medium text-hw-text-secondary uppercase tracking-wider">Voice</h2>
          <div className="bg-hw-surface border border-hw-border rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mic size={16} className="text-hw-text-secondary" />
                <div>
                  <p className="text-sm text-hw-text">Voice Mode</p>
                  <p className="text-xs text-hw-text-tertiary">Enable voice input and auto-speak responses</p>
                </div>
              </div>
              <button
                onClick={() => settings.setVoiceEnabled(!settings.voiceEnabled)}
                className={cn(
                  'w-10 h-5 rounded-full transition-colors relative',
                  settings.voiceEnabled ? 'bg-hw-accent' : 'bg-hw-bg-tertiary'
                )}
              >
                <div className={cn(
                  'absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform',
                  settings.voiceEnabled ? 'translate-x-5' : 'translate-x-0.5'
                )} />
              </button>
            </div>

            <div>
              <label className="text-sm text-hw-text mb-1.5 block flex items-center gap-2">
                <Volume2 size={14} className="text-hw-text-tertiary" />
                TTS Voice
              </label>
              <select
                value={settings.ttsVoice ?? 'alloy'}
                onChange={(e) => settings.setTtsVoice(e.target.value)}
                className="w-full bg-hw-bg border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text outline-none focus:border-hw-accent transition-colors"
              >
                {['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'].map((v) => (
                  <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm text-hw-text mb-1.5 block">STT Provider</label>
              <select
                value={settings.sttProvider ?? 'browser'}
                onChange={(e) => settings.setSttProvider(e.target.value)}
                className="w-full bg-hw-bg border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text outline-none focus:border-hw-accent transition-colors"
              >
                <option value="browser">Browser Native (Free)</option>
                <option value="whisper">OpenAI Whisper API</option>
              </select>
            </div>

            <div>
              <label className="text-sm text-hw-text mb-1.5 block">Language</label>
              <select
                value={settings.voiceLanguage ?? 'en-US'}
                onChange={(e) => settings.setVoiceLanguage(e.target.value)}
                className="w-full bg-hw-bg border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text outline-none focus:border-hw-accent transition-colors"
              >
                {[
                  { code: 'en-US', label: 'English (US)' },
                  { code: 'en-GB', label: 'English (UK)' },
                  { code: 'es-ES', label: 'Spanish' },
                  { code: 'fr-FR', label: 'French' },
                  { code: 'de-DE', label: 'German' },
                  { code: 'ja-JP', label: 'Japanese' },
                  { code: 'zh-CN', label: 'Chinese (Simplified)' },
                  { code: 'hi-IN', label: 'Hindi' },
                ].map((lang) => (
                  <option key={lang.code} value={lang.code}>{lang.label}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-hw-text-secondary uppercase tracking-wider">MCP Servers</h2>
            <button
              onClick={() => setShowAddServer(!showAddServer)}
              className="flex items-center gap-1.5 text-xs text-hw-accent hover:text-hw-accent-hover transition-colors"
            >
              <Plus size={14} />
              Add Server
            </button>
          </div>

          {showAddServer && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-hw-surface border border-hw-border rounded-xl p-5 space-y-3"
            >
              <div>
                <label className="text-sm text-hw-text mb-1.5 block">Server Name</label>
                <input
                  type="text"
                  value={newServerName}
                  onChange={(e) => setNewServerName(e.target.value)}
                  placeholder="My MCP Server"
                  className="w-full bg-hw-bg border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text placeholder:text-hw-text-tertiary outline-none focus:border-hw-accent transition-colors"
                />
              </div>
              <div>
                <label className="text-sm text-hw-text mb-1.5 block">Server URL</label>
                <input
                  type="text"
                  value={newServerUrl}
                  onChange={(e) => setNewServerUrl(e.target.value)}
                  placeholder="https://your-mcp-server.com/mcp"
                  className="w-full bg-hw-bg border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text placeholder:text-hw-text-tertiary outline-none focus:border-hw-accent transition-colors"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowAddServer(false)}
                  className="px-3 py-1.5 text-sm text-hw-text-secondary hover:text-hw-text transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddServer}
                  disabled={!newServerName || !newServerUrl}
                  className="px-3 py-1.5 bg-hw-accent text-white text-sm rounded-lg hover:bg-hw-accent-hover disabled:opacity-50 transition-all"
                >
                  Add Server
                </button>
              </div>
            </motion.div>
          )}

          <div className="space-y-3">
            {mcpServers.length === 0 && !showAddServer && (
              <div className="bg-hw-surface border border-hw-border rounded-xl p-6 text-center">
                <Server size={24} className="text-hw-text-tertiary mx-auto mb-2" />
                <p className="text-sm text-hw-text-tertiary">No MCP servers configured.</p>
                <p className="text-xs text-hw-text-tertiary mt-1">Add Composio or a custom MCP server to connect to 78+ apps.</p>
              </div>
            )}

            {mcpServers.map((server) => {
              const status = getServerStatus(server.id);
              const isConnected = status?.status === 'connected';
              const isConnecting = status?.status === 'connecting';
              return (
                <div key={server.id} className="bg-hw-surface border border-hw-border rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        'w-2 h-2 rounded-full',
                        isConnected ? 'bg-hw-success' : isConnecting ? 'bg-hw-warning animate-pulse' : 'bg-hw-text-tertiary'
                      )} />
                      <div>
                        <div className="text-sm font-medium text-hw-text flex items-center gap-2">
                          {server.name}
                          {server.is_builtin === 1 && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-hw-accent/10 text-hw-accent rounded">Built-in</span>
                          )}
                        </div>
                        <div className="text-xs text-hw-text-tertiary">
                          {server.url ?? 'stdio'} {status ? `· ${status.tools} tools` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isConnected ? (
                        <button
                          onClick={() => handleDisconnectServer(server.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-hw-text-secondary hover:text-hw-error border border-hw-border rounded-lg transition-colors"
                        >
                          <PlugZap size={12} />
                          Disconnect
                        </button>
                      ) : (
                        <button
                          onClick={() => handleConnectServer(server.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-white bg-hw-accent hover:bg-hw-accent-hover rounded-lg transition-colors"
                        >
                          <Plug size={12} />
                          Connect
                        </button>
                      )}
                      {server.is_builtin === 0 && (
                        <button
                          onClick={() => handleRemoveServer(server.id)}
                          aria-label="Remove server"
                          className="p-1.5 text-hw-text-tertiary hover:text-hw-error transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  {status?.error && (
                    <div className="mt-2 text-xs text-hw-error bg-hw-error/10 rounded-lg px-3 py-1.5">
                      {status.error}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bg-hw-surface border border-hw-border rounded-xl p-4">
            <div className="flex items-center gap-3">
              <ExternalLink size={16} className="text-hw-accent" />
              <div>
                <p className="text-sm text-hw-text">Connect to 78+ apps via Composio</p>
                <p className="text-xs text-hw-text-tertiary">Gmail, Slack, GitHub, Jira, Notion, Shopify, Stripe, and more. Free to start.</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
