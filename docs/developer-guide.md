# HeyWorkly Developer Guide

HeyWorkly is a local-first AI agent desktop platform for automating digital workers' computer tasks. This guide covers architecture, package structure, key subsystems, and how to extend the platform.

## Tech Stack

- **Runtime:** Electron 33+, Node.js 22+
- **Frontend:** React 19, TypeScript 5.5, Tailwind CSS, shadcn/ui, Zustand, Framer Motion
- **Backend:** SQLite (better-sqlite3), OpenRouter API, @modelcontextprotocol/sdk
- **Automation:** Playwright (browser), nut.js (computer control)
- **Testing:** Vitest (280+ tests across packages)
- **Build:** pnpm monorepo, electron-vite, electron-builder

---

## 1. Architecture Overview

### 7-Layer Agent OS

The agent execution pipeline follows a modular 7-layer stack:

| Layer | Component | Responsibility |
|-------|-----------|----------------|
| 1. Identity | `renderIdentity()` | System persona, constraints, capabilities |
| 2. Planning | `Planner`, `PlanningCache` | Goal decomposition, step generation, plan caching |
| 3. Grounding | `GroundingRouter` | Maps intent to operators (browser, filesystem, shell, computer-use, MCP) |
| 4. Execution | `Executor`, `ToolRouter`, operators | Runs tool calls, routes to operators, state machine |
| 5. Verification | `Verifier` | Validates step outcomes (screenshot, API response, file-check) |
| 6. Self-Correction | `SelfCorrector`, `ReflexionMemory` | Retries, fallbacks, learns from failures |
| 7. Observability | `AgentTracer`, `AuditLogger` | Spans, audit logs, cost tracking |

### 5.5-Layer Reliability Stack

Resilience and safety layers wrap execution:

| Layer | Component | Purpose |
|-------|-----------|---------|
| L1 | `CircuitBreaker` | Stops cascading failures after threshold |
| L2 | `RetryEngine` | Transient/permanent/degraded retry with backoff |
| L3 | `SagaManager` | Compensating transactions for multi-step rollback |
| L4 | `CheckpointStore` | Resume from checkpoints on failure |
| L4.5 | `ReflexionMemory` | Stores failure insights for future runs |
| L5 | `AISupervisor` | Multi-model plan review before execution |
| L5.5 | Human approval | Security queue for high-risk tool calls |

### Event-Sourced Architecture

- **EventBus** (`@heyworkly/core`): Typed pub/sub for `run_started`, `step_completed`, `tool_called`, etc.
- **Audit Log**: Every operator action logged to `audit_log` with params, result, screenshots.
- **Usage Stats**: Token/cost per model per task in `usage_stats`.

---

## 2. Package Map

| Package | Description |
|---------|-------------|
| `@heyworkly/core` | Shared types (Agent, Operator, Skill, Event), EventBus |
| `@heyworkly/prompt-system` | PromptAssembler, section renderers (identity, planning, tools, safety) |
| `@heyworkly/model-router` | OpenRouterClient, ModelSelector, CostTracker, chatWithTools |
| `@heyworkly/agent-runtime` | Orchestrator, Planner, Executor, ToolRouter, reliability stack |
| `@heyworkly/skills-engine` | SkillParser, SkillLoader, SkillRegistry, SkillMatcher, SkillMarketplace |
| `@heyworkly/mcp-manager` | MCPClientManager, MCPServerConfigStore, streamable-http transport |
| `@heyworkly/voice-engine` | Voice input/output (Porcupine wake word, TTS) |
| `@heyworkly/security` | PermissionManager, AuditLogger, tier-based access control |
| `@heyworkly/operator-browser` | BrowserOperator (Playwright), DOMDistiller, A11yExtractor |
| `@heyworkly/operator-computer` | ComputerOperator (nut.js), screenshot, click, type |
| `@heyworkly/operator-filesystem` | FilesystemOperator (read, write, list, move, delete, search) |
| `@heyworkly/operator-shell` | ShellOperator with allowlist/blocklist |
| `@heyworkly/eval-harness` | EvalRunner, pass-at-k, regression reporter |
| `@heyworkly/desktop` | Electron app: main process, preload bridge, React renderer |

### Desktop App Structure

```
apps/desktop/
├── src/main/          # Node.js main process (IPC, DB, AgentService)
├── src/preload/        # contextBridge API exposed to renderer
├── src/renderer/       # React UI (App, pages, stores)
└── electron-vite.config.ts
```

---

## 3. Key Subsystems

### Tool Calling Flow

1. **ToolSchemaGenerator** converts `ToolDefinition[]` from ToolRouter into OpenAI-compatible function schemas.
2. **ToolRouter** routes tools by intent keywords, operator availability, and risk level; caps at ~30 tools.
3. **chatWithTools** (OpenRouterClient): Sends messages + tool schemas; LLM returns `tool_calls`; executor runs tools; loop until final text.
4. **Operators** implement `Operator.execute(action)` returning `OperatorResult` (success, data, error, screenshot, costUsd, durationMs).

