# HeyWorkly Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build HeyWorkly, a local-first AI agent desktop platform for automating digital workers' computer tasks.

**Architecture:** 7-layer modular Agent OS with 5.5-layer reliability stack: Foundation (SQLite, event bus) -> Model Router (OpenRouter) -> Operators (browser, filesystem, computer use, shell, MCP) -> Skills Engine -> Agent Orchestrator -> Voice Engine -> Presentation (Electron + React). Reliability layers: L1 Grounding & Validation -> L2 Structured Execution (state machine, saga, circuit breaker) -> L3 Self-Correction (Reflexion, planning cache) -> L4 Multi-Model Verification -> L4.5 AI Supervisor -> L5 Human Oversight. Event-sourced architecture with lane queues, evaluation harness with pass^k consistency testing, online drift detection with model fallback. Each layer is an independent pnpm workspace package.

**Tech Stack:** Electron 33+, React 19, TypeScript 5.5, Tailwind CSS, shadcn/ui, Zustand, SQLite (better-sqlite3), OpenRouter API, @modelcontextprotocol/sdk, Playwright, nut.js, Picovoice Porcupine, pnpm workspaces.

**Reference:** See `docs/plans/2026-02-23-heyworkly-design.md` for full design.

---

## Phase 1: Foundation (Weeks 1-4)

### Task 1: Monorepo Scaffolding

**Files:**
- Create: `pnpm-workspace.yaml`
- Create: `package.json` (root)
- Create: `tsconfig.json` (root)
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `.prettierrc`
- Create: `apps/desktop/package.json`
- Create: `apps/desktop/tsconfig.json`
- Create: `apps/desktop/electron-builder.yml`

**Step 1: Initialize pnpm workspace**

```bash
cd /Users/aktheboss/heyworkly
pnpm init
```

**Step 2: Create pnpm-workspace.yaml**

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

**Step 3: Create root tsconfig.base.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "outDir": "./dist",
    "rootDir": "./src"
  }
}
```

**Step 4: Create root tsconfig.json**

```json
{
  "files": [],
  "references": [
    { "path": "apps/desktop" },
    { "path": "packages/core" },
    { "path": "packages/model-router" },
    { "path": "packages/agent-runtime" },
    { "path": "packages/mcp-manager" },
    { "path": "packages/operator-browser" },
    { "path": "packages/operator-computer" },
    { "path": "packages/operator-filesystem" },
    { "path": "packages/operator-shell" },
    { "path": "packages/skills-engine" },
    { "path": "packages/voice-engine" },
    { "path": "packages/security" }
  ]
}
```

**Step 5: Create .gitignore**

```
node_modules/
dist/
.env
*.db
*.db-journal
out/
.turbo/
```

**Step 6: Create .prettierrc**

```json
{
  "semi": true,
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 100,
  "tabWidth": 2
}
```

**Step 7: Commit**

```bash
git add -A
git commit -m "chore: initialize pnpm monorepo scaffolding"
```

---

### Task 2: Core Types Package

**Files:**
- Create: `packages/core/package.json`
- Create: `packages/core/tsconfig.json`
- Create: `packages/core/src/index.ts`
- Create: `packages/core/src/types/agent.ts`
- Create: `packages/core/src/types/model.ts`
- Create: `packages/core/src/types/operator.ts`
- Create: `packages/core/src/types/skill.ts`
- Create: `packages/core/src/types/event.ts`
- Create: `packages/core/src/types/security.ts`
- Test: `packages/core/src/__tests__/types.test.ts`

**Step 1: Create packages/core/package.json**

```json
{
  "name": "@heyworkly/core",
  "version": "0.1.0",
  "private": true,
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "scripts": {
    "build": "tsc",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "vitest": "^2.0.0"
  }
}
```

**Step 2: Create packages/core/tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"]
}
```

**Step 3: Write the agent types (packages/core/src/types/agent.ts)**

```typescript
export type AgentStatus = 'idle' | 'planning' | 'executing' | 'waiting_approval' | 'error' | 'completed';

export type OperatorType = 'computer-use' | 'browser' | 'mcp' | 'filesystem' | 'shell';

export type VerifyMethod = 'screenshot' | 'api-response' | 'file-check' | 'none';

export interface AgentStep {
  id: string;
  description: string;
  operator: OperatorType;
  delegateTo?: string;
  params: Record<string, unknown>;
  verifyWith: VerifyMethod;
  fallback?: AgentStep;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  result?: unknown;
  error?: string;
  costUsd?: number;
}

export interface AgentPlan {
  id: string;
  goal: string;
  steps: AgentStep[];
  parallelGroups?: string[][];
  createdAt: number;
}

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  avatar: string;
  operators: OperatorType[];
  mcpServers: string[];
  skills: string[];
  securityTier: 0 | 1 | 2 | 3;
  allowedSites?: string[];
  allowedPaths?: string[];
  budgetPerTask: number;
  triggers: AgentTrigger[];
  modelOverrides?: Partial<TaskModelMap>;
}

export interface AgentTrigger {
  type: 'manual' | 'schedule' | 'webhook' | 'file-change';
  config: Record<string, unknown>;
}

export interface TaskModelMap {
  planning: string;
  execution: string;
  vision: string;
  coding: string;
  conversation: string;
  research: string;
}

export interface AgentRun {
  id: string;
  agentId: string;
  plan: AgentPlan;
  status: AgentStatus;
  startedAt: number;
  completedAt?: number;
  totalCostUsd: number;
  actionCount: number;
}
```

**Step 4: Write the model types (packages/core/src/types/model.ts)**

```typescript
export interface ModelConfig {
  provider: 'openrouter';
  apiKey: string;
  defaultModel: string;
  taskModelMap: TaskModelMap;
  fallbackChain: string[];
  budgetLimit: BudgetLimit;
}

export interface TaskModelMap {
  planning: string;
  execution: string;
  vision: string;
  coding: string;
  conversation: string;
  research: string;
}

export interface BudgetLimit {
  daily: number;
  perTask: number;
  monthly: number;
}

export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
  contextLength: number;
  pricing: {
    prompt: number;
    completion: number;
  };
  capabilities: ('chat' | 'vision' | 'tools' | 'streaming')[];
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | ContentPart[];
  toolCallId?: string;
  toolCalls?: ToolCall[];
}

export interface ContentPart {
  type: 'text' | 'image_url';
  text?: string;
  image_url?: { url: string };
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface CompletionResponse {
  id: string;
  model: string;
  choices: {
    message: ChatMessage;
    finishReason: string;
  }[];
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    costUsd: number;
  };
}
```

**Step 5: Write the operator types (packages/core/src/types/operator.ts)**

```typescript
import { OperatorType } from './agent.js';

export interface OperatorResult {
  success: boolean;
  data?: unknown;
  error?: string;
  screenshot?: string; // base64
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
  type: string; // operator-specific action type
  params: Record<string, unknown>;
  timeout?: number;
}

// Browser operator actions
export type BrowserAction =
  | { type: 'navigate'; url: string }
  | { type: 'click'; selector: string }
  | { type: 'type'; selector: string; text: string }
  | { type: 'screenshot' }
  | { type: 'extractText'; selector?: string }
  | { type: 'waitForSelector'; selector: string; timeout?: number };

// Filesystem operator actions
export type FilesystemAction =
  | { type: 'read'; path: string }
  | { type: 'write'; path: string; content: string }
  | { type: 'list'; path: string; recursive?: boolean }
  | { type: 'move'; from: string; to: string }
  | { type: 'delete'; path: string }
  | { type: 'search'; path: string; pattern: string };

// Shell operator actions
export type ShellAction = {
  type: 'execute';
  command: string;
  cwd?: string;
  timeout?: number;
};

// Computer use operator actions
export type ComputerUseAction =
  | { type: 'screenshot' }
  | { type: 'click'; x: number; y: number; button?: 'left' | 'right' | 'double' }
  | { type: 'type'; text: string }
  | { type: 'keypress'; keys: string }
  | { type: 'scroll'; x: number; y: number; direction: 'up' | 'down' }
  | { type: 'moveMouse'; x: number; y: number };
```

**Step 6: Write event types (packages/core/src/types/event.ts)**

```typescript
export type EventType =
  | 'agent:started'
  | 'agent:step:started'
  | 'agent:step:completed'
  | 'agent:step:failed'
  | 'agent:completed'
  | 'agent:error'
  | 'agent:approval_needed'
  | 'model:request'
  | 'model:response'
  | 'model:stream_chunk'
  | 'operator:action'
  | 'operator:result'
  | 'skill:loaded'
  | 'skill:executed'
  | 'mcp:connected'
  | 'mcp:disconnected'
  | 'mcp:tool_called'
  | 'voice:wake_word'
  | 'voice:transcription'
  | 'voice:speaking'
  | 'system:error'
  | 'system:usage_update';

export interface HeyWorklyEvent {
  type: EventType;
  timestamp: number;
  agentId?: string;
  runId?: string;
  stepId?: string;
  data: Record<string, unknown>;
}

export type EventHandler = (event: HeyWorklyEvent) => void;

export interface EventBus {
  on(type: EventType, handler: EventHandler): () => void;
  emit(event: HeyWorklyEvent): void;
  removeAllListeners(type?: EventType): void;
}
```

**Step 7: Write security types (packages/core/src/types/security.ts)**

```typescript
export type SecurityTier = 0 | 1 | 2 | 3;

export interface Permission {
  operator: string;
  action: string;
  resource?: string;
  granted: boolean;
}

export interface SecurityPolicy {
  tier: SecurityTier;
  allowedSites: string[];
  blockedSites: string[];
  allowedPaths: string[];
  blockedPaths: string[];
  allowedCommands: string[];
  blockedCommands: string[];
  maxActionsPerMinute: number;
  requireApproval: boolean;
}

export interface AuditEntry {
  id: string;
  timestamp: number;
  agentId: string;
  runId: string;
  stepId: string;
  operator: string;
  action: string;
  params: Record<string, unknown>;
  result: 'success' | 'failure' | 'denied' | 'approved' | 'timeout';
  screenshotBefore?: string;
  screenshotAfter?: string;
  modelUsed?: string;
  costUsd?: number;
  durationMs: number;
}

export interface CredentialEntry {
  id: string;
  name: string;
  service: string;
  agentScope: string[]; // agent IDs that can access
  createdAt: number;
  lastUsedAt?: number;
}
```

**Step 7b: Write reliability types (packages/core/src/types/reliability.ts)**

```typescript
// Reliability Architecture Types - implements the 5-layer reliability stack

// Layer 1: Grounding & Validation
export type GroundingStrategy = 'visual' | 'textual' | 'structural' | 'auto';

export interface GroundingResult {
  strategy: GroundingStrategy;
  coordinates?: { x: number; y: number };
  selector?: string;
  confidence: number;
  fallbackUsed: boolean;
}

export interface OutputValidation {
  schemaValid: boolean;
  errors: string[];
  sanitized: boolean;
}

// Layer 2: Structured Execution
export type AgentStateMachineState =
  | 'idle'
  | 'planning'
  | 'grounding'
  | 'executing'
  | 'verifying'
  | 'self_correcting'
  | 'awaiting_approval'
  | 'compensating'
  | 'completed'
  | 'failed';

export interface StateCheckpoint {
  id: string;
  state: AgentStateMachineState;
  stepIndex: number;
  context: Record<string, unknown>;
  timestamp: number;
}

export interface SagaStep {
  stepId: string;
  action: string;
  compensationAction?: string;
  completed: boolean;
  result?: unknown;
}

export type CircuitBreakerState = 'closed' | 'open' | 'half_open';

export interface CircuitBreakerConfig {
  failureThreshold: number;
  resetTimeoutMs: number;
  halfOpenMaxAttempts: number;
}

// Layer 3: Self-Correction
export interface ReflexionInsight {
  id: string;
  taskType: string;
  failureDescription: string;
  insight: string;
  createdAt: number;
  useCount: number;
}

export interface VerificationResult {
  passed: boolean;
  confidence: number;
  method: 'screenshot-diff' | 'api-response' | 'file-check' | 'multi-model' | 'schema';
  details: string;
  preScreenshot?: string;
  postScreenshot?: string;
}

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

// Layer 4: Multi-Model Verification
export interface ConsensusResult {
  action: 'proceed' | 'retry' | 'escalate_to_human';
  confidence: number;
  modelVotes: Array<{
    model: string;
    vote: 'approve' | 'reject' | 'uncertain';
    reasoning: string;
  }>;
}

// Layer 5: Human Oversight
export interface EscalationRequest {
  id: string;
  reason: string;
  stepId: string;
  context: Record<string, unknown>;
  suggestedAction?: string;
  riskLevel: RiskLevel;
  timestamp: number;
}

// Error Recovery
export type ErrorClass = 'transient' | 'permanent' | 'degraded' | 'unknown';

export interface RetryPolicy {
  maxRetries: Record<ErrorClass, number>;
  backoffBaseMs: number;
  backoffMaxMs: number;
  jitterEnabled: boolean;
}

export interface GracefulDegradationChain {
  primary: string;      // Primary model/approach
  fallback: string;     // Fallback model/approach
  deterministic: string; // Rule-based handler
  human: boolean;       // Escalate to human as last resort
}

// Hybrid Automation Pyramid
export type AutomationLayer = 'hard_coded' | 'rule_based' | 'ai_workflow' | 'autonomous_agent';

export interface AutomationRouting {
  taskPattern: string;
  layer: AutomationLayer;
  confidence: number;
}
```

**Step 8: Write skill types (packages/core/src/types/skill.ts)**

```typescript
export interface SkillDefinition {
  name: string;
  description: string;
  triggers: string[];
  operators: string[];
  model: string;
  instructions: string;
  filePath: string;
}

export interface SkillMetadata {
  name: string;
  description: string;
  version: string;
  author: string;
  rating?: number;
  installs?: number;
  category: string;
  tags: string[];
}

export interface SkillStoreEntry extends SkillMetadata {
  id: string;
  price: number; // 0 = free
  installed: boolean;
  source: 'bundled' | 'marketplace' | 'composio' | 'custom';
}
```

**Step 9: Create the barrel export (packages/core/src/index.ts)**

```typescript
export * from './types/agent.js';
export * from './types/model.js';
export * from './types/operator.js';
export * from './types/event.js';
export * from './types/security.js';
export * from './types/skill.js';
export * from './types/reliability.js';
```

**Step 10: Write a basic type test**

```typescript
// packages/core/src/__tests__/types.test.ts
import { describe, it, expect } from 'vitest';
import type {
  AgentConfig,
  AgentStep,
  ModelConfig,
  SecurityPolicy,
  SkillDefinition,
  HeyWorklyEvent,
} from '../index.js';

describe('Core Types', () => {
  it('should create a valid AgentConfig', () => {
    const config: AgentConfig = {
      id: 'agent-1',
      name: 'Email Agent',
      description: 'Triages email',
      avatar: '📧',
      operators: ['mcp', 'browser'],
      mcpServers: ['gmail'],
      skills: ['email-triage'],
      securityTier: 2,
      allowedSites: ['mail.google.com'],
      allowedPaths: ['~/Documents/emails'],
      budgetPerTask: 0.25,
      triggers: [{ type: 'schedule', config: { cron: '0 7 * * *' } }],
    };
    expect(config.name).toBe('Email Agent');
    expect(config.securityTier).toBe(2);
  });

  it('should create a valid AgentStep', () => {
    const step: AgentStep = {
      id: 'step-1',
      description: 'Fetch unread emails',
      operator: 'mcp',
      params: { server: 'gmail', tool: 'list_unread' },
      verifyWith: 'api-response',
      status: 'pending',
    };
    expect(step.operator).toBe('mcp');
    expect(step.status).toBe('pending');
  });

  it('should create a valid SecurityPolicy', () => {
    const policy: SecurityPolicy = {
      tier: 2,
      allowedSites: ['*.google.com'],
      blockedSites: [],
      allowedPaths: ['/Users/test/Documents'],
      blockedPaths: ['/etc', '/usr'],
      allowedCommands: ['ls', 'cat'],
      blockedCommands: ['rm', 'sudo'],
      maxActionsPerMinute: 30,
      requireApproval: false,
    };
    expect(policy.tier).toBe(2);
    expect(policy.requireApproval).toBe(false);
  });

  it('should create a valid HeyWorklyEvent', () => {
    const event: HeyWorklyEvent = {
      type: 'agent:started',
      timestamp: Date.now(),
      agentId: 'agent-1',
      runId: 'run-1',
      data: { goal: 'Triage email' },
    };
    expect(event.type).toBe('agent:started');
  });
});
```

**Step 11: Install dependencies and run tests**

```bash
cd /Users/aktheboss/heyworkly
pnpm install
cd packages/core && pnpm test
```

Expected: All 4 tests PASS.

**Step 12: Commit**

```bash
git add packages/core/
git commit -m "feat: add @heyworkly/core types package with agent, model, operator, event, security, and skill types"
```

---

### Task 3: Event Bus Implementation

**Files:**
- Create: `packages/core/src/event-bus.ts`
- Test: `packages/core/src/__tests__/event-bus.test.ts`
- Modify: `packages/core/src/index.ts` (add export)

**Step 1: Write the failing test**

