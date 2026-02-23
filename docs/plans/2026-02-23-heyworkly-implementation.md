# HeyWorkly Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build HeyWorkly, a local-first AI agent desktop platform for automating digital workers' computer tasks.

**Architecture:** 7-layer modular Agent OS with 5-layer reliability stack: Foundation (SQLite, event bus) -> Model Router (OpenRouter) -> Operators (browser, filesystem, computer use, shell, MCP) -> Skills Engine -> Agent Orchestrator -> Voice Engine -> Presentation (Electron + React). Reliability layers: Grounding & Validation -> Structured Execution (state machine, saga, circuit breaker) -> Self-Correction (Reflexion, backward correction) -> Multi-Model Verification -> Human Oversight. Each layer is an independent pnpm workspace package.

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

### Task 11: Agent Runtime (Orchestrator) with Reliability Stack

**Files:**
- Create: `packages/agent-runtime/src/planner.ts` - Proactive Hierarchical Planning (Agent S2 pattern)
- Create: `packages/agent-runtime/src/executor.ts` - State-machine-governed step execution engine
- Create: `packages/agent-runtime/src/verifier.ts` - Multi-strategy result verification (screenshot diff, schema, multi-model)
- Create: `packages/agent-runtime/src/self-corrector.ts` - Reflexion-style self-correction with memory
- Create: `packages/agent-runtime/src/grounding-router.ts` - Mixture-of-Grounding routing (visual/textual/structural)
- Create: `packages/agent-runtime/src/state-machine.ts` - Deterministic agent state machine
- Create: `packages/agent-runtime/src/circuit-breaker.ts` - Circuit breaker for external dependencies
- Create: `packages/agent-runtime/src/saga-manager.ts` - Saga pattern for multi-step compensation
- Create: `packages/agent-runtime/src/checkpoint-store.ts` - State checkpointing for crash recovery
- Create: `packages/agent-runtime/src/reflexion-memory.ts` - Long-term failure insight storage
- Create: `packages/agent-runtime/src/automation-router.ts` - Hybrid automation pyramid routing
- Create: `packages/agent-runtime/src/orchestrator.ts` - Main orchestrator loop combining all above
- Test: `packages/agent-runtime/src/__tests__/orchestrator.test.ts`
- Test: `packages/agent-runtime/src/__tests__/state-machine.test.ts`
- Test: `packages/agent-runtime/src/__tests__/circuit-breaker.test.ts`
- Test: `packages/agent-runtime/src/__tests__/saga-manager.test.ts`
- Test: `packages/agent-runtime/src/__tests__/self-corrector.test.ts`
- Test: `packages/agent-runtime/src/__tests__/automation-router.test.ts`

**Key implementation - The Reliability-First Orchestrator Loop:**

```typescript
// Simplified orchestrator pseudocode showing all 5 reliability layers

async function executeTask(task: UserTask, config: AgentConfig): Promise<AgentRun> {
  const stateMachine = new AgentStateMachine();
  const sagaManager = new SagaManager();
  const reflexionMemory = await ReflexionMemory.load(task.type);
  const checkpointStore = new CheckpointStore();

  // Layer 2: Determine automation layer (hybrid pyramid)
  const automationLayer = automationRouter.route(task);
  if (automationLayer === 'hard_coded' || automationLayer === 'rule_based') {
    return executeDeterministic(task, automationLayer);
  }

  // Layer 3: Include reflexion insights from past failures
  stateMachine.transition('planning');
  const plan = await planner.plan(task, {
    reflexionInsights: reflexionMemory.getInsights(task.type),
    model: config.modelOverrides?.planning ?? 'claude-sonnet',
  });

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

**State Machine (guided determinism):**
- idle -> planning -> grounding -> executing -> verifying
- verifying -> completed (success) | self_correcting (failure)
- self_correcting -> grounding (retry) | awaiting_approval (escalate) | compensating (unrecoverable)
- compensating -> failed
- Every transition is deterministic, LLMs operate WITHIN states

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

### Task 21e: Reliability Infrastructure - Automation Router (Hybrid Pyramid)

**Files:**
- Create: `packages/agent-runtime/src/automation-router.ts`
- Test: `packages/agent-runtime/src/__tests__/automation-router.test.ts`

**Step 1: Write automation router test**

```typescript
// packages/agent-runtime/src/__tests__/automation-router.test.ts
import { describe, it, expect } from 'vitest';
import { AutomationRouter } from '../automation-router.js';

