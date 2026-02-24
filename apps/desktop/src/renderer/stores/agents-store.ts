import { create } from 'zustand';

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  avatar: string;
  operators: string[];
  mcpServers: string[];
  skills: string[];
  securityTier: 0 | 1 | 2 | 3;
  budgetPerTask: number;
  triggers: Array<{ type: string; config: Record<string, unknown> }>;
  createdAt: number;
  updatedAt: number;
}

interface AgentsState {
  agents: AgentConfig[];
  selectedAgentId: string | null;
  loading: boolean;
  setAgents: (agents: AgentConfig[]) => void;
  addAgent: (agent: AgentConfig) => void;
  updateAgent: (id: string, updates: Partial<AgentConfig>) => void;
  removeAgent: (id: string) => void;
  selectAgent: (id: string | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useAgentsStore = create<AgentsState>((set) => ({
  agents: [],
  selectedAgentId: null,
  loading: false,
  setAgents: (agents) => set({ agents }),
  addAgent: (agent) => set((s) => ({ agents: [...s.agents, agent] })),
  updateAgent: (id, updates) =>
    set((s) => ({
      agents: s.agents.map((a) =>
        a.id === id ? { ...a, ...updates, updatedAt: Date.now() } : a,
      ),
    })),
  removeAgent: (id) =>
    set((s) => ({
      agents: s.agents.filter((a) => a.id !== id),
      selectedAgentId: s.selectedAgentId === id ? null : s.selectedAgentId,
    })),
  selectAgent: (id) => set({ selectedAgentId: id }),
  setLoading: (loading) => set({ loading }),
}));
