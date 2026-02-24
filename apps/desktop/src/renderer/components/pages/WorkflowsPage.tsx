import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  useWorkflowStore,
  type Workflow,
  type WorkflowNode,
} from '../../stores/workflow-store';
import {
  ArrowLeft, Plus, Play, Save, Trash2, X, Link2,
  GitBranch, Zap, Cpu, Sparkles, Clock, Download,
  Mail, Newspaper, FolderTree, Receipt, Share2,
  GitPullRequest, Mic, Target, Calendar, Wallet,
  Headphones, Activity, Package,
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  nodes: WorkflowNode[];
  edges: { id: string; from: string; to: string; label?: string }[];
}

const TEMPLATE_ICONS: Record<string, React.ReactNode> = {
  mail: <Mail size={18} />,
  newspaper: <Newspaper size={18} />,
  'folder-tree': <FolderTree size={18} />,
  receipt: <Receipt size={18} />,
  'share-2': <Share2 size={18} />,
  'git-pull-request': <GitPullRequest size={18} />,
  mic: <Mic size={18} />,
  target: <Target size={18} />,
  calendar: <Calendar size={18} />,
  wallet: <Wallet size={18} />,
  headphones: <Headphones size={18} />,
  activity: <Activity size={18} />,
};

const CATEGORY_COLORS: Record<string, string> = {
  productivity: 'bg-blue-500/10 text-blue-400',
  files: 'bg-green-500/10 text-green-400',
  finance: 'bg-amber-500/10 text-amber-400',
  marketing: 'bg-pink-500/10 text-pink-400',
  devops: 'bg-purple-500/10 text-purple-400',
  sales: 'bg-orange-500/10 text-orange-400',
  support: 'bg-cyan-500/10 text-cyan-400',
};

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

const NODE_W = 180;
const NODE_H = 64;

const NODE_TYPES: Record<
  WorkflowNode['type'],
  { color: string; bg: string; border: string; stroke: string; icon: typeof Zap; label: string }
> = {
  trigger: { color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30', stroke: '#3b82f6', icon: Zap, label: 'Trigger' },
  operator: { color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30', stroke: '#a855f7', icon: Cpu, label: 'Operator' },
  condition: { color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30', stroke: '#f59e0b', icon: GitBranch, label: 'Condition' },
  skill: { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', stroke: '#10b981', icon: Sparkles, label: 'Skill' },
};

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60_000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/* ── Workflow List ──────────────────────────────────────── */

function WorkflowCard({ workflow, onClick }: { workflow: Workflow; onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ y: -2, boxShadow: '0 8px 30px -12px rgba(108, 92, 231, 0.2)' }}
      onClick={onClick}
      className="w-full text-left bg-hw-surface border border-hw-border rounded-xl p-5 transition-colors hover:border-hw-accent/30"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 rounded-lg bg-hw-accent/10">
          <GitBranch size={18} className="text-hw-accent" />
        </div>
        <div className="flex items-center gap-1.5 text-xs text-hw-text-tertiary">
          <Clock size={12} />
          {timeAgo(workflow.updatedAt)}
        </div>
      </div>
      <h3 className="text-sm font-medium text-hw-text mb-1">{workflow.name}</h3>
      <p className="text-xs text-hw-text-tertiary line-clamp-2 mb-3">
        {workflow.description || 'No description'}
      </p>
      <div className="flex items-center gap-3 text-[11px] text-hw-text-secondary">
        <span>{workflow.nodes.length} node{workflow.nodes.length !== 1 ? 's' : ''}</span>
        <span className="text-hw-text-tertiary">·</span>
        <span>{workflow.edges.length} connection{workflow.edges.length !== 1 ? 's' : ''}</span>
      </div>
    </motion.button>
  );
}

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center py-20">
      <div className="relative mb-6">
        <div className="w-16 h-16 rounded-2xl bg-hw-accent/10 flex items-center justify-center">
          <GitBranch size={28} className="text-hw-accent" />
        </div>
        <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-hw-accent/20 flex items-center justify-center">
          <Plus size={12} className="text-hw-accent" />
        </div>
      </div>
      <h2 className="text-lg font-medium text-hw-text mb-1">No workflows yet</h2>
      <p className="text-sm text-hw-text-secondary max-w-xs mb-6">
        Create your first workflow to automate tasks with visual pipelines.
      </p>
      <button
        onClick={onNew}
        className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-hw-accent text-white text-sm font-medium hover:bg-hw-accent-hover transition-colors"
      >
        <Plus size={16} />
        New Workflow
      </button>
    </div>
  );
}

