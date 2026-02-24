import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Filter, ChevronDown, ChevronRight, CheckCircle2, XCircle, Clock, Cpu, Download } from 'lucide-react';
import { cn } from '../../lib/utils';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

const OPERATORS = ['all', 'filesystem', 'shell', 'browser', 'mcp', 'computer'];

const OPERATOR_COLORS: Record<string, string> = {
  filesystem: 'bg-blue-500/10 text-blue-400',
  shell: 'bg-orange-500/10 text-orange-400',
  browser: 'bg-green-500/10 text-green-400',
  mcp: 'bg-purple-500/10 text-purple-400',
  computer: 'bg-pink-500/10 text-pink-400',
};

interface AuditEntry {
  id: string;
  agent_id: string;
  run_id: string;
  step_id: string;
  operator: string;
  action: string;
  params: string;
  result: string;
  screenshot_before: string | null;
  screenshot_after: string | null;
  model_used: string | null;
  cost_usd: number | null;
  duration_ms: number;
  timestamp: number;
}

function formatTimestamp(ts: number): string {
  return new Date(ts * 1000).toLocaleString();
}

function AuditRow({ entry }: { entry: AuditEntry }) {
  const [expanded, setExpanded] = useState(false);
  const isSuccess = entry.result === 'success' || entry.result.startsWith('{') || !entry.result.toLowerCase().includes('error');
  const opColor = OPERATOR_COLORS[entry.operator] ?? 'bg-hw-surface text-hw-text-secondary';

  let paramsSummary = '';
  try {
    const p = JSON.parse(entry.params);
    paramsSummary = Object.entries(p).map(([k, v]) => `${k}: ${String(v).slice(0, 40)}`).join(', ');
  } catch {
    paramsSummary = entry.params.slice(0, 80);
  }

  return (
    <div className="border-b border-hw-border-subtle">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-6 py-3 flex items-center gap-3 text-left hover:bg-hw-surface-hover/50 transition-colors"
      >
        <div className="text-hw-text-tertiary">
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </div>
        <div className="w-24 shrink-0">
          <span className={cn('text-[10px] px-2 py-0.5 rounded-full font-medium', opColor)}>
            {entry.operator}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <span className="text-sm text-hw-text">{entry.action}</span>
          <span className="text-xs text-hw-text-tertiary ml-2 truncate">{paramsSummary.slice(0, 60)}</span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {isSuccess ? (
            <CheckCircle2 size={14} className="text-hw-success" />
          ) : (
            <XCircle size={14} className="text-hw-error" />
          )}
          <span className="text-xs text-hw-text-tertiary tabular-nums w-16 text-right">{entry.duration_ms}ms</span>
          {entry.cost_usd != null && entry.cost_usd > 0 && (
            <span className="text-xs text-hw-text-tertiary tabular-nums w-16 text-right">${entry.cost_usd.toFixed(4)}</span>
          )}
          <span className="text-xs text-hw-text-tertiary w-36 text-right">{formatTimestamp(entry.timestamp)}</span>
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-4 pl-14 space-y-3">
              <div>
                <p className="text-[10px] uppercase text-hw-text-tertiary mb-1">Parameters</p>
                <pre className="text-xs text-hw-text-secondary bg-hw-bg rounded-lg p-3 overflow-x-auto max-h-32">
                  {(() => { try { return JSON.stringify(JSON.parse(entry.params), null, 2); } catch { return entry.params; } })()}
                </pre>
              </div>
              <div>
                <p className="text-[10px] uppercase text-hw-text-tertiary mb-1">Result</p>
                <pre className="text-xs text-hw-text-secondary bg-hw-bg rounded-lg p-3 overflow-x-auto max-h-32">
                  {entry.result.slice(0, 500)}
                </pre>
              </div>
              <div className="flex items-center gap-4 text-xs text-hw-text-tertiary">
                <span>Run: {entry.run_id}</span>
                <span>Step: {entry.step_id}</span>
                {entry.model_used && <span className="flex items-center gap-1"><Cpu size={10} /> {entry.model_used}</span>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AuditLogPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadEntries = async () => {
    setLoading(true);
    try {
      const api = (window as any).heyworkly;
      if (!api?.audit) return;
      const [count, logs] = await Promise.all([
        api.audit.count(),
        filter === 'all' ? api.audit.list(200) : api.audit.byOperator(filter, 200),
      ]);
      setTotalCount(count ?? 0);
      setEntries(logs ?? []);
    } catch { /* not available */ }
    setLoading(false);
  };

  useEffect(() => { loadEntries(); }, [filter]);

  const handleExport = () => {
    const csv = [
      'timestamp,operator,action,result,duration_ms,cost_usd,run_id',
      ...entries.map((e) =>
        `${formatTimestamp(e.timestamp)},${e.operator},${e.action},${e.result.includes('error') ? 'failed' : 'success'},${e.duration_ms},${e.cost_usd ?? 0},${e.run_id}`
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `heyworkly-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.2 }}
      className="h-full flex flex-col"
    >
      <div className="px-6 py-4 border-b border-hw-border flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-hw-text">Audit Log</h1>
          <p className="text-sm text-hw-text-secondary mt-1">{totalCount.toLocaleString()} total actions recorded</p>
        </div>
        <button
          onClick={handleExport}
          disabled={entries.length === 0}
          className="flex items-center gap-2 px-3 py-1.5 text-xs text-hw-text-secondary hover:text-hw-text border border-hw-border rounded-lg transition-colors disabled:opacity-50"
        >
          <Download size={14} /> Export CSV
        </button>
      </div>

      <div className="px-6 py-3 border-b border-hw-border flex items-center gap-2">
        <Filter size={14} className="text-hw-text-tertiary" />
        {OPERATORS.map((op) => (
          <button
            key={op}
            onClick={() => setFilter(op)}
            className={cn(
              'px-3 py-1 rounded-full text-xs font-medium transition-colors',
              filter === op ? 'bg-hw-accent/20 text-hw-accent' : 'text-hw-text-tertiary hover:text-hw-text hover:bg-hw-surface'
            )}
          >
            {op === 'all' ? 'All' : op.charAt(0).toUpperCase() + op.slice(1)}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <Clock size={20} className="text-hw-text-tertiary animate-pulse" />
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <FileText size={32} className="text-hw-text-tertiary mb-3" />
            <p className="text-sm text-hw-text-tertiary">No audit entries yet</p>
            <p className="text-xs text-hw-text-tertiary mt-1">Agent actions will be logged here as they execute</p>
          </div>
        ) : (
          entries.map((entry) => <AuditRow key={entry.id} entry={entry} />)
        )}
      </div>
    </motion.div>
  );
}
