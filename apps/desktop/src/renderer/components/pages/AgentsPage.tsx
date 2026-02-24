import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  X,
  Pencil,
  Trash2,
  Bot,
  Shield,
  DollarSign,
  Globe,
  Terminal,
  HardDrive,
  Monitor,
  Server,
  Tag,
  AlertTriangle,
  Users,
  ArrowRight,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAgentsStore, type AgentConfig } from '../../stores/agents-store';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

const panelVariants = {
  hidden: { x: '100%', opacity: 0 },
  visible: { x: 0, opacity: 1 },
  exit: { x: '100%', opacity: 0 },
};

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const OPERATORS = [
  { id: 'filesystem', label: 'Filesystem', icon: HardDrive },
  { id: 'browser', label: 'Browser', icon: Globe },
  { id: 'shell', label: 'Shell', icon: Terminal },
  { id: 'mcp', label: 'MCP', icon: Server },
  { id: 'computer', label: 'Computer', icon: Monitor },
] as const;

const TIERS: Array<{ tier: 0 | 1 | 2 | 3; label: string; color: string }> = [
  { tier: 0, label: 'Read Only', color: 'text-hw-text-tertiary' },
  { tier: 1, label: 'Guided', color: 'text-blue-400' },
  { tier: 2, label: 'Scoped', color: 'text-hw-warning' },
  { tier: 3, label: 'Autonomous', color: 'text-hw-error' },
];

const DEFAULT_AVATARS = ['🤖', '🧠', '⚡', '🔮', '🛡️', '🎯', '🚀', '💎', '🔧', '📊'];

interface FormState {
  name: string;
  description: string;
  avatar: string;
  operators: string[];
  skills: string[];
  securityTier: 0 | 1 | 2 | 3;
  budgetPerTask: number;
}

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  avatar: '🤖',
  operators: [],
  skills: [],
  securityTier: 1,
  budgetPerTask: 1.0,
};

function tierBadgeClasses(tier: 0 | 1 | 2 | 3): string {
  switch (tier) {
    case 0: return 'bg-hw-text-tertiary/10 text-hw-text-tertiary';
    case 1: return 'bg-blue-400/10 text-blue-400';
    case 2: return 'bg-hw-warning/10 text-hw-warning';
    case 3: return 'bg-hw-error/10 text-hw-error';
  }
}

function AgentCard({
  agent,
  onEdit,
  onDelete,
}: {
  agent: AgentConfig;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -2, boxShadow: '0 8px 30px -12px rgba(108, 92, 231, 0.15)' }}
      transition={{ duration: 0.15 }}
      className="bg-hw-surface border border-hw-border rounded-xl p-5 flex flex-col gap-4 group"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl leading-none select-none">{agent.avatar}</span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-hw-text truncate">{agent.name}</h3>
            <p className="text-xs text-hw-text-tertiary mt-0.5 line-clamp-1">{agent.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onEdit}
            aria-label="Edit agent"
            className="p-1.5 rounded-md text-hw-text-tertiary hover:text-hw-text hover:bg-hw-surface-hover transition-colors"
          >
            <Pencil size={14} />
          </button>
          {confirmDelete ? (
            <button
              onClick={() => { onDelete(); setConfirmDelete(false); }}
              aria-label="Confirm delete agent"
              className="p-1.5 rounded-md text-hw-error bg-hw-error/10 hover:bg-hw-error/20 transition-colors"
            >
              <AlertTriangle size={14} />
            </button>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              onBlur={() => setTimeout(() => setConfirmDelete(false), 150)}
              aria-label="Delete agent"
              className="p-1.5 rounded-md text-hw-text-tertiary hover:text-hw-error hover:bg-hw-error/10 transition-colors"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {agent.operators.map((op) => {
          const def = OPERATORS.find((o) => o.id === op);
          const Icon = def?.icon ?? Server;
          return (
            <span
              key={op}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-hw-accent/8 text-hw-accent text-[11px] font-medium"
            >
              <Icon size={11} />
              {def?.label ?? op}
            </span>
          );
        })}
      </div>

      <div className="flex items-center justify-between mt-auto pt-2 border-t border-hw-border/50">
        <span className={cn('inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md', tierBadgeClasses(agent.securityTier))}>
          <Shield size={11} />
          Tier {agent.securityTier}
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-hw-success px-2 py-0.5 rounded-md bg-hw-success/8">
          <DollarSign size={11} />
          {agent.budgetPerTask.toFixed(2)}/task
        </span>
      </div>
    </motion.div>
  );
}