/* ── Canvas Components ─────────────────────────────────── */

function CanvasNode({
  node,
  selected,
  onClick,
}: {
  node: WorkflowNode;
  selected: boolean;
  onClick: () => void;
}) {
  const cfg = NODE_TYPES[node.type];
  const Icon = cfg.icon;

  return (
    <motion.button
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.03 }}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      style={{ left: node.position.x, top: node.position.y, width: NODE_W, height: NODE_H }}
      className={cn(
        'absolute flex items-center gap-3 px-4 rounded-xl border backdrop-blur-sm transition-shadow',
        cfg.bg,
        selected ? 'border-hw-accent ring-2 ring-hw-accent/40' : cfg.border,
        'hover:shadow-lg hover:shadow-black/20',
      )}
    >
      <Icon size={18} className={cfg.color} />
      <div className="text-left min-w-0 flex-1">
        <div className="text-xs font-medium text-hw-text truncate">{node.label}</div>
        <div className={cn('text-[10px]', cfg.color)}>{cfg.label}</div>
      </div>
    </motion.button>
  );
}

function CanvasEdges({ workflow }: { workflow: Workflow }) {
  const nodeMap = new Map(workflow.nodes.map((n) => [n.id, n]));

  return (
    <>
      <defs>
        <marker id="edge-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
          <path d="M0,0 L8,3 L0,6" fill="none" stroke="var(--hw-border)" strokeWidth="1.5" />
        </marker>
      </defs>
      {workflow.edges.map((edge) => {
        const from = nodeMap.get(edge.from);
        const to = nodeMap.get(edge.to);
        if (!from || !to) return null;

        const x1 = from.position.x + NODE_W / 2;
        const y1 = from.position.y + NODE_H;
        const x2 = to.position.x + NODE_W / 2;
        const y2 = to.position.y;
        const midY = (y1 + y2) / 2;

        return (
          <g key={edge.id}>
            <path
              d={`M${x1},${y1} C${x1},${midY} ${x2},${midY} ${x2},${y2}`}
              fill="none"
              stroke="var(--hw-border)"
              strokeWidth="2"
              markerEnd="url(#edge-arrow)"
            />
            {edge.label && (
              <text
                x={(x1 + x2) / 2}
                y={midY - 8}
                textAnchor="middle"
                fill="var(--hw-text-tertiary)"
                fontSize="10"
              >
                {edge.label}
              </text>
            )}
          </g>
        );
      })}
    </>
  );
}

/* ── Node Detail Panel ─────────────────────────────────── */

