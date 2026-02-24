import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChatStore, type ChatMessage, type ToolCallInfo } from '../../stores/chat-store';
import { useAppStore } from '../../stores/app-store';
import { useSettingsStore } from '../../stores/settings-store';
import {
  Send, Bot, User, Lightbulb, PanelRight,
  PlayCircle, StopCircle, CheckCircle2, XCircle,
  Loader2, ShieldCheck, Cpu, Zap, Clock,
  ChevronDown, ChevronRight, FileText, Terminal,
  Globe, Server, Mic, MicOff, Volume2, AlertTriangle,
  Shield, CheckCheck,
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface AgentStatus {
  runId: string;
  state: string;
  currentStep?: string;
  stepsCompleted: number;
  stepsTotal: number;
  costUsd: number;
  pendingApproval?: { stepId: string; description: string; riskLevel: string };
}

const STATE_LABELS: Record<string, string> = {
  idle: 'Ready', planning: 'Planning', grounding: 'Preparing',
  executing: 'Executing', verifying: 'Verifying', self_correcting: 'Self-correcting',
  awaiting_approval: 'Needs Approval', compensating: 'Rolling Back',
  completed: 'Completed', failed: 'Failed',
};

const STATE_COLORS: Record<string, string> = {
  idle: 'text-hw-text-tertiary', planning: 'text-blue-400', grounding: 'text-blue-400',
  executing: 'text-hw-accent', verifying: 'text-yellow-400', self_correcting: 'text-orange-400',
  awaiting_approval: 'text-hw-warning', compensating: 'text-red-400',
  completed: 'text-hw-success', failed: 'text-hw-error',
};

const OPERATOR_ICONS: Record<string, React.ReactNode> = {
  filesystem: <FileText size={12} />,
  shell: <Terminal size={12} />,
  browser: <Globe size={12} />,
  mcp: <Server size={12} />,
};

const OPERATOR_COLORS: Record<string, string> = {
  filesystem: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  shell: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  browser: 'bg-green-500/10 text-green-400 border-green-500/20',
  mcp: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
};

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

function getOperatorFromToolName(name: string): string {
  if (name.startsWith('mcp__')) return 'mcp';
  if (['read_file', 'write_file', 'list_directory', 'move_file', 'delete_file', 'search_files', 'file_info'].includes(name)) return 'filesystem';
  if (['execute_command'].includes(name)) return 'shell';
  if (['navigate', 'click_element', 'type_text', 'take_screenshot'].includes(name)) return 'browser';
  return 'mcp';
}

function ToolCallCard({ tc }: { tc: ToolCallInfo }) {
  const [expanded, setExpanded] = useState(false);
  const operator = getOperatorFromToolName(tc.name);
  const opColor = OPERATOR_COLORS[operator] ?? 'bg-hw-surface text-hw-text-secondary border-hw-border';
  const icon = OPERATOR_ICONS[operator] ?? <Zap size={12} />;

  const displayName = tc.name.startsWith('mcp__')
    ? tc.name.split('__').slice(2).join('__')
    : tc.name;

  return (
    <div className={cn('rounded-lg border overflow-hidden', opColor)}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-3 py-2 flex items-center gap-2 text-left"
      >
        <div className="flex items-center gap-1.5">
          {tc.status === 'running' || tc.status === 'pending' ? (
            <Loader2 size={12} className="animate-spin" />
          ) : tc.status === 'success' ? (
            <CheckCircle2 size={12} className="text-hw-success" />
          ) : (
            <XCircle size={12} className="text-hw-error" />
          )}
          {icon}
        </div>
        <span className="text-xs font-medium truncate">{displayName}</span>
        {tc.durationMs != null && (
          <span className="text-[10px] opacity-60 ml-auto flex items-center gap-0.5">
            <Clock size={8} /> {tc.durationMs}ms
          </span>
        )}
        <div className="text-hw-text-tertiary">
          {expanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
        </div>
      </button>
      {expanded && (
        <div className="px-3 pb-2 space-y-1.5">
          <div>
            <span className="text-[9px] uppercase opacity-50">Params</span>
            <pre className="text-[10px] bg-black/20 rounded p-1.5 overflow-x-auto max-h-20 leading-tight">
              {JSON.stringify(tc.arguments, null, 2).slice(0, 300)}
            </pre>
          </div>
          {tc.result && (
            <div>
              <span className="text-[9px] uppercase opacity-50">Result</span>
              <pre className="text-[10px] bg-black/20 rounded p-1.5 overflow-x-auto max-h-20 leading-tight">
                {tc.result.slice(0, 300)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface ApprovalRequest {
  runId: string;
  toolCallId: string;
  name: string;
  arguments: Record<string, unknown>;
  riskLevel: string;
  operator: string;
}

const RISK_COLORS: Record<string, string> = {
  low: 'text-green-400 bg-green-500/10 border-green-500/20',
  medium: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  high: 'text-red-400 bg-red-500/10 border-red-500/20',
};

function ApprovalCard({ request, onResolve }: {
  request: ApprovalRequest;
  onResolve: (approved: boolean, approveAll?: boolean) => void;
}) {
  const riskColor = RISK_COLORS[request.riskLevel] ?? RISK_COLORS.medium;
  const operator = request.operator || getOperatorFromToolName(request.name);
  const icon = OPERATOR_ICONS[operator] ?? <Zap size={14} />;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="mx-auto max-w-[70%] rounded-xl border border-hw-warning/30 bg-hw-warning/5 p-4 space-y-3"
    >
      <div className="flex items-center gap-2">
        <Shield size={16} className="text-hw-warning" />
        <span className="text-sm font-medium text-hw-text">Approval Required</span>
        <span className={cn('ml-auto text-[10px] px-2 py-0.5 rounded-full border font-medium uppercase', riskColor)}>
          {request.riskLevel} risk
        </span>
      </div>

      <div className="flex items-center gap-2 text-xs text-hw-text-secondary">
        {icon}
        <span className="font-mono">{request.name}</span>
      </div>

      <div className="bg-black/20 rounded-lg p-2.5">
        <pre className="text-[10px] text-hw-text-secondary leading-tight overflow-x-auto max-h-24">
          {JSON.stringify(request.arguments, null, 2).slice(0, 500)}
        </pre>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => onResolve(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-hw-success/20 text-hw-success text-xs font-medium hover:bg-hw-success/30 transition-colors"
        >
          <CheckCircle2 size={14} /> Approve
        </button>
        <button
          onClick={() => onResolve(false)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-hw-error/20 text-hw-error text-xs font-medium hover:bg-hw-error/30 transition-colors"
        >
          <XCircle size={14} /> Reject
        </button>
        <button
          onClick={() => onResolve(true, true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-hw-accent/20 text-hw-accent text-xs font-medium hover:bg-hw-accent/30 transition-colors ml-auto"
        >
          <CheckCheck size={14} /> Approve All
        </button>
      </div>
    </motion.div>
  );
}

function AgentStatusBar({ status, onApprove, onStop }: {
  status: AgentStatus | null;
  onApprove: () => void;
  onStop: () => void;
}) {
  if (!status || status.state === 'idle') return null;
  const isActive = !['completed', 'failed', 'idle'].includes(status.state);
  const stateLabel = STATE_LABELS[status.state] ?? status.state;
  const stateColor = STATE_COLORS[status.state] ?? 'text-hw-text-secondary';

  return (
    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-b border-hw-border bg-hw-bg-secondary/50">
      <div className="px-6 py-2.5 flex items-center gap-3">
        <div className="flex items-center gap-2">
          {isActive ? <Loader2 size={14} className={cn('animate-spin', stateColor)} /> : status.state === 'completed' ? <CheckCircle2 size={14} className="text-hw-success" /> : <XCircle size={14} className="text-hw-error" />}
          <span className={cn('text-xs font-medium', stateColor)}>{stateLabel}</span>
        </div>
        {status.currentStep && <span className="text-xs text-hw-text-tertiary truncate max-w-[200px]">{status.currentStep}</span>}
        <div className="flex items-center gap-1.5 ml-auto">
          {status.stepsTotal > 0 && <span className="text-[10px] text-hw-text-tertiary">{status.stepsCompleted}/{status.stepsTotal} steps</span>}
          {status.costUsd > 0 && <span className="text-[10px] text-hw-text-tertiary ml-2">${status.costUsd.toFixed(4)}</span>}
          {status.pendingApproval && (
            <button onClick={onApprove} className="ml-2 flex items-center gap-1 px-2 py-1 rounded-md bg-hw-warning/20 text-hw-warning text-[10px] font-medium hover:bg-hw-warning/30 transition-colors">
              <ShieldCheck size={12} /> Approve
            </button>
          )}
          {isActive && <button onClick={onStop} className="ml-1 p-1 rounded-md text-hw-text-tertiary hover:text-hw-error hover:bg-hw-surface transition-colors"><StopCircle size={14} /></button>}
        </div>
      </div>
      {isActive && status.stepsTotal > 0 && (
        <div className="px-6 pb-2">
          <div className="h-1 bg-hw-surface rounded-full overflow-hidden">
            <motion.div className="h-full bg-hw-accent rounded-full" initial={{ width: 0 }} animate={{ width: `${Math.max(5, (status.stepsCompleted / status.stepsTotal) * 100)}%` }} transition={{ duration: 0.3 }} />
          </div>
        </div>
      )}
    </motion.div>
  );
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user';
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className={cn('flex gap-3', isUser ? 'flex-row-reverse' : '')}>
      <div className={cn('flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center', isUser ? 'bg-hw-accent/20' : 'bg-hw-surface')}>
        {isUser ? <User size={16} className="text-hw-accent" /> : <Bot size={16} className="text-hw-text-secondary" />}
      </div>
      <div className={cn('max-w-[70%] rounded-xl px-4 py-3 text-sm leading-relaxed', isUser ? 'bg-hw-accent text-white' : 'bg-hw-surface border border-hw-border text-hw-text')}>
        {msg.toolCalls && msg.toolCalls.length > 0 && (
          <div className="space-y-1.5 mb-3">
            {msg.toolCalls.map((tc) => <ToolCallCard key={tc.toolCallId} tc={tc} />)}
          </div>
        )}
        {msg.content}
        {msg.streaming && <span className="inline-block w-1.5 h-4 bg-hw-accent ml-1 animate-pulse rounded-sm" />}
        {(msg.model || (msg.iterations && msg.iterations > 0)) && (
          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-hw-border/50">
            <Cpu size={10} className="text-hw-text-tertiary" />
            {msg.model && <span className="text-[10px] text-hw-text-tertiary">{msg.model}</span>}
            {msg.iterations != null && msg.iterations > 0 && <span className="text-[10px] text-hw-text-tertiary">{msg.iterations} iterations</span>}
            {msg.costUsd != null && msg.costUsd > 0 && <span className="text-[10px] text-hw-text-tertiary ml-1">${msg.costUsd.toFixed(4)}</span>}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function ReasoningPanel({ agentStatus, liveToolCalls }: { agentStatus: AgentStatus | null; liveToolCalls: ToolCallInfo[] }) {
  const messages = useChatStore((s) => s.messages);
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 320, opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="border-l border-hw-border bg-hw-bg-secondary overflow-hidden flex-shrink-0">
      <div className="p-4 w-[320px] overflow-y-auto h-full">
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb size={16} className="text-hw-warning" />
          <h3 className="text-sm font-medium text-hw-text">Reasoning</h3>
        </div>

        {agentStatus && agentStatus.state !== 'idle' && (
          <div className="mb-4 p-3 rounded-lg bg-hw-surface border border-hw-border">
            <div className="flex items-center gap-2 mb-2">
              <Cpu size={12} className="text-hw-accent" />
              <span className="text-[11px] font-medium text-hw-text">Agent Execution</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px]">
                <span className="text-hw-text-tertiary">State</span>
                <span className={STATE_COLORS[agentStatus.state] ?? 'text-hw-text'}>{STATE_LABELS[agentStatus.state] ?? agentStatus.state}</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="text-hw-text-tertiary">Progress</span>
                <span className="text-hw-text-secondary">{agentStatus.stepsCompleted}/{agentStatus.stepsTotal}</span>
              </div>
              {agentStatus.costUsd > 0 && <div className="flex justify-between text-[10px]"><span className="text-hw-text-tertiary">Cost</span><span className="text-hw-text-secondary">${agentStatus.costUsd.toFixed(4)}</span></div>}
            </div>
          </div>
        )}

        {liveToolCalls.length > 0 && (
          <div className="mb-4 space-y-1.5">
            <p className="text-[10px] uppercase text-hw-text-tertiary mb-1">Live Tool Calls</p>
            {liveToolCalls.slice(-8).map((tc) => (
              <div key={tc.toolCallId} className="flex items-center gap-2 text-[10px] text-hw-text-secondary">
                {tc.status === 'running' ? <Loader2 size={10} className="animate-spin text-hw-accent" /> : tc.status === 'success' ? <CheckCircle2 size={10} className="text-hw-success" /> : <XCircle size={10} className="text-hw-error" />}
                <span className="truncate">{tc.name}</span>
                {tc.durationMs != null && <span className="ml-auto opacity-50">{tc.durationMs}ms</span>}
              </div>
            ))}
          </div>
        )}

        {lastAssistant?.reasoning ? (
          <div className="text-xs text-hw-text-secondary leading-relaxed whitespace-pre-wrap">{lastAssistant.reasoning}</div>
        ) : (
          <div className="text-xs text-hw-text-tertiary">Agent reasoning will appear here during task execution.</div>
        )}
      </div>
    </motion.div>
  );
}

export function ChatPage() {
  const [input, setInput] = useState('');
  const [agentStatus, setAgentStatus] = useState<AgentStatus | null>(null);
  const [liveToolCalls, setLiveToolCalls] = useState<ToolCallInfo[]>([]);
  const [pendingApproval, setPendingApproval] = useState<ApprovalRequest | null>(null);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceState, setVoiceState] = useState<'idle' | 'listening' | 'processing'>('idle');
  const [emergencyToast, setEmergencyToast] = useState(false);
  const { messages, addMessage, isStreaming, setStreaming, appendToMessage, updateMessage } = useChatStore();
  const { reasoningPanelOpen, toggleReasoningPanel } = useAppStore();
  const defaultModel = useSettingsStore((s) => s.defaultModel);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  useEffect(() => {
    const api = (window as any).heyworkly;
    const unsub = api.agent.onStatus((status: unknown) => { setAgentStatus(status as AgentStatus); });
    const unsubTool = api.agent.onToolCall?.((event: any) => {
      setLiveToolCalls((prev) => {
        const existing = prev.findIndex((t) => t.toolCallId === event.toolCallId);
        if (existing >= 0) {
          const updated = [...prev];
          updated[existing] = event;
          return updated;
        }
        return [...prev, event];
      });
    });
    const unsubApproval = api.agent.onApprovalNeeded?.((event: any) => {
      setPendingApproval(event as ApprovalRequest);
    });
    const unsubEstop = api.agent.onEmergencyStop?.(() => {
      setEmergencyToast(true);
      setStreaming(false);
      setAgentStatus(null);
      setLiveToolCalls([]);
      setPendingApproval(null);
      setTimeout(() => setEmergencyToast(false), 3000);
    });
    return () => { unsub(); unsubTool?.(); unsubApproval?.(); unsubEstop?.(); };
  }, [setStreaming]);

  const handleApprove = useCallback(async () => {
    if (agentStatus?.pendingApproval) {
      await (window as any).heyworkly.agent.approve(agentStatus.runId, agentStatus.pendingApproval.stepId);
    }
  }, [agentStatus]);

  const handleResolveApproval = useCallback(async (approved: boolean, approveAll?: boolean) => {
    await (window as any).heyworkly.agent.resolveApproval(approved, approveAll);
    setPendingApproval(null);
  }, []);

  const handleStop = useCallback(async () => {
    await (window as any).heyworkly.agent.stop();
    setAgentStatus(null);
  }, []);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    addMessage({ role: 'user', content: trimmed });
    setInput('');
    setStreaming(true);
    const assistantId = addMessage({ role: 'assistant', content: '', streaming: true });
    const unsubStream = (window as any).heyworkly.chat.onStreamChunk((chunk: string) => { appendToMessage(assistantId, chunk); });
    try {
      const response = await (window as any).heyworkly.chat.send(trimmed, defaultModel);
      updateMessage(assistantId, { content: response.reply || undefined, streaming: false, model: response.model, costUsd: response.costUsd });
    } catch {
      updateMessage(assistantId, { content: 'Failed to get response. Please check your API key in Settings.', streaming: false });
    } finally { unsubStream(); setStreaming(false); }
  };

  const handleExecuteAgentic = async () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    addMessage({ role: 'user', content: trimmed });
    setInput('');
    setStreaming(true);
    setLiveToolCalls([]);
    const assistantId = addMessage({ role: 'assistant', content: 'Executing task...', streaming: true });
    try {
      const result = await (window as any).heyworkly.agent.executeAgentic(trimmed);
      const toolCallInfos: ToolCallInfo[] = (result.toolCalls ?? []).map((tc: any) => ({
        toolCallId: tc.toolCallId, name: tc.name, arguments: tc.arguments,
        result: tc.result, success: tc.success, durationMs: tc.durationMs,
        status: tc.success ? 'success' as const : 'error' as const,
      }));
      updateMessage(assistantId, {
        content: result.reply, streaming: false, model: result.model,
        costUsd: result.costUsd, toolCalls: toolCallInfos, iterations: result.iterations,
      });
    } catch {
      updateMessage(assistantId, { content: 'Task execution failed.', streaming: false });
    } finally { setStreaming(false); setLiveToolCalls([]); }
  };

  const handleToggleVoice = useCallback(async () => {
    if (voiceState === 'listening') {
      setVoiceState('idle');
      setVoiceActive(false);
      return;
    }
    try {
      setVoiceActive(true);
      setVoiceState('listening');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setVoiceState('processing');
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
          const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
          const recognition = new SR();
          recognition.lang = 'en-US';
          recognition.onresult = (event: any) => {
            const transcript = event.results[0]?.[0]?.transcript ?? '';
            if (transcript) setInput(transcript);
            setVoiceState('idle');
            setVoiceActive(false);
          };
          recognition.onerror = () => { setVoiceState('idle'); setVoiceActive(false); };
          recognition.start();
        } else {
          setVoiceState('idle');
          setVoiceActive(false);
        }
      };
      mediaRecorder.start();
      setTimeout(() => { if (mediaRecorder.state === 'recording') mediaRecorder.stop(); }, 10000);
    } catch {
      setVoiceState('idle');
      setVoiceActive(false);
    }
  }, [voiceState]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
    if (e.key === 'Enter' && e.metaKey) { e.preventDefault(); handleExecuteAgentic(); }
  };

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.2 }} className="flex h-full">
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between px-6 py-3 border-b border-hw-border">
          <div>
            <h1 className="text-sm font-medium text-hw-text">Agent Chat</h1>
            <p className="text-xs text-hw-text-tertiary">Ask anything or assign a task</p>
          </div>
          <button onClick={toggleReasoningPanel} className={cn('p-2 rounded-lg transition-colors', reasoningPanelOpen ? 'bg-hw-surface text-hw-accent' : 'text-hw-text-tertiary hover:text-hw-text hover:bg-hw-surface-hover')}>
            <PanelRight size={18} />
          </button>
        </div>

        <AnimatePresence>
          <AgentStatusBar status={agentStatus} onApprove={handleApprove} onStop={handleStop} />
        </AnimatePresence>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-12 h-12 rounded-xl bg-hw-accent/10 flex items-center justify-center mb-4"><Bot size={24} className="text-hw-accent" /></div>
              <h2 className="text-lg font-medium text-hw-text mb-1">Hey, I'm Workly</h2>
              <p className="text-sm text-hw-text-secondary max-w-sm">Your AI workforce. Tell me what you need done and I'll take care of it.</p>
              <div className="mt-4 flex items-center gap-2 text-[10px] text-hw-text-tertiary">
                <Zap size={10} /> Agent mode: tools are automatically called to complete your task
              </div>
            </div>
          )}
          {messages.map((msg) => <MessageBubble key={msg.id} msg={msg} />)}
          {pendingApproval && (
            <ApprovalCard request={pendingApproval} onResolve={handleResolveApproval} />
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="px-6 py-4 border-t border-hw-border">
          <div className="flex items-end gap-3 bg-hw-surface border border-hw-border rounded-xl p-3">
            <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="Tell me what to do..." rows={1} className="flex-1 bg-transparent text-sm text-hw-text placeholder:text-hw-text-tertiary outline-none resize-none max-h-32" />
            <button
              onClick={handleToggleVoice}
              title={voiceState === 'listening' ? 'Stop listening' : 'Voice input (Cmd+Shift+V)'}
              className={cn('p-2 rounded-lg transition-all', voiceState === 'listening' ? 'bg-red-500/20 text-red-400 animate-pulse' : voiceState === 'processing' ? 'bg-hw-accent/20 text-hw-accent' : 'bg-hw-surface-hover text-hw-text-tertiary hover:text-hw-text')}
            >
              {voiceState === 'listening' ? <MicOff size={16} /> : voiceState === 'processing' ? <Loader2 size={16} className="animate-spin" /> : <Mic size={16} />}
            </button>
            <button onClick={handleExecuteAgentic} disabled={isStreaming || !input.trim()} title="Execute with tools (Cmd+Enter)" className={cn('p-2 rounded-lg transition-all', input.trim() && !isStreaming ? 'bg-hw-surface-hover text-hw-accent hover:bg-hw-accent/20' : 'bg-hw-surface-hover text-hw-text-tertiary opacity-50')}>
              <Zap size={16} />
            </button>
            <button onClick={handleSend} disabled={isStreaming || !input.trim()} className={cn('p-2 rounded-lg transition-all', input.trim() && !isStreaming ? 'bg-hw-accent text-white hover:bg-hw-accent-hover' : 'bg-hw-surface-hover text-hw-text-tertiary')}>
              <Send size={16} />
            </button>
          </div>
          <div className="flex items-center justify-between mt-2 px-1">
            <span className="text-[10px] text-hw-text-tertiary">Enter to chat &middot; Cmd+Enter to execute with tools</span>
            <span className="text-[10px] text-hw-text-tertiary">Shift+Enter for new line &middot; Cmd+Shift+V voice</span>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {reasoningPanelOpen && <ReasoningPanel agentStatus={agentStatus} liveToolCalls={liveToolCalls} />}
      </AnimatePresence>

      <AnimatePresence>
        {emergencyToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-red-500/90 text-white px-4 py-2.5 rounded-xl shadow-lg"
          >
            <AlertTriangle size={16} />
            <span className="text-sm font-medium">Emergency Stop — All execution halted</span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
