import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bot, DollarSign, TrendingUp, CheckCircle2, Clock, XCircle, Activity, Inbox, Target, BarChart3 } from 'lucide-react';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

const MODEL_COLORS = ['#6c5ce7', '#2ed573', '#ffa502', '#ff4757', '#1e90ff', '#ff6348', '#7bed9f', '#eccc68'];

interface WorkflowStat {
  name: string;
  successRate: number;
  totalRuns: number;
  avgCost: number;
}

interface CostEntry {
  model: string;
  cost: number;
  color: string;
}

interface RecentRun {
  id: string;
  workflow: string;
  status: 'success' | 'failed';
  duration: string;
  cost: number;
  timestamp: string;
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <motion.div
      whileHover={{ y: -2, boxShadow: '0 8px 30px -12px rgba(108, 92, 231, 0.2)' }}
      className="bg-hw-surface border border-hw-border rounded-xl p-5 flex items-start gap-4 transition-colors"
    >
      <div className={`p-2.5 rounded-lg ${color}`}>{icon}</div>
      <div>
        <p className="text-sm text-hw-text-secondary">{label}</p>
        <p className="text-2xl font-semibold text-hw-text mt-0.5">{value}</p>
      </div>
    </motion.div>
  );
}

function rateColor(rate: number): string {
  if (rate >= 80) return 'bg-hw-success';
  if (rate >= 50) return 'bg-hw-warning';
  return 'bg-hw-error';
}

function rateTextColor(rate: number): string {
  if (rate >= 80) return 'text-hw-success';
  if (rate >= 50) return 'text-hw-warning';
  return 'text-hw-error';
}

function WorkflowRow({ workflow }: { workflow: WorkflowStat }) {
  return (
    <div className="flex items-center gap-4 py-3 group">
      <div className="w-44 shrink-0">
        <p className="text-sm text-hw-text truncate">{workflow.name}</p>
        <p className="text-xs text-hw-text-tertiary mt-0.5">
          {workflow.totalRuns} runs &middot; ${workflow.avgCost.toFixed(2)} avg
        </p>
      </div>
      <div className="flex-1 h-2 rounded-full bg-hw-bg-tertiary overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${workflow.successRate}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className={`h-full rounded-full ${rateColor(workflow.successRate)}`}
        />
      </div>
      <span className={`text-sm font-medium w-12 text-right tabular-nums ${rateTextColor(workflow.successRate)}`}>
        {workflow.successRate}%
      </span>
    </div>
  );
}

function CostBar({ entry, maxCost }: { entry: CostEntry; maxCost: number }) {
  const pct = maxCost > 0 ? (entry.cost / maxCost) * 100 : 0;
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="text-sm text-hw-text-secondary w-40 shrink-0 truncate">{entry.model}</span>
      <div className="flex-1 h-3 rounded-full bg-hw-bg-tertiary overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ backgroundColor: entry.color }}
        />
      </div>
      <span className="text-sm font-medium text-hw-text w-16 text-right tabular-nums">
        ${entry.cost.toFixed(2)}
      </span>
    </div>
  );
}

function StatusBadge({ status }: { status: 'success' | 'failed' }) {
  if (status === 'success') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-hw-success/10 text-hw-success">
        <CheckCircle2 size={12} /> Success
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-hw-error/10 text-hw-error">
      <XCircle size={12} /> Failed
    </span>
  );
}

interface WeeklyTrendEntry {
  date: string;
  cost: number;
  count: number;
}

interface AgentCostEntry {
  agent_id: string;
  total: number;
  count: number;
}

interface CostProjection {
  projected: number;
  dailyAvg: number;
  daysInMonth: number;
}

function Sparkline({ data, color = '#6c5ce7', height = 32 }: { data: number[]; color?: string; height?: number }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 0.01);
  const width = 120;
  const step = width / (data.length - 1);
  const points = data.map((v, i) => `${i * step},${height - (v / max) * (height - 4) - 2}`).join(' ');

  return (
    <svg width={width} height={height} className="flex-shrink-0">
      <polyline fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" points={points} />
    </svg>
  );
}