function NodeDetailPanel({
  node,
  workflowId,
  onClose,
}: {
  node: WorkflowNode;
  workflowId: string;
  onClose: () => void;
}) {
  const store = useWorkflowStore();
  const workflow = store.workflows.find((w) => w.id === workflowId);
  const nodes = workflow?.nodes ?? [];
  const edges = workflow?.edges ?? [];

  const cfg = NODE_TYPES[node.type];
  const Icon = cfg.icon;

  const [label, setLabel] = useState(node.label);
  const [newKey, setNewKey] = useState('');
  const [newVal, setNewVal] = useState('');

  const outgoing = edges.filter((e) => e.from === node.id);
  const connectableNodes = nodes.filter(
    (n) => n.id !== node.id && !outgoing.some((e) => e.to === n.id),
  );

  const saveLabel = () => {
    if (!workflow || label === node.label) return;
    store.updateWorkflow(workflowId, {
      nodes: nodes.map((n) => (n.id === node.id ? { ...n, label } : n)),
    });
  };

  const addConfigEntry = () => {
    if (!workflow || !newKey.trim()) return;
    store.updateWorkflow(workflowId, {
      nodes: nodes.map((n) =>
        n.id === node.id ? { ...n, config: { ...n.config, [newKey]: newVal } } : n,
      ),
    });
    setNewKey('');
    setNewVal('');
  };

  const removeConfigEntry = (key: string) => {
    if (!workflow) return;
    const next = { ...node.config };
    delete next[key];
    store.updateWorkflow(workflowId, {
      nodes: nodes.map((n) => (n.id === node.id ? { ...n, config: next } : n)),
    });
  };

  const handleConnect = (targetId: string) => {
    if (!targetId) return;
    store.addEdge(workflowId, { id: uid(), from: node.id, to: targetId });
  };

  const handleDelete = () => {
    store.removeNode(workflowId, node.id);
    onClose();
  };

  return (
    <motion.div
      initial={{ x: 20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 20, opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="w-72 border-l border-hw-border bg-hw-bg-secondary flex flex-col flex-shrink-0 overflow-y-auto"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-hw-border">
        <div className="flex items-center gap-2">
          <Icon size={16} className={cfg.color} />
          <span className={cn('text-xs font-medium', cfg.color)}>{cfg.label}</span>
        </div>
        <button
          onClick={onClose}
          aria-label="Close panel"
          className="p-1 rounded-md text-hw-text-tertiary hover:text-hw-text hover:bg-hw-surface transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      <div className="p-4 space-y-5 flex-1">
        {/* Label */}
        <div>
          <label className="text-[11px] text-hw-text-tertiary uppercase tracking-wider mb-1.5 block">
            Label
          </label>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={saveLabel}
            onKeyDown={(e) => e.key === 'Enter' && saveLabel()}
            className="w-full bg-hw-surface border border-hw-border rounded-lg px-3 py-2 text-sm text-hw-text outline-none focus:border-hw-accent transition-colors"
          />
        </div>

        {/* Config */}
        <div>
          <label className="text-[11px] text-hw-text-tertiary uppercase tracking-wider mb-1.5 block">
            Configuration
          </label>
          <div className="space-y-2">
            {Object.entries(node.config).map(([key, val]) => (
              <div
                key={key}
                className="flex items-center gap-2 bg-hw-surface rounded-lg px-3 py-2 border border-hw-border"
              >
                <span className="text-xs text-hw-text-secondary font-mono flex-1 truncate">{key}</span>
                <span className="text-xs text-hw-text-tertiary font-mono truncate max-w-[80px]">
                  {String(val)}
                </span>
                <button
                  onClick={() => removeConfigEntry(key)}
                  aria-label={`Remove ${key}`}
                  className="p-0.5 text-hw-text-tertiary hover:text-hw-error transition-colors flex-shrink-0"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="Key"
                className="flex-1 min-w-0 bg-hw-surface border border-hw-border rounded-lg px-2.5 py-1.5 text-xs text-hw-text placeholder:text-hw-text-tertiary outline-none focus:border-hw-accent transition-colors"
              />
              <input
                value={newVal}
                onChange={(e) => setNewVal(e.target.value)}
                placeholder="Value"
                onKeyDown={(e) => e.key === 'Enter' && addConfigEntry()}
                className="flex-1 min-w-0 bg-hw-surface border border-hw-border rounded-lg px-2.5 py-1.5 text-xs text-hw-text placeholder:text-hw-text-tertiary outline-none focus:border-hw-accent transition-colors"
              />
              <button
                onClick={addConfigEntry}
                disabled={!newKey.trim()}
                aria-label="Add config entry"
                className="p-1.5 rounded-lg bg-hw-surface border border-hw-border text-hw-text-secondary hover:text-hw-accent hover:border-hw-accent/50 transition-colors disabled:opacity-40 flex-shrink-0"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Connections */}
        <div>
          <label className="text-[11px] text-hw-text-tertiary uppercase tracking-wider mb-1.5 block">
            Connections
          </label>
          <div className="space-y-2">
            {outgoing.map((edge) => {
              const target = nodes.find((n) => n.id === edge.to);
              return (
                <div
                  key={edge.id}
                  className="flex items-center gap-2 bg-hw-surface rounded-lg px-3 py-2 border border-hw-border"
                >
                  <Link2 size={12} className="text-hw-text-tertiary flex-shrink-0" />
                  <span className="text-xs text-hw-text-secondary flex-1 truncate">
                    {target?.label ?? 'Unknown'}
                  </span>
                  <button
                    onClick={() => store.removeEdge(workflowId, edge.id)}
                    aria-label="Remove connection"
                    className="p-0.5 text-hw-text-tertiary hover:text-hw-error transition-colors flex-shrink-0"
                  >
                    <X size={12} />
                  </button>
                </div>
              );
            })}
            {connectableNodes.length > 0 && (
              <select
                value=""
                onChange={(e) => handleConnect(e.target.value)}
                aria-label="Connect to node"
                className="w-full bg-hw-surface border border-hw-border rounded-lg px-2.5 py-1.5 text-xs text-hw-text-secondary outline-none focus:border-hw-accent transition-colors"
              >
                <option value="" disabled>Connect to…</option>
                {connectableNodes.map((n) => (
                  <option key={n.id} value={n.id}>{n.label}</option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Delete */}
      <div className="p-4 border-t border-hw-border">
        <button
          onClick={handleDelete}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-hw-error hover:bg-hw-error/10 transition-colors"
        >
          <Trash2 size={14} />
          Delete Node
        </button>
      </div>
    </motion.div>
  );
}

/* ── Add Node Panel ────────────────────────────────────── */

function AddNodePanel({
  workflowId,
  nodeCount,
}: {
  workflowId: string;
  nodeCount: number;
}) {
  const addNode = useWorkflowStore((s) => s.addNode);

  const handleAdd = (type: WorkflowNode['type']) => {
    const cfg = NODE_TYPES[type];
    addNode(workflowId, {
      id: uid(),
      type,
      label: `${cfg.label} ${nodeCount + 1}`,
      config: {},
      position: {
        x: 240,
        y: 80 + nodeCount * (NODE_H + 50),
      },
    });
  };

  return (
    <div className="w-56 border-l border-hw-border bg-hw-bg-secondary flex-shrink-0 overflow-y-auto">
      <div className="px-4 py-3 border-b border-hw-border">
        <h3 className="text-xs font-medium text-hw-text">Add Node</h3>
        <p className="text-[10px] text-hw-text-tertiary mt-0.5">Click to place on canvas</p>
      </div>
      <div className="p-3 space-y-2">
        {(Object.keys(NODE_TYPES) as WorkflowNode['type'][]).map((type) => {
          const cfg = NODE_TYPES[type];
          const Icon = cfg.icon;
          return (
            <motion.button
              key={type}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => handleAdd(type)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-all',
                cfg.bg,
                cfg.border,
                'hover:brightness-125',
              )}
            >
              <Icon size={16} className={cfg.color} />
              <span className="text-xs font-medium text-hw-text">{cfg.label}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/* ── Canvas Editor ─────────────────────────────────────── */

function CanvasEditor({ workflow }: { workflow: Workflow }) {
  const { updateWorkflow, setActiveWorkflow } = useWorkflowStore();
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [name, setName] = useState(workflow.name);

  const selectedNode = workflow.nodes.find((n) => n.id === selectedNodeId) ?? null;

  const canvasW = Math.max(
    800,
    ...workflow.nodes.map((n) => n.position.x + NODE_W + 80),
  );
  const canvasH = Math.max(
    600,
    ...workflow.nodes.map((n) => n.position.y + NODE_H + 80),
  );

  const handleSaveName = useCallback(() => {
    if (name !== workflow.name) {
      updateWorkflow(workflow.id, { name });
    }
  }, [name, workflow.name, workflow.id, updateWorkflow]);

  return (
    <div className="flex h-full flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 py-2.5 border-b border-hw-border bg-hw-bg-secondary/50 flex-shrink-0">
        <button
          onClick={() => setActiveWorkflow(null)}
          aria-label="Back to workflows"
          className="p-1.5 rounded-lg text-hw-text-tertiary hover:text-hw-text hover:bg-hw-surface transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={handleSaveName}
          onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
          aria-label="Workflow name"
          className="flex-1 bg-transparent text-sm font-medium text-hw-text outline-none border-b border-transparent focus:border-hw-accent/50 transition-colors px-1 py-0.5"
        />
        <div className="flex items-center gap-2">
          <button
            onClick={() => updateWorkflow(workflow.id, {})}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-hw-text-secondary border border-hw-border hover:border-hw-accent/50 hover:text-hw-accent transition-colors"
          >
            <Save size={14} /> Save
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-hw-accent hover:bg-hw-accent-hover transition-colors">
            <Play size={14} /> Run
          </button>
        </div>
      </div>

      {/* Canvas + panels */}
      <div className="flex flex-1 overflow-hidden">
        {/* Main canvas */}
        <div
          className="flex-1 overflow-auto bg-hw-bg"
          onClick={() => setSelectedNodeId(null)}
        >
          <div
            className="relative"
            style={{ width: canvasW, height: canvasH, minWidth: '100%', minHeight: '100%' }}
          >
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              <defs>
                <pattern id="canvas-dots" width="24" height="24" patternUnits="userSpaceOnUse">
                  <circle cx="12" cy="12" r="0.7" fill="var(--hw-border)" opacity="0.4" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#canvas-dots)" />
              <CanvasEdges workflow={workflow} />
            </svg>

            {workflow.nodes.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <p className="text-sm text-hw-text-tertiary">
                  Add nodes from the panel on the right
                </p>
              </div>
            )}

            {workflow.nodes.map((node) => (
              <CanvasNode
                key={node.id}
                node={node}
                selected={node.id === selectedNodeId}
                onClick={() => setSelectedNodeId(node.id)}
              />
            ))}
          </div>
        </div>

        {/* Right panel */}
        <AnimatePresence mode="wait">
          {selectedNode ? (
            <NodeDetailPanel
              key={selectedNode.id}
              node={selectedNode}
              workflowId={workflow.id}
              onClose={() => setSelectedNodeId(null)}
            />
          ) : (
            <AddNodePanel
              key="add-panel"
              workflowId={workflow.id}
              nodeCount={workflow.nodes.length}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ── Main Page ─────────────────────────────────────────── */

function TemplateCard({ template, onInstall }: { template: WorkflowTemplate; onInstall: () => void }) {
  const icon = TEMPLATE_ICONS[template.icon] ?? <Package size={18} />;
  const catColor = CATEGORY_COLORS[template.category] ?? 'bg-hw-surface text-hw-text-secondary';

  return (
    <div className="bg-hw-surface border border-hw-border rounded-xl p-5 transition-colors hover:border-hw-accent/30">
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 rounded-lg bg-hw-accent/10 text-hw-accent">{icon}</div>
        <span className={cn('text-[10px] px-2 py-0.5 rounded-full font-medium', catColor)}>
          {template.category}
        </span>
      </div>
      <h3 className="text-sm font-medium text-hw-text mb-1">{template.name}</h3>
      <p className="text-xs text-hw-text-tertiary line-clamp-2 mb-3">{template.description}</p>
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-hw-text-secondary">
          {template.nodes.length} nodes &middot; {template.edges.length} connections
        </span>
        <button
          onClick={onInstall}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-hw-accent border border-hw-accent/30 hover:bg-hw-accent/10 transition-colors"
        >
          <Download size={12} /> Install
        </button>
      </div>
    </div>
  );
}

export function WorkflowsPage() {
  const { workflows, activeWorkflowId, setActiveWorkflow, addWorkflow } = useWorkflowStore();
  const activeWorkflow = workflows.find((w) => w.id === activeWorkflowId) ?? null;
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/assets/templates/index.json');
        if (res.ok) setTemplates(await res.json());
      } catch {
        // Templates are bundled statically; fallback inline
        setTemplates([]);
      }
    })();
  }, []);

  const handleNew = useCallback(() => {
    const id = uid();
    const now = Date.now();
    addWorkflow({ id, name: 'Untitled Workflow', description: '', nodes: [], edges: [], createdAt: now, updatedAt: now });
    setActiveWorkflow(id);
  }, [addWorkflow, setActiveWorkflow]);

  const handleInstallTemplate = useCallback((tpl: WorkflowTemplate) => {
    const id = uid();
    const now = Date.now();
    addWorkflow({
      id,
      name: tpl.name,
      description: tpl.description,
      nodes: tpl.nodes,
      edges: tpl.edges,
      createdAt: now,
      updatedAt: now,
    });
    setActiveWorkflow(id);
  }, [addWorkflow, setActiveWorkflow]);

  if (activeWorkflow) {
    return (
      <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.2 }} className="h-full">
        <CanvasEditor workflow={activeWorkflow} />
      </motion.div>
    );
  }

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.2 }} className="h-full p-6 overflow-y-auto">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-hw-text">Workflows</h1>
            <p className="text-sm text-hw-text-secondary mt-1">Automate tasks with visual pipelines</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowTemplates(!showTemplates)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors',
                showTemplates
                  ? 'bg-hw-accent/10 text-hw-accent border-hw-accent/30'
                  : 'text-hw-text-secondary border-hw-border hover:border-hw-accent/30 hover:text-hw-accent'
              )}
            >
              <Package size={16} /> Templates
            </button>
            <button
              onClick={handleNew}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-hw-accent text-white text-sm font-medium hover:bg-hw-accent-hover transition-colors"
            >
              <Plus size={16} /> New Workflow
            </button>
          </div>
        </div>

        {showTemplates && templates.length > 0 && (
          <div>
            <h2 className="text-sm font-medium text-hw-text mb-3 flex items-center gap-2">
              <Package size={14} className="text-hw-text-secondary" />
              Pre-built Templates
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {templates.map((tpl) => (
                <TemplateCard key={tpl.id} template={tpl} onInstall={() => handleInstallTemplate(tpl)} />
              ))}
            </div>
          </div>
        )}

        {workflows.length === 0 && !showTemplates ? (
          <EmptyState onNew={handleNew} />
        ) : workflows.length > 0 ? (
          <div>
            <h2 className="text-sm font-medium text-hw-text mb-3">Your Workflows</h2>
            <div className="grid grid-cols-2 gap-4">
              {workflows.map((w) => (
                <WorkflowCard key={w.id} workflow={w} onClick={() => setActiveWorkflow(w.id)} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}
