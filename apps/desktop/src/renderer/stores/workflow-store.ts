import { create } from 'zustand';

export interface WorkflowNode {
  id: string;
  type: 'trigger' | 'operator' | 'condition' | 'skill';
  label: string;
  config: Record<string, unknown>;
  position: { x: number; y: number };
}

export interface WorkflowEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  triggerConfig?: { type: string; schedule?: string };
  createdAt: number;
  updatedAt: number;
}

interface WorkflowState {
  workflows: Workflow[];
  activeWorkflowId: string | null;
  setWorkflows: (workflows: Workflow[]) => void;
  addWorkflow: (workflow: Workflow) => void;
  updateWorkflow: (id: string, updates: Partial<Workflow>) => void;
  removeWorkflow: (id: string) => void;
  setActiveWorkflow: (id: string | null) => void;
  addNode: (workflowId: string, node: WorkflowNode) => void;
  removeNode: (workflowId: string, nodeId: string) => void;
  addEdge: (workflowId: string, edge: WorkflowEdge) => void;
  removeEdge: (workflowId: string, edgeId: string) => void;
}

export const useWorkflowStore = create<WorkflowState>((set) => ({
  workflows: [],
  activeWorkflowId: null,
  setWorkflows: (workflows) => set({ workflows }),
  addWorkflow: (workflow) => set((s) => ({ workflows: [...s.workflows, workflow] })),
  updateWorkflow: (id, updates) =>
    set((s) => ({
      workflows: s.workflows.map((w) =>
        w.id === id ? { ...w, ...updates, updatedAt: Date.now() } : w,
      ),
    })),
  removeWorkflow: (id) =>
    set((s) => ({
      workflows: s.workflows.filter((w) => w.id !== id),
      activeWorkflowId: s.activeWorkflowId === id ? null : s.activeWorkflowId,
    })),
  setActiveWorkflow: (id) => set({ activeWorkflowId: id }),
  addNode: (workflowId, node) =>
    set((s) => ({
      workflows: s.workflows.map((w) =>
        w.id === workflowId
          ? { ...w, nodes: [...w.nodes, node], updatedAt: Date.now() }
          : w,
      ),
    })),
  removeNode: (workflowId, nodeId) =>
    set((s) => ({
      workflows: s.workflows.map((w) =>
        w.id === workflowId
          ? {
              ...w,
              nodes: w.nodes.filter((n) => n.id !== nodeId),
              edges: w.edges.filter((e) => e.from !== nodeId && e.to !== nodeId),
              updatedAt: Date.now(),
            }
          : w,
      ),
    })),
  addEdge: (workflowId, edge) =>
    set((s) => ({
      workflows: s.workflows.map((w) =>
        w.id === workflowId
          ? { ...w, edges: [...w.edges, edge], updatedAt: Date.now() }
          : w,
      ),
    })),
  removeEdge: (workflowId, edgeId) =>
    set((s) => ({
      workflows: s.workflows.map((w) =>
        w.id === workflowId
          ? { ...w, edges: w.edges.filter((e) => e.id !== edgeId), updatedAt: Date.now() }
          : w,
      ),
    })),
}));