function BudgetBar({ label, current, limit, color }: { label: string; current: number; limit: number; color: string }) {
  const pct = limit > 0 ? Math.min((current / limit) * 100, 100) : 0;
  const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-yellow-500' : `bg-[${color}]`;
  const textColor = pct >= 90 ? 'text-red-400' : pct >= 70 ? 'text-yellow-400' : 'text-hw-success';

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-hw-text-secondary">{label}</span>
        <span className={textColor}>${current.toFixed(2)} / ${limit.toFixed(2)}</span>
      </div>
      <div className="h-2 rounded-full bg-hw-bg-tertiary overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className={`h-full rounded-full ${pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-yellow-500' : 'bg-hw-success'}`}
        />
      </div>
    </div>
  );
}

function EmptyState({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <div className="text-hw-text-tertiary mb-2">{icon}</div>
      <p className="text-sm text-hw-text-tertiary">{title}</p>
      <p className="text-xs text-hw-text-tertiary mt-1">{subtitle}</p>
    </div>
  );
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${Math.round(ms / 1000)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

function formatTimestamp(ts: number): string {
  const diff = Date.now() - ts * 1000;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return new Date(ts * 1000).toLocaleDateString();
}

export function DashboardPage() {
  const [workflows, setWorkflows] = useState<WorkflowStat[]>([]);
  const [costs, setCosts] = useState<CostEntry[]>([]);
  const [recentRuns, setRecentRuns] = useState<RecentRun[]>([]);
  const [totalRuns, setTotalRuns] = useState(0);
  const [successRate, setSuccessRate] = useState(0);
  const [dailyCost, setDailyCost] = useState(0);
  const [monthlyCost, setMonthlyCost] = useState(0);
  const [agentCount, setAgentCount] = useState(0);
  const [weeklyTrend, setWeeklyTrend] = useState<WeeklyTrendEntry[]>([]);
  const [agentCosts, setAgentCosts] = useState<AgentCostEntry[]>([]);
  const [projection, setProjection] = useState<CostProjection | null>(null);

  const loadData = async () => {
    try {
      const api = (window as any).heyworkly;
      if (!api) return;

      const [runs, daily, monthly, breakdown, agents, wfs, trend, byAgent, proj] = await Promise.all([
        api.runs.recent(20).catch(() => []),
        api.usage.daily().catch(() => 0),
        api.usage.monthly().catch(() => 0),
        api.usage.breakdown().catch(() => []),
        api.agents.list().catch(() => []),
        api.workflows.list().catch(() => []),
        api.usage.weeklyTrend?.().catch(() => []),
        api.usage.byAgent?.().catch(() => []),
        api.usage.projection?.().catch(() => null),
      ]);

      setDailyCost(daily ?? 0);
      setMonthlyCost(monthly ?? 0);
      setAgentCount((agents ?? []).length);
      setWeeklyTrend(trend ?? []);
      setAgentCosts(byAgent ?? []);
      setProjection(proj ?? null);

      const runList = runs ?? [];
      setTotalRuns(runList.length);

      const successCount = runList.filter((r: any) => r.success === 1 || r.status === 'completed').length;
      setSuccessRate(runList.length > 0 ? Math.round((successCount / runList.length) * 100) : 0);

      setRecentRuns(
        runList.slice(0, 10).map((r: any) => ({
          id: r.id,
          workflow: r.goal || r.workflow_id || 'Agent Task',
          status: (r.success === 1 || r.status === 'completed' ? 'success' : 'failed') as 'success' | 'failed',
          duration: formatDuration(r.duration_ms ?? 0),
          cost: r.cost_usd ?? r.total_cost_usd ?? 0,
          timestamp: formatTimestamp(r.created_at ?? Math.floor(Date.now() / 1000)),
        })),
      );

      const bdList = breakdown ?? [];
      setCosts(
        bdList.map((b: any, i: number) => ({
          model: b.model,
          cost: b.total,
          color: MODEL_COLORS[i % MODEL_COLORS.length],
        })),
      );

      const wfList = wfs ?? [];
      const wfStats: WorkflowStat[] = [];
      for (const wf of wfList) {
        const rate = await api.runs.successRate(wf.id).catch(() => 0);
        const avg = await api.runs.avgCost(wf.id).catch(() => 0);
        const wfRuns = await api.runs.byWorkflow(wf.id, 100).catch(() => []);
        wfStats.push({
          name: wf.name,
          successRate: Math.round((rate ?? 0) * 100),
          totalRuns: (wfRuns ?? []).length,
          avgCost: avg ?? 0,
        });
      }
      setWorkflows(wfStats);
    } catch { /* DB not ready */ }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const maxCost = costs.length > 0 ? Math.max(...costs.map((c) => c.cost)) : 0;
  const totalCost = costs.reduce((sum, c) => sum + c.cost, 0);

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.2 }}
      className="h-full p-6 overflow-y-auto"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-hw-text">Dashboard</h1>
          <p className="text-sm text-hw-text-secondary mt-1">Success rate overview across your AI workforce</p>
        </div>

        <div className="grid grid-cols-4 gap-4">
          <StatCard icon={<CheckCircle2 size={20} className="text-hw-accent" />} label="Total Runs" value={totalRuns.toLocaleString()} color="bg-hw-accent/10" />
          <StatCard icon={<TrendingUp size={20} className="text-hw-success" />} label="Success Rate" value={`${successRate}%`} color="bg-hw-success/10" />
          <StatCard icon={<DollarSign size={20} className="text-hw-warning" />} label="Today's Cost" value={`$${dailyCost.toFixed(2)}`} color="bg-hw-warning/10" />
          <StatCard icon={<Bot size={20} className="text-blue-400" />} label="Active Agents" value={String(agentCount)} color="bg-blue-400/10" />
        </div>

        {/* Budget & Projections Row */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-hw-surface border border-hw-border rounded-xl p-5">
            <h3 className="text-xs font-medium text-hw-text-secondary uppercase tracking-wider mb-3 flex items-center gap-2">
              <Target size={14} /> Budget
            </h3>
            <div className="space-y-4">
              <BudgetBar label="Daily" current={dailyCost} limit={5} color="#6c5ce7" />
              <BudgetBar label="Monthly" current={monthlyCost} limit={100} color="#6c5ce7" />
            </div>
          </div>

          <div className="bg-hw-surface border border-hw-border rounded-xl p-5">
            <h3 className="text-xs font-medium text-hw-text-secondary uppercase tracking-wider mb-3 flex items-center gap-2">
              <TrendingUp size={14} /> 7-Day Cost Trend
            </h3>
            <div className="flex items-end justify-between gap-4">
              <Sparkline data={weeklyTrend.map((d) => d.cost)} color="#6c5ce7" height={48} />
              <div className="text-right">
                <p className="text-lg font-semibold text-hw-text tabular-nums">
                  ${weeklyTrend.reduce((s, d) => s + d.cost, 0).toFixed(2)}
                </p>
                <p className="text-[10px] text-hw-text-tertiary">7-day total</p>
              </div>
            </div>
            {weeklyTrend.length === 0 && (
              <p className="text-xs text-hw-text-tertiary text-center mt-2">No data yet</p>
            )}
          </div>

          <div className="bg-hw-surface border border-hw-border rounded-xl p-5">
            <h3 className="text-xs font-medium text-hw-text-secondary uppercase tracking-wider mb-3 flex items-center gap-2">
              <BarChart3 size={14} /> Monthly Projection
            </h3>
            {projection ? (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-hw-text-secondary">Projected</span>
                  <span className="text-hw-text font-semibold tabular-nums">${projection.projected.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-hw-text-tertiary">Daily avg</span>
                  <span className="text-hw-text-secondary tabular-nums">${projection.dailyAvg.toFixed(3)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-hw-text-tertiary">Spent so far</span>
                  <span className="text-hw-text-secondary tabular-nums">${monthlyCost.toFixed(2)}</span>
                </div>
                <div className="h-2 rounded-full bg-hw-bg-tertiary overflow-hidden mt-1">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min((monthlyCost / Math.max(projection.projected, 0.01)) * 100, 100)}%` }}
                    transition={{ duration: 0.8 }}
                    className="h-full rounded-full bg-hw-accent"
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-hw-text-tertiary text-center mt-4">No data to project</p>
            )}
          </div>
        </div>

        {/* Per-Agent Costs */}
        {agentCosts.length > 0 && (
          <div className="bg-hw-surface border border-hw-border rounded-xl p-6">
            <h2 className="text-sm font-medium text-hw-text mb-4 flex items-center gap-2">
              <Bot size={16} className="text-hw-text-secondary" />
              Cost by Agent
            </h2>
            <div className="grid grid-cols-4 gap-3">
              {agentCosts.map((a) => (
                <div key={a.agent_id} className="bg-hw-bg-tertiary/50 rounded-lg p-3 text-center">
                  <p className="text-xs text-hw-text-secondary truncate">{a.agent_id}</p>
                  <p className="text-lg font-semibold text-hw-text tabular-nums mt-0.5">${a.total.toFixed(2)}</p>
                  <p className="text-[10px] text-hw-text-tertiary">{a.count} calls</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-hw-surface border border-hw-border rounded-xl p-6">
            <h2 className="text-sm font-medium text-hw-text mb-4 flex items-center gap-2">
              <Activity size={16} className="text-hw-text-secondary" />
              Success Rate by Workflow
            </h2>
            {workflows.length > 0 ? (
              <div className="divide-y divide-hw-border-subtle">
                {workflows.map((w) => <WorkflowRow key={w.name} workflow={w} />)}
              </div>
            ) : (
              <EmptyState icon={<Activity size={24} />} title="No workflows yet" subtitle="Create a workflow to see success rates here" />
            )}
          </div>

          <div className="bg-hw-surface border border-hw-border rounded-xl p-6">
            <h2 className="text-sm font-medium text-hw-text mb-4 flex items-center gap-2">
              <DollarSign size={16} className="text-hw-text-secondary" />
              Cost Breakdown by Model
            </h2>
            {costs.length > 0 ? (
              <>
                <div className="space-y-1">
                  {costs.map((c) => <CostBar key={c.model} entry={c} maxCost={maxCost} />)}
                </div>
                <div className="mt-4 pt-3 border-t border-hw-border-subtle flex justify-between text-sm">
                  <span className="text-hw-text-secondary">Total</span>
                  <span className="font-medium text-hw-text tabular-nums">${totalCost.toFixed(2)}</span>
                </div>
              </>
            ) : (
              <EmptyState icon={<DollarSign size={24} />} title="No usage data" subtitle="Cost breakdown appears after your first agent run" />
            )}
          </div>
        </div>

        <div className="bg-hw-surface border border-hw-border rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-hw-border">
            <h2 className="text-sm font-medium text-hw-text flex items-center gap-2">
              <Clock size={16} className="text-hw-text-secondary" />
              Recent Runs
            </h2>
          </div>
          {recentRuns.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-hw-text-tertiary text-xs uppercase tracking-wider">
                  <th className="text-left px-6 py-3 font-medium">Task</th>
                  <th className="text-left px-6 py-3 font-medium">Status</th>
                  <th className="text-left px-6 py-3 font-medium">Duration</th>
                  <th className="text-right px-6 py-3 font-medium">Cost</th>
                  <th className="text-right px-6 py-3 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {recentRuns.map((run, i) => (
                  <tr key={run.id} className={`border-t border-hw-border-subtle ${i % 2 === 0 ? 'bg-hw-surface' : 'bg-hw-bg-tertiary/40'}`}>
                    <td className="px-6 py-3 text-hw-text truncate max-w-[200px]">{run.workflow}</td>
                    <td className="px-6 py-3"><StatusBadge status={run.status} /></td>
                    <td className="px-6 py-3 text-hw-text-secondary tabular-nums">{run.duration}</td>
                    <td className="px-6 py-3 text-hw-text text-right tabular-nums">${run.cost.toFixed(2)}</td>
                    <td className="px-6 py-3 text-hw-text-tertiary text-right">{run.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState icon={<Inbox size={24} />} title="No runs yet" subtitle="Your agent activity will appear here" />
          )}
        </div>
      </div>
    </motion.div>
  );
}