### Multi-Agent

- **AgentRegistry**: Registers agents with operators, skills, securityTier.
- **MultiAgentSupervisor**: Delegates tasks to specialized agents; enforces delegation depth (max 3).
- **Planner**: Can emit `delegateTo` steps for sub-agent execution.

### Skill Marketplace

- **SkillMarketplace**: `browse()`, `install()`, `uninstall()`, `getInstalled()`, `checkUpdates()`.
- Catalog: `skills/marketplace.json`; install dir: `userData/skills`.
- Skills are SKILL.md files with YAML frontmatter; installed skills get `meta.json`.

### Trigger Engine

- **TriggerEngine**: Schedule (cron), file-change (fs.watch), webhook (HTTP server).
- Triggers stored in `triggers` table; `onTriggerFired` callback invokes workflow execution.

### Security Approval Queue

In `executeAgentic()`:

- `securityTier === 0`: Only read-only tools exposed.
- `securityTier === 1`: Non-read-only tools require approval; `requestApproval()` emits `agent:approval-needed`; renderer shows approval UI; `resolveAgenticApproval(approved)` continues or rejects.
- `approveAll` skips future approvals for the run.

---

## 4. Creating Custom Skills

### SKILL.md Format

```yaml
---
name: my-skill
description: Does X when user asks for Y
version: 1.0.0
author: you
category: productivity
tags: [automation, email]
operators: [browser, filesystem]
mcpServers: []
securityTier: 1
triggers: [manual, schedule]
parameters:
  - name: target
    type: string
    required: true
---

Step-by-step instructions for the agent...
```

### Registration

- Place SKILL.md in `skills/` (bundled) or `userData/skills/<id>/SKILL.md` (installed).
- **SkillLoader** parses via `SkillParser`; **SkillRegistry** holds parsed skills.
- **SkillMatcher** scores tasks by name, tags, triggers, category, description; returns best match if score >= 2.

### Matcher Boosting

- `COMPOSIO_APP_KEYWORDS` in `skill-matcher.ts` boosts scores when task mentions known apps (e.g., "hubspot" for `crm-automation`).
- Add tags and category terms that match common user phrasing.

---

## 5. Adding New Operators

### Implement OperatorResult

```typescript
interface OperatorResult {
  success: boolean;
  data?: unknown;
  error?: string;
  screenshot?: string;
  costUsd?: number;
  durationMs: number;
}
```

### Implement Operator Interface

```typescript
interface Operator {
  type: OperatorType;
  name: string;
  description: string;
  execute(action: OperatorAction): Promise<OperatorResult>;
  dispose(): Promise<void>;
}
```

### Register in ToolRouter

In `AgentService.registerOperatorTools()` (or equivalent), add:

```typescript
{ name: 'my_action', description: '...', operator: 'my-operator',
  inputSchema: { param: 'string' }, readOnly: false, riskLevel: 'medium',
  cacheable: false }
```

Then in `routeOperatorCall()`, handle the new operator and dispatch to your operator instance.

### Operator Types

Extend `OperatorType` in `@heyworkly/core` (`'computer-use' | 'browser' | 'mcp' | 'filesystem' | 'shell'`) if adding a new operator family. MCP tools use `operator: 'mcp'` with `server` identifying the MCP server.

---

## 6. Extending the Prompt System

### Sections

Sections live in `packages/prompt-system/src/sections/`:

- `identity`, `proactiveness`, `runtime`, `safety`, `tool-definitions`, `tool-calling`
- `task-management`, `planning`, `conventions`, `execution`, `computer-use`
- `skills`, `memory`, `composio`

Each exports `renderX(): PromptSection` with `content`, `modes`, `priority`.

### Assembly

`PromptAssembler.assemble(context)`:

1. Collects sections via `collectSections()`.
2. Filters by `context.mode` (minimal, full, planning).
3. Sorts by priority.
4. Joins with `---` separators into a single system message.

To add a section: create `renderMySection()` and add it to the `sections` array in `collectSections()`.

---

## 7. IPC Architecture

### Main ↔ Renderer via Preload Bridge

- **Main process** registers handlers with `ipcMain.handle('channel:action', handler)`.
- **Preload** uses `contextBridge.exposeInMainWorld('heyworkly', api)`.
- **Renderer** calls `window.heyworkly.agent.executeAgentic(msg)`.

### Channel Namespaces

| Namespace | Examples |
|-----------|----------|
| `settings:*` | get, set, getAll |
| `chat:*` | send, history; `chat:stream-chunk` (push) |
| `agent:*` | execute, executeAgentic, approve, resolveApproval, stop; `agent:status`, `agent:tool-call`, `agent:approval-needed` (push) |
| `operators:*` | fs:read/write/list, shell:execute, browser:navigate/screenshot, mcp:servers/tools |
| `agents:*`, `workflows:*`, `runs:*`, `audit:*`, `mcp:*`, `triggers:*`, `skills:*`, `usage:*`, `system:*` |

