import { create } from 'zustand';

export interface ToolCallInfo {
  toolCallId: string;
  name: string;
  arguments: Record<string, unknown>;
  result?: string;
  success?: boolean;
  durationMs?: number;
  status: 'pending' | 'running' | 'success' | 'error';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoning?: string;
  model?: string;
  costUsd?: number;
  timestamp: number;
  streaming?: boolean;
  toolCalls?: ToolCallInfo[];
  iterations?: number;
}

interface ChatState {
  messages: ChatMessage[];
  isStreaming: boolean;
  currentModel: string;
  addMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => string;
  updateMessage: (id: string, update: Partial<ChatMessage>) => void;
  appendToMessage: (id: string, text: string) => void;
  setStreaming: (streaming: boolean) => void;
  setCurrentModel: (model: string) => void;
  clearMessages: () => void;
}

let messageCounter = 0;

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isStreaming: false,
  currentModel: 'anthropic/claude-sonnet-4-6',

  addMessage: (msg) => {
    const id = `msg-${++messageCounter}`;
    set((state) => ({
      messages: [...state.messages, { ...msg, id, timestamp: Date.now() }],
    }));
    return id;
  },

  updateMessage: (id, update) => {
    set((state) => ({
      messages: state.messages.map((m) => (m.id === id ? { ...m, ...update } : m)),
    }));
  },

  appendToMessage: (id, text) => {
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, content: m.content + text } : m,
      ),
    }));
  },

  setStreaming: (streaming) => set({ isStreaming: streaming }),
  setCurrentModel: (model) => set({ currentModel: model }),
  clearMessages: () => set({ messages: [] }),
}));