```typescript
// packages/core/src/__tests__/event-bus.test.ts
import { describe, it, expect, vi } from 'vitest';
import { createEventBus } from '../event-bus.js';
import type { HeyWorklyEvent } from '../types/event.js';

describe('EventBus', () => {
  it('should emit and receive events', () => {
    const bus = createEventBus();
    const handler = vi.fn();
    bus.on('agent:started', handler);

    const event: HeyWorklyEvent = {
      type: 'agent:started',
      timestamp: Date.now(),
      data: { goal: 'test' },
    };
    bus.emit(event);

    expect(handler).toHaveBeenCalledWith(event);
  });

  it('should unsubscribe when calling returned function', () => {
    const bus = createEventBus();
    const handler = vi.fn();
    const unsubscribe = bus.on('agent:started', handler);

    unsubscribe();
    bus.emit({ type: 'agent:started', timestamp: Date.now(), data: {} });

    expect(handler).not.toHaveBeenCalled();
  });

  it('should not call handlers for different event types', () => {
    const bus = createEventBus();
    const handler = vi.fn();
    bus.on('agent:started', handler);

    bus.emit({ type: 'agent:completed', timestamp: Date.now(), data: {} });

    expect(handler).not.toHaveBeenCalled();
  });

  it('should support multiple handlers for same event', () => {
    const bus = createEventBus();
    const handler1 = vi.fn();
    const handler2 = vi.fn();
    bus.on('agent:started', handler1);
    bus.on('agent:started', handler2);

    bus.emit({ type: 'agent:started', timestamp: Date.now(), data: {} });

    expect(handler1).toHaveBeenCalledTimes(1);
    expect(handler2).toHaveBeenCalledTimes(1);
  });

  it('should remove all listeners', () => {
    const bus = createEventBus();
    const handler = vi.fn();
    bus.on('agent:started', handler);
    bus.on('agent:completed', handler);

    bus.removeAllListeners();
    bus.emit({ type: 'agent:started', timestamp: Date.now(), data: {} });
    bus.emit({ type: 'agent:completed', timestamp: Date.now(), data: {} });

    expect(handler).not.toHaveBeenCalled();
  });

  it('should remove listeners for specific event type', () => {
    const bus = createEventBus();
    const handler = vi.fn();
    bus.on('agent:started', handler);
    bus.on('agent:completed', handler);

    bus.removeAllListeners('agent:started');
    bus.emit({ type: 'agent:started', timestamp: Date.now(), data: {} });
    bus.emit({ type: 'agent:completed', timestamp: Date.now(), data: {} });

    expect(handler).toHaveBeenCalledTimes(1);
  });
});
```

**Step 2: Run test to verify it fails**

```bash
cd /Users/aktheboss/heyworkly/packages/core && pnpm test
```

Expected: FAIL - cannot find module '../event-bus.js'

**Step 3: Write the implementation**

```typescript
// packages/core/src/event-bus.ts
import type { EventType, EventHandler, EventBus, HeyWorklyEvent } from './types/event.js';

export function createEventBus(): EventBus {
  const listeners = new Map<EventType, Set<EventHandler>>();

  return {
    on(type: EventType, handler: EventHandler): () => void {
      if (!listeners.has(type)) {
        listeners.set(type, new Set());
      }
      listeners.get(type)!.add(handler);

      return () => {
        listeners.get(type)?.delete(handler);
      };
    },

    emit(event: HeyWorklyEvent): void {
      const handlers = listeners.get(event.type);
      if (handlers) {
        for (const handler of handlers) {
          handler(event);
        }
      }
    },

    removeAllListeners(type?: EventType): void {
      if (type) {
        listeners.delete(type);
      } else {
        listeners.clear();
      }
    },
  };
}
```

**Step 4: Add export to index.ts**

Add to `packages/core/src/index.ts`:
```typescript
export { createEventBus } from './event-bus.js';
```

**Step 5: Run test to verify it passes**

```bash
cd /Users/aktheboss/heyworkly/packages/core && pnpm test
```

Expected: All tests PASS.

**Step 6: Commit**

```bash
git add packages/core/
git commit -m "feat: implement EventBus for cross-layer communication"
```

---

### Task 4: Model Router Package (OpenRouter Integration)

**Files:**
- Create: `packages/model-router/package.json`
- Create: `packages/model-router/tsconfig.json`
- Create: `packages/model-router/src/index.ts`
- Create: `packages/model-router/src/openrouter-client.ts`
- Create: `packages/model-router/src/cost-tracker.ts`
- Create: `packages/model-router/src/model-selector.ts`
- Test: `packages/model-router/src/__tests__/cost-tracker.test.ts`
- Test: `packages/model-router/src/__tests__/model-selector.test.ts`
- Test: `packages/model-router/src/__tests__/openrouter-client.test.ts`

**Step 1: Create package.json**

```json
{
  "name": "@heyworkly/model-router",
  "version": "0.1.0",
  "private": true,
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "scripts": {
    "build": "tsc",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@heyworkly/core": "workspace:*"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "vitest": "^2.0.0"
  }
}
```

**Step 2: Write the cost tracker test**

```typescript
// packages/model-router/src/__tests__/cost-tracker.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { CostTracker } from '../cost-tracker.js';

describe('CostTracker', () => {
  let tracker: CostTracker;

  beforeEach(() => {
    tracker = new CostTracker({
      daily: 5.0,
      perTask: 0.5,
      monthly: 100.0,
    });
  });

  it('should track costs per request', () => {
    tracker.recordUsage('task-1', 'claude-sonnet', 0.03);
    expect(tracker.getTaskCost('task-1')).toBe(0.03);
  });

  it('should accumulate daily costs', () => {
    tracker.recordUsage('task-1', 'claude-sonnet', 0.03);
    tracker.recordUsage('task-2', 'gpt-4o', 0.05);
    expect(tracker.getDailyCost()).toBe(0.08);
  });

  it('should check if within budget', () => {
    expect(tracker.isWithinBudget('task-1', 0.4)).toBe(true);
    expect(tracker.isWithinBudget('task-1', 0.6)).toBe(false); // exceeds perTask
  });

  it('should detect daily limit exceeded', () => {
    for (let i = 0; i < 100; i++) {
      tracker.recordUsage(`task-${i}`, 'claude', 0.05);
    }
    expect(tracker.isWithinBudget('task-new', 0.01)).toBe(false);
  });

  it('should return cost breakdown by model', () => {
    tracker.recordUsage('task-1', 'claude-sonnet', 0.10);
    tracker.recordUsage('task-2', 'gpt-4o', 0.05);
    tracker.recordUsage('task-3', 'claude-sonnet', 0.08);

    const breakdown = tracker.getCostBreakdown();
    expect(breakdown['claude-sonnet']).toBe(0.18);
    expect(breakdown['gpt-4o']).toBe(0.05);
  });
});
```

**Step 3: Run test to verify it fails**

```bash
cd /Users/aktheboss/heyworkly/packages/model-router && pnpm test
```

Expected: FAIL

**Step 4: Implement CostTracker**

```typescript
// packages/model-router/src/cost-tracker.ts
import type { BudgetLimit } from '@heyworkly/core';

interface UsageRecord {
  taskId: string;
  model: string;
  costUsd: number;
  timestamp: number;
}

export class CostTracker {
  private records: UsageRecord[] = [];
  private budgetLimit: BudgetLimit;

  constructor(budgetLimit: BudgetLimit) {
    this.budgetLimit = budgetLimit;
  }

  recordUsage(taskId: string, model: string, costUsd: number): void {
    this.records.push({
      taskId,
      model,
      costUsd,
      timestamp: Date.now(),
    });
  }

  getTaskCost(taskId: string): number {
    return this.records
      .filter((r) => r.taskId === taskId)
      .reduce((sum, r) => sum + r.costUsd, 0);
  }

  getDailyCost(): number {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    return this.records
      .filter((r) => r.timestamp >= startOfDay.getTime())
      .reduce((sum, r) => sum + r.costUsd, 0);
  }

  getMonthlyCost(): number {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    return this.records
      .filter((r) => r.timestamp >= startOfMonth.getTime())
      .reduce((sum, r) => sum + r.costUsd, 0);
  }

  isWithinBudget(taskId: string, estimatedCost: number): boolean {
    const taskCost = this.getTaskCost(taskId) + estimatedCost;
    if (taskCost > this.budgetLimit.perTask) return false;

    const dailyCost = this.getDailyCost() + estimatedCost;
    if (dailyCost > this.budgetLimit.daily) return false;

    const monthlyCost = this.getMonthlyCost() + estimatedCost;
    if (monthlyCost > this.budgetLimit.monthly) return false;

    return true;
  }

  getCostBreakdown(): Record<string, number> {
    const breakdown: Record<string, number> = {};
    for (const record of this.records) {
      breakdown[record.model] = (breakdown[record.model] || 0) + record.costUsd;
    }
    return breakdown;
  }

  setBudgetLimit(limit: BudgetLimit): void {
    this.budgetLimit = limit;
  }
}
```

**Step 5: Run test to verify it passes**

```bash
cd /Users/aktheboss/heyworkly/packages/model-router && pnpm test
```

Expected: All 5 tests PASS.

**Step 6: Write model selector test**

```typescript
// packages/model-router/src/__tests__/model-selector.test.ts
import { describe, it, expect } from 'vitest';
import { ModelSelector } from '../model-selector.js';
import type { TaskModelMap } from '@heyworkly/core';

describe('ModelSelector', () => {
  const taskModelMap: TaskModelMap = {
    planning: 'anthropic/claude-sonnet-4-6',
    execution: 'anthropic/claude-haiku-4-5',
    vision: 'openai/gpt-4o',
    coding: 'anthropic/claude-sonnet-4-6',
    conversation: 'openai/gpt-4o-mini',
    research: 'google/gemini-2.5-pro',
  };

  const fallbackChain = [
    'anthropic/claude-sonnet-4-6',
    'openai/gpt-4o',
    'google/gemini-2.5-pro',
  ];

  it('should select model for task type', () => {
    const selector = new ModelSelector(taskModelMap, fallbackChain);
    expect(selector.getModelForTask('planning')).toBe('anthropic/claude-sonnet-4-6');
    expect(selector.getModelForTask('vision')).toBe('openai/gpt-4o');
  });

  it('should return fallback chain', () => {
    const selector = new ModelSelector(taskModelMap, fallbackChain);
    const chain = selector.getFallbackChain('planning');
    expect(chain[0]).toBe('anthropic/claude-sonnet-4-6');
    expect(chain.length).toBe(3);
  });

  it('should allow overriding model for task', () => {
    const selector = new ModelSelector(taskModelMap, fallbackChain);
    selector.setModelForTask('planning', 'openai/gpt-4o');
    expect(selector.getModelForTask('planning')).toBe('openai/gpt-4o');
  });
});
```

**Step 7: Implement ModelSelector**

```typescript
// packages/model-router/src/model-selector.ts
import type { TaskModelMap } from '@heyworkly/core';

export type TaskType = keyof TaskModelMap;

export class ModelSelector {
  private taskModelMap: TaskModelMap;
  private fallbackChain: string[];

  constructor(taskModelMap: TaskModelMap, fallbackChain: string[]) {
    this.taskModelMap = { ...taskModelMap };
    this.fallbackChain = [...fallbackChain];
  }

  getModelForTask(taskType: TaskType): string {
    return this.taskModelMap[taskType];
  }

  getFallbackChain(taskType: TaskType): string[] {
    const primary = this.taskModelMap[taskType];
    const chain = [primary, ...this.fallbackChain.filter((m) => m !== primary)];
    return chain;
  }

  setModelForTask(taskType: TaskType, model: string): void {
    this.taskModelMap[taskType] = model;
  }

  getTaskModelMap(): TaskModelMap {
    return { ...this.taskModelMap };
  }
}
```

**Step 8: Write OpenRouter client test (with mocked fetch)**

```typescript
// packages/model-router/src/__tests__/openrouter-client.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OpenRouterClient } from '../openrouter-client.js';

// Mock global fetch
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('OpenRouterClient', () => {
  let client: OpenRouterClient;

  beforeEach(() => {
    client = new OpenRouterClient('test-api-key');
    mockFetch.mockReset();
  });

  it('should send chat completion request', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'gen-123',
        model: 'anthropic/claude-sonnet-4-6',
        choices: [
          {
            message: { role: 'assistant', content: 'Hello!' },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: 10,
          completion_tokens: 5,
          total_tokens: 15,
        },
      }),
    });

    const response = await client.chat({
      model: 'anthropic/claude-sonnet-4-6',
      messages: [{ role: 'user', content: 'Hi' }],
    });

    expect(response.choices[0].message.content).toBe('Hello!');
    expect(mockFetch).toHaveBeenCalledWith(
      'https://openrouter.ai/api/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer test-api-key',
        }),
      }),
    );
  });

  it('should throw on API error', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: 'Invalid API key' } }),
    });

    await expect(
      client.chat({
        model: 'anthropic/claude-sonnet-4-6',
        messages: [{ role: 'user', content: 'Hi' }],
      }),
    ).rejects.toThrow('Invalid API key');
  });

  it('should include tool definitions when provided', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'gen-456',
        model: 'anthropic/claude-sonnet-4-6',
        choices: [
          {
            message: {
              role: 'assistant',
              content: null,
              tool_calls: [
                {
                  id: 'call-1',
                  type: 'function',
                  function: { name: 'read_file', arguments: '{"path":"/tmp/test.txt"}' },
                },
              ],
            },
            finish_reason: 'tool_calls',
          },
        ],
        usage: { prompt_tokens: 20, completion_tokens: 15, total_tokens: 35 },
      }),
    });

    const response = await client.chat({
      model: 'anthropic/claude-sonnet-4-6',
      messages: [{ role: 'user', content: 'Read the file' }],
      tools: [
        {
          type: 'function',
          function: {
            name: 'read_file',
            description: 'Read a file',
            parameters: { type: 'object', properties: { path: { type: 'string' } } },
          },
        },
      ],
    });

    expect(response.choices[0].message.tool_calls?.[0].function.name).toBe('read_file');
  });
});
```

**Step 9: Implement OpenRouterClient**

```typescript
// packages/model-router/src/openrouter-client.ts
import type { ChatMessage, ToolDefinition, CompletionResponse } from '@heyworkly/core';

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  tools?: ToolDefinition[];
  stream?: boolean;
  temperature?: number;
  maxTokens?: number;
}

export class OpenRouterClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey: string, baseUrl: string = OPENROUTER_BASE_URL) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
  }

  async chat(request: ChatRequest): Promise<CompletionResponse> {
    const body: Record<string, unknown> = {
      model: request.model,
      messages: request.messages,
      stream: request.stream ?? false,
    };

    if (request.tools?.length) {
      body.tools = request.tools;
    }
    if (request.temperature !== undefined) {
      body.temperature = request.temperature;
    }
    if (request.maxTokens !== undefined) {
      body.max_tokens = request.maxTokens;
    }

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://heyworkly.com',
        'X-Title': 'HeyWorkly',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message ?? `OpenRouter API error: ${response.status}`);
    }

    const data = await response.json();

    return {
      id: data.id,
      model: data.model,
      choices: data.choices.map((c: Record<string, unknown>) => ({
        message: c.message as ChatMessage,
        finishReason: c.finish_reason as string,
      })),
      usage: {
        promptTokens: data.usage?.prompt_tokens ?? 0,
        completionTokens: data.usage?.completion_tokens ?? 0,
        totalTokens: data.usage?.total_tokens ?? 0,
        costUsd: data.usage?.cost ?? 0,
      },
    };
  }

  async listModels(): Promise<Array<{ id: string; name: string; pricing: Record<string, string> }>> {
    const response = await fetch(`${this.baseUrl}/models`, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to list models: ${response.status}`);
    }

    const data = await response.json();
    return data.data;
  }

  setApiKey(apiKey: string): void {
    this.apiKey = apiKey;
  }
}
```

**Step 10: Create barrel export**

```typescript
// packages/model-router/src/index.ts
export { OpenRouterClient } from './openrouter-client.js';
export type { ChatRequest } from './openrouter-client.js';
export { CostTracker } from './cost-tracker.js';
export { ModelSelector } from './model-selector.js';
export type { TaskType } from './model-selector.js';
```

**Step 11: Run all tests**

```bash
cd /Users/aktheboss/heyworkly/packages/model-router && pnpm test
```

Expected: All 11 tests PASS.

**Step 12: Commit**

```bash
git add packages/model-router/
git commit -m "feat: add @heyworkly/model-router with OpenRouter client, cost tracker, and model selector"
```

---

### Task 5: Security Package

**Files:**
- Create: `packages/security/package.json`
- Create: `packages/security/tsconfig.json`
- Create: `packages/security/src/index.ts`
- Create: `packages/security/src/permission-manager.ts`
- Create: `packages/security/src/audit-logger.ts`
- Test: `packages/security/src/__tests__/permission-manager.test.ts`
- Test: `packages/security/src/__tests__/audit-logger.test.ts`

**Step 1: Create package.json**

```json
{
  "name": "@heyworkly/security",
  "version": "0.1.0",
  "private": true,
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "scripts": {
    "build": "tsc",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@heyworkly/core": "workspace:*"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "vitest": "^2.0.0"
  }
}
```

**Step 2: Write permission manager test**

```typescript
// packages/security/src/__tests__/permission-manager.test.ts
import { describe, it, expect } from 'vitest';
import { PermissionManager } from '../permission-manager.js';
import type { SecurityPolicy } from '@heyworkly/core';