### Adding a New IPC Handler

1. In `apps/desktop/src/main/ipc-handlers.ts`: `ipcMain.handle('myns:action', async (_event, ...args) => { ... })`
2. In `apps/desktop/src/preload/index.ts`: Add to the `api` object, e.g. `myns: { action: (x) => ipcRenderer.invoke('myns:action', x) }`
3. In renderer: `window.heyworkly.myns.action(x)`

---

## 8. Database Schema

| Table | Purpose |
|-------|---------|
| `settings` | key-value config (apiKey, defaultModel, securityTier) |
| `agents` | Agent configs (id, name, description, config JSON) |
| `agent_runs` | Run metadata (goal, status, plan, cost, duration, steps) |
| `chat_messages` | Conversation history (run_id, role, content, tool_calls) |
| `audit_log` | Operator actions (agent_id, run_id, step_id, operator, action, params, result, screenshots) |
| `reflexion_insights` | Failure insights for self-correction |
| `usage_stats` | Token/cost per model per task |
| `workflows` | Workflow definitions (id, name, definition JSON) |
| `triggers` | schedule/file-change/webhook configs per workflow |
| `mcp_servers` | MCP server configs (transport, url/command, auto_start) |

Repositories live in `apps/desktop/src/main/database/`: `settings-repo`, `agents-repo`, `runs-repo`, `messages-repo`, `audit-repo`, `usage-repo`, `workflows-repo`, `triggers-repo`, `mcp-repo`. Each exports CRUD helpers; schema is applied at DB init in `db.ts`.

---

## 9. Testing Strategy

- **Framework:** Vitest across all packages.
- **Scope:** 280+ tests in 50+ test files.
- **Pattern:** Unit tests for pure logic; mocks for OpenRouter, DB, operators.

### Writing New Tests

```typescript
// packages/my-pkg/src/__tests__/my-module.test.ts
import { describe, it, expect } from 'vitest';
import { MyModule } from '../my-module.js';

describe('MyModule', () => {
  it('does X', () => {
    expect(MyModule.doX()).toBe(expected);
  });
});
```

Run: `pnpm -r test` (all) or `pnpm --filter @heyworkly/my-pkg test`.

### Test Layout

Tests live in `src/__tests__/` next to source. Use `describe`/`it`/`expect`; mock external services (fetch, DB) to keep tests fast and deterministic.

---

## 10. CI/CD

### ci.yml

- Triggers: push to `main`/`develop`, PRs to `main`.
- Steps: checkout, pnpm install, `pnpm -r build`, `pnpm -r test`.

### release.yml

- Triggers: push tags `v*`.
- Matrix: macos, windows, ubuntu.
- Builds: `electron-builder --mac/--win/--linux`; uploads DMG, ZIP, exe, AppImage, deb.
- `publish` job: creates GitHub Release with artifacts.

### electron-builder

- Config: `apps/desktop/electron-builder.config.js`.
- Mac: DMG + ZIP, hardened runtime, entitlements.
- Windows: NSIS installer.
- Linux: AppImage + deb.
- `afterSign`: notarize script for macOS.

### Release Flow

1. Tag: `git tag v1.0.0`
2. Push: `git push origin v1.0.0`
3. Release workflow builds for mac/win/linux and publishes artifacts to GitHub Releases.
4. Optional: Configure `CSC_LINK`, `APPLE_ID`, etc. for code signing and notarization.

---

## 11. Contributing Guidelines

1. **Plan first:** For non-trivial work, write a plan in `tasks/todo.md`.
2. **Branch:** Create a feature branch from `main`.
3. **Code style:** Prettier (single quotes, trailing commas, 100 print width).
4. **Tests:** Add tests for new behavior; ensure `pnpm -r test` passes.
5. **Verification:** Run the desktop app and validate flows before submitting.
6. **Lessons:** After corrections, update `tasks/lessons.md` with patterns to avoid.

### Key Principles

- **Simplicity first:** Minimal changes, minimal impact.
- **No laziness:** Fix root causes, not symptoms.
- **Verification:** Prove it works before marking done.

### Development Commands

```bash
pnpm install              # Install all workspace deps
pnpm --filter @heyworkly/desktop dev   # Start Electron dev mode
pnpm -r build             # Build all packages
pnpm -r test              # Run all tests
pnpm lint                 # Prettier check
pnpm format               # Prettier write
```

### Environment

- Node.js 22+ and pnpm 9+ required (see root `package.json` engines).
- OpenRouter API key: set in Settings or `settings.apiKey` in DB.
- Skills: bundled in `skills/`; user-installed in `app.getPath('userData')/skills`.

### MCP Integration

MCP servers are configured in `mcp_servers` and managed via `mcp:listServers`, `mcp:addServer`, `mcp:connect`, etc. Tools are exposed as `mcp__<serverId>__<toolName>`; `ToolSchemaGenerator.parseMCPToolCallName()` parses these for routing. Use streamable-http for remote servers; stdio for local processes.
