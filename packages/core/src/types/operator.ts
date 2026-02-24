import type { OperatorType } from './agent.js';

export interface OperatorResult {
  success: boolean;
  data?: unknown;
  error?: string;
  screenshot?: string;
  costUsd?: number;
  durationMs: number;
}

export interface Operator {
  type: OperatorType;
  name: string;
  description: string;
  execute(action: OperatorAction): Promise<OperatorResult>;
  dispose(): Promise<void>;
}

export interface OperatorAction {
  id: string;
  type: string;
  params: Record<string, unknown>;
  timeout?: number;
}

export type BrowserAction =
  | { type: 'navigate'; url: string }
  | { type: 'click'; selector: string }
  | { type: 'type'; selector: string; text: string }
  | { type: 'screenshot' }
  | { type: 'extractText'; selector?: string }
  | { type: 'getDom' }
  | { type: 'waitForSelector'; selector: string; timeout?: number };

export type FilesystemAction =
  | { type: 'read'; path: string }
  | { type: 'write'; path: string; content: string }
  | { type: 'list'; path: string; recursive?: boolean }
  | { type: 'move'; from: string; to: string }
  | { type: 'delete'; path: string }
  | { type: 'search'; path: string; pattern: string };

export type ShellAction = {
  type: 'execute';
  command: string;
  cwd?: string;
  timeout?: number;
};

export type ComputerUseAction =
  | { type: 'screenshot' }
  | { type: 'click'; x: number; y: number; button?: 'left' | 'right' | 'double' }
  | { type: 'type'; text: string }
  | { type: 'keypress'; keys: string }
  | { type: 'scroll'; x: number; y: number; direction: 'up' | 'down' }
  | { type: 'moveMouse'; x: number; y: number };