function EmptyState({ onCreateNew }: { onCreateNew: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1, duration: 0.3 }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="w-16 h-16 rounded-2xl bg-hw-accent/10 flex items-center justify-center mb-5">
        <Bot size={28} className="text-hw-accent" />
      </div>
      <h2 className="text-lg font-semibold text-hw-text">No agents yet</h2>
      <p className="text-sm text-hw-text-tertiary mt-1.5 max-w-xs">
        Create your first AI agent to start automating tasks. Each agent can be configured with unique skills and permissions.
      </p>
      <button
        onClick={onCreateNew}
        className="mt-6 flex items-center gap-2 px-4 py-2 rounded-lg bg-hw-accent text-white text-sm font-medium hover:bg-hw-accent-hover transition-colors"
      >
        <Plus size={16} />
        Create Agent
      </button>
    </motion.div>
  );
}

function SlidePanel({
  open,
  onClose,
  title,
  form,
  setForm,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  onSubmit: () => void;
}) {
  const [skillInput, setSkillInput] = useState('');

  const toggleOperator = (id: string) => {
    setForm((prev) => ({
      ...prev,
      operators: prev.operators.includes(id)
        ? prev.operators.filter((o) => o !== id)
        : [...prev.operators, id],
    }));
  };

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !form.skills.includes(trimmed)) {
      setForm((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    }
    setSkillInput('');
  };

  const removeSkill = (skill: string) => {
    setForm((prev) => ({ ...prev, skills: prev.skills.filter((s) => s !== skill) }));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSkill();
    }
  };

  const isValid = form.name.trim().length > 0;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/40 z-40"
            onClick={onClose}
          />
          <motion.div
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-hw-bg border-l border-hw-border z-50 flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-hw-border shrink-0">
              <h2 className="text-base font-semibold text-hw-text">{title}</h2>
              <button
                onClick={onClose}
                aria-label="Close panel"
                className="p-1.5 rounded-md text-hw-text-tertiary hover:text-hw-text hover:bg-hw-surface transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Avatar */}
              <div>
                <label className="text-xs font-medium text-hw-text-secondary uppercase tracking-wider mb-2 block">Avatar</label>
                <div className="flex flex-wrap gap-2">
                  {DEFAULT_AVATARS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => setForm((p) => ({ ...p, avatar: emoji }))}
                      className={cn(
                        'w-9 h-9 rounded-lg text-lg flex items-center justify-center transition-all border',
                        form.avatar === emoji
                          ? 'border-hw-accent bg-hw-accent/10 scale-110'
                          : 'border-hw-border bg-hw-surface hover:border-hw-accent/50'
                      )}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="text-xs font-medium text-hw-text-secondary uppercase tracking-wider mb-1.5 block">Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Email Triage Bot"
                  className="w-full bg-hw-surface border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text placeholder:text-hw-text-tertiary outline-none focus:border-hw-accent transition-colors"
                />
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-medium text-hw-text-secondary uppercase tracking-wider mb-1.5 block">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="What does this agent do?"
                  className="w-full bg-hw-surface border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text placeholder:text-hw-text-tertiary outline-none focus:border-hw-accent transition-colors resize-none"
                />
              </div>

              {/* Operators */}
              <div>
                <label className="text-xs font-medium text-hw-text-secondary uppercase tracking-wider mb-2 block">Operators</label>
                <div className="grid grid-cols-2 gap-2">
                  {OPERATORS.map((op) => {
                    const active = form.operators.includes(op.id);
                    return (
                      <button
                        key={op.id}
                        onClick={() => toggleOperator(op.id)}
                        className={cn(
                          'flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm transition-all text-left',
                          active
                            ? 'border-hw-accent bg-hw-accent/8 text-hw-accent'
                            : 'border-hw-border bg-hw-surface text-hw-text-secondary hover:border-hw-accent/50'
                        )}
                      >
                        <op.icon size={15} />
                        {op.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Skills */}
              <div>
                <label className="text-xs font-medium text-hw-text-secondary uppercase tracking-wider mb-1.5 block">Skills</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type a skill and press Enter"
                    className="flex-1 bg-hw-surface border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text placeholder:text-hw-text-tertiary outline-none focus:border-hw-accent transition-colors"
                  />
                  <button
                    onClick={addSkill}
                    aria-label="Add skill"
                    className="p-2 rounded-lg border border-hw-border text-hw-text-tertiary hover:text-hw-accent hover:border-hw-accent/50 transition-colors"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                {form.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {form.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-hw-accent/8 text-hw-accent text-xs font-medium"
                      >
                        <Tag size={10} />
                        {skill}
                        <button
                          onClick={() => removeSkill(skill)}
                          aria-label={`Remove ${skill}`}
                          className="ml-0.5 hover:text-hw-error transition-colors"
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Security Tier */}
              <div>
                <label className="text-xs font-medium text-hw-text-secondary uppercase tracking-wider mb-2 block">Security Tier</label>
                <div className="grid grid-cols-2 gap-2">
                  {TIERS.map((t) => (
                    <button
                      key={t.tier}
                      onClick={() => setForm((p) => ({ ...p, securityTier: t.tier }))}
                      className={cn(
                        'px-3 py-2.5 rounded-lg border text-left transition-all',
                        form.securityTier === t.tier
                          ? 'border-hw-accent bg-hw-accent/5'
                          : 'border-hw-border bg-hw-surface hover:border-hw-accent/50'
                      )}
                    >
                      <div className={cn('text-sm font-medium', t.color)}>Tier {t.tier}</div>
                      <div className="text-[11px] text-hw-text-tertiary mt-0.5">{t.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Budget */}
              <div>
                <label className="text-xs font-medium text-hw-text-secondary uppercase tracking-wider mb-1.5 block">Budget per Task</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-hw-text-tertiary">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.budgetPerTask}
                    onChange={(e) => setForm((p) => ({ ...p, budgetPerTask: parseFloat(e.target.value) || 0 }))}
                    aria-label="Budget per task in dollars"
                    className="flex-1 bg-hw-surface border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text outline-none focus:border-hw-accent transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-hw-border shrink-0 flex items-center gap-3">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-2.5 rounded-lg border border-hw-border text-sm font-medium text-hw-text-secondary hover:text-hw-text hover:bg-hw-surface transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={onSubmit}
                disabled={!isValid}
                className={cn(
                  'flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all',
                  isValid
                    ? 'bg-hw-accent text-white hover:bg-hw-accent-hover'
                    : 'bg-hw-surface text-hw-text-tertiary border border-hw-border cursor-not-allowed'
                )}
              >
                {title.startsWith('Edit') ? 'Save Changes' : 'Create Agent'}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function TeamView({ agents }: { agents: AgentConfig[] }) {
  if (agents.length < 2) {
    return (
      <div className="bg-hw-surface border border-hw-border rounded-xl p-8 text-center">
        <Users size={24} className="text-hw-text-tertiary mx-auto mb-2" />
        <p className="text-sm text-hw-text-tertiary">Add at least 2 agents to see delegation relationships</p>
      </div>
    );
  }

  return (
    <div className="bg-hw-surface border border-hw-border rounded-xl p-6">
      <h3 className="text-sm font-medium text-hw-text mb-4 flex items-center gap-2">
        <Users size={16} className="text-hw-accent" /> Agent Delegation Map
      </h3>
      <div className="space-y-3">
        {agents.map((agent) => {
          const canDelegateTo = agents.filter((a) => a.id !== agent.id);
          return (
            <div key={agent.id} className="flex items-center gap-3 py-2 border-b border-hw-border/30 last:border-0">
              <div className="flex items-center gap-2 w-40 shrink-0">
                <span className="text-lg">{agent.avatar}</span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-hw-text truncate">{agent.name}</p>
                  <p className="text-[10px] text-hw-text-tertiary">Tier {agent.securityTier}</p>
                </div>
              </div>
              <ArrowRight size={14} className="text-hw-text-tertiary shrink-0" />
              <div className="flex flex-wrap gap-1.5">
                {canDelegateTo.map((target) => (
                  <span key={target.id} className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-hw-accent/8 text-hw-accent">
                    {target.avatar} {target.name}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[10px] text-hw-text-tertiary mt-3">
        Agents can delegate tasks to specialists. Child agents inherit the parent's security tier ceiling.
      </p>
    </div>
  );
}

export function AgentsPage() {
  const { agents, addAgent, updateAgent, removeAgent } = useAgentsStore();
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [showTeamView, setShowTeamView] = useState(false);

  const openCreate = useCallback(() => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setPanelOpen(true);
  }, []);

  const openEdit = useCallback((agent: AgentConfig) => {
    setEditingId(agent.id);
    setForm({
      name: agent.name,
      description: agent.description,
      avatar: agent.avatar,
      operators: [...agent.operators],
      skills: [...agent.skills],
      securityTier: agent.securityTier,
      budgetPerTask: agent.budgetPerTask,
    });
    setPanelOpen(true);
  }, []);

  const closePanel = useCallback(() => {
    setPanelOpen(false);
    setEditingId(null);
  }, []);

  const handleSubmit = useCallback(() => {
    if (!form.name.trim()) return;
    const now = Date.now();

    if (editingId) {
      updateAgent(editingId, {
        name: form.name.trim(),
        description: form.description.trim(),
        avatar: form.avatar,
        operators: form.operators,
        skills: form.skills,
        securityTier: form.securityTier,
        budgetPerTask: form.budgetPerTask,
      });
    } else {
      addAgent({
        id: crypto.randomUUID(),
        name: form.name.trim(),
        description: form.description.trim(),
        avatar: form.avatar,
        operators: form.operators,
        mcpServers: [],
        skills: form.skills,
        securityTier: form.securityTier,
        budgetPerTask: form.budgetPerTask,
        triggers: [],
        createdAt: now,
        updatedAt: now,
      });
    }

    closePanel();
  }, [form, editingId, addAgent, updateAgent, closePanel]);

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.2 }}
      className="h-full p-6 overflow-y-auto"
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-hw-text">Agents</h1>
            <p className="text-sm text-hw-text-secondary mt-1">
              {agents.length > 0
                ? `${agents.length} agent${agents.length === 1 ? '' : 's'} configured`
                : 'Build and manage your AI workforce'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {agents.length > 1 && (
              <button
                onClick={() => setShowTeamView(!showTeamView)}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  showTeamView ? 'bg-hw-accent/10 text-hw-accent' : 'bg-hw-surface text-hw-text-secondary hover:text-hw-text'
                )}
              >
                <Users size={16} />
                Team
              </button>
            )}
            {agents.length > 0 && (
              <button
                onClick={openCreate}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-hw-accent text-white text-sm font-medium hover:bg-hw-accent-hover transition-colors"
              >
                <Plus size={16} />
                New Agent
              </button>
            )}
          </div>
        </div>

        {showTeamView && agents.length > 1 && <TeamView agents={agents} />}

        {agents.length === 0 ? (
          <EmptyState onCreateNew={openCreate} />
        ) : (
          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AnimatePresence mode="popLayout">
              {agents.map((agent) => (
                <AgentCard
                  key={agent.id}
                  agent={agent}
                  onEdit={() => openEdit(agent)}
                  onDelete={() => removeAgent(agent.id)}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <SlidePanel
        open={panelOpen}
        onClose={closePanel}
        title={editingId ? 'Edit Agent' : 'New Agent'}
        form={form}
        setForm={setForm}
        onSubmit={handleSubmit}
      />
    </motion.div>
  );
}