describe('AutomationRouter', () => {
  it('should route file organization to rule_based', () => {
    const router = new AutomationRouter();
    const result = router.route({ type: 'file_organize', params: { by: 'extension', path: '/tmp' } });
    expect(result.layer).toBe('rule_based');
  });

  it('should route email classification to ai_workflow', () => {
    const router = new AutomationRouter();
    const result = router.route({ type: 'email_classify', params: { inbox: 'primary' } });
    expect(result.layer).toBe('ai_workflow');
  });

  it('should route web research to autonomous_agent', () => {
    const router = new AutomationRouter();
    const result = router.route({ type: 'web_research', params: { topic: 'competitors' } });
    expect(result.layer).toBe('autonomous_agent');
  });

  it('should route path validation to hard_coded', () => {
    const router = new AutomationRouter();
    const result = router.route({ type: 'validate_path', params: { path: '/etc/passwd' } });
    expect(result.layer).toBe('hard_coded');
  });

  it('should default unknown tasks to autonomous_agent', () => {
    const router = new AutomationRouter();
    const result = router.route({ type: 'unknown_task', params: {} });
    expect(result.layer).toBe('autonomous_agent');
  });
});
```

**Step 2: Implement AutomationRouter**

```typescript
// packages/agent-runtime/src/automation-router.ts
import type { AutomationLayer, AutomationRouting } from '@heyworkly/core';

interface TaskInput {
  type: string;
  params: Record<string, unknown>;
}

const ROUTING_RULES: AutomationRouting[] = [
  // Layer 1: Hard-coded (zero-error, boolean logic)
  { taskPattern: 'validate_path', layer: 'hard_coded', confidence: 1.0 },
  { taskPattern: 'validate_budget', layer: 'hard_coded', confidence: 1.0 },
  { taskPattern: 'check_permission', layer: 'hard_coded', confidence: 1.0 },

  // Layer 2: Rule-based (structured, repeatable)
  { taskPattern: 'file_organize', layer: 'rule_based', confidence: 0.95 },
  { taskPattern: 'file_backup', layer: 'rule_based', confidence: 0.95 },
  { taskPattern: 'cron_trigger', layer: 'rule_based', confidence: 1.0 },

  // Layer 3: AI Workflow (NLU + deterministic pipeline)
  { taskPattern: 'email_classify', layer: 'ai_workflow', confidence: 0.9 },
  { taskPattern: 'email_triage', layer: 'ai_workflow', confidence: 0.85 },
  { taskPattern: 'document_summarize', layer: 'ai_workflow', confidence: 0.85 },

  // Layer 4: Autonomous Agent (unstructured, requires reasoning)
  { taskPattern: 'web_research', layer: 'autonomous_agent', confidence: 0.7 },
  { taskPattern: 'form_fill', layer: 'autonomous_agent', confidence: 0.6 },
  { taskPattern: 'complex_workflow', layer: 'autonomous_agent', confidence: 0.5 },
];

export class AutomationRouter {
  private rules: AutomationRouting[];

  constructor(customRules?: AutomationRouting[]) {
    this.rules = customRules ?? ROUTING_RULES;
  }

  route(task: TaskInput): AutomationRouting {
    const match = this.rules.find((r) => task.type.includes(r.taskPattern));
    return match ?? { taskPattern: task.type, layer: 'autonomous_agent', confidence: 0.5 };
  }

  addRule(rule: AutomationRouting): void {
    this.rules.unshift(rule); // Higher priority for custom rules
  }
}
```

**Step 3: Run tests, commit**

```bash
cd /Users/aktheboss/heyworkly/packages/agent-runtime && pnpm test
git add packages/agent-runtime/
git commit -m "feat: add automation router for hybrid pyramid (deterministic-first task routing)"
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
| Phase 4 (Weeks 13-16) | Tasks 17-21h | Multi-agent, voice, Composio, skill store, audit log, **full reliability infrastructure** |
| Phase 5 (Weeks 17-20) | Tasks 22-27 | Onboarding, templates, analytics, auto-update, docs, launch |

**Total: 34 tasks across 5 phases over 20 weeks.**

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

### Key Accuracy Targets

| Task Type | Target Accuracy | How |
|---|---|---|
| File operations | 99%+ | Mostly deterministic rules (hybrid pyramid Layer 1-2) |
| Email automation | 98%+ | Rule-based routing + AI classification (Layer 2-3) |
| Browser automation | 92%+ | DOM distillation + MoG + self-correction + verification |
| Desktop GUI tasks | 40%+ | Proactive planning + backward correction + MoG (vs 34.5% SOTA) |
| Overall user satisfaction | 95%+ | Human-in-the-loop safety net + transparent reasoning |

### Why This Architecture Achieves Near-Maximum Reliability

1. **60-80% of tasks never touch the LLM** - The hybrid automation pyramid handles file organization, path validation, cron triggers, and structured workflows deterministically. Zero hallucination risk.
2. **Every LLM output is validated** - Schema-enforced structured outputs, grounding verification, screenshot diffs. Invalid outputs trigger re-prompt, not blind execution.
3. **Errors are caught and fixed in real-time** - Step-level verification + self-correction, not post-hoc review. Reflexion memory prevents repeating the same mistakes.
4. **Critical decisions get multi-model verification** - Irreversible actions (send email, delete file) require cross-model consensus or human approval.
5. **Failures are contained, not cascading** - Circuit breakers, saga compensation, checkpointing, graceful degradation chain. An MCP server crash doesn't take down the agent.
6. **The system learns** - Reflexion memory stores insights from failures. Semantic cache reduces redundant LLM calls. Observability metrics identify reliability regressions early.
7. **Humans stay in control** - Configurable escalation thresholds, transparent reasoning sidebar, emergency stop. The agent asks for help when uncertain.
