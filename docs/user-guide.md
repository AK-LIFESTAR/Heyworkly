# HeyWorkly User Guide

A local-first AI agent desktop platform for automating digital workers' computer tasks. Your AI-powered digital workforce runs entirely on your machine, with full computer use, browser automation, filesystem access, and 78+ app integrations via MCP.

---

## 1. Getting Started

### Installation

- **macOS**: Download the `.dmg` from releases, open it, and drag HeyWorkly to Applications.
- **Windows**: Download the `.exe` installer and run it.
- **Linux**: Download the `.AppImage` or `.deb` package and install.
- **From source**: Requires Node.js 22+ and pnpm 9+. Clone the repo, run `pnpm install`, then `pnpm dev` for development or `pnpm build:mac` / `pnpm build:win` / `pnpm build:linux` for production builds.

### First Launch

On first launch, HeyWorkly opens to the onboarding wizard. Complete the steps to configure your environment.

### Onboarding Wizard

The wizard has four steps:

1. **Welcome** – Overview of HeyWorkly and its capabilities.
2. **API Key** – Enter your OpenRouter API key. Get a free key at [openrouter.ai/keys](https://openrouter.ai/keys). Your key stays on your machine; requests go directly to OpenRouter.
3. **Security** – Choose your default security tier (Tier 0–3). Recommended: **Tier 1 (Guided)** for new users.
4. **Ready** – Summary and links to connect Composio (78+ apps) and set budget limits in Settings.

You can skip setup and configure later in Settings. To re-run onboarding, clear the `onboarding_completed` setting.

---

## 2. Chat Interface

### Regular Chat vs Agentic Mode

- **Regular chat (Enter)**: Text-only conversation. The AI responds with advice but does not execute tools.
- **Agentic mode (Cmd+Enter)**: The AI uses tools to perform actions—browse, read files, run commands, call MCP integrations. Use this when you want tasks done, not just discussed.

### Input Controls

- **Enter** – Send message (regular chat).
- **Cmd+Enter** – Execute with tools (agentic mode).
- **Shift+Enter** – New line in the input.
- **Zap button** – Same as Cmd+Enter; execute with tools.

### Tool Call Cards

When the agent runs tools, each call appears as a card in the message:

- **Status**: Pending, running, success, or error.
- **Operator**: Filesystem, shell, browser, or MCP.
- **Duration**: Execution time in milliseconds.
- **Expand**: Click to see parameters and result.

### Reasoning Panel

Toggle the panel icon in the chat header to show:

- Current agent state (planning, executing, verifying, etc.).
- Progress (steps completed / total).
- Live tool calls.
- Agent reasoning during execution.

### Approval Queue (Tier 1)

When security is Tier 1, non-read actions require approval. An approval card appears with:

- Tool name and risk level (low, medium, high).
- Parameters in JSON.
- **Approve** – Allow this action.
- **Reject** – Block this action.
- **Approve All** – Allow all pending actions for this run.

---

## 3. Agents

Create and configure AI agents with specific roles, skills, and permissions.

### Creating an Agent

1. Go to **Agents** in the sidebar.
2. Click **New Agent**.
3. Fill in:
   - **Name** (required)
   - **Description**
   - **Avatar** (emoji)
   - **Operators**: Filesystem, Browser, Shell, MCP, Computer
   - **Skills**: Add skill names (press Enter)
   - **Security Tier**: 0–3
   - **Budget per Task**: Max cost per task in USD

### Operators

| Operator | Capability |
|----------|------------|
| Filesystem | Read, write, move, delete files; list directories |
| Browser | Navigate, click, type, take screenshots |
| Shell | Execute commands in a sandboxed environment |
| MCP | Use tools from connected MCP servers (e.g., Composio) |
| Computer | Full GUI automation (vision + click/type) |

### Skills

Skills are reusable capabilities (e.g., email-automation, spreadsheet-database-automation). Add them by name; they are loaded from the Skill Store or custom SKILL.md files.

### Security Tiers

Each agent has a security tier. See Section 7 for details.

### Budgets

Set **Budget per Task** to cap the cost of a single run. The agent stops if the limit is exceeded.

### Team View

With two or more agents, click **Team** to see the delegation map. Agents can delegate to specialists; child agents inherit the parent's security tier ceiling.

---

## 4. Workflows & Templates

### Workflow Builder

Workflows are visual pipelines of triggers, operators, skills, and conditions.

1. Go to **Workflows**.
2. Click **New Workflow**.
3. Add nodes from the right panel:
   - **Trigger** – Start the workflow (schedule, file-change, webhook).
   - **Operator** – Execute an action (e.g., Gmail, Slack, filesystem).
   - **Condition** – Branch logic (e.g., Is Urgent?).
   - **Skill** – Use a skill (e.g., email-automation).
4. Connect nodes by selecting a node and choosing "Connect to…" in the Connections section.
5. Configure each node with key-value pairs in the Configuration panel.
6. Click **Save** and **Run** to execute.

### Pre-built Templates

HeyWorkly includes 12 templates. Click **Templates** on the Workflows page to browse and install:

| Template | Category | Description |
|----------|----------|-------------|
| Email Triage | productivity | Categorize emails, draft replies, flag urgent |
| Daily Digest | productivity | Morning briefing from calendar, tasks, news, Slack |
| File Organizer | files | Sort downloads by type and content |
| Invoice Processor | finance | Extract invoice data, log to spreadsheet |
| Social Scheduler | marketing | Create and cross-post to Twitter, LinkedIn, Instagram |
| GitHub PR Review | devops | Auto-review PRs, run checks, comment |
| Meeting Notes | productivity | Transcribe meetings, save to Notion |
| Lead Qualifier | sales | Score leads, route to sales or nurture |
| Content Calendar | marketing | Plan content, track in Airtable |
| Expense Reporter | finance | Collect receipts, generate monthly reports |
| Support Ticket Triage | support | Categorize tickets, route to team |
| Deploy Monitor | devops | Watch deployments, alert on failures |

### Installing Templates

Click **Install** on a template card. A new workflow is created with the template's nodes and edges. Edit and save as needed.

---

## 5. MCP Server Configuration

MCP (Model Context Protocol) servers expose tools the agent can use. HeyWorkly supports custom servers and Composio for 78+ app integrations.

### Adding a Custom Server

1. Go to **Settings** > **MCP Servers**.
2. Click **Add Server**.
3. Enter **Server Name** and **Server URL** (e.g., `https://your-mcp-server.com/mcp`).
4. Click **Add Server**.

### Connecting and Disconnecting

- **Connect** – Start the server and load its tools.
- **Disconnect** – Stop the server.
- **Remove** – Delete the server (custom servers only; built-in servers cannot be removed).

### Composio Integration

Composio provides 78+ app connectors (Gmail, Slack, GitHub, Jira, Notion, Shopify, Stripe, etc.). Add the Composio MCP server URL in Settings to enable these integrations. Free tier available.

---

## 6. Skill Store

Browse, install, and manage skills that extend agent capabilities.

### Browsing Skills

- **Search** – Filter by name or description.
- **Categories** – Filter by category (Email, Code & DevOps, CRM & Sales, etc.).
- **View** – Switch between grid and list.

### Skill Cards

Each card shows:

- Name, author, version
- Description
- Rating and download count
- Category and tags

### Installing and Removing

- **Install** – Adds the skill to your environment; agents can use it.
- **Remove** – Uninstalls the skill.

### Categories

Examples: Communication, Email, Code & DevOps, Project Management, CRM & Sales, E-commerce & Payments, Social Media, Calendar & Scheduling, Support & Helpdesk, Storage & Files, Marketing, Meetings.

---

## 7. Security Tiers

Security tiers control how much autonomy agents have.

| Tier | Name | Behavior |
|------|------|----------|
| 0 | Read Only | Agent can only read and observe. Safest. |
| 1 | Guided | You confirm each non-read action before execution. |
| 2 | Scoped | Auto-execute within defined boundaries (paths, sites). |
| 3 | Autonomous | Full access. All actions logged. |

### Tier 1 Approval Queue

At Tier 1, actions that modify state (writes, deletes, sends) require approval. An approval card appears in chat with Approve, Reject, and Approve All.

### Emergency Stop

**Cmd+Shift+Q** (Mac) or **Ctrl+Shift+Q** (Windows/Linux) immediately halts all agent execution. A toast confirms "Emergency Stop — All execution halted."

---

## 8. Voice Mode

### Mic Button

Click the microphone in the chat input to start voice input. The button turns red while listening. Speak; after up to 10 seconds or when you stop, speech is transcribed into the input field.

### Auto-Speak

Enable **Voice Mode** in Settings > Voice to have responses read aloud (when supported).

### Voice Settings (Settings > Voice)

- **Voice Mode** – Toggle voice input and auto-speak.
- **TTS Voice** – Alloy, Echo, Fable, Onyx, Nova, Shimmer.
- **STT Provider** – Browser Native (free) or OpenAI Whisper API.
- **Language** – English (US/UK), Spanish, French, German, Japanese, Chinese (Simplified), Hindi.

### Shortcut

**Cmd+Shift+V** – Toggle voice input (when implemented).

---

## 9. Dashboard & Analytics

The Dashboard shows an overview of your AI workforce.

### Stat Cards

- **Total Runs** – Number of agent runs.
- **Success Rate** – Percentage of completed runs.
- **Today's Cost** – USD spent today.
- **Active Agents** – Number of configured agents.

### Budget Bars

- **Daily** – Current spend vs daily limit.
- **Monthly** – Current spend vs monthly limit.
- Bars turn yellow at 70%, red at 90%.

### Weekly Cost Trend

7-day sparkline of daily costs and total.

### Monthly Projection

- **Projected** – Estimated end-of-month cost.
- **Daily avg** – Average daily spend.
- **Spent so far** – Current month total.

### Cost by Agent

Per-agent cost breakdown with total spend and call count.

### Success Rate by Workflow

Bar chart of success rate per workflow with run count and average cost.

### Cost Breakdown by Model

Cost per model (e.g., Claude, GPT-4o) with relative bar lengths.

### Recent Runs

Table of recent runs: task, status, duration, cost, timestamp.

---

## 10. Audit Log

View and export all agent actions.

### Viewing

- **Filter by operator**: All, filesystem, shell, browser, mcp, computer.
- **Expand row** – See full parameters and result.
- Each entry shows: operator, action, params summary, result status, duration, cost, timestamp.

### CSV Export

Click **Export CSV** to download a CSV with timestamp, operator, action, result, duration_ms, cost_usd, run_id.

---

## 11. Triggers & Scheduling

Workflows can be triggered by schedule, file changes, or webhooks.

### Schedule Triggers (Cron)

- **intervalMs** – Run every N milliseconds (e.g., 3600000 = hourly).
- **cron** – Cron expression (e.g., `0 7 * * *` for 7 AM daily).

### File-Change Triggers

- **path** – Directory to watch (e.g., `~/Downloads`).
- **events** – `change`, `rename` (default: both).
- Fires when files are added, modified, or removed.

### Webhook Triggers

- **URL** – `http://localhost:9876/<triggerId>` (port configurable).
- **Authorization** – Optional Bearer token in `config.secret`.
- **Payload** – JSON body passed to the workflow.

---

## 12. Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Cmd+K (Ctrl+K) | Open command palette |
| Enter | Send message (regular chat) |
| Cmd+Enter (Ctrl+Enter) | Execute with tools (agentic mode) |
| Shift+Enter | New line in input |
| Cmd+Shift+V (Ctrl+Shift+V) | Voice input |
| Cmd+Shift+Q (Ctrl+Shift+Q) | Emergency stop |
| ESC | Close command palette / dialogs |

### Command Palette (Cmd+K)

- Go to Dashboard
- Go to Agent Chat
- Go to Settings
- New Agent Task

---

## 13. Troubleshooting

### "Failed to get response" or API errors

- Check your OpenRouter API key in Settings.
- Ensure the key is valid and has credits.
- Verify network connectivity.

### MCP server won't connect

- Confirm the server URL is correct and reachable.
- Check that the server supports streamable-http transport.
- Review the error message in the server card; fix URL or auth if needed.

### Agent stuck or unresponsive

- Use **Cmd+Shift+Q** for emergency stop.
- Click the stop button in the agent status bar.
- Restart HeyWorkly if necessary.

### No tools available / agent says it can't do the task

- Ensure MCP servers are connected (Settings > MCP Servers).
- Add the required operators to the agent (Agents > Edit).
- Install skills from the Skill Store if the task needs them.

### Voice input not working

- Grant microphone permission when prompted.
- Use a supported browser engine (Chrome/Chromium).
- For Whisper: add an OpenAI API key if using the Whisper STT provider.

### Budget exceeded

- Adjust Daily, Per-Task, and Monthly limits in Settings > Budget Limits.
- Check per-agent Budget per Task in Agents.
- Review Dashboard for cost breakdown.

### Workflow not triggering

- Confirm the trigger is enabled.
- For schedules: check intervalMs or cron format.
- For file-change: ensure the path exists and is readable.
- For webhooks: verify the URL and that HeyWorkly is running.

### Database or state issues

- HeyWorkly stores data locally (SQLite). Corrupt state may require resetting the app or clearing app data (location varies by OS).