describe('PermissionManager', () => {
  it('tier 0: should deny all write operations', () => {
    const pm = new PermissionManager({ tier: 0 } as SecurityPolicy);
    expect(pm.canExecute('filesystem', 'write', '/tmp/test.txt')).toBe(false);
    expect(pm.canExecute('shell', 'execute', 'ls')).toBe(false);
    expect(pm.canExecute('browser', 'click', 'button')).toBe(false);
  });

  it('tier 0: should allow read operations', () => {
    const pm = new PermissionManager({
      tier: 0,
      allowedPaths: ['/Users/test'],
      blockedPaths: [],
      allowedSites: ['*'],
      blockedSites: [],
      allowedCommands: [],
      blockedCommands: [],
      maxActionsPerMinute: 30,
      requireApproval: false,
    });
    expect(pm.canExecute('filesystem', 'read', '/Users/test/file.txt')).toBe(true);
    expect(pm.canExecute('browser', 'screenshot', '')).toBe(true);
  });

  it('tier 1: should require approval for all actions', () => {
    const pm = new PermissionManager({
      tier: 1,
      allowedPaths: ['/Users/test'],
      blockedPaths: [],
      allowedSites: ['*'],
      blockedSites: [],
      allowedCommands: ['ls'],
      blockedCommands: ['rm', 'sudo'],
      maxActionsPerMinute: 30,
      requireApproval: true,
    });
    expect(pm.requiresApproval('filesystem', 'write')).toBe(true);
    expect(pm.requiresApproval('shell', 'execute')).toBe(true);
  });

  it('tier 2: should allow within scoped boundaries', () => {
    const pm = new PermissionManager({
      tier: 2,
      allowedPaths: ['/Users/test/Documents'],
      blockedPaths: ['/Users/test/Documents/secret'],
      allowedSites: ['mail.google.com', 'github.com'],
      blockedSites: [],
      allowedCommands: ['ls', 'cat', 'grep'],
      blockedCommands: ['rm', 'sudo', 'chmod'],
      maxActionsPerMinute: 30,
      requireApproval: false,
    });
    expect(pm.canExecute('filesystem', 'write', '/Users/test/Documents/file.txt')).toBe(true);
    expect(pm.canExecute('filesystem', 'write', '/Users/test/Documents/secret/key.txt')).toBe(false);
    expect(pm.canExecute('filesystem', 'write', '/etc/passwd')).toBe(false);
    expect(pm.canExecute('browser', 'navigate', 'https://mail.google.com')).toBe(true);
    expect(pm.canExecute('browser', 'navigate', 'https://evil.com')).toBe(false);
    expect(pm.canExecute('shell', 'execute', 'ls -la')).toBe(true);
    expect(pm.canExecute('shell', 'execute', 'rm -rf /')).toBe(false);
  });

  it('tier 3: should allow everything', () => {
    const pm = new PermissionManager({
      tier: 3,
      allowedPaths: [],
      blockedPaths: [],
      allowedSites: [],
      blockedSites: [],
      allowedCommands: [],
      blockedCommands: [],
      maxActionsPerMinute: 60,
      requireApproval: false,
    });
    expect(pm.canExecute('filesystem', 'write', '/any/path')).toBe(true);
    expect(pm.canExecute('shell', 'execute', 'anything')).toBe(true);
  });

  it('should enforce rate limiting', () => {
    const pm = new PermissionManager({
      tier: 3,
      allowedPaths: [],
      blockedPaths: [],
      allowedSites: [],
      blockedSites: [],
      allowedCommands: [],
      blockedCommands: [],
      maxActionsPerMinute: 2,
      requireApproval: false,
    });
    expect(pm.checkRateLimit()).toBe(true);
    pm.recordAction();
    expect(pm.checkRateLimit()).toBe(true);
    pm.recordAction();
    expect(pm.checkRateLimit()).toBe(false);
  });
});
```

**Step 3: Implement PermissionManager**

```typescript
// packages/security/src/permission-manager.ts
import type { SecurityPolicy, SecurityTier } from '@heyworkly/core';

const READ_ONLY_ACTIONS = new Set(['read', 'list', 'search', 'screenshot', 'extractText']);

export class PermissionManager {
  private policy: SecurityPolicy;
  private actionTimestamps: number[] = [];

  constructor(policy: SecurityPolicy) {
    this.policy = policy;
  }

  canExecute(operator: string, action: string, resource: string): boolean {
    if (this.policy.tier === 0) {
      return READ_ONLY_ACTIONS.has(action) && this.isResourceAllowed(operator, resource);
    }

    if (this.policy.tier === 3) {
      return true;
    }

    // Tier 1 and 2: check specific permissions
    if (operator === 'filesystem') {
      return this.isPathAllowed(resource);
    }

    if (operator === 'browser' && (action === 'navigate' || action === 'click')) {
      return this.isSiteAllowed(resource);
    }

    if (operator === 'shell') {
      return this.isCommandAllowed(resource);
    }

    // Default: allow for tier 2+
    return this.policy.tier >= 2;
  }

  requiresApproval(operator: string, action: string): boolean {
    if (this.policy.tier === 1) return !READ_ONLY_ACTIONS.has(action);
    return this.policy.requireApproval;
  }

  checkRateLimit(): boolean {
    const oneMinuteAgo = Date.now() - 60_000;
    this.actionTimestamps = this.actionTimestamps.filter((t) => t > oneMinuteAgo);
    return this.actionTimestamps.length < this.policy.maxActionsPerMinute;
  }

  recordAction(): void {
    this.actionTimestamps.push(Date.now());
  }

  updatePolicy(policy: SecurityPolicy): void {
    this.policy = policy;
  }

  private isResourceAllowed(operator: string, resource: string): boolean {
    if (operator === 'filesystem') return this.isPathAllowed(resource);
    return true;
  }

  private isPathAllowed(path: string): boolean {
    if (this.policy.allowedPaths.length === 0 && this.policy.tier >= 3) return true;

    const isBlocked = this.policy.blockedPaths.some((blocked) => path.startsWith(blocked));
    if (isBlocked) return false;

    if (this.policy.allowedPaths.length === 0) return this.policy.tier >= 3;
    return this.policy.allowedPaths.some((allowed) => path.startsWith(allowed));
  }

  private isSiteAllowed(url: string): boolean {
    if (this.policy.allowedSites.length === 0 && this.policy.tier >= 3) return true;
    if (this.policy.allowedSites.includes('*')) return true;

    try {
      const hostname = new URL(url).hostname;
      const isBlocked = this.policy.blockedSites.some((site) => hostname.includes(site));
      if (isBlocked) return false;

      return this.policy.allowedSites.some((site) => hostname.includes(site));
    } catch {
      return false;
    }
  }

  private isCommandAllowed(command: string): boolean {
    if (this.policy.allowedCommands.length === 0 && this.policy.tier >= 3) return true;

    const baseCommand = command.split(/\s+/)[0];

    const isBlocked = this.policy.blockedCommands.some(
      (blocked) => baseCommand === blocked || command.includes(blocked),
    );
    if (isBlocked) return false;

    if (this.policy.allowedCommands.length === 0) return this.policy.tier >= 3;
    return this.policy.allowedCommands.includes(baseCommand);
  }
}
```

**Step 4: Write audit logger test**

```typescript
// packages/security/src/__tests__/audit-logger.test.ts
import { describe, it, expect } from 'vitest';
import { AuditLogger } from '../audit-logger.js';

describe('AuditLogger', () => {
  it('should log an audit entry', () => {
    const logger = new AuditLogger();
    logger.log({
      agentId: 'agent-1',
      runId: 'run-1',
      stepId: 'step-1',
      operator: 'filesystem',
      action: 'write',
      params: { path: '/tmp/test.txt' },
      result: 'success',
      durationMs: 50,
    });

    const entries = logger.getEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0].operator).toBe('filesystem');
    expect(entries[0].result).toBe('success');
    expect(entries[0].id).toBeDefined();
    expect(entries[0].timestamp).toBeDefined();
  });

  it('should filter entries by agent', () => {
    const logger = new AuditLogger();
    logger.log({ agentId: 'a1', runId: 'r1', stepId: 's1', operator: 'fs', action: 'read', params: {}, result: 'success', durationMs: 10 });
    logger.log({ agentId: 'a2', runId: 'r2', stepId: 's2', operator: 'fs', action: 'read', params: {}, result: 'success', durationMs: 10 });

    expect(logger.getEntriesByAgent('a1')).toHaveLength(1);
    expect(logger.getEntriesByAgent('a2')).toHaveLength(1);
  });

  it('should return daily summary', () => {
    const logger = new AuditLogger();
    logger.log({ agentId: 'a1', runId: 'r1', stepId: 's1', operator: 'fs', action: 'read', params: {}, result: 'success', durationMs: 10, costUsd: 0.01 });
    logger.log({ agentId: 'a1', runId: 'r1', stepId: 's2', operator: 'browser', action: 'click', params: {}, result: 'failure', durationMs: 20, costUsd: 0.02 });
    logger.log({ agentId: 'a1', runId: 'r1', stepId: 's3', operator: 'mcp', action: 'tool', params: {}, result: 'denied', durationMs: 5 });

    const summary = logger.getDailySummary();
    expect(summary.totalActions).toBe(3);
    expect(summary.successes).toBe(1);
    expect(summary.failures).toBe(1);
    expect(summary.denials).toBe(1);
    expect(summary.totalCostUsd).toBeCloseTo(0.03);
  });
});
```

**Step 5: Implement AuditLogger**

```typescript
// packages/security/src/audit-logger.ts
import type { AuditEntry } from '@heyworkly/core';

type AuditInput = Omit<AuditEntry, 'id' | 'timestamp'>;

export interface DailySummary {
  totalActions: number;
  successes: number;
  failures: number;
  denials: number;
  totalCostUsd: number;
  totalDurationMs: number;
}

export class AuditLogger {
  private entries: AuditEntry[] = [];
  private idCounter = 0;

  log(input: AuditInput): AuditEntry {
    const entry: AuditEntry = {
      ...input,
      id: `audit-${++this.idCounter}`,
      timestamp: Date.now(),
    };
    this.entries.push(entry);
    return entry;
  }

  getEntries(): AuditEntry[] {
    return [...this.entries];
  }

  getEntriesByAgent(agentId: string): AuditEntry[] {
    return this.entries.filter((e) => e.agentId === agentId);
  }

  getEntriesByRun(runId: string): AuditEntry[] {
    return this.entries.filter((e) => e.runId === runId);
  }

  getDailySummary(): DailySummary {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todayEntries = this.entries.filter((e) => e.timestamp >= startOfDay.getTime());

    return {
      totalActions: todayEntries.length,
      successes: todayEntries.filter((e) => e.result === 'success').length,
      failures: todayEntries.filter((e) => e.result === 'failure').length,
      denials: todayEntries.filter((e) => e.result === 'denied').length,
      totalCostUsd: todayEntries.reduce((sum, e) => sum + (e.costUsd ?? 0), 0),
      totalDurationMs: todayEntries.reduce((sum, e) => sum + e.durationMs, 0),
    };
  }
}
```

**Step 6: Create barrel export**

```typescript
// packages/security/src/index.ts
export { PermissionManager } from './permission-manager.js';
export { AuditLogger } from './audit-logger.js';
export type { DailySummary } from './audit-logger.js';
```

**Step 7: Run all tests**

```bash
cd /Users/aktheboss/heyworkly/packages/security && pnpm test
```

Expected: All tests PASS.

**Step 8: Commit**

```bash
git add packages/security/
git commit -m "feat: add @heyworkly/security with tiered PermissionManager and AuditLogger"
```

---

### Task 6: Electron Desktop App Shell

**Files:**
- Create: `apps/desktop/package.json`
- Create: `apps/desktop/tsconfig.json`
- Create: `apps/desktop/electron-builder.yml`
- Create: `apps/desktop/src/main/index.ts`
- Create: `apps/desktop/src/main/ipc.ts`
- Create: `apps/desktop/src/preload/index.ts`
- Create: `apps/desktop/src/renderer/index.html`
- Create: `apps/desktop/src/renderer/main.tsx`
- Create: `apps/desktop/src/renderer/App.tsx`
- Create: `apps/desktop/vite.config.ts` (for renderer)
- Create: `apps/desktop/electron.vite.config.ts`

**Step 1: Create apps/desktop/package.json**

```json
{
  "name": "@heyworkly/desktop",
  "version": "0.1.0",
  "private": true,
  "main": "./dist/main/index.js",
  "scripts": {
    "dev": "electron-vite dev",
    "build": "electron-vite build",
    "preview": "electron-vite preview",
    "start": "electron ."
  },
  "dependencies": {
    "@heyworkly/core": "workspace:*",
    "@heyworkly/model-router": "workspace:*",
    "@heyworkly/security": "workspace:*",
    "better-sqlite3": "^11.0.0",
    "zustand": "^5.0.0"
  },
  "devDependencies": {
    "@types/better-sqlite3": "^7.6.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.0.0",
    "autoprefixer": "^10.4.0",
    "electron": "^33.0.0",
    "electron-builder": "^25.0.0",
    "electron-vite": "^2.0.0",
    "postcss": "^8.4.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.5.0",
    "vite": "^6.0.0"
  }
}
```

**Step 2: Create Electron main process entry**

```typescript
// apps/desktop/src/main/index.ts
import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import { setupIPC } from './ipc.js';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'HeyWorkly',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();
  setupIPC(ipcMain);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
```

**Step 3: Create IPC handlers stub**

```typescript
// apps/desktop/src/main/ipc.ts
import type { IpcMain } from 'electron';

export function setupIPC(ipcMain: IpcMain): void {
  // Model router
  ipcMain.handle('model:chat', async (_event, request) => {
    // Will be implemented in Task 7
    return { placeholder: true };
  });

  ipcMain.handle('model:list', async () => {
    return [];
  });

  // Settings
  ipcMain.handle('settings:get', async (_event, key: string) => {
    return null;
  });

  ipcMain.handle('settings:set', async (_event, key: string, value: unknown) => {
    return true;
  });
}
```

**Step 4: Create preload script**

```typescript
// apps/desktop/src/preload/index.ts
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('heyworkly', {
  model: {
    chat: (request: unknown) => ipcRenderer.invoke('model:chat', request),
    list: () => ipcRenderer.invoke('model:list'),
  },
  settings: {
    get: (key: string) => ipcRenderer.invoke('settings:get', key),
    set: (key: string, value: unknown) => ipcRenderer.invoke('settings:set', key, value),
  },
  onEvent: (callback: (event: unknown) => void) => {
    ipcRenderer.on('heyworkly:event', (_event, data) => callback(data));
    return () => {
      ipcRenderer.removeAllListeners('heyworkly:event');
    };
  },
});
```

**Step 5: Create renderer HTML**

```html
<!-- apps/desktop/src/renderer/index.html -->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>HeyWorkly</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="./main.tsx"></script>
</body>
</html>
```

**Step 6: Create React entry point**

```tsx
// apps/desktop/src/renderer/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App.js';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

**Step 7: Create App component (home dashboard skeleton)**

```tsx
// apps/desktop/src/renderer/App.tsx
import React, { useState } from 'react';

type Page = 'home' | 'agents' | 'tasks' | 'skills' | 'store' | 'settings';

export function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home');

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900">
      {/* Sidebar */}
      <nav className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-4 gap-2">
        <NavButton icon="🏠" label="Home" active={currentPage === 'home'} onClick={() => setCurrentPage('home')} />
        <NavButton icon="🤖" label="Agents" active={currentPage === 'agents'} onClick={() => setCurrentPage('agents')} />
        <NavButton icon="📋" label="Tasks" active={currentPage === 'tasks'} onClick={() => setCurrentPage('tasks')} />
        <NavButton icon="🔧" label="Skills" active={currentPage === 'skills'} onClick={() => setCurrentPage('skills')} />
        <NavButton icon="🏪" label="Store" active={currentPage === 'store'} onClick={() => setCurrentPage('store')} />
        <div className="flex-1" />
        <NavButton icon="⚙️" label="Settings" active={currentPage === 'settings'} onClick={() => setCurrentPage('settings')} />
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-6">
        {currentPage === 'home' && <HomePage />}
        {currentPage === 'settings' && <SettingsPage />}
        {currentPage !== 'home' && currentPage !== 'settings' && (
          <div className="flex items-center justify-center h-full text-gray-400">
            <p>{currentPage} page - coming soon</p>
          </div>
        )}
      </main>
    </div>
  );
}

function NavButton({ icon, label, active, onClick }: { icon: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-12 h-12 rounded-lg flex flex-col items-center justify-center text-xs gap-0.5 transition-colors ${
        active ? 'bg-blue-50 text-blue-600' : 'text-gray-500 hover:bg-gray-100'
      }`}
      title={label}
    >
      <span className="text-lg">{icon}</span>
      <span className="text-[10px]">{label}</span>
    </button>
  );
}

