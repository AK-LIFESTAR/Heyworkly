# HeyWorkly

**Your AI workforce that actually does the work.**

HeyWorkly is a local-first AI agent desktop platform that automates computer tasks through natural language. It combines a multi-agent orchestrator, 78+ app integrations via MCP, a visual workflow builder, and a skill marketplace — all running securely on your machine.

---

## Features

- **Agentic Chat** — Structured tool calling with real-time execution visualization. The LLM plans, calls tools, and loops until your task is done.
- **Multi-Agent Coordination** — Create specialist agents with scoped permissions. They delegate to each other through a supervisor hierarchy.
- **Skill Store** — Browse and install automation skills for Slack, GitHub, Gmail, Stripe, and 20+ more integrations with one click.
- **Workflow Builder** — Visual drag-and-drop editor with 12 pre-built templates. Trigger workflows on a schedule, file change, or webhook.
- **Security Tiers** — Four levels from read-only to fully autonomous. Tier 1 shows inline approval cards for every action. Emergency stop with Cmd+Shift+Q.
- **Voice Mode** — Mic button with speech-to-text input and auto-speak responses. Configurable TTS voice and language.
- **Cost Analytics** — Budget enforcement, 7-day spend trends, monthly projections, and per-agent cost breakdowns. Never exceed your limits.
- **Audit Log** — Every agent action logged to SQLite. Filter by operator, export to CSV, inspect parameters and results.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop | Electron 33+, React 19, TypeScript 5.5 |
| UI | Tailwind CSS, shadcn/ui, Framer Motion, Lucide Icons |
| State | Zustand |
| Database | SQLite (better-sqlite3) |
| AI | OpenRouter API (Claude, GPT-4o, Gemini) |
| Integrations | Model Context Protocol (MCP), Composio |
| Automation | Playwright, nut.js |
| Testing | Vitest (283 tests) |
| Build | electron-vite, electron-builder, GitHub Actions |

## Quick Start

### Prerequisites

- Node.js >= 22
- pnpm >= 9

### Install

```bash
git clone https://github.com/your-org/heyworkly.git
cd heyworkly
pnpm install
```

### Configure

1. Get an API key from [OpenRouter](https://openrouter.ai/)
2. Launch the app — the onboarding wizard will ask for your key
3. Or set it manually: Settings > API Configuration > OpenRouter API Key

### Run

```bash
pnpm dev
```

This starts the Electron app in development mode with hot-reload.

### Build

```bash
# All platforms
pnpm build:prod

# Platform-specific
pnpm build:mac
pnpm build:win
pnpm build:linux
```

### Test

```bash
pnpm test
```

Runs 283 tests across 14 packages.

## Architecture

HeyWorkly is built as a 7-layer Agent OS inside a pnpm monorepo:

```
Layer 7  Observability    Tracing, cost tracking, drift detection
Layer 6  Self-Correction  Reflexion memory, AI supervisor
Layer 5  Verification     Schema checks, visual verification
Layer 4  Execution        Tool calling, operators (fs/shell/browser/mcp)
Layer 3  Grounding        DOM distillation, accessibility trees
Layer 2  Planning         LLM planner, planning cache, delegation
Layer 1  Identity         Prompt system, model router, agent config
```

### Packages

```
packages/
  core/               Core types and event bus
  prompt-system/      Multi-section prompt assembly
  model-router/       OpenRouter client, cost tracker, model selection
  agent-runtime/      Orchestrator, planner, tool router, multi-agent supervisor
  skills-engine/      Skill parser, matcher, marketplace
  mcp-manager/        MCP server lifecycle and tool discovery
  voice-engine/       STT, TTS, audio recording
  operator-filesystem/  File read/write/list/search
  operator-shell/     Sandboxed command execution
  operator-browser/   Playwright-based browser automation
  operator-computer/  OS-level automation with nut.js
  security/           Permission manager, audit policies
  eval-harness/       Benchmark suite and regression testing

apps/
  desktop/            Electron app (main + preload + renderer)
```

### Security Tiers

| Tier | Mode | Behavior |
|------|------|----------|
| 0 | Read Only | Agent can observe but not modify anything |
| 1 | Guided | Every write action requires user approval |
| 2 | Scoped | Auto-execute within configured boundaries |
| 3 | Autonomous | Full access, everything logged |

## Documentation

- [User Guide](docs/user-guide.md) — End-to-end guide for all features
- [Developer Guide](docs/developer-guide.md) — Architecture, extending the platform, contributing

## Project Structure

```
heyworkly/
  apps/desktop/       Electron desktop application
  packages/           14 workspace packages
  skills/             Bundled skill definitions + marketplace catalog
  docs/               User and developer guides
  .github/workflows/  CI/CD pipelines
  tasks/              Development tracking
```

## License

MIT

---

Built with care for people who'd rather build than click.