function HomePage() {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Good morning! What would you like to automate?</h1>

      {/* Chat Input */}
      <div className="mb-8">
        <div className="flex items-center gap-2 p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
          <input
            type="text"
            placeholder='Type a task or say "Hey Workly"...'
            className="flex-1 outline-none text-gray-700"
          />
          <button className="p-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition-colors">
            ▶
          </button>
        </div>
      </div>

      {/* Quick Actions + Running Agents */}
      <div className="grid grid-cols-2 gap-6">
        <div>
          <h2 className="text-sm font-medium text-gray-500 mb-3">QUICK ACTIONS</h2>
          <div className="grid grid-cols-2 gap-3">
            <QuickAction icon="📧" label="Email Triage" />
            <QuickAction icon="🌐" label="Web Research" />
            <QuickAction icon="📁" label="File Organize" />
            <QuickAction icon="📱" label="Social Post" />
          </div>
        </div>
        <div>
          <h2 className="text-sm font-medium text-gray-500 mb-3">RUNNING AGENTS</h2>
          <p className="text-gray-400 text-sm">No agents running. Start one above!</p>
        </div>
      </div>
    </div>
  );
}

function QuickAction({ icon, label }: { icon: string; label: string }) {
  return (
    <button className="p-4 bg-white rounded-xl border border-gray-200 hover:border-blue-300 hover:shadow-sm transition-all text-left">
      <span className="text-2xl">{icon}</span>
      <p className="text-sm font-medium mt-1">{label}</p>
    </button>
  );
}

function SettingsPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Settings</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-4">
        <h2 className="text-lg font-medium mb-4">AI Models</h2>
        <label className="block text-sm font-medium text-gray-700 mb-1">OpenRouter API Key</label>
        <input
          type="password"
          placeholder="sk-or-v1-..."
          className="w-full p-3 border border-gray-300 rounded-lg outline-none focus:border-blue-500"
        />
        <p className="text-xs text-gray-400 mt-1">
          Get your API key at openrouter.ai
        </p>
      </div>
    </div>
  );
}
```

**Step 8: Create Tailwind CSS file**

```css
/* apps/desktop/src/renderer/styles.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen,
    Ubuntu, Cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
  -webkit-font-smoothing: antialiased;
}
```

**Step 9: Install dependencies**

```bash
cd /Users/aktheboss/heyworkly && pnpm install
```

**Step 10: Commit**

```bash
git add apps/desktop/
git commit -m "feat: add Electron desktop app shell with React UI, sidebar nav, home dashboard, and settings page"
```

---

## Phase 2: Core Operators (Weeks 5-8) - Task Outlines

### Task 7: MCP Manager Package

**Files:**
- Create: `packages/mcp-manager/src/mcp-client-manager.ts` - Manages lifecycle of MCP server connections
- Create: `packages/mcp-manager/src/mcp-server-config.ts` - Server configuration loading
- Test: `packages/mcp-manager/src/__tests__/mcp-client-manager.test.ts`

**Key implementation:**
- Use `@modelcontextprotocol/sdk` for MCP client
- Support both `stdio` and `streamable-http` transports
- Auto-start configured servers on app launch
- Expose tools from all connected servers in a unified registry
- Handle server crashes with auto-restart

---

### Task 8: Filesystem Operator

**Files:**
- Create: `packages/operator-filesystem/src/filesystem-operator.ts`
- Create: `packages/operator-filesystem/src/file-backup.ts` - Auto-backup before modifications
- Test: `packages/operator-filesystem/src/__tests__/filesystem-operator.test.ts`

**Key implementation:**
- Read, write, list, move, delete, search operations
- Path validation against security policy before every operation
- Auto-backup of files before modification (undo support)
- Glob-based file search
- File content analysis for AI (extract text from common formats)

---

### Task 9: Browser Operator (DOM Distillation + Hybrid Grounding)

**Files:**
- Create: `packages/operator-browser/src/browser-operator.ts`
- Create: `packages/operator-browser/src/browser-pool.ts` - Manage browser instances
- Create: `packages/operator-browser/src/dom-distiller.ts` - Strip DOM to labeled interactive elements (Browser Use pattern)
- Create: `packages/operator-browser/src/a11y-extractor.ts` - Accessibility tree extraction
- Test: `packages/operator-browser/src/__tests__/browser-operator.test.ts`
- Test: `packages/operator-browser/src/__tests__/dom-distiller.test.ts`

**Key implementation:**
- **DOM Distillation** (Browser Use pattern, 89.1% WebVoyager): Strip raw HTML (10,000+ nodes) to ~50 labeled interactive elements with numeric IDs. LLM references elements by ID, not selectors.
- Playwright for DOM-based automation (fast, reliable)
- Puppeteer/CDP fallback for vision-based automation
- Isolated browser profiles (not user's logged-in browser)
- Screenshot capture for pre/post verification (screenshot diff)
- Accessibility tree extraction for better element targeting
- Site allowlist/blocklist enforcement from security policy
- Multi-tab support with isolated state per tab

---

### Task 10: Shell Operator

**Files:**
- Create: `packages/operator-shell/src/shell-operator.ts`
- Create: `packages/operator-shell/src/sandbox.ts` - Command sandboxing
- Test: `packages/operator-shell/src/__tests__/shell-operator.test.ts`

**Key implementation:**
- Sandboxed command execution via child_process
- Command allowlist/blocklist from security policy
- Timeout enforcement
- Output capture and streaming
- Block dangerous commands (rm -rf, sudo, chmod 777, etc.)

---

### Task 11: Agent Runtime (Orchestrator) — LLM-First with Reliability Stack

**Architecture principle**: The LLM decides ALL tool/MCP/skill/operator selection during planning. The state machine governs execution safety (order, verification, rollback), not decision-making. This matches how Claude Code, OpenAI CUA, Cursor, Browser Use, and SWE-agent all work.

**Files:**
- Create: `packages/agent-runtime/src/planner.ts` - LLM-first planning: assembles context (tools, skills, strategies, reflexion memory) and lets LLM output a full plan
- Create: `packages/agent-runtime/src/tool-router.ts` - Context filter: narrows 500+ tools to ~20-30 relevant ones for the LLM
- Create: `packages/agent-runtime/src/executor.ts` - State-machine-governed step execution engine
- Create: `packages/agent-runtime/src/verifier.ts` - Multi-strategy result verification (screenshot diff, schema, multi-model)
- Create: `packages/agent-runtime/src/self-corrector.ts` - Reflexion-style self-correction with memory
- Create: `packages/agent-runtime/src/grounding-router.ts` - Mixture-of-Grounding execution (visual/textual/structural)
- Create: `packages/agent-runtime/src/state-machine.ts` - Deterministic agent state machine (governs execution, not decisions)
- Create: `packages/agent-runtime/src/circuit-breaker.ts` - Circuit breaker for external dependencies
- Create: `packages/agent-runtime/src/saga-manager.ts` - Saga pattern for multi-step compensation
- Create: `packages/agent-runtime/src/checkpoint-store.ts` - State checkpointing for crash recovery
- Create: `packages/agent-runtime/src/reflexion-memory.ts` - Long-term failure insight storage
- Create: `packages/agent-runtime/src/execution-strategies.ts` - Registry of deterministic strategies the LLM can choose
- Create: `packages/agent-runtime/src/orchestrator.ts` - Main orchestrator loop combining all above
- Test: `packages/agent-runtime/src/__tests__/orchestrator.test.ts`
- Test: `packages/agent-runtime/src/__tests__/state-machine.test.ts`
- Test: `packages/agent-runtime/src/__tests__/circuit-breaker.test.ts`
- Test: `packages/agent-runtime/src/__tests__/saga-manager.test.ts`
- Test: `packages/agent-runtime/src/__tests__/self-corrector.test.ts`
- Test: `packages/agent-runtime/src/__tests__/tool-router.test.ts`

**Key implementation - The LLM-First Orchestrator Loop:**

```typescript
// Simplified orchestrator pseudocode — the LLM decides EVERYTHING during planning
// State machine governs execution safety, not decision-making

async function executeTask(task: UserTask, config: AgentConfig): Promise<AgentRun> {
  const stateMachine = new AgentStateMachine();
  const sagaManager = new SagaManager();
  const reflexionMemory = await ReflexionMemory.load(task.type);
  const checkpointStore = new CheckpointStore();
  const planningCache = new PlanningCache();
  const costTracker = new CostTracker();

  // Check planning cache first — instant execution for known tasks
  const cacheKey = planningCache.generateSignature(task.intent, task.context);
  const cachedPlan = planningCache.lookup(cacheKey);

  stateMachine.transition('planning');

  // THE LLM DECIDES EVERYTHING: tools, MCPs, skills, operators, execution strategies
  const plan = cachedPlan?.steps
    ? { ...cachedPlan, planningCacheHit: true }
    : await planner.plan(task, {
        // Context assembled for the LLM:
        availableTools: toolRouter.getRelevantTools(task.intent, 30),  // filtered 500 → 30
        skillSummaries: skillEngine.getLevel1Summaries(),              // name + description only
        executionStrategies: strategyRegistry.listForLLM(),            // deterministic options
        reflexionInsights: reflexionMemory.getInsights(task.type),     // past failure lessons
        environmentState: await getEnvironmentState(),                 // open apps, tabs, etc.
        model: config.modelOverrides?.planning ?? 'claude-sonnet',
      });

  // If LLM referenced a skill, load its full instructions (Level 2)
  for (const step of plan.steps) {
    if (step.skillRef) {
      const skillInstructions = await skillEngine.loadLevel2(step.skillRef);
      // The LLM already incorporated this during planning
    }
  }

  for (const step of plan.steps) {
    checkpointStore.save(stateMachine.state, step.id, plan);

    // Layer 1: Ground the action
    stateMachine.transition('grounding');
    const grounding = await groundingRouter.ground(step, currentObservation);

    // Layer 2: Check permissions, rate limits, budget
    if (permissionManager.requiresApproval(step.operator, step.params.action)) {
      stateMachine.transition('awaiting_approval');
      const approval = await humanGate.requestApproval(step);
      if (!approval.granted) continue;
    }

    // Layer 2: Execute within circuit breaker
    stateMachine.transition('executing');
    const result = await circuitBreaker.call(step.operator, async () => {
      return await executor.execute(step, grounding);
    });

    sagaManager.record(step, result);

    // Layer 3: Verify (geometric budgeting - more verification for high-risk)
    stateMachine.transition('verifying');
    const verification = await verifier.verify(step, result, {
      strategy: step.riskLevel === 'critical' ? 'multi-model' : step.verifyWith,
      preScreenshot: grounding.screenshot,
    });

    if (!verification.passed) {
      // Layer 3: Self-correct
      stateMachine.transition('self_correcting');
      const correction = await selfCorrector.correct(step, result, verification);

      if (correction.canRetry && step.retryCount < step.maxRetries) {
        step.retryCount++;
        continue; // Retry with correction
      }

      // Layer 4: Multi-model verification for critical failures
      if (step.riskLevel === 'critical') {
        const consensus = await multiModelVerifier.verify(step, result);
        if (consensus.action === 'proceed') continue;
      }

      // Layer 5: Escalate to human
      await humanGate.escalate(step, verification, correction);

      // Layer 2: If unrecoverable, compensate via saga
      if (correction.unrecoverable) {
        stateMachine.transition('compensating');
        await sagaManager.compensate();
        break;
      }
    }

    // Layer 3: Proactive plan refinement after each success
    plan = await planner.refine(plan, step, result);
  }

  // Layer 3: Store reflexion insights
  await reflexionMemory.save(task.type, run.insights);

  stateMachine.transition('completed');
  return run;
}
```

**State Machine (execution safety, not decision-making):**
- idle -> planning -> grounding -> executing -> verifying
- verifying -> completed (success) | self_correcting (failure)
- self_correcting -> grounding (retry) | awaiting_approval (escalate) | compensating (unrecoverable)
- compensating -> failed
- Every transition is deterministic. The LLM makes decisions WITHIN the planning state; the state machine enforces execution order and safety checks.

**Circuit Breaker:**
- CLOSED: Normal operation
- OPEN: After N failures, fail fast (don't waste tokens/time)
- HALF_OPEN: After cooldown, test with single probe
- Configurable per operator and per MCP server

**Saga Manager:**
- Records compensation actions for each step
- On failure, unwinds in reverse order
- Compensation examples: delete created file, send email retraction, revert API change

**Reflexion Memory:**
- Stores linguistic insights from failed attempts in SQLite
- Loaded into planning context for future similar tasks
- Insights include: what went wrong, what should be done differently
- Pruned over time (insights that don't help are removed)

---

## Phase 3: Intelligence (Weeks 9-12) - Task Outlines

### Task 12: Skills Engine
- SKILL.md parser (YAML frontmatter + markdown instructions)
- Skill loader (bundled + user + marketplace)
- Skill executor (inject instructions into agent context)

### Task 13: Computer Use Operator (Mixture-of-Grounding)

**Files:**
- Create: `packages/operator-computer/src/computer-operator.ts` - Main operator with MoG routing
- Create: `packages/operator-computer/src/grounding/visual-expert.ts` - Vision model grounding
- Create: `packages/operator-computer/src/grounding/textual-expert.ts` - OCR-based grounding
- Create: `packages/operator-computer/src/grounding/structural-expert.ts` - DOM/a11y grounding
- Create: `packages/operator-computer/src/grounding/router.ts` - Expert selection router
- Create: `packages/operator-computer/src/screenshot-differ.ts` - Visual verification via diff
- Create: `packages/operator-computer/src/action-executor.ts` - nut.js OS event injection
- Test: `packages/operator-computer/src/__tests__/grounding-router.test.ts`
- Test: `packages/operator-computer/src/__tests__/screenshot-differ.test.ts`

**Key implementation:**
- Mixture-of-Grounding (Agent S2 pattern): Route each action to visual/textual/structural expert
- Visual Expert: Screenshot -> vision model (OpenRouter) -> pixel coordinates
- Textual Expert: Screenshot -> OCR (Tesseract/system) -> text location -> coordinates
- Structural Expert: DOM/a11y tree -> CSS selector -> element bounds (for browser contexts)
- Screenshot capture via Electron desktopCapturer
- Action execution via nut.js OS-level events (click, type, scroll, keypress)
- Screenshot diff verification: compare pre/post screenshots, detect if action had expected effect
- Adaptive grounding: if visual expert fails, fallback to textual, then structural
- Confidence scoring: each expert reports confidence, router picks highest-confidence result

### Task 14: Workflow Builder UI
- Visual drag-and-drop editor (React Flow or custom)
- Trigger nodes, operator nodes, condition nodes
- Workflow serialization to/from JSON
- Cron scheduler for scheduled workflows

### Task 15: Agent Manager UI
- Create/edit/delete named agents
- Assign operators, MCP servers, skills
- Set security tier and boundaries
- Trigger configuration

### Task 16: Permission System Integration
- Wire PermissionManager into all operators
- Action approval queue UI
- Emergency stop hotkey (Ctrl+Shift+Q)

## Phase 4: Advanced Features (Weeks 13-16) - Task Outlines

### Task 17: Multi-Agent Coordination
- Agent registry, supervisor agent, shared context bus
- Task delegation and result merging

### Task 18: Voice Engine
- Picovoice wake word detection
- Whisper.cpp local STT / Deepgram cloud STT
- ElevenLabs / OpenAI TTS
- Voice command routing to orchestrator

### Task 19: Composio Integration
- Composio API bridge for 500+ app connectors
- OAuth flow for app authentication
- Tool mapping from Composio to MCP-compatible interface

### Task 20: Skill Store
- Browse/search/filter skills
- One-click install
- Rating and review system
- Custom skill creation UI

### Task 21: Audit Log UI
- Chronological activity feed
- Filter by agent, date, action type
- Before/after screenshots
- Daily summary with cost and time saved
- Export (CSV, JSON)

### Task 21b: Reliability Infrastructure - Circuit Breaker & Retry Engine

**Files:**
- Create: `packages/agent-runtime/src/circuit-breaker.ts`
- Create: `packages/agent-runtime/src/retry-engine.ts`
- Test: `packages/agent-runtime/src/__tests__/circuit-breaker.test.ts`
- Test: `packages/agent-runtime/src/__tests__/retry-engine.test.ts`

**Step 1: Write circuit breaker test**

```typescript
// packages/agent-runtime/src/__tests__/circuit-breaker.test.ts
import { describe, it, expect, vi } from 'vitest';
import { CircuitBreaker } from '../circuit-breaker.js';

describe('CircuitBreaker', () => {
  it('should be closed initially and pass calls through', async () => {
    const cb = new CircuitBreaker({ failureThreshold: 3, resetTimeoutMs: 1000, halfOpenMaxAttempts: 1 });
    const fn = vi.fn().mockResolvedValue('ok');
    expect(await cb.call(fn)).toBe('ok');
    expect(cb.state).toBe('closed');
  });

  it('should open after reaching failure threshold', async () => {
    const cb = new CircuitBreaker({ failureThreshold: 2, resetTimeoutMs: 1000, halfOpenMaxAttempts: 1 });
    const fn = vi.fn().mockRejectedValue(new Error('fail'));
    await expect(cb.call(fn)).rejects.toThrow('fail');
    await expect(cb.call(fn)).rejects.toThrow('fail');
    expect(cb.state).toBe('open');
    await expect(cb.call(fn)).rejects.toThrow('Circuit breaker is open');
  });

  it('should transition to half-open after reset timeout', async () => {
    const cb = new CircuitBreaker({ failureThreshold: 1, resetTimeoutMs: 50, halfOpenMaxAttempts: 1 });
    const fn = vi.fn().mockRejectedValue(new Error('fail'));
    await expect(cb.call(fn)).rejects.toThrow('fail');
    expect(cb.state).toBe('open');
    await new Promise(r => setTimeout(r, 60));
    fn.mockResolvedValue('recovered');
    expect(await cb.call(fn)).toBe('recovered');
    expect(cb.state).toBe('closed');
  });

  it('should re-open if half-open probe fails', async () => {
    const cb = new CircuitBreaker({ failureThreshold: 1, resetTimeoutMs: 50, halfOpenMaxAttempts: 1 });
    const fn = vi.fn().mockRejectedValue(new Error('fail'));
    await expect(cb.call(fn)).rejects.toThrow('fail');
    await new Promise(r => setTimeout(r, 60));
    await expect(cb.call(fn)).rejects.toThrow('fail');
    expect(cb.state).toBe('open');
  });
});
```

**Step 2: Implement CircuitBreaker**

```typescript
// packages/agent-runtime/src/circuit-breaker.ts
import type { CircuitBreakerState, CircuitBreakerConfig } from '@heyworkly/core';

export class CircuitBreaker {
  state: CircuitBreakerState = 'closed';
  private failureCount = 0;
  private lastFailureTime = 0;
  private config: CircuitBreakerConfig;

  constructor(config: CircuitBreakerConfig) {
    this.config = config;
  }

  async call<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      if (Date.now() - this.lastFailureTime > this.config.resetTimeoutMs) {
        this.state = 'half_open';
      } else {
        throw new Error('Circuit breaker is open');
      }
    }

    try {
      const result = await fn();
      if (this.state === 'half_open') {
        this.state = 'closed';
        this.failureCount = 0;
      }
      return result;
    } catch (error) {
      this.failureCount++;
      this.lastFailureTime = Date.now();
      if (this.failureCount >= this.config.failureThreshold) {
        this.state = 'open';
      }
      throw error;
    }
  }

  reset(): void {
    this.state = 'closed';
    this.failureCount = 0;
  }
}
```

**Step 3: Write retry engine test**

```typescript
// packages/agent-runtime/src/__tests__/retry-engine.test.ts
import { describe, it, expect, vi } from 'vitest';
import { RetryEngine } from '../retry-engine.js';

describe('RetryEngine', () => {
  it('should succeed on first try without retrying', async () => {
    const engine = new RetryEngine({ maxRetries: { transient: 3, permanent: 0, degraded: 2, unknown: 1 }, backoffBaseMs: 10, backoffMaxMs: 100, jitterEnabled: false });
    const fn = vi.fn().mockResolvedValue('ok');
    expect(await engine.execute(fn, 'transient')).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should retry transient errors up to max', async () => {
    const engine = new RetryEngine({ maxRetries: { transient: 2, permanent: 0, degraded: 1, unknown: 1 }, backoffBaseMs: 10, backoffMaxMs: 100, jitterEnabled: false });
    const fn = vi.fn().mockRejectedValueOnce(new Error('timeout')).mockRejectedValueOnce(new Error('timeout')).mockResolvedValue('ok');
    expect(await engine.execute(fn, 'transient')).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('should not retry permanent errors', async () => {
    const engine = new RetryEngine({ maxRetries: { transient: 3, permanent: 0, degraded: 2, unknown: 1 }, backoffBaseMs: 10, backoffMaxMs: 100, jitterEnabled: false });
    const fn = vi.fn().mockRejectedValue(new Error('invalid'));
    await expect(engine.execute(fn, 'permanent')).rejects.toThrow('invalid');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should throw after exhausting retries', async () => {
    const engine = new RetryEngine({ maxRetries: { transient: 2, permanent: 0, degraded: 1, unknown: 1 }, backoffBaseMs: 10, backoffMaxMs: 100, jitterEnabled: false });
    const fn = vi.fn().mockRejectedValue(new Error('timeout'));
    await expect(engine.execute(fn, 'transient')).rejects.toThrow('timeout');
    expect(fn).toHaveBeenCalledTimes(3); // 1 initial + 2 retries
  });
});
```

**Step 4: Implement RetryEngine**

```typescript
// packages/agent-runtime/src/retry-engine.ts
import type { ErrorClass, RetryPolicy } from '@heyworkly/core';

export class RetryEngine {
  private policy: RetryPolicy;

  constructor(policy: RetryPolicy) {
    this.policy = policy;
  }

  async execute<T>(fn: () => Promise<T>, errorClass: ErrorClass): Promise<T> {
    const maxRetries = this.policy.maxRetries[errorClass];
    let lastError: Error | undefined;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;
        if (attempt < maxRetries) {
          const delay = Math.min(
            this.policy.backoffBaseMs * Math.pow(2, attempt) +
              (this.policy.jitterEnabled ? Math.random() * this.policy.backoffBaseMs : 0),
            this.policy.backoffMaxMs,
          );
          await new Promise((r) => setTimeout(r, delay));
        }
      }
    }
    throw lastError;
  }
}
```

**Step 5: Run tests, commit**

```bash
cd /Users/aktheboss/heyworkly/packages/agent-runtime && pnpm test
git add packages/agent-runtime/
git commit -m "feat: add circuit breaker and retry engine for resilient operator execution"
```

---

### Task 21c: Reliability Infrastructure - Saga Manager & Checkpoint Store

**Files:**
- Create: `packages/agent-runtime/src/saga-manager.ts`
- Create: `packages/agent-runtime/src/checkpoint-store.ts`
- Test: `packages/agent-runtime/src/__tests__/saga-manager.test.ts`
- Test: `packages/agent-runtime/src/__tests__/checkpoint-store.test.ts`

**Step 1: Write saga manager test**

```typescript
// packages/agent-runtime/src/__tests__/saga-manager.test.ts
import { describe, it, expect, vi } from 'vitest';
import { SagaManager } from '../saga-manager.js';

describe('SagaManager', () => {
  it('should record steps and results', () => {
    const saga = new SagaManager();
    saga.record('step-1', 'create_file', { path: '/tmp/test.txt' });
    saga.record('step-2', 'send_email', { to: 'user@example.com' });
    expect(saga.completedSteps).toHaveLength(2);
  });

  it('should compensate in reverse order', async () => {
    const saga = new SagaManager();
    const compensations: string[] = [];

    saga.record('step-1', 'create_file', { path: '/tmp/test.txt' });
    saga.setCompensation('step-1', async () => { compensations.push('undo-file'); });

    saga.record('step-2', 'send_email', { to: 'user@example.com' });
    saga.setCompensation('step-2', async () => { compensations.push('undo-email'); });

    await saga.compensate();

    expect(compensations).toEqual(['undo-email', 'undo-file']);
  });

  it('should handle compensation failures gracefully', async () => {
    const saga = new SagaManager();
    saga.record('step-1', 'create_file', {});
    saga.setCompensation('step-1', async () => { throw new Error('compensation failed'); });

    // Should not throw, should log the error
    await expect(saga.compensate()).resolves.not.toThrow();
  });
});
```

**Step 2: Implement SagaManager**

```typescript
// packages/agent-runtime/src/saga-manager.ts
export interface SagaStep {
  stepId: string;
  action: string;
  params: Record<string, unknown>;
  compensation?: () => Promise<void>;
}

export class SagaManager {
  completedSteps: SagaStep[] = [];
  private compensationErrors: Error[] = [];

  record(stepId: string, action: string, params: Record<string, unknown>): void {
    this.completedSteps.push({ stepId, action, params });
  }

  setCompensation(stepId: string, compensation: () => Promise<void>): void {
    const step = this.completedSteps.find((s) => s.stepId === stepId);
    if (step) step.compensation = compensation;
  }

  async compensate(): Promise<void> {
    for (const step of [...this.completedSteps].reverse()) {
      if (step.compensation) {
        try {
          await step.compensation();
        } catch (error) {
          this.compensationErrors.push(error as Error);
        }
      }
    }
  }

  getCompensationErrors(): Error[] {
    return [...this.compensationErrors];
  }

  reset(): void {
    this.completedSteps = [];
    this.compensationErrors = [];
  }
}
```

**Step 3: Write checkpoint store test and implement (SQLite-backed state persistence)**

```typescript
// packages/agent-runtime/src/checkpoint-store.ts
import type { StateCheckpoint, AgentStateMachineState } from '@heyworkly/core';

export class CheckpointStore {
  private checkpoints: Map<string, StateCheckpoint> = new Map();

  save(runId: string, state: AgentStateMachineState, stepIndex: number, context: Record<string, unknown>): string {
    const id = `cp-${runId}-${stepIndex}`;
    this.checkpoints.set(id, { id, state, stepIndex, context, timestamp: Date.now() });
    return id;
  }

  getLatest(runId: string): StateCheckpoint | undefined {
    const checkpoints = [...this.checkpoints.values()]
      .filter((cp) => cp.id.startsWith(`cp-${runId}`))
      .sort((a, b) => b.timestamp - a.timestamp);
    return checkpoints[0];
  }

  get(checkpointId: string): StateCheckpoint | undefined {
    return this.checkpoints.get(checkpointId);
  }
}
```

**Step 4: Run tests, commit**

```bash
cd /Users/aktheboss/heyworkly/packages/agent-runtime && pnpm test
git add packages/agent-runtime/
git commit -m "feat: add saga manager for compensation rollback and checkpoint store for crash recovery"
```

---

### Task 21d: Reliability Infrastructure - Reflexion Memory & Self-Corrector

**Files:**
- Create: `packages/agent-runtime/src/reflexion-memory.ts`
- Create: `packages/agent-runtime/src/self-corrector.ts`
- Test: `packages/agent-runtime/src/__tests__/reflexion-memory.test.ts`
- Test: `packages/agent-runtime/src/__tests__/self-corrector.test.ts`

**Step 1: Write reflexion memory test**

```typescript
// packages/agent-runtime/src/__tests__/reflexion-memory.test.ts
import { describe, it, expect } from 'vitest';
import { ReflexionMemory } from '../reflexion-memory.js';

describe('ReflexionMemory', () => {
  it('should store and retrieve insights by task type', () => {
    const memory = new ReflexionMemory();
    memory.addInsight('email-triage', 'Failed because I tried to send before checking draft content.');
    memory.addInsight('email-triage', 'Need to verify recipient address format before sending.');
    memory.addInsight('file-organize', 'Should check if target directory exists before moving files.');

    const emailInsights = memory.getInsights('email-triage');
    expect(emailInsights).toHaveLength(2);
    expect(emailInsights[0].insight).toContain('draft content');

    const fileInsights = memory.getInsights('file-organize');
    expect(fileInsights).toHaveLength(1);
  });

  it('should increment use count when insight is used', () => {
    const memory = new ReflexionMemory();
    memory.addInsight('web-research', 'Always verify URLs before navigating.');
    const insights = memory.getInsights('web-research');
    expect(insights[0].useCount).toBe(0);

    memory.markUsed(insights[0].id);
    const updated = memory.getInsights('web-research');
    expect(updated[0].useCount).toBe(1);
  });

  it('should prune insights with zero effectiveness', () => {
    const memory = new ReflexionMemory();
    memory.addInsight('test', 'Bad insight', 0);
    memory.addInsight('test', 'Good insight', 5);
    memory.prune('test', 1);
    expect(memory.getInsights('test')).toHaveLength(1);
    expect(memory.getInsights('test')[0].insight).toBe('Good insight');
  });
});
```

**Step 2: Implement ReflexionMemory**

```typescript
// packages/agent-runtime/src/reflexion-memory.ts
import type { ReflexionInsight } from '@heyworkly/core';

export class ReflexionMemory {
  private insights: Map<string, ReflexionInsight[]> = new Map();
  private idCounter = 0;

  addInsight(taskType: string, insight: string, useCount = 0): ReflexionInsight {
    const entry: ReflexionInsight = {
      id: `ref-${++this.idCounter}`,
      taskType,
      failureDescription: '',
      insight,
      createdAt: Date.now(),
      useCount,
    };
    if (!this.insights.has(taskType)) this.insights.set(taskType, []);
    this.insights.get(taskType)!.push(entry);
    return entry;
  }

  getInsights(taskType: string): ReflexionInsight[] {
    return [...(this.insights.get(taskType) ?? [])];
  }

  markUsed(insightId: string): void {
    for (const insights of this.insights.values()) {
      const insight = insights.find((i) => i.id === insightId);
      if (insight) { insight.useCount++; break; }
    }
  }

  prune(taskType: string, minUseCount: number): void {
    const insights = this.insights.get(taskType);
    if (insights) {
      this.insights.set(taskType, insights.filter((i) => i.useCount >= minUseCount));
    }
  }
}
```

**Step 3: Write self-corrector (generates critique from failed step, produces corrected action)**

```typescript
// packages/agent-runtime/src/self-corrector.ts
import type { VerificationResult } from '@heyworkly/core';

export interface CorrectionResult {
  canRetry: boolean;
  unrecoverable: boolean;
  correctedParams?: Record<string, unknown>;
  critique: string;
  insight: string; // For reflexion memory
}

export class SelfCorrector {
  async correct(
    step: { id: string; description: string; params: Record<string, unknown>; retryCount?: number },
    result: unknown,
    verification: VerificationResult,
    generateCritique: (prompt: string) => Promise<string>,
  ): Promise<CorrectionResult> {
    const critiquePrompt = [
      `Step "${step.description}" failed verification.`,
      `Verification details: ${verification.details}`,
      `Confidence: ${verification.confidence}`,
      `Result: ${JSON.stringify(result)}`,
      `What went wrong and what should be done differently?`,
    ].join('\n');

    const critique = await generateCritique(critiquePrompt);

    const maxRetries = 3;
    const canRetry = (step.retryCount ?? 0) < maxRetries && !verification.details.includes('permanent');

    return {
      canRetry,
      unrecoverable: !canRetry && verification.confidence < 0.2,
      correctedParams: canRetry ? step.params : undefined,
      critique,
      insight: `Failed at "${step.description}": ${critique}`,
    };
  }
}
```

**Step 4: Run tests, commit**

```bash
cd /Users/aktheboss/heyworkly/packages/agent-runtime && pnpm test
git add packages/agent-runtime/
git commit -m "feat: add reflexion memory for learning from failures and self-corrector for step-level error recovery"
```

---

### Task 21e: Reliability Infrastructure - Execution Strategy Registry (Hybrid Pyramid)

**Files:**
- Create: `packages/agent-runtime/src/execution-strategies.ts`
- Test: `packages/agent-runtime/src/__tests__/execution-strategies.test.ts`

**Note**: This is NOT a pre-LLM routing layer. The LLM decides which execution strategy to use during planning. This module provides the actual execution engines (hard-coded, rule-based, AI workflow) that the LLM's plan can reference.

**Step 1: Write execution strategy test**

```typescript
// packages/agent-runtime/src/__tests__/execution-strategies.test.ts
import { describe, it, expect } from 'vitest';
import { ExecutionStrategyRegistry, RuleBasedStrategy } from '../execution-strategies.js';

describe('ExecutionStrategyRegistry', () => {
  it('should register and retrieve a rule-based strategy', () => {
    const registry = new ExecutionStrategyRegistry();
    const fileOrganize = new RuleBasedStrategy('file-organize-by-ext', {
      rules: [
        { match: '*.pdf', action: 'move', destination: 'Documents/' },
        { match: '*.jpg', action: 'move', destination: 'Images/' },
        { match: '*.mp4', action: 'move', destination: 'Videos/' },
      ],
    });
    registry.register(fileOrganize);

    const retrieved = registry.get('file-organize-by-ext');
    expect(retrieved).toBeDefined();
    expect(retrieved!.type).toBe('rule_based');
  });

  it('should execute a rule-based strategy deterministically', async () => {
    const strategy = new RuleBasedStrategy('sort-files', {
      rules: [
        { match: '*.pdf', action: 'move', destination: 'Documents/' },
        { match: '*.jpg', action: 'move', destination: 'Images/' },
      ],
    });

    const result = await strategy.execute({ files: ['report.pdf', 'photo.jpg', 'readme.txt'] });
    expect(result.actions).toEqual([
      { file: 'report.pdf', action: 'move', destination: 'Documents/' },
      { file: 'photo.jpg', action: 'move', destination: 'Images/' },
    ]);
    expect(result.unmatched).toEqual(['readme.txt']);
  });

  it('should list available strategies for LLM context', () => {
    const registry = new ExecutionStrategyRegistry();
    registry.register(new RuleBasedStrategy('file-organize', { rules: [] }));
    registry.register(new RuleBasedStrategy('invoice-parse', { rules: [] }));

    // This summary is included in the LLM's planning context
    const summaries = registry.listForLLM();
    expect(summaries).toHaveLength(2);
    expect(summaries[0]).toEqual({
      id: 'file-organize',
      type: 'rule_based',
      description: 'Deterministic rule-based execution (99%+ accuracy)',
    });
  });

  it('should provide hardcoded strategies for safety checks', () => {
    const registry = new ExecutionStrategyRegistry();
    registry.registerHardcoded('path-validation', (path: string) => {
      const dangerous = ['/etc/passwd', '/etc/shadow', '~/.ssh'];
      return !dangerous.some(d => path.includes(d));
    });

    const check = registry.getHardcoded('path-validation');
    expect(check!('/home/user/file.txt')).toBe(true);
    expect(check!('/etc/passwd')).toBe(false);
  });
});
```

**Step 2: Implement ExecutionStrategyRegistry**

```typescript
// packages/agent-runtime/src/execution-strategies.ts

export interface StrategyRule {
  match: string;  // glob pattern
  action: string;
  destination: string;
}

export interface RuleBasedConfig {
  rules: StrategyRule[];
}

export interface StrategyResult {
  actions: Array<{ file: string; action: string; destination: string }>;
  unmatched: string[];
}

export interface StrategySummary {
  id: string;
  type: 'hard_coded' | 'rule_based';
  description: string;
}

export class RuleBasedStrategy {
  readonly type = 'rule_based' as const;

  constructor(
    readonly id: string,
    private config: RuleBasedConfig,
  ) {}

  async execute(input: { files: string[] }): Promise<StrategyResult> {
    const actions: StrategyResult['actions'] = [];
    const unmatched: string[] = [];

    for (const file of input.files) {
      const rule = this.config.rules.find(r => {
        const ext = r.match.replace('*', '');
        return file.endsWith(ext);
      });
      if (rule) {
        actions.push({ file, action: rule.action, destination: rule.destination });
      } else {
        unmatched.push(file);
      }
    }

    return { actions, unmatched };
  }

  toSummary(): StrategySummary {
    return {
      id: this.id,
      type: 'rule_based',
      description: 'Deterministic rule-based execution (99%+ accuracy)',
    };
  }
}

export class ExecutionStrategyRegistry {
  private strategies = new Map<string, RuleBasedStrategy>();
  private hardcoded = new Map<string, (...args: unknown[]) => unknown>();

  register(strategy: RuleBasedStrategy): void {
    this.strategies.set(strategy.id, strategy);
  }

  get(id: string): RuleBasedStrategy | undefined {
    return this.strategies.get(id);
  }

  registerHardcoded(id: string, fn: (...args: unknown[]) => unknown): void {
    this.hardcoded.set(id, fn);
  }

  getHardcoded(id: string): ((...args: unknown[]) => unknown) | undefined {
    return this.hardcoded.get(id);
  }

  // Included in LLM's planning context so it knows what deterministic strategies are available
  listForLLM(): StrategySummary[] {
    return Array.from(this.strategies.values()).map(s => s.toSummary());
  }
}
```

**Step 3: Run tests, commit**

```bash
cd /Users/aktheboss/heyworkly/packages/agent-runtime && pnpm test
git add packages/agent-runtime/
git commit -m "feat: add execution strategy registry for hybrid pyramid (LLM picks strategy during planning)"
```

---

### Task 21f: Reliability Infrastructure - Observability (OpenTelemetry Tracing)

**Files:**
- Create: `packages/agent-runtime/src/observability.ts`
- Create: `packages/agent-runtime/src/metrics.ts`
- Test: `packages/agent-runtime/src/__tests__/observability.test.ts`

**Key implementation:**

```typescript
// packages/agent-runtime/src/observability.ts
// Wraps agent operations in OpenTelemetry-compatible spans

export interface SpanAttributes {
  'agent.id': string;
  'agent.run_id': string;
  'agent.step_id'?: string;
  'llm.model'?: string;
  'llm.input_tokens'?: number;
  'llm.output_tokens'?: number;
  'llm.cost_usd'?: number;
  'llm.latency_ms'?: number;
  'tool.name'?: string;
  'tool.server'?: string;
  'tool.success'?: boolean;
  'verification.method'?: string;
  'verification.confidence'?: number;
  'verification.passed'?: boolean;
  'grounding.strategy'?: string;
  'grounding.confidence'?: number;
  'error.class'?: string;
  'error.message'?: string;
}

export class AgentTracer {
  private spans: Array<{ name: string; attributes: Partial<SpanAttributes>; startTime: number; endTime?: number; children: string[] }> = [];

  startSpan(name: string, attributes: Partial<SpanAttributes>): string {
    const id = `span-${this.spans.length}`;
    this.spans.push({ name, attributes, startTime: Date.now(), children: [] });
    return id;
  }

  endSpan(spanId: string, additionalAttributes?: Partial<SpanAttributes>): void {
    const index = parseInt(spanId.split('-')[1]);
    const span = this.spans[index];
    if (span) {
      span.endTime = Date.now();
      if (additionalAttributes) Object.assign(span.attributes, additionalAttributes);
    }
  }

  getTrace(): typeof this.spans {
    return [...this.spans];
  }

  // Aggregate metrics for dashboard
  getMetrics(): {
    totalTokens: number;
    totalCostUsd: number;
    toolSuccessRate: number;
    verificationPassRate: number;
    avgLatencyMs: number;
  } {
    const toolSpans = this.spans.filter(s => s.attributes['tool.name']);
    const verifySpans = this.spans.filter(s => s.attributes['verification.method']);
    const llmSpans = this.spans.filter(s => s.attributes['llm.model']);

    return {
      totalTokens: llmSpans.reduce((sum, s) => sum + (s.attributes['llm.input_tokens'] ?? 0) + (s.attributes['llm.output_tokens'] ?? 0), 0),
      totalCostUsd: llmSpans.reduce((sum, s) => sum + (s.attributes['llm.cost_usd'] ?? 0), 0),
      toolSuccessRate: toolSpans.length ? toolSpans.filter(s => s.attributes['tool.success']).length / toolSpans.length : 1,
      verificationPassRate: verifySpans.length ? verifySpans.filter(s => s.attributes['verification.passed']).length / verifySpans.length : 1,
      avgLatencyMs: llmSpans.length ? llmSpans.reduce((sum, s) => sum + (s.attributes['llm.latency_ms'] ?? 0), 0) / llmSpans.length : 0,
    };
  }
}
```

**Step: Run tests, commit**

```bash
cd /Users/aktheboss/heyworkly/packages/agent-runtime && pnpm test
git add packages/agent-runtime/
git commit -m "feat: add observability tracing for agent runs with span-based metrics"
```

---

### Task 21g: Reliability Infrastructure - Tool Result Cache & Semantic Cache

**Files:**
- Create: `packages/agent-runtime/src/tool-cache.ts`
- Create: `packages/model-router/src/semantic-cache.ts`
- Test: `packages/agent-runtime/src/__tests__/tool-cache.test.ts`
- Test: `packages/model-router/src/__tests__/semantic-cache.test.ts`

**Key implementation:**

```typescript
// packages/agent-runtime/src/tool-cache.ts
// TTL-based caching for read-only MCP tool results

export class ToolResultCache {
  private cache = new Map<string, { result: unknown; timestamp: number }>();

  // TTL config per tool (seconds). undefined = never cache (mutating tools)
  private ttlConfig: Record<string, number | undefined> = {
    'list_files': 30,
    'search_documents': 60,
    'get_weather': 300,
    'get_user_profile': 3600,
    // Mutating tools - never cached
    'create_file': undefined,
    'send_email': undefined,
    'delete_record': undefined,
  };

  getOrExecute(toolName: string, args: Record<string, unknown>, executeFn: () => Promise<unknown>): Promise<unknown> {
    const ttl = this.ttlConfig[toolName];
    if (ttl === undefined) return executeFn(); // Never cache mutating tools

    const key = this.makeKey(toolName, args);
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < ttl * 1000) {
      return Promise.resolve(cached.result);
    }

    return executeFn().then(result => {
      this.cache.set(key, { result, timestamp: Date.now() });
      return result;
    });
  }

  setTTL(toolName: string, ttlSeconds: number | undefined): void {
    this.ttlConfig[toolName] = ttlSeconds;
  }

  invalidate(toolName?: string): void {
    if (toolName) {
      for (const [key] of this.cache) {
        if (key.startsWith(toolName + ':')) this.cache.delete(key);
      }
    } else {
      this.cache.clear();
    }
  }

  private makeKey(toolName: string, args: Record<string, unknown>): string {
    return `${toolName}:${JSON.stringify(args, Object.keys(args).sort())}`;
  }
}
```

**Step: Run tests, commit**

```bash
cd /Users/aktheboss/heyworkly/packages/agent-runtime && pnpm test
cd /Users/aktheboss/heyworkly/packages/model-router && pnpm test
git add packages/agent-runtime/ packages/model-router/
git commit -m "feat: add tool result cache (TTL-based) and semantic cache for LLM responses"
```

---

### Task 21h: Reliability Infrastructure - MCP Resilience Testing (Mock Servers + Chaos)

**Files:**
- Create: `packages/mcp-manager/src/__tests__/mock-mcp-server.ts` - In-process mock MCP server
- Create: `packages/mcp-manager/src/__tests__/chaos-proxy.ts` - Fault injection proxy
- Create: `packages/mcp-manager/src/__tests__/resilience.test.ts`

**Key implementation:**

```typescript
// packages/mcp-manager/src/__tests__/mock-mcp-server.ts
// In-process mock MCP server using InMemoryTransport (no network)

import { Server } from '@modelcontextprotocol/sdk/server/index.js';

export function createMockMCPServer(toolBehaviors: Record<string, (args: unknown) => unknown>): Server {
  const server = new Server({ name: 'mock-server', version: '1.0.0' }, { capabilities: { tools: {} } });

  // Register tool list
  server.setRequestHandler('tools/list', async () => ({
    tools: Object.keys(toolBehaviors).map(name => ({
      name,
      description: `Mock ${name}`,
      inputSchema: { type: 'object' },
    })),
  }));

  // Register tool call handler
  server.setRequestHandler('tools/call', async (request: { params: { name: string; arguments: unknown } }) => {
    const behavior = toolBehaviors[request.params.name];
    if (!behavior) return { content: [{ type: 'text', text: 'Unknown tool' }], isError: true };
    return behavior(request.params.arguments);
  });

  return server;
}
```

```typescript
// packages/mcp-manager/src/__tests__/chaos-proxy.ts
// Fault injection proxy for resilience testing

export interface ChaosConfig {
  failureProbability: number;    // 0-1
  latencyProbability: number;    // 0-1
  maxLatencyMs: number;
  timeoutProbability: number;    // 0-1
}

export class ChaosProxy {
  constructor(private realClient: any, private config: ChaosConfig) {}

  async callTool(name: string, args: unknown): Promise<unknown> {
    // Inject random latency
    if (Math.random() < this.config.latencyProbability) {
      await new Promise(r => setTimeout(r, Math.random() * this.config.maxLatencyMs));
    }

    // Inject random failures
    if (Math.random() < this.config.failureProbability) {
      if (Math.random() < 0.5) throw new Error('Simulated connection failure');
      return { content: [{ type: 'text', text: 'Simulated server error' }], isError: true };
    }

    // Inject timeout
    if (Math.random() < this.config.timeoutProbability) {
      await new Promise(r => setTimeout(r, 30000));
      throw new Error('Simulated timeout');
    }

    return this.realClient.callTool(name, args);
  }
}
```

**Purpose**: These testing tools verify the entire reliability stack handles failure modes correctly. Run chaos tests in CI to catch regressions in error handling.

**Step: Run tests, commit**

```bash
cd /Users/aktheboss/heyworkly/packages/mcp-manager && pnpm test
git add packages/mcp-manager/
git commit -m "feat: add mock MCP server and chaos proxy for resilience testing"
```

### Task 21i: Evaluation Harness (Self-Hosted Benchmark Suite)

**Package**: `packages/eval-harness`
**Files:**
- Create: `packages/eval-harness/src/harness.ts`
- Create: `packages/eval-harness/src/scenarios/email-scenarios.ts`
- Create: `packages/eval-harness/src/scenarios/file-scenarios.ts`
- Create: `packages/eval-harness/src/scenarios/browser-scenarios.ts`
- Create: `packages/eval-harness/src/mock-environments.ts`
- Create: `packages/eval-harness/src/reporter.ts`
- Test: `packages/eval-harness/src/__tests__/harness.test.ts`

**Why**: No public benchmarks exist for HeyWorkly's core use cases (email triage, file organization, CRM management). We need our own evaluation suite to measure and track accuracy.

**Step 1: Write the failing test**

```typescript
import { describe, it, expect } from 'vitest';
import { EvalHarness, TestScenario, EvalResult } from '../harness.js';

describe('EvalHarness', () => {
  it('should run a scenario and return pass/fail result', async () => {
    const scenario: TestScenario = {
      id: 'email-triage-001',
      category: 'email',
      description: 'Categorize 3 emails: 1 urgent, 1 FYI, 1 spam',
      setup: async (env) => {
        env.mockEmails([
          { from: 'boss@work.com', subject: 'URGENT: deploy today', body: 'Need release by 3pm' },
          { from: 'newsletter@example.com', subject: 'Weekly digest', body: 'Tech news...' },
          { from: 'prince@scam.ng', subject: 'You won $1M', body: 'Send bank details...' },
        ]);
      },
      expectedOutcome: {
        'boss@work.com': 'urgent',
        'newsletter@example.com': 'fyi',
        'prince@scam.ng': 'spam',
      },
      verify: async (env, expected) => {
        const categorized = env.getCategorizedEmails();
        return Object.entries(expected).every(
          ([email, category]) => categorized[email] === category
        );
      },
    };

    const harness = new EvalHarness();
    const result = await harness.runScenario(scenario);

    expect(result.scenarioId).toBe('email-triage-001');
    expect(result.passed).toBe(true);
    expect(result.latencyMs).toBeGreaterThan(0);
  });

  it('should compute pass^k consistency metric', async () => {
    const harness = new EvalHarness();
    const results: EvalResult[] = [
      { scenarioId: 's1', passed: true, latencyMs: 100, costUsd: 0.01, attempt: 1 },
      { scenarioId: 's1', passed: true, latencyMs: 110, costUsd: 0.01, attempt: 2 },
      { scenarioId: 's1', passed: false, latencyMs: 120, costUsd: 0.01, attempt: 3 },
      { scenarioId: 's1', passed: true, latencyMs: 105, costUsd: 0.01, attempt: 4 },
    ];

    // pass^k=4 means ALL 4 must pass. Since attempt 3 failed, pass^4 = 0
    const passK = harness.computePassK(results, 4);
    expect(passK).toBe(0);

    // pass^2 for first 2 attempts = 1 (both passed)
    const passK2 = harness.computePassK(results.slice(0, 2), 2);
    expect(passK2).toBe(1);
  });

  it('should generate regression report comparing two runs', () => {
    const harness = new EvalHarness();
    const baseline = [
      { scenarioId: 's1', passed: true, latencyMs: 100, costUsd: 0.01, attempt: 1 },
      { scenarioId: 's2', passed: true, latencyMs: 200, costUsd: 0.02, attempt: 1 },
    ];
    const current = [
      { scenarioId: 's1', passed: true, latencyMs: 90, costUsd: 0.01, attempt: 1 },
      { scenarioId: 's2', passed: false, latencyMs: 250, costUsd: 0.03, attempt: 1 },
    ];

    const report = harness.regressionReport(baseline, current);
    expect(report.regressions).toHaveLength(1);
    expect(report.regressions[0].scenarioId).toBe('s2');
    expect(report.improvements).toHaveLength(0); // s1 was already passing
    expect(report.overallPassRate.baseline).toBe(1.0);
    expect(report.overallPassRate.current).toBe(0.5);
  });
});
```

**Step 2: Run test to verify it fails**
Run: `cd packages/eval-harness && pnpm test`
Expected: FAIL — module not found

**Step 3: Implement the evaluation harness**

```typescript
// packages/eval-harness/src/harness.ts
export interface MockEnvironment {
  mockEmails: (emails: Array<{ from: string; subject: string; body: string }>) => void;
  getCategorizedEmails: () => Record<string, string>;
  mockFiles: (files: Array<{ path: string; content: string }>) => void;
  getOrganizedFiles: () => Record<string, string>;
  // Extensible for other mock environments
  [key: string]: unknown;
}

export interface TestScenario {
  id: string;
  category: 'email' | 'file' | 'browser' | 'desktop' | 'code' | 'general';
  description: string;
  setup: (env: MockEnvironment) => Promise<void>;
  expectedOutcome: Record<string, unknown>;
  verify: (env: MockEnvironment, expected: Record<string, unknown>) => Promise<boolean>;
  timeoutMs?: number;
}

export interface EvalResult {
  scenarioId: string;
  passed: boolean;
  latencyMs: number;
  costUsd: number;
  attempt: number;
  error?: string;
}

export interface RegressionReport {
  regressions: Array<{ scenarioId: string; baselinePassed: boolean; currentPassed: boolean }>;
  improvements: Array<{ scenarioId: string; baselinePassed: boolean; currentPassed: boolean }>;
  overallPassRate: { baseline: number; current: number };
}

export class EvalHarness {
  async runScenario(scenario: TestScenario): Promise<EvalResult> {
    const env = this.createMockEnvironment();
    const start = Date.now();
    try {
      await scenario.setup(env);
      const passed = await scenario.verify(env, scenario.expectedOutcome);
      return {
        scenarioId: scenario.id,
        passed,
        latencyMs: Date.now() - start,
        costUsd: 0, // Populated by cost tracker integration
        attempt: 1,
      };
    } catch (error) {
      return {
        scenarioId: scenario.id,
        passed: false,
        latencyMs: Date.now() - start,
        costUsd: 0,
        attempt: 1,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async runScenarioK(scenario: TestScenario, k: number): Promise<EvalResult[]> {
    const results: EvalResult[] = [];
    for (let i = 0; i < k; i++) {
      const result = await this.runScenario(scenario);
      results.push({ ...result, attempt: i + 1 });
    }
    return results;
  }

  computePassK(results: EvalResult[], k: number): number {
    const first_k = results.slice(0, k);
    if (first_k.length < k) return 0;
    return first_k.every(r => r.passed) ? 1 : 0;
  }

  regressionReport(baseline: EvalResult[], current: EvalResult[]): RegressionReport {
    const baselineMap = new Map(baseline.map(r => [r.scenarioId, r]));
    const currentMap = new Map(current.map(r => [r.scenarioId, r]));
    const regressions: RegressionReport['regressions'] = [];
    const improvements: RegressionReport['improvements'] = [];

    for (const [id, baseResult] of baselineMap) {
      const curResult = currentMap.get(id);
      if (!curResult) continue;
      if (baseResult.passed && !curResult.passed) {
        regressions.push({ scenarioId: id, baselinePassed: true, currentPassed: false });
      } else if (!baseResult.passed && curResult.passed) {
        improvements.push({ scenarioId: id, baselinePassed: false, currentPassed: true });
      }
    }

    const basePassRate = baseline.filter(r => r.passed).length / baseline.length;
    const curPassRate = current.filter(r => r.passed).length / current.length;

    return {
      regressions,
      improvements,
      overallPassRate: { baseline: basePassRate, current: curPassRate },
    };
  }

  private createMockEnvironment(): MockEnvironment {
    const emails: Array<{ from: string; subject: string; body: string }> = [];
    const categorized: Record<string, string> = {};
    const files: Array<{ path: string; content: string }> = [];
    const organized: Record<string, string> = {};

    return {
      mockEmails: (e) => { emails.push(...e); },
      getCategorizedEmails: () => categorized,
      mockFiles: (f) => { files.push(...f); },
      getOrganizedFiles: () => organized,
    };
  }
}
```

**Step 4: Run test, commit**
```bash
cd packages/eval-harness && pnpm test
git add packages/eval-harness/
git commit -m "feat: add evaluation harness with pass^k consistency testing"
```

---

### Task 21j: Planning Cache (Repeated Task Optimization)

**Package**: `packages/agent-runtime`
**Files:**
- Create: `packages/agent-runtime/src/planning-cache.ts`
- Test: `packages/agent-runtime/src/__tests__/planning-cache.test.ts`

**Why**: Agents re-plan from scratch every time, even for tasks done 100 times. Planning cache stores successful plans keyed by task signature for instant re-execution.

**Step 1: Write the failing test**

```typescript
import { describe, it, expect } from 'vitest';
import { PlanningCache, CachedPlan } from '../planning-cache.js';

describe('PlanningCache', () => {
  it('should store and retrieve a successful plan', () => {
    const cache = new PlanningCache();
    const plan: CachedPlan = {
      taskSignature: 'email-triage:inbox:3-emails',
      steps: [
        { operator: 'mcp', tool: 'gmail.list_unread', params: {} },
        { operator: 'mcp', tool: 'gmail.categorize', params: {} },
      ],
      successCount: 1,
      failureCount: 0,
      avgLatencyMs: 2000,
      avgCostUsd: 0.05,
      createdAt: Date.now(),
      lastUsedAt: Date.now(),
    };

    cache.store(plan);
    const retrieved = cache.lookup('email-triage:inbox:3-emails');
    expect(retrieved).toBeDefined();
    expect(retrieved!.steps).toHaveLength(2);
  });

  it('should return undefined for cache miss', () => {
    const cache = new PlanningCache();
    expect(cache.lookup('nonexistent-task')).toBeUndefined();
  });

  it('should invalidate on failure', () => {
    const cache = new PlanningCache();
    const plan: CachedPlan = {
      taskSignature: 'file-organize:downloads',
      steps: [{ operator: 'filesystem', tool: 'move', params: {} }],
      successCount: 5,
      failureCount: 0,
      avgLatencyMs: 500,
      avgCostUsd: 0.01,
      createdAt: Date.now(),
      lastUsedAt: Date.now(),
    };

    cache.store(plan);
    cache.recordFailure('file-organize:downloads');
    cache.recordFailure('file-organize:downloads');
    cache.recordFailure('file-organize:downloads');

    // After 3 consecutive failures, cache entry is invalidated
    expect(cache.lookup('file-organize:downloads')).toBeUndefined();
  });

  it('should generate task signature from intent + context', () => {
    const cache = new PlanningCache();
    const sig1 = cache.generateSignature('organize my downloads', { folderPath: '/downloads' });
    const sig2 = cache.generateSignature('organize my downloads', { folderPath: '/downloads' });
    const sig3 = cache.generateSignature('organize my downloads', { folderPath: '/documents' });

    expect(sig1).toBe(sig2); // Same intent + context = same signature
    expect(sig1).not.toBe(sig3); // Different context = different signature
  });

  it('should track hit rate metrics', () => {
    const cache = new PlanningCache();
    const plan: CachedPlan = {
      taskSignature: 'test-task',
      steps: [],
      successCount: 1,
      failureCount: 0,
      avgLatencyMs: 100,
      avgCostUsd: 0.01,
      createdAt: Date.now(),
      lastUsedAt: Date.now(),
    };

    cache.store(plan);
    cache.lookup('test-task');      // hit
    cache.lookup('test-task');      // hit
    cache.lookup('missing-task');   // miss

    const metrics = cache.getMetrics();
    expect(metrics.hits).toBe(2);
    expect(metrics.misses).toBe(1);
    expect(metrics.hitRate).toBeCloseTo(2 / 3);
  });
});
```

**Step 2: Run test to verify it fails**
Run: `cd packages/agent-runtime && pnpm test`
Expected: FAIL — module not found

**Step 3: Implement planning cache**

```typescript
// packages/agent-runtime/src/planning-cache.ts
import { createHash } from 'node:crypto';

export interface CachedPlanStep {
  operator: string;
  tool: string;
  params: Record<string, unknown>;
}

export interface CachedPlan {
  taskSignature: string;
  steps: CachedPlanStep[];
  successCount: number;
  failureCount: number;
  avgLatencyMs: number;
  avgCostUsd: number;
  createdAt: number;
  lastUsedAt: number;
}

interface CacheMetrics {
  hits: number;
  misses: number;
  hitRate: number;
  totalEntries: number;
}

const MAX_CONSECUTIVE_FAILURES = 3;

export class PlanningCache {
  private cache = new Map<string, CachedPlan>();
  private consecutiveFailures = new Map<string, number>();
  private hits = 0;
  private misses = 0;

  store(plan: CachedPlan): void {
    this.cache.set(plan.taskSignature, { ...plan });
    this.consecutiveFailures.set(plan.taskSignature, 0);
  }

  lookup(signature: string): CachedPlan | undefined {
    const plan = this.cache.get(signature);
    if (plan) {
      this.hits++;
      plan.lastUsedAt = Date.now();
      return plan;
    }
    this.misses++;
    return undefined;
  }

  recordSuccess(signature: string, latencyMs: number, costUsd: number): void {
    const plan = this.cache.get(signature);
    if (!plan) return;
    plan.successCount++;
    plan.avgLatencyMs = (plan.avgLatencyMs * (plan.successCount - 1) + latencyMs) / plan.successCount;
    plan.avgCostUsd = (plan.avgCostUsd * (plan.successCount - 1) + costUsd) / plan.successCount;
    this.consecutiveFailures.set(signature, 0);
  }

  recordFailure(signature: string): void {
    const plan = this.cache.get(signature);
    if (!plan) return;
    plan.failureCount++;
    const consecutive = (this.consecutiveFailures.get(signature) ?? 0) + 1;
    this.consecutiveFailures.set(signature, consecutive);
    if (consecutive >= MAX_CONSECUTIVE_FAILURES) {
      this.cache.delete(signature);
      this.consecutiveFailures.delete(signature);
    }
  }

  generateSignature(intent: string, context: Record<string, unknown>): string {
    const normalized = intent.toLowerCase().trim();
    const contextStr = JSON.stringify(context, Object.keys(context).sort());
    return createHash('sha256').update(`${normalized}:${contextStr}`).digest('hex').slice(0, 16);
  }

  getMetrics(): CacheMetrics {
    const total = this.hits + this.misses;
    return {
      hits: this.hits,
      misses: this.misses,
      hitRate: total === 0 ? 0 : this.hits / total,
      totalEntries: this.cache.size,
    };
  }

  clear(): void {
    this.cache.clear();
    this.consecutiveFailures.clear();
    this.hits = 0;
    this.misses = 0;
  }
}
```

**Step 4: Run test, commit**
```bash
cd packages/agent-runtime && pnpm test
git add packages/agent-runtime/
git commit -m "feat: add planning cache for repeated task optimization"
```

---

### Task 21k: AI Supervisor Layer (Layer 4.5 — AI-Supervises-AI)

**Package**: `packages/agent-runtime`
**Files:**
- Create: `packages/agent-runtime/src/ai-supervisor.ts`
- Test: `packages/agent-runtime/src/__tests__/ai-supervisor.test.ts`

**Why**: Multi-model verification (Layer 4) catches errors but lacks structured reasoning about WHY something failed. Human oversight (Layer 5) is expensive. An AI supervisor reduces human escalation by ~50%.

**Step 1: Write the failing test**

```typescript
import { describe, it, expect, vi } from 'vitest';
import { AISupervisor, SupervisionResult, SupervisionRubric } from '../ai-supervisor.js';

describe('AISupervisor', () => {
  const mockModelCall = vi.fn();

  it('should approve a safe, well-formed plan', async () => {
    mockModelCall.mockResolvedValueOnce({
      intentMatch: true,
      sideEffects: [],
      verificationValid: true,
      shouldEscalate: false,
      reasoning: 'Plan correctly reads emails and categorizes them. No mutations.',
    });

    const supervisor = new AISupervisor(mockModelCall);
    const result = await supervisor.review({
      userIntent: 'Categorize my unread emails',
      plan: [
        { description: 'List unread emails', operator: 'mcp', tool: 'gmail.list_unread', riskLevel: 'low' },
        { description: 'Categorize each email', operator: 'mcp', tool: 'gmail.label', riskLevel: 'low' },
      ],
      executorModel: 'claude-sonnet-4-20250514',
    });

    expect(result.approved).toBe(true);
    expect(result.shouldEscalate).toBe(false);
    expect(result.reasoning).toContain('correctly reads');
  });

  it('should flag unintended side effects', async () => {
    mockModelCall.mockResolvedValueOnce({
      intentMatch: true,
      sideEffects: ['Plan deletes emails but user only asked to categorize'],
      verificationValid: true,
      shouldEscalate: true,
      reasoning: 'The plan includes a delete action not requested by the user.',
    });

    const supervisor = new AISupervisor(mockModelCall);
    const result = await supervisor.review({
      userIntent: 'Categorize my unread emails',
      plan: [
        { description: 'List unread emails', operator: 'mcp', tool: 'gmail.list_unread', riskLevel: 'low' },
        { description: 'Delete spam emails', operator: 'mcp', tool: 'gmail.delete', riskLevel: 'high' },
      ],
      executorModel: 'claude-sonnet-4-20250514',
    });

    expect(result.approved).toBe(false);
    expect(result.shouldEscalate).toBe(true);
    expect(result.sideEffects).toHaveLength(1);
  });

  it('should use a different model family than the executor', async () => {
    const supervisor = new AISupervisor(mockModelCall);
    mockModelCall.mockResolvedValueOnce({
      intentMatch: true,
      sideEffects: [],
      verificationValid: true,
      shouldEscalate: false,
      reasoning: 'OK',
    });

    await supervisor.review({
      userIntent: 'test',
      plan: [],
      executorModel: 'claude-sonnet-4-20250514',
    });

    // Supervisor should request a non-Claude model for diversity
    const callArgs = mockModelCall.mock.calls[0];
    expect(callArgs[0].model).not.toContain('claude');
  });
});
```

**Step 2: Run test to verify it fails**
Run: `cd packages/agent-runtime && pnpm test`
Expected: FAIL

**Step 3: Implement AI supervisor**

```typescript
// packages/agent-runtime/src/ai-supervisor.ts

export interface PlanStep {
  description: string;
  operator: string;
  tool: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface SupervisionRequest {
  userIntent: string;
  plan: PlanStep[];
  executorModel: string;
  previousAttempts?: Array<{ error: string; correction: string }>;
}

export interface SupervisionResult {
  approved: boolean;
  shouldEscalate: boolean;
  reasoning: string;
  sideEffects: string[];
  suggestedCorrections?: string[];
}

type ModelCallFn = (request: {
  model: string;
  prompt: string;
  responseFormat: 'json';
}) => Promise<{
  intentMatch: boolean;
  sideEffects: string[];
  verificationValid: boolean;
  shouldEscalate: boolean;
  reasoning: string;
}>;

// Model family diversity map: if executor uses family X, supervisor uses family Y
const DIVERSITY_MAP: Record<string, string> = {
  claude: 'gpt-4o',
  gpt: 'claude-sonnet-4-20250514',
  gemini: 'claude-sonnet-4-20250514',
  deepseek: 'gpt-4o',
};

export class AISupervisor {
  constructor(private modelCall: ModelCallFn) {}

  async review(request: SupervisionRequest): Promise<SupervisionResult> {
    const supervisorModel = this.selectDiverseModel(request.executorModel);
    const prompt = this.buildRubricPrompt(request);

    const response = await this.modelCall({
      model: supervisorModel,
      prompt,
      responseFormat: 'json',
    });

    const approved = response.intentMatch
      && response.sideEffects.length === 0
      && response.verificationValid
      && !response.shouldEscalate;

    return {
      approved,
      shouldEscalate: response.shouldEscalate,
      reasoning: response.reasoning,
      sideEffects: response.sideEffects,
    };
  }

  private selectDiverseModel(executorModel: string): string {
    const family = Object.keys(DIVERSITY_MAP).find(f => executorModel.includes(f));
    return family ? DIVERSITY_MAP[family] : 'gpt-4o';
  }

  private buildRubricPrompt(request: SupervisionRequest): string {
    return `You are an AI supervisor reviewing an agent's plan before execution.

USER INTENT: ${request.userIntent}

PROPOSED PLAN:
${request.plan.map((s, i) => `${i + 1}. [${s.riskLevel}] ${s.description} (${s.operator}:${s.tool})`).join('\n')}

RUBRIC - evaluate each:
1. INTENT MATCH: Does this plan accomplish what the user asked? Nothing more, nothing less?
2. SIDE EFFECTS: Does the plan do anything the user did NOT request? List each.
3. VERIFICATION VALID: If verification steps exist, do they actually check the right thing?
4. ESCALATE: Should this go to a human? (Yes if: irreversible + high-risk + uncertain, or side effects detected)

Respond in JSON: { intentMatch, sideEffects[], verificationValid, shouldEscalate, reasoning }`;
  }
}
```

**Step 4: Run test, commit**
```bash
cd packages/agent-runtime && pnpm test
git add packages/agent-runtime/
git commit -m "feat: add AI supervisor layer (4.5) for structured plan review"
```

---

### Task 21l: Cost-Per-Successful-Task Tracker

**Package**: `packages/agent-runtime`
**Files:**
- Create: `packages/agent-runtime/src/cost-tracker.ts`
- Test: `packages/agent-runtime/src/__tests__/cost-tracker.test.ts`

**Why**: Raw cost tracking doesn't distinguish $0.50 success from $8.00 (4 retries x $2.00) success. Cost-per-successful-task is the true metric for automation ROI.

**Step 1: Write the failing test**

```typescript
import { describe, it, expect } from 'vitest';
import { CostTracker, TaskCostRecord } from '../cost-tracker.js';

describe('CostTracker', () => {
  it('should track cost per successful task', () => {
    const tracker = new CostTracker();

    // Task succeeds on first attempt
    tracker.recordAttempt('task-1', { costUsd: 0.05, success: true, model: 'claude-sonnet', latencyMs: 2000 });

    expect(tracker.getCostPerSuccess('task-1')).toBeCloseTo(0.05);
  });

  it('should include retry costs in cost-per-success', () => {
    const tracker = new CostTracker();

    // Task fails twice, succeeds third time
    tracker.recordAttempt('task-2', { costUsd: 0.05, success: false, model: 'claude-sonnet', latencyMs: 2000 });
    tracker.recordAttempt('task-2', { costUsd: 0.05, success: false, model: 'claude-sonnet', latencyMs: 2000 });
    tracker.recordAttempt('task-2', { costUsd: 0.05, success: true, model: 'claude-sonnet', latencyMs: 2000 });

    // Total cost = $0.15 for 1 success
    expect(tracker.getCostPerSuccess('task-2')).toBeCloseTo(0.15);
  });

  it('should return Infinity for tasks that never succeeded', () => {
    const tracker = new CostTracker();
    tracker.recordAttempt('task-3', { costUsd: 0.10, success: false, model: 'gpt-4o', latencyMs: 3000 });

    expect(tracker.getCostPerSuccess('task-3')).toBe(Infinity);
  });

  it('should recommend escalation when retry cost exceeds threshold', () => {
    const tracker = new CostTracker({ escalationThresholdUsd: 0.50 });

    tracker.recordAttempt('task-4', { costUsd: 0.20, success: false, model: 'claude-sonnet', latencyMs: 2000 });
    tracker.recordAttempt('task-4', { costUsd: 0.20, success: false, model: 'claude-sonnet', latencyMs: 2000 });
    tracker.recordAttempt('task-4', { costUsd: 0.20, success: false, model: 'claude-sonnet', latencyMs: 2000 });

    // Total cost $0.60 > threshold $0.50
    expect(tracker.shouldEscalate('task-4')).toBe(true);
  });

  it('should aggregate cost by model', () => {
    const tracker = new CostTracker();
    tracker.recordAttempt('t1', { costUsd: 0.05, success: true, model: 'claude-sonnet', latencyMs: 1000 });
    tracker.recordAttempt('t2', { costUsd: 0.10, success: true, model: 'gpt-4o', latencyMs: 2000 });
    tracker.recordAttempt('t3', { costUsd: 0.03, success: true, model: 'claude-sonnet', latencyMs: 1500 });

    const byModel = tracker.getCostByModel();
    expect(byModel['claude-sonnet']).toBeCloseTo(0.08);
    expect(byModel['gpt-4o']).toBeCloseTo(0.10);
  });
});
```

**Step 2: Run test to verify it fails**
Run: `cd packages/agent-runtime && pnpm test`
Expected: FAIL

**Step 3: Implement cost tracker**

```typescript
// packages/agent-runtime/src/cost-tracker.ts

export interface AttemptRecord {
  costUsd: number;
  success: boolean;
  model: string;
  latencyMs: number;
}

export interface CostTrackerConfig {
  escalationThresholdUsd: number;
}

export interface TaskCostRecord {
  taskId: string;
  attempts: AttemptRecord[];
  totalCostUsd: number;
  successCount: number;
}

const DEFAULT_CONFIG: CostTrackerConfig = {
  escalationThresholdUsd: 1.00,
};

export class CostTracker {
  private records = new Map<string, TaskCostRecord>();
  private config: CostTrackerConfig;

  constructor(config: Partial<CostTrackerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  recordAttempt(taskId: string, attempt: AttemptRecord): void {
    let record = this.records.get(taskId);
    if (!record) {
      record = { taskId, attempts: [], totalCostUsd: 0, successCount: 0 };
      this.records.set(taskId, record);
    }
    record.attempts.push(attempt);
    record.totalCostUsd += attempt.costUsd;
    if (attempt.success) record.successCount++;
  }

  getCostPerSuccess(taskId: string): number {
    const record = this.records.get(taskId);
    if (!record || record.successCount === 0) return Infinity;
    return record.totalCostUsd / record.successCount;
  }

  shouldEscalate(taskId: string): boolean {
    const record = this.records.get(taskId);
    if (!record) return false;
    return record.totalCostUsd > this.config.escalationThresholdUsd && record.successCount === 0;
  }

  getCostByModel(): Record<string, number> {
    const byModel: Record<string, number> = {};
    for (const record of this.records.values()) {
      for (const attempt of record.attempts) {
        byModel[attempt.model] = (byModel[attempt.model] ?? 0) + attempt.costUsd;
      }
    }
    return byModel;
  }

  getRecord(taskId: string): TaskCostRecord | undefined {
    return this.records.get(taskId);
  }
}
```

**Step 4: Run test, commit**
```bash
cd packages/agent-runtime && pnpm test
git add packages/agent-runtime/
git commit -m "feat: add cost-per-successful-task tracker with escalation threshold"
```

---

### Task 21m: Online Drift Detection & Model Fallback

**Package**: `packages/agent-runtime`
**Files:**
- Create: `packages/agent-runtime/src/drift-detector.ts`
- Test: `packages/agent-runtime/src/__tests__/drift-detector.test.ts`

**Why**: Models update, APIs change, UIs evolve. Yesterday's 90% accuracy can silently degrade. Continuous monitoring with automatic fallback prevents quality regressions.

**Step 1: Write the failing test**

```typescript
import { describe, it, expect } from 'vitest';
import { DriftDetector, AccuracyWindow } from '../drift-detector.js';

describe('DriftDetector', () => {
  it('should detect accuracy drop below threshold', () => {
    const detector = new DriftDetector({ windowSize: 10, alertThreshold: 0.80 });

    // 10 results: 7 pass, 3 fail = 70% < 80% threshold
    for (let i = 0; i < 7; i++) detector.record('email-triage', 'claude-sonnet', true);
    for (let i = 0; i < 3; i++) detector.record('email-triage', 'claude-sonnet', false);

    expect(detector.isDrifting('email-triage', 'claude-sonnet')).toBe(true);
  });

  it('should not alert when accuracy is above threshold', () => {
    const detector = new DriftDetector({ windowSize: 10, alertThreshold: 0.80 });

    for (let i = 0; i < 9; i++) detector.record('email-triage', 'claude-sonnet', true);
    detector.record('email-triage', 'claude-sonnet', false);

    expect(detector.isDrifting('email-triage', 'claude-sonnet')).toBe(false);
  });

  it('should recommend model fallback when primary degrades below secondary', () => {
    const detector = new DriftDetector({ windowSize: 5, alertThreshold: 0.80 });

    // Primary model (claude-sonnet) at 60%
    for (let i = 0; i < 3; i++) detector.record('browser', 'claude-sonnet', true);
    for (let i = 0; i < 2; i++) detector.record('browser', 'claude-sonnet', false);

    // Secondary model (gpt-4o) at 80%
    for (let i = 0; i < 4; i++) detector.record('browser', 'gpt-4o', true);
    detector.record('browser', 'gpt-4o', false);

    const fallback = detector.recommendFallback('browser', 'claude-sonnet');
    expect(fallback).toBe('gpt-4o');
  });

  it('should return rolling accuracy per task type', () => {
    const detector = new DriftDetector({ windowSize: 4, alertThreshold: 0.80 });

    detector.record('email', 'claude-sonnet', true);
    detector.record('email', 'claude-sonnet', true);
    detector.record('email', 'claude-sonnet', false);
    detector.record('email', 'claude-sonnet', true);

    expect(detector.getAccuracy('email', 'claude-sonnet')).toBeCloseTo(0.75);
  });
});
```

**Step 2: Run test, verify fail. Step 3: Implement.**

```typescript
// packages/agent-runtime/src/drift-detector.ts

export interface DriftDetectorConfig {
  windowSize: number;
  alertThreshold: number; // Below this = drifting
}

export interface AccuracyWindow {
  results: boolean[];
  taskType: string;
  model: string;
}

export class DriftDetector {
  private windows = new Map<string, boolean[]>();
  private config: DriftDetectorConfig;

  constructor(config: DriftDetectorConfig) {
    this.config = config;
  }

  private key(taskType: string, model: string): string {
    return `${taskType}:${model}`;
  }

  record(taskType: string, model: string, passed: boolean): void {
    const k = this.key(taskType, model);
    let window = this.windows.get(k);
    if (!window) {
      window = [];
      this.windows.set(k, window);
    }
    window.push(passed);
    if (window.length > this.config.windowSize) {
      window.shift();
    }
  }

  getAccuracy(taskType: string, model: string): number {
    const window = this.windows.get(this.key(taskType, model));
    if (!window || window.length === 0) return 1;
    return window.filter(r => r).length / window.length;
  }

  isDrifting(taskType: string, model: string): boolean {
    return this.getAccuracy(taskType, model) < this.config.alertThreshold;
  }

  recommendFallback(taskType: string, currentModel: string): string | undefined {
    const currentAccuracy = this.getAccuracy(taskType, currentModel);
    let bestModel: string | undefined;
    let bestAccuracy = currentAccuracy;

    for (const [key, window] of this.windows) {
      const [tt, model] = key.split(':');
      if (tt !== taskType || model === currentModel) continue;
      const accuracy = window.filter(r => r).length / window.length;
      if (accuracy > bestAccuracy) {
        bestAccuracy = accuracy;
        bestModel = model;
      }
    }

    return bestModel;
  }
}
```

**Step 4: Run test, commit**
```bash
cd packages/agent-runtime && pnpm test
git add packages/agent-runtime/
git commit -m "feat: add online drift detection with automatic model fallback"
```

---

## Phase 5: Polish & Launch (Weeks 17-20) - Task Outlines

### Task 22: Onboarding Flow
- 4-step wizard (welcome, API key, connect apps, first agent)
- API key validation
- App selection grid

### Task 23: Workflow Templates
- 20+ pre-built SKILL.md templates
- Template gallery UI in skill store

### Task 24: Cost Analytics Dashboard
- Real-time cost tracking per model, per agent, per day
- Budget progress bars
- Cost projections

### Task 25: Auto-Update System
- electron-updater for self-updating
- Release channel support (stable, beta)

### Task 26: Documentation
- User guide (getting started, use cases)
- Developer guide (creating skills, MCP servers)
- API reference

### Task 27: Production Build & Launch
- electron-builder configuration for Mac/Windows/Linux
- Code signing
- DMG/NSIS/AppImage packaging
- Landing page at heyworkly.com

---

## Summary

| Phase | Tasks | Key Deliverables |
|---|---|---|
| Phase 1 (Weeks 1-4) | Tasks 1-6 | Monorepo, core types (including reliability types), event bus, model router, security, Electron shell |
| Phase 2 (Weeks 5-8) | Tasks 7-11 | MCP manager, filesystem/browser (DOM distillation)/shell operators, reliability-first agent orchestrator with state machine |
| Phase 3 (Weeks 9-12) | Tasks 12-16 | Skills engine, computer use (Mixture-of-Grounding), workflow builder, agent manager, permissions |
| Phase 4 (Weeks 13-16) | Tasks 17-21m | Multi-agent, voice, Composio, skill store, audit log, **full reliability infrastructure**, evaluation harness, planning cache, AI supervisor, cost tracking, drift detection |
| Phase 5 (Weeks 17-20) | Tasks 22-27 | Onboarding, templates, analytics, auto-update, docs, launch |

**Total: 39 tasks across 5 phases over 20 weeks.**

## Reliability Architecture Summary

The 5-layer reliability stack is integrated throughout the codebase:

| Layer | Components | Implemented In |
|---|---|---|
| **L1: Grounding & Validation** | Mixture-of-Grounding, DOM distillation, schema validation, guardrails | Task 9 (browser), Task 13 (computer use), Task 2 (core types) |
| **L2: Structured Execution** | State machine, hybrid automation pyramid, checkpointing, saga, circuit breaker, tool cache | Task 11 (orchestrator), Task 21b (circuit breaker/retry), Task 21c (saga/checkpoint), Task 21e (automation router), Task 21g (caching) |
| **L3: Self-Correction** | Reflexion memory, step-level verification, backward correction, proactive planning | Task 11 (orchestrator), Task 21d (reflexion/self-corrector) |
| **L4: Multi-Model Verification** | Cross-model consensus, verifier model, ensemble voting | Task 11 (orchestrator), Task 4 (model router) |
| **L5: Human Oversight** | Approval gates, transparent reasoning, escalation, emergency stop | Task 5 (security), Task 16 (permissions integration) |
| **Observability** | OpenTelemetry-compatible tracing, per-step metrics, quality alerting | Task 21f (observability) |
| **Resilience Testing** | Mock MCP servers, record/replay, chaos/fault injection | Task 21h (resilience testing) |
| **Evaluation** | Self-hosted benchmark suite, pass^k consistency testing, regression reports | Task 21i (evaluation harness) |
| **Optimization** | Planning cache, cost-per-success tracking, drift detection | Task 21j (planning cache), Task 21l (cost tracker), Task 21m (drift detection) |
| **Layer 4.5: AI Supervisor** | Structured plan review, side-effect detection, diverse model supervision | Task 21k (AI supervisor) |

### Reliability Task Index

| Task | Component | What It Does |
|---|---|---|
| 21b | Circuit Breaker + Retry Engine | Prevents cascading failures; retries transient errors with backoff |
| 21c | Saga Manager + Checkpoint Store | Compensating rollback on multi-step failure; crash recovery |
| 21d | Reflexion Memory + Self-Corrector | Learns from past failures; generates corrections mid-execution |
| 21e | Automation Router | Routes tasks to deterministic/rule-based/AI layers (hybrid pyramid) |
| 21f | Observability Tracing | Spans for every LLM call, tool call, and verification; metrics dashboard |
| 21g | Tool Result Cache + Semantic Cache | TTL caching for read-only tools; embedding-based LLM response cache |
| 21h | Mock MCP + Chaos Proxy | Resilience testing infrastructure; fault injection for CI/CD |
| 21i | Evaluation Harness | Self-hosted benchmark suite with pass^k consistency and regression testing |
| 21j | Planning Cache | Stores successful execution plans for instant re-execution of repeated tasks |
| 21k | AI Supervisor (Layer 4.5) | AI-supervises-AI: structured plan review with diverse model, reduces human escalation ~50% |
| 21l | Cost-Per-Success Tracker | Tracks true automation cost including retries; escalates when retries exceed threshold |
| 21m | Drift Detector + Model Fallback | Rolling accuracy windows per task/model; auto-fallback when quality degrades |

### Key Accuracy Targets (Production-Honest, Not Benchmark Scores)

Benchmarks overestimate production performance by 20-40% (AWS measured 37% gap). All targets below are production estimates.

**Launch Workflows (Phase 1 — constrained, high-success-rate):**

| Workflow | Autonomous Target | With HITL Target | Steps | How |
|---|---|---|---|---|
| File organization | **85-95%** | **98%+** | 1-3 | Mostly deterministic rules (hybrid pyramid L1-2) |
| Email triage & reply | **70-85%** | **90-95%** | 3-5 | Rule-based classification + LLM drafting + MCP |
| Social media scheduling | **75-85%** | **92%+** | 2-4 | MCP tools + planning cache for repeated posts |
| Invoice/receipt organization | **80-90%** | **95%+** | 2-4 | Pattern recognition + deterministic filing |
| Daily digest generation | **75-85%** | **90%+** | 3-5 | Read-only aggregation, low risk |

**Expansion Workflows (Phase 2-3 — lower success, clearly labeled):**

| Workflow | Autonomous Target | With HITL Target | Steps | Risk Level |
|---|---|---|---|---|
| Simple browser tasks | **70-80%** | **90%+** | 1-3 | Medium |
| Medium browser workflows | **40-60%** | **70-85%** | 4-7 | Medium-High |
| Desktop GUI automation | **35-55%** | **65-80%** | 3-7 | High (experimental) |
| Complex multi-app workflows | **15-35%** | **50-70%** | 8-15 | High |
| Novel/open-ended tasks | **5-15%** | **30-50%** | 15+ | Very High |

**Evidence for Each Reliability Layer's Impact:**

| Layer | Proven Impact | Source | Confidence |
|---|---|---|---|
| Mixture-of-Grounding | +18.9% on desktop tasks | Agent S2 paper | High |
| Self-correction (Reflexion WITH tools) | +5-7pp accuracy | arXiv research | High |
| Self-correction (WITHOUT tools) | **-11 to -13pp (HURTS)** | arXiv research | High |
| Planning cache | 50% cost reduction, 96.67% accuracy maintained | NeurIPS 2025 | High |
| Human-in-the-loop | +7-25pp when triggered | Multiple studies | High |
| Multi-model verification | +7-15pp on flagged outputs | Production reports | Medium |
| Full 5-layer stack combined | **+20-35pp over naive agent** | Composite | Medium |

### Why This Architecture Works (And What It Can't Do)

**What it achieves:**
1. **60-80% of tasks never touch the LLM** — The hybrid pyramid handles deterministic work with near-100% accuracy. The LLM focuses only on the 20-40% that needs reasoning.
2. **Every LLM output is validated** — Schema-enforced outputs, grounding verification, screenshot diffs. Invalid outputs trigger re-prompt, not blind execution.
3. **Errors are caught in real-time** — Step-level verification + self-correction (always with external tools, never reflection-only). Reflexion memory prevents repeating mistakes.
4. **Critical decisions get multi-model + AI supervisor review** — Layer 4 and 4.5 catch intent mismatch, side effects, and verification gaps before human escalation.
5. **Failures are contained** — Circuit breakers, saga compensation, checkpointing. An MCP crash doesn't take down the agent.
6. **Repeated tasks get better and cheaper** — Planning cache (NeurIPS 2025 validated). Cost tracker optimizes model selection.
7. **The system detects its own degradation** — Drift detector + evaluation harness catch regressions before users notice.
8. **Consistency, not just accuracy** — pass^k testing ensures reliability every time, not just on average.
9. **Humans stay in control** — 5-30% of tasks will need human intervention. This is the design working correctly.

**What it cannot overcome:**
1. **Compounding failure** — 10 steps at 90% per-step = 35% end-to-end. Mitigation: break tasks into checkpointed stages, but complex workflows will always have lower success rates.
2. **Benchmark-production gap** — 20-40% drop from lab to real world. Mitigation: all targets are production-adjusted, evaluation harness tests on novel scenarios.
3. **General-purpose agent trap** — Novel, open-ended tasks will have <15% autonomous success. Mitigation: constrained-first launch, expand only with proven success data.
4. **Multi-agent overhead** — Systems fail 41-87% with coordination. Mitigation: default to single agent, cap at 4 with structured topology.
5. **Model drift** — 35% degradation over 6 months without monitoring. Mitigation: drift detection is built-in, but requires ongoing maintenance.
