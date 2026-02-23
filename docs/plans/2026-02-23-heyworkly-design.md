# HeyWorkly - Complete Product Design Document

**Date**: February 23, 2026
**Version**: 1.0
**Status**: Approved

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Product Vision](#2-product-vision)
3. [Architecture](#3-architecture)
4. [Component Details](#4-component-details)
5. [Security Model](#5-security-model)
6. [UI/UX Design](#6-uiux-design)
7. [Market Analysis](#7-market-analysis)
8. [Customer Segments & Personas](#8-customer-segments--personas)
9. [Competitive Analysis](#9-competitive-analysis)
10. [Pricing & Monetization](#10-pricing--monetization)
11. [Go-to-Market Strategy](#11-go-to-market-strategy)
12. [User Guide & Use Cases](#12-user-guide--use-cases)
13. [Technology Stack](#13-technology-stack)
14. [Phased Delivery Plan](#14-phased-delivery-plan)
15. [Risks & Mitigations](#15-risks--mitigations)

---

## 1. Executive Summary

**HeyWorkly** is a local-first AI agent desktop platform that automates digital workers' repetitive computer tasks. It combines full computer use (GUI vision + click/type), browser automation, filesystem access, and 500+ app integrations through MCP (Model Context Protocol) servers - all powered by any AI model the user chooses via OpenRouter.

**Core proposition**: "Your AI-powered digital workforce that actually does the work."

### Key Decisions

| Decision | Choice |
|---|---|
| Product Name | HeyWorkly |
| Deployment | Local-first Electron desktop app |
| Target User (MVP) | Solo digital workers |
| Monetization | Freemium + usage-based |
| Tech Stack | Electron + TypeScript + React |
| Agent Power | Full computer use + MCP + browser + filesystem |
| Architecture | Modular Agent OS (custom build, MCP-native) |

---

## 2. Product Vision

### The Problem

Digital workers - freelancers, marketers, developers, consultants, and professionals - spend 2-4 hours daily on repetitive computer tasks: triaging email, organizing files, posting on social media, generating reports, filling out forms, managing projects. These tasks are manual, time-consuming, and don't require creative thinking.

### The Solution

HeyWorkly provides AI agents that sit on your desktop and perform these tasks for you. Unlike chatbots that only give advice, HeyWorkly agents take action - they click, type, browse, read files, send emails, and interact with 500+ apps just like a human assistant would.

### Why HeyWorkly Wins

1. **Model-agnostic**: Pick any AI model (Claude, GPT, Gemini, DeepSeek, Llama) via OpenRouter. No vendor lock-in.
2. **Full spectrum automation**: API integrations + browser automation + desktop GUI automation. Not limited to one approach.
3. **Skills marketplace**: Community-driven automation templates. Install a workflow in one click.
4. **Security-first**: Tiered permissions, audit logs, emergency stop. Built from the ground up for safety.
5. **Voice-native**: "Hey Workly" wake word for hands-free computer control.
6. **Multi-agent collaboration**: Specialized agents work together on complex tasks.
7. **Beautiful UX**: Designed for non-technical digital workers, not developers.

---

## 3. Architecture

### 3.1 High-Level Architecture: The Agent Operating System

HeyWorkly is structured as 7 layers, each independently upgradeable:

```
+------------------------------------------------------------------+
|  LAYER 7: PRESENTATION                                            |
|  Electron Shell -> React UI -> Workflow Builder + Agent Chat      |
|  + Dashboard + Template Store + Settings + Onboarding             |
+------------------------------------------------------------------+
|  LAYER 6: VOICE ENGINE                                            |
|  Wake Word ("Hey Workly") -> Speech-to-Text -> Text-to-Speech    |
|  -> Voice Command Router -> Continuous Conversation Mode          |
+------------------------------------------------------------------+
|  LAYER 5: AGENT ORCHESTRATOR                                      |
|  Task Planner -> Step Executor -> Memory Manager -> Error         |
|  Recovery -> Human-in-the-Loop Gate -> Multi-Agent Coordinator    |
+------------------------------------------------------------------+
|  LAYER 4: SKILLS ENGINE                                           |
|  SKILL.md Loader -> Composio Bridge (500+ apps) -> Custom        |
|  Skill Authoring -> Skill Marketplace Client -> Skill Registry   |
+------------------------------------------------------------------+
|  LAYER 3: OPERATOR LAYER (Action Execution)                       |
|  +-------------+ +-------------+ +----------------------------+  |
|  | Computer Use| | Browser     | | App Connectors (MCP)       |  |
|  | (screenshot | | (Puppeteer/ | | Gmail, Slack, GitHub,      |  |
|  |  + vision   | |  Playwright | | Calendar, Notion, Jira,    |  |
|  |  + OS evts) | |  + CDP)     | | 17,800+ MCP servers)       |  |
|  +-------------+ +-------------+ +----------------------------+  |
|  +-------------+ +-------------+ +----------------------------+  |
|  | File System | | Shell/CLI   | | Clipboard + System         |  |
|  | (read/write | | (sandboxed  | | (notifications, copy/      |  |
|  |  organize)  | |  commands)  | |  paste, OS integration)    |  |
|  +-------------+ +-------------+ +----------------------------+  |
+------------------------------------------------------------------+
|  LAYER 2: MODEL ROUTER                                            |
|  OpenRouter API -> Model Selection UI -> Auto-routing ->          |
|  Fallbacks -> Cost Tracking -> Token Budgets -> Streaming         |
|  Models: Claude, GPT, Gemini, DeepSeek, Llama, Mistral, etc.    |
+------------------------------------------------------------------+
|  LAYER 1: FOUNDATION                                              |
|  Local SQLite DB -> Encrypted Credential Vault -> Event Bus ->   |
|  Session Manager -> Cron Scheduler -> Webhook Listener ->        |
|  Usage Metering -> Auto-Update System                            |
+------------------------------------------------------------------+
```

### 3.2 Core Data Flow (Event-Sourced Architecture)

Inspired by OpenHands' EventStream pattern and OpenClaw's lane queue system, all agent interactions flow through an append-only event log. This enables replay, recovery, debugging, and state reconstruction.

```
User gives task (natural language, voice, or workflow trigger)
    |
    v
EventStream (append-only log, typed events, pub/sub)
    |
    v
Context Assembly:
  Tool Router filters 500+ tools → ~20-30 most relevant for this task
  Skills Engine loads Level 1 metadata (name + description) of all skills
  Current state: open apps, active browser tabs, recent files
    |
    v
LLM Planning (the LLM decides EVERYTHING):
  - Which tools/MCPs to use
  - Which skills to follow (or ignore)
  - Which operators (browser, computer use, filesystem, shell)
  - Whether to delegate to sub-agents
  - Whether parts can be deterministic (file moves) vs need reasoning
  - The full step-by-step plan with verification strategy
    |
    v
State Machine Execution (governs the HOW, not the WHAT):
  PLAN -> GROUND -> EXECUTE -> VERIFY -> CORRECT -> LEARN
    |
    v
Operator executes within circuit breaker + saga tracking
    |
    v
Step-level verification (screenshot diff / schema / multi-model)
    |
    v
Results emitted to EventStream -> UI updates via subscription
```

**Why LLM-decides-all**: Every major production agent system (Claude Code, OpenAI CUA, Cursor, Browser Use, SWE-agent, OpenHands) lets the LLM decide tool selection. A pre-LLM routing layer can't judge task complexity without reasoning — that judgment IS reasoning. The LLM sees the user's intent, available tools, and current context, making it the best decision-maker. Non-LLM layers handle context management (filtering tools) and execution safety (state machine, verification), not decision-making.

**Lane Queue System** (from OpenClaw): Per-session serial execution by default prevents race conditions. Each agent session maintains its own queue where steps execute sequentially. Parallelism is explicitly opt-in through additional lanes (e.g., `cron`, `subagent`). This eliminates an entire class of concurrency bugs.

### 3.3 Multi-Agent Coordination (Structured Topologies)

Research shows accuracy saturates beyond 4 agents without structured topology (MultiAgentBench, ACL 2025). HeyWorkly supports multiple coordination topologies:

```
STAR (default):                    CHAIN (pipeline):
+-----------------------+          +--------+  +--------+  +--------+
|    SUPERVISOR AGENT   |          |Research| ->| Analyze| ->| Report |
|  (plans, delegates)   |          | Agent  |  | Agent  |  | Agent  |
+-----------+-----------+          +--------+  +--------+  +--------+
    |       |       |
+-------+ +------+ +------+       GRAPH (complex):
|Research| |Email | | Code |       +--------+     +--------+
| Agent  | |Agent | |Agent |       |Research| <-> |Analyze |
+-------+ +------+ +------+       +---+----+     +----+---+
    ^        ^        ^                |               |
    |        |        |            +---v----+     +----v---+
  Shared Context Bus (events)      | Draft  | <-> | Review |
                                   +--------+     +--------+
```

**Sub-Agent Constraints** (from OpenClaw):
- Each sub-agent gets isolated session: `agent:{agentId}:subagent:{uuid}`
- Isolated context window, execution environment, and history
- **No nested fan-out** — sub-agents cannot spawn sub-agents (prevents exponential explosion)
- Results announce back automatically upon completion
- Maximum 4 agents per task without structured topology

**Agent-to-Agent Protocol**: Agents communicate via typed messages through the EventStream, not shared mutable state. This follows the actor model pattern (AutoGen) where agents impact others only by sending messages.

**Coordination Tax Awareness**: The orchestrator monitors whether coordination overhead exceeds benefit. If multi-agent coordination fails or adds latency without improving accuracy, it automatically simplifies to a single well-orchestrated agent.

Users create named agents with specific roles, skills, and operator access. The supervisor coordinates multi-agent workflows, resolves conflicts, and merges results.

### 3.4 Reliability & Accuracy Architecture (The Five-Layer Reliability Stack)

Achieving near-100% accuracy requires a defense-in-depth approach. No single technique achieves perfect reliability — the path requires combining multiple complementary strategies. This architecture is informed by state-of-the-art research: OSAgent (76.3% OSWorld, superhuman), Magnitude (93.9% WebVoyager), IBM CUGA (61.7% WebArena), Claude Opus 4.5 (45.89% SWE-bench Pro), Browser Use (89.1% WebVoyager), Agent S2, Reflexion, ARPO, and production patterns from Salesforce Agentforce, LangGraph, OpenHands, OpenClaw, and CrewAI.

```
+------------------------------------------------------------------+
|  LAYER 5: HUMAN OVERSIGHT                                         |
|  Human-in-the-loop gates for high-risk decisions                  |
|  Transparent reasoning sidebar (Mariner pattern)                  |
|  Approval gates before irreversible actions                       |
|  Configurable escalation thresholds                               |
+------------------------------------------------------------------+
|  LAYER 4: MULTI-MODEL VERIFICATION                                |
|  Cross-model consensus for critical decisions                     |
|  Ensemble voting for ambiguous situations                         |
|  Verifier model checks executor model's output                   |
|  Diversity-maximized model selection                              |
+------------------------------------------------------------------+
|  LAYER 3: SELF-CORRECTION LOOPS                                   |
|  Reflexion memory across attempts (learn from failures)           |
|  Step-level verification (not just post-hoc)                     |
|  Geometric budgeting (more verification at critical steps)       |
|  Backward correction (Agent S2 pattern)                          |
+------------------------------------------------------------------+
|  LAYER 2: STRUCTURED EXECUTION                                    |
|  Deterministic state machine controls agent flow                  |
|  Hybrid automation pyramid (deterministic first, LLM only        |
|  when needed) -> Checkpointing at every state transition         |
|  Saga pattern for multi-step compensation on failure             |
|  Circuit breakers for external dependencies                      |
+------------------------------------------------------------------+
|  LAYER 1: GROUNDING & VALIDATION                                  |
|  Mixture-of-Grounding for UI interaction (Agent S2 pattern)      |
|  DOM distillation for web content (Browser Use pattern)          |
|  Schema-enforced structured outputs                              |
|  Input/output guardrails -> Automated testing for code changes   |
+------------------------------------------------------------------+
```

#### 3.4.1 Layer 1: Grounding & Validation

**Problem**: LLMs hallucinate actions, misidentify UI elements, and produce malformed outputs.

**Mixture-of-Grounding (MoG)** - Inspired by Agent S2's architecture that achieved 34.5% on OSWorld:
- **Visual Grounding Expert**: Vision model (UI-TARS, GPT-4o) converts natural-language descriptions into precise pixel coordinates
- **Textual Grounding Expert**: OCR (Tesseract) locates specific text sequences on screen
- **Structural Grounding Expert**: DOM/accessibility tree for structured element access
- The orchestrator reasons about which expert to invoke per action based on target type

```typescript
interface GroundingRouter {
  route(action: AgentStep, observation: ScreenObservation): GroundingExpert;
}

type GroundingExpert = 'visual' | 'textual' | 'structural';

// Visual: screenshot -> vision model -> pixel coordinates
// Textual: screenshot -> OCR -> text location -> coordinates
// Structural: DOM/a11y tree -> CSS selector -> element bounds
```

**DOM Distillation** - Inspired by Browser Use (89.1% WebVoyager):
- Strip raw DOM (10,000+ nodes) to ~50 labeled interactive elements
- Each element gets a numeric ID the LLM can reference
- Eliminates noise, giving the LLM a clean, actionable representation

**Schema-Enforced Outputs**: Every LLM response is validated against a JSON schema before execution. Invalid outputs trigger a re-prompt with the schema definition and the error.

**Input/Output Guardrails**:
- Input: Prompt injection detection, PII filtering, structured input schemas
- Output: JSON schema validation, hallucination cross-referencing, toxicity filtering
- Action: Permission checks, rate limits, scope enforcement

#### 3.4.2 Layer 2: Structured Execution

**Problem**: Autonomous LLMs are unpredictable. Pure LLM-driven agents fail in novel ways.

**Hybrid Automation Pyramid** — The LLM decides which layer to use for each step of its plan. This is not a pre-LLM routing layer; the LLM itself chooses the most reliable execution strategy during planning:

```
Layer 4: [  LLM Autonomous Agent    ]  <- Non-deterministic, adaptive
Layer 3: [  AI Workflow (LLM+rules) ]  <- Semi-deterministic
Layer 2: [  Rule-Based Automation   ]  <- Fully deterministic
Layer 1: [  Hard-Coded Logic        ]  <- Boolean, zero-error
```

| Layer | LLM Chooses This When | Example |
|-------|----------------------|---------|
| Hard-coded | Step has zero error tolerance | Path validation, budget enforcement |
| Rule-based | Step is structured and repeatable | File move by extension, invoice parsing |
| AI Workflow | Step needs NLU but outcome is structured | Email classification -> rule-based routing |
| Autonomous | Step requires open-ended reasoning | Complex research, novel web tasks |

**How the LLM uses the pyramid**: During planning, the LLM outputs each step with an `executionStrategy` field. For "organize files by type," the LLM plans: use rule-based automation (file extension → folder mapping). For "research competitors and write a summary," the LLM plans: use autonomous reasoning. The LLM makes this judgment because it understands the task — a routing layer without reasoning cannot.

**Key insight**: 60-80% of steps in typical tasks CAN be deterministic. The LLM recognizes this during planning and delegates those steps to rule/hard-coded execution. This gives us near-100% accuracy on those steps while the LLM focuses its reasoning on the 20-40% that genuinely need it.

**Deterministic State Machine (Guided Determinism)** - Inspired by Salesforce Agentforce:

```typescript
// Agent flow is controlled by a state machine
// LLMs handle natural language WITHIN each state
// Transitions between states are deterministic

type AgentState =
  | 'planning'
  | 'grounding'
  | 'executing'
  | 'verifying'
  | 'self_correcting'
  | 'awaiting_approval'
  | 'compensating'
  | 'completed'
  | 'failed';

interface StateTransition {
  from: AgentState;
  to: AgentState;
  condition: (context: AgentContext) => boolean;
  onTransition?: (context: AgentContext) => void;
}
```

**Checkpointing**: State is persisted at every transition. If the process crashes, it resumes from the last checkpoint. Uses LangGraph-style persistent checkpointing.

**Saga Pattern**: Multi-step operations record compensation actions. On failure, steps are undone in reverse order:

```
Step 1: Create file -> Compensation: Delete file
Step 2: Send email -> Compensation: Send retraction
Step 3: Update CRM  -> FAILS
-> Compensate Step 2 (send retraction)
-> Compensate Step 1 (delete file)
```

**Circuit Breakers**: External dependencies (APIs, MCP servers) are wrapped in circuit breakers. After N failures, the circuit opens and requests fail fast instead of timing out. After a cooldown, a single probe tests recovery.

#### 3.4.3 Layer 3: Self-Correction Loops

**Problem**: Even with good grounding, agents make mistakes. They need to detect and fix errors mid-execution.

**Reflexion (Verbal Reinforcement Learning)** - Inspired by Shinn et al., 2023:

```
Attempt 1: [actions...] -> FAIL
Reflection: "I failed because I clicked submit before
             filling the required email field."
Stored in long-term memory.

Attempt 2: [actions informed by reflection...] -> FAIL
Reflection: "Email was filled but format was wrong.
             Need to validate format before submitting."
Stored in long-term memory.

Attempt 3: [actions informed by ALL reflections...] -> SUCCESS
```

Three components:
1. **Actor**: Generates actions from observations
2. **Evaluator**: Scores trajectory (success/fail/heuristic)
3. **Self-Reflector**: Distills failures into linguistic insights stored in long-term memory

**Step-Level Verification** (not just post-hoc):

```typescript
for (const step of plan.steps) {
  const preScreenshot = await captureScreen();
  const result = await execute(step);
  const postScreenshot = await captureScreen();

  const verification = await verifyStep(step, result, preScreenshot, postScreenshot);

  if (verification.confidence < CONFIDENCE_THRESHOLD) {
    const critique = await model.evaluate({
      prompt: "What went wrong? What should I do differently?",
      context: { step, result, expected: step.expectedOutcome }
    });
    const correctedStep = await model.generate({
      context: { originalPlan: plan, critique, currentState }
    });
    await execute(correctedStep);
  }
}
```

**Geometric Budgeting**: Allocate more verification compute to:
- High-uncertainty steps (measured by token entropy)
- Steps with irreversible consequences (file deletes, email sends)
- Steps at critical decision points

**Backward Correction** (Agent S2 pattern): After completing a subgoal, re-evaluate whether previously completed subgoals are still correct. If the current state invalidates earlier work, go back and fix it.

**Proactive Hierarchical Planning** (Agent S2): Unlike reactive planning that adjusts only after failures, PHP continuously refines the remaining plan after each successful subgoal:
- **Manager**: High-level task decomposition and subgoal generation
- **Worker**: Low-level action execution within each subgoal
- Plans are dynamically refined based on evolving observations, not just on failure

#### 3.4.4 Layer 4: Multi-Model Verification

**Problem**: A single model has systematic blind spots. Multiple models catch different errors.

**Cross-Model Verification** for critical decisions:

```typescript
async function verifyWithConsensus(
  action: AgentStep,
  primaryResult: any,
  context: AgentContext
): Promise<ConsensusResult> {
  const models = ['claude-sonnet', 'gpt-4o', 'gemini-2.5-pro'];

  const evaluations = await Promise.all(
    models.map(model =>
      evaluate(model, {
        prompt: "Is this action correct? What could go wrong?",
        context: { action, result: primaryResult, state: context }
      })
    )
  );

  const consensus = computeConsensus(evaluations);
  if (consensus.agreement < 0.67) {
    return { action: 'escalate_to_human', reason: 'Models disagree' };
  }
  return { action: 'proceed', confidence: consensus.agreement };
}
```

**When to use consensus** (not every step - too expensive):
- Irreversible actions (sending emails, deleting files, financial transactions)
- High-ambiguity situations (multiple valid interpretations)
- User-configured "high-stakes" task categories

**Verifier Model Pattern**: A separate model specifically evaluates the executor model's output. This asymmetric approach is cheaper than full consensus and catches many errors.

#### 3.4.5 Layer 5: Human Oversight

**Problem**: Even multi-model consensus can be wrong. Humans are the final safety net.

**Configurable Escalation Thresholds**:
- **Always require approval**: Tier 1 security (all non-read actions)
- **Approve when uncertain**: Confidence < threshold (configurable, default 80%)
- **Approve for irreversible**: Email sends, file deletes, financial actions
- **Autonomous with logging**: Tier 3 (all actions logged with screenshots)

**Transparent Reasoning Sidebar** (Google Mariner pattern):
- Step-by-step plan visible in real-time
- User can intervene, modify, or cancel at any point
- Agent reasoning is shown alongside actions ("I see the form, filling date field...")

**Human Feedback Loop**: When humans correct an agent's action, the correction is stored as a Reflexion-style insight that improves future runs.

#### 3.4.6 Reliability Decision Matrix

| Scenario | Required Techniques |
|----------|-------------------|
| Web automation | DOM distillation + Visual grounding + Observe-Plan-Act loop |
| File operations | Deterministic rules + Path validation + Auto-backup + Verify |
| Email/messaging | Multi-model verification + Human approval + Saga compensation |
| Code generation | Deterministic test loop + Linter guardrails + AgentLess pipeline |
| Multi-step workflows | State machine + Checkpointing + Saga pattern + Human gates |
| Knowledge-intensive tasks | ReAct + Multi-model consensus + Reflexion memory |
| High-stakes decisions | Tree-of-Thought + Ensemble voting + Human-in-the-loop |

#### 3.4.7 Error Recovery Patterns

```
Error Detected
    |
    v
Classify Error Type
    |
    +-- Transient (network, rate limit) -> Retry with exponential backoff + jitter (max 3)
    |
    +-- Permanent (invalid input, auth) -> Fail fast, report to user
    |
    +-- Degraded (partial failure) -> Graceful degradation:
    |       Try fallback approach
    |       -> If fallback fails, try deterministic handler
    |       -> If all fail, escalate to human
    |
    +-- Unknown -> Log, circuit breaker check, escalate
```

**Graceful Degradation Chain**:
1. Full capability agent (primary model)
2. Reduced capability agent (fallback model)
3. Deterministic rule-based handler (no LLM)
4. Human escalation

#### 3.4.8 Accuracy Benchmarks & Targets

Updated with real 2025-2026 SOTA data from OSWorld, WebArena, WebVoyager, SWE-bench, GAIA, and tau-bench benchmarks:

| Benchmark | Current SOTA (2025-2026) | HeyWorkly Target | How |
|-----------|--------------------------|-------------------|-----|
| WebVoyager (browser tasks) | 93.9% (Magnitude) / 89.1% (Browser Use) | 90%+ | DOM distillation + MoG + self-correction + planning cache |
| WebArena (realistic browser) | 61.7% (IBM CUGA, hierarchical 3-layer) | 55%+ | Hierarchical planning + state machine + sub-agent coordination |
| OSWorld (desktop tasks) | 76.3% (OSAgent, superhuman!) / 61.4% (Claude 4.5) | 65%+ | Proactive planning + backward correction + MoG + visual grounding |
| SWE-bench Pro Public (code) | 45.89% (Claude Opus 4.5) | 40%+ | Deterministic test loop + linter guardrails + reflexion memory |
| SWE-bench Pro Private (code) | ~24% (drops 50% from public) | 20%+ | Anti-contamination: runtime verification, not pattern matching |
| GAIA (general AI assistant) | 75% (H2O.ai) vs 92% human | 70%+ | Multi-model verification + tool use + structured retrieval |
| tau-bench pass^1 (retail) | <50% GPT-4o | 60%+ pass^1 | Structured execution + deterministic state machine |
| tau-bench pass^8 (consistency) | <25% GPT-4o | 40%+ pass^8 | Reflexion memory + planning cache + saga checkpoints |
| Email automation | No public benchmark | 98%+ | Rule-based routing + LLM classification (hybrid pyramid) |
| File organization | No public benchmark | 99%+ | Deterministic rules + LLM for ambiguous cases |
| User satisfaction | No public benchmark | 95%+ | Human-in-the-loop + transparent reasoning sidebar |

**Key insights**:
- The hybrid automation pyramid handles 60-80% of common tasks deterministically (near 100% accuracy). LLM autonomy is reserved for the remaining 20-40%.
- **pass^k is the real metric**: tau-bench shows individual pass rates look good (50%+) but consistency (all k attempts succeed) drops to <25%. HeyWorkly must test with pass^k, not just pass^1.
- **Public vs private benchmark gap**: SWE-bench Pro drops ~50% from public to private, revealing models memorize test cases. HeyWorkly's reliability stack must work on novel tasks, not just familiar ones.
- **Cost-accuracy tradeoff matters**: Surfer-H achieves 92.2% WebVoyager at $0.13/task vs Magnitude's 93.9% at higher cost. The automation router optimizes this tradeoff per task.
- **OSWorld superhuman threshold crossed**: OSAgent at 76.3% exceeds human performance on some desktop tasks, validating that desktop automation is viable for production use.

#### 3.4.9 MCP Reliability Patterns

**Idempotent Tool Design**: MCP tools are marked `idempotent: true` when repeated calls have no additional effect. This enables safe retries.

**Error Responses**: Use the MCP `isError` flag to help LLMs understand failures:
```json
{
  "content": [{"type": "text", "text": "Rate limited. Retry after 30s."}],
  "isError": true
}
```

**Errors That Teach**: Error messages include actionable guidance ("Rate limited, retry after 30 seconds or reduce batch size to 50") rather than just error codes.

**Partial Failure Recovery**: Multi-step MCP operations use the saga pattern. If step 3 of 5 fails, steps 1-2 are compensated in reverse order.

**Long-Running Task Tracking**: Uses MCP's Tasks abstraction (2025-11 spec) for tracking async server work, queryable for status and results.

**MCP Connection Management**: Each MCP server connection is supervised with:
- Health checks via MCP `ping` method every 30 seconds
- Automatic reconnection with exponential backoff + jitter
- Process supervisor for stdio-based servers (auto-restart on crash)
- Circuit breaker per server: after N consecutive failures, stop routing calls for cooldown

**Post-Action Verification (Read-After-Write)**: For mutating MCP tool calls, verify by reading back:
1. Execute mutation (create file, send email, update CRM)
2. Read back the result (get file, check sent folder, query CRM)
3. Compare critical fields against expected state
4. If discrepancies found, trigger self-correction or escalation

**Token Bucket Rate Limiting**: Per-provider rate limiting with adaptive adjustment from response headers. Priority queue ensures critical operations execute first when rate-limited.

#### 3.4.10 Observability Architecture

Every agent action is traced with OpenTelemetry-compatible spans for full visibility:

```
Agent Run (root span)
├── LLM Call: Planning (model, tokens, latency, cost)
├── Grounding: Visual Expert (confidence, coordinates)
├── Tool Call: MCP gmail.list_unread (server, success, latency)
├── LLM Call: Reasoning (model, tokens)
├── Tool Call: MCP gmail.send_reply (server, success, latency)
├── Verification: Screenshot Diff (confidence, passed)
└── Self-Correction: Reflexion (insight stored)
```

**Metrics tracked**: Token usage per model, tool success/failure rates, verification pass rates, self-correction frequency, human escalation rate, cost per task, latency per step.

**Alerting**: Quality degradation alerts when tool failure rate exceeds threshold or verification pass rate drops below baseline.

#### 3.4.11 Caching Strategy

**Semantic Cache**: Cache LLM responses for similar inputs using embedding-based similarity (threshold 0.95). Reduces cost and latency for repeated/similar tasks.

**Tool Result Cache**: TTL-based caching for read-only MCP tool calls:
- `get_weather`: 5 min TTL
- `search_documents`: 1 min TTL
- `list_files`: 30 sec TTL
- Mutating tools (create, send, delete): NEVER cached

**Parallel Tool Execution**: When the LLM requests multiple independent tool calls in one response, execute them concurrently for lower latency.

#### 3.4.12 Resilience Testing Strategy

**Mock MCP Servers**: In-process mock servers using `@modelcontextprotocol/sdk` InMemoryTransport for unit tests. No network needed.

**Record/Replay**: Record real MCP interactions during development, replay deterministically in CI/CD tests.

**Chaos Testing**: Fault injection proxy wrapping MCP clients injects random latency, failures, and timeouts to verify the agent handles all failure modes gracefully.

### 3.5 Architecture Gap Analysis (Benchmark-Informed)

Analysis of real benchmark data reveals 10 gaps between typical agent architectures and production-grade reliability. HeyWorkly addresses each:

#### Gap 1: pass^k Consistency Testing

**Problem**: tau-bench shows GPT-4o achieves <50% pass^1 but <25% pass^8, meaning 75%+ of the time at least one of 8 attempts fails. Single-run accuracy is misleading.

**Solution**: Every HeyWorkly task type is tested with pass^k (k=8 minimum). The reliability stack must produce consistent results, not just occasionally correct ones. Reflexion memory and planning cache specifically target consistency by learning from each attempt.

#### Gap 2: Self-Hosted Evaluation Harness

**Problem**: No public benchmarks exist for email automation, file organization, or CRM management — HeyWorkly's core use cases.

**Solution**: Build a self-hosted evaluation harness with:
- Sandbox environments (mock email, mock filesystem, mock CRM)
- 100+ test scenarios per use case, auto-generated and human-curated
- Regression suite that runs on every release
- A/B comparison when swapping models or modifying the reliability stack

#### Gap 3: Adversarial & Edge-Case Testing

**Problem**: Benchmarks test happy paths. Production users encounter pop-ups, CAPTCHAs, network drops, consent banners, dark patterns, and unexpected UI changes.

**Solution**: Chaos proxy (Section 3.4.12) + adversarial test suite that injects:
- Random modal dialogs and pop-ups during browser automation
- Network timeouts and partial failures during MCP calls
- UI layout changes (element positions shift, new elements appear)
- Rate limiting and auth expiration mid-task
- Ambiguous user instructions ("handle my emails")

#### Gap 4: Planning Cache for Repeated Tasks

**Problem**: Agents re-plan from scratch every time, even for tasks they've done 100 times. This adds latency and introduces inconsistency.

**Solution**: Planning cache stores successful execution plans keyed by task signature (normalized intent + context hash). On cache hit, the agent executes the known-good plan directly, skipping LLM planning. Cache invalidation triggers on: environment change, tool API change, or failed execution of a cached plan.

#### Gap 5: AI-Supervises-AI Layer (Layer 4.5)

**Problem**: Multi-model verification (Layer 4) catches errors but lacks structured reasoning about WHY something failed and whether the correction is safe. Human oversight (Layer 5) is expensive and slow.

**Solution**: Add an AI supervisor between Layers 4 and 5 — a dedicated reasoning model that reviews the executor's plan and output with a structured rubric:
- Does the plan match the user's intent?
- Are there unintended side effects?
- Is the verification actually checking the right thing?
- Should this escalate to the human?

This reduces human escalation by ~50% while catching errors that simple verification misses. Uses a different model family than the executor to maximize diversity.

#### Gap 6: Agent-to-Agent (A2A) Protocol Support

**Problem**: HeyWorkly agents may need to collaborate with external agents (other platforms, enterprise systems, custom bots) as the ecosystem matures.

**Solution**: Support Google's A2A protocol alongside MCP. A2A handles agent-to-agent communication (discovery, task delegation, status updates) while MCP handles agent-to-tool communication. This future-proofs HeyWorkly for enterprise environments with mixed agent ecosystems. Not in MVP, but architecture must not preclude it.

#### Gap 7: Cost-Per-Successful-Task Tracking

**Problem**: Raw cost tracking doesn't distinguish between a $0.50 task that succeeded and a $2.00 task that failed and had to be retried 3 times (total $8.00).

**Solution**: Track cost-per-successful-task as a first-class metric. The automation router uses this to:
- Route to cheaper models when accuracy is equivalent (Surfer-H pattern: 92.2% at $0.13/task)
- Detect when retries are more expensive than escalating to human
- Show users true cost of automation vs manual work

#### Gap 8: Multi-Agent Topology Limits

**Problem**: MultiAgentBench (ACL 2025) shows performance degrades beyond 4 agents without structured topology. Naive parallelism wastes tokens on coordination.

**Solution**: Already addressed in Section 3.3 (structured topologies, 4-agent cap without topology, coordination tax awareness). Additionally, the orchestrator dynamically simplifies topology if coordination overhead exceeds 20% of total compute.

#### Gap 9: Planning Latency Optimization

**Problem**: IBM CUGA's hierarchical 3-layer control achieves 61.7% WebArena but adds planning latency. Users expect responsiveness.

**Solution**: Three-tier planning:
- **Instant** (<100ms): Planning cache hit — execute known-good plan
- **Fast** (<2s): Single LLM call for simple, well-structured tasks
- **Deep** (<10s): Hierarchical multi-step planning for complex/novel tasks

Users see a streaming progress indicator during deep planning. The automation router selects the tier based on task complexity assessment.

#### Gap 10: Online Evaluation with Drift Detection

**Problem**: Models update, APIs change, UIs evolve. Yesterday's 90% accuracy can silently degrade to 70%.

**Solution**: Continuous online evaluation:
- Shadow-run a random 5% of tasks through the evaluation harness in production
- Track rolling accuracy metrics per task type, model, and operator
- Alert when accuracy drops below threshold (configurable per task type)
- Automatic model fallback if primary model degrades below secondary model's baseline

---

## 4. Component Details

### 4.1 Agent Orchestrator (The Brain)

The orchestrator is an **LLM-first reasoning loop** where the model makes ALL decisions about what to do — which tools, MCPs, skills, operators, and execution strategies to use. The state machine governs execution safety (order, verification, rollback), not decision-making. This matches how every production agent system works: Claude Code, OpenAI CUA, Cursor, Browser Use, and SWE-agent all let the LLM decide tool selection.

**Core Loop: Plan -> Ground -> Execute -> Verify -> Correct -> Learn**

```
                    +------> [PLAN] -------+
                    |           |           |
                    |           v           |
                    |       [GROUND]        |
                    |           |           |
                    |           v           |
                    |       [EXECUTE]       |
                    |           |           |
                    |           v           |
                    |       [VERIFY] -----> PASS -> Next step
                    |           |                     |
                    |         FAIL                    v
                    |           |              [LEARN] (save success)
                    |           v
                    |     [SELF-CORRECT]
                    |           |
                    |     +-----+-----+
                    |     |           |
                    |   Retry      Escalate
                    |     |           |
                    +-----+     [HUMAN GATE]
```

For each user task:

1. **Plan** (LLM decides everything) — The LLM receives: user intent, available tools (filtered ~20-30 by Tool Router), skill metadata (Level 1 summaries), current environment state, and Reflexion memory from past attempts. The LLM outputs a full plan specifying: which tools/MCPs to call, which operators to use, which skills to follow, which steps can be deterministic vs need reasoning, verification strategy per step, and risk assessment. If a relevant skill exists, the LLM can request its full instructions (Level 2 load). Plans are continuously refined after each successful subgoal.
2. **Ground** (Mixture-of-Grounding) — For UI interaction steps, route to the right grounding expert: visual (vision model), textual (OCR), or structural (DOM/a11y tree). The LLM chooses the grounding strategy in the plan, but can be overridden by the grounding router if confidence is low.
3. **Execute** — Operator runs the action within state machine constraints, with checkpointing. The LLM chose WHICH operator and tool; the state machine enforces HOW (safety, ordering, saga tracking).
4. **Verify** (Step-Level) — Verify each step immediately via screenshot diff, API response validation, or file check. Geometric budgeting allocates more verification to critical/irreversible steps.
5. **Self-Correct** — On failure: Reflexion-style critique generates insight, backward correction checks prior subgoals, retry with correction or escalate.
6. **Learn** — Successful plans saved to planning cache. Failed attempts stored as Reflexion insights in long-term memory. The LLM uses both on future similar tasks.

```typescript
// The LLM outputs this structured plan — it decides ALL of these fields
interface AgentStep {
  id: string;
  description: string;                // What this step does (human-readable)
  operator: 'computer-use' | 'browser' | 'mcp' | 'filesystem' | 'shell';  // LLM picks
  tool?: string;                      // Specific MCP tool or action (LLM picks)
  mcpServer?: string;                 // Which MCP server to use (LLM picks)
  skillRef?: string;                  // Skill the LLM is following (LLM picks)
  executionStrategy: 'hardcoded' | 'rule-based' | 'ai-workflow' | 'autonomous';  // LLM picks
  delegateTo?: string;                // Sub-agent delegation (LLM picks)
  params: Record<string, unknown>;
  verifyWith: 'screenshot-diff' | 'api-response' | 'file-check' | 'multi-model' | 'none';  // LLM picks
  groundingStrategy: 'visual' | 'textual' | 'structural' | 'auto';  // LLM picks
  riskLevel: 'low' | 'medium' | 'high' | 'critical';  // LLM assesses
  reversible: boolean;
  compensationAction?: AgentStep;
  fallback?: AgentStep;
  maxRetries: number;
}

interface AgentPlan {
  goal: string;
  reasoning: string;                  // LLM explains why it chose these tools/skills
  steps: AgentStep[];
  parallel_groups?: string[][];
  checkpoints: string[];              // Step IDs where state is persisted
  reflexionMemory: string[];          // Insights from past attempts (fed to LLM)
  planningCacheHit: boolean;          // Whether this plan came from cache
  adaptivePlanVersion: number;        // Incremented on each plan refinement
}
```

### 4.2 Model Router (OpenRouter Integration)

```typescript
interface ModelConfig {
  provider: 'openrouter';
  apiKey: string;
  defaultModel: string;
  taskModelMap: {
    planning: string;      // smart model for task decomposition
    execution: string;     // fast model for simple actions
    vision: string;        // multimodal model for computer use
    coding: string;        // code-optimized model
    conversation: string;  // chat-optimized model
    research: string;      // long-context model for research
  };
  fallbackChain: string[];
  budgetLimit: {
    daily: number;
    perTask: number;
    monthly: number;
  };
}
```

**User capabilities:**
- Pick preferred model per task type from a dropdown
- Set budget limits (daily, per-task, monthly)
- Use auto-routing (let OpenRouter pick the best model)
- See cost tracking in real-time
- Fallback to cheaper models when budget limits approach

### 4.3 Computer Use Operator (Vision + Mixture-of-Grounding)

Implements Agent S2's Mixture-of-Grounding architecture for maximum accuracy:

- **Visual Grounding Expert**: Vision model (Claude computer use, GPT-4o, Gemini) converts natural-language descriptions into precise pixel coordinates. Used for novel UI elements, images, custom controls.
- **Textual Grounding Expert**: OCR (Tesseract/system OCR) locates specific text sequences on screen. Used for text-heavy interfaces, forms, menus.
- **Structural Grounding Expert**: DOM/accessibility tree for structured element access. Used for web apps, standard UI components, spreadsheets.
- **Action executor** translates high-level actions into OS-level events via `nut.js`
- The LLM selects the grounding strategy per step in its plan (`groundingStrategy: 'visual' | 'textual' | 'structural' | 'auto'`). When set to `auto`, the system picks based on element type.

```
Screenshot -> Grounding Router -> Expert Selection
                                     |
                    +----------------+----------------+
                    |                |                 |
              Visual Expert    Textual Expert   Structural Expert
              (Vision Model)   (OCR Engine)     (DOM/A11y Tree)
                    |                |                 |
                    +--------> Coordinates <-----------+
                                     |
                               Action Executor
                                     |
                              OS Event Injection
                                     |
                         Verify (new screenshot diff)
                                     |
                     Match expected? --NO--> Self-Correct
                           |
                          YES
                           |
                      Next Step
```

**Screenshot Diffing Verification**: After every action, capture post-screenshot and compare with expected visual change. If no change detected (action had no effect), retry. If unexpected change detected, trigger investigation.

**DOM Distillation (Browser Use pattern)**: When operating in browser, strip raw HTML to essential interactive elements with numeric IDs, giving the LLM a clean representation instead of raw pixels or full DOM.

### 4.4 MCP Integration Layer

```typescript
interface MCPServerConfig {
  name: string;
  transport: 'stdio' | 'streamable-http';
  command?: string;
  url?: string;
  env?: Record<string, string>;
  autoStart: boolean;
}
```

**Built-in MCP servers (bundled):**
- Filesystem (read/write/search files)
- Browser (Puppeteer-based automation)
- Shell (sandboxed command execution)
- Memory (persistent knowledge graph)
- Sequential Thinking (complex problem solving)

**Installable via marketplace:**
- Gmail, Slack, GitHub, Calendar, Notion, Jira, Trello...
- 17,800+ available on mcp.so registry
- Composio bridge for 500+ SaaS apps

### 4.5 Skills Engine (Progressive Disclosure + SKILL.md)

Skills are **guidance documents for the LLM**, not rigid scripts. They tell the LLM "here's how to approach this kind of task" — but the LLM decides whether to follow the skill exactly, adapt it, or ignore it entirely based on context. This is how Claude Code's skills work: the skill content is loaded into context as instructions, and the LLM reasons about them.

Skills follow the SKILL.md format (compatible with Composio/Claude ecosystem) with a **three-level progressive disclosure** system (from OpenClaw):

**Level 1 — Metadata scanning (~100 tokens)**: At startup, only `name` + `description` from ALL installed skills are loaded into the LLM's context. The LLM sees these summaries during planning and decides which skills are relevant. This prevents prompt bloating.

**Level 2 — Full instructions (<5k tokens)**: When the LLM requests a skill (during planning), its full `SKILL.md` body is loaded into context. The LLM reads these instructions and incorporates them into its plan — but may adapt based on available tools and current state.

**Level 3 — Executable assets**: Scripts, reference docs, and data files load only when the LLM references them during execution.

```markdown
---
name: email-triage
description: Automatically categorize and respond to emails when user asks about inbox management
triggers: [schedule:hourly, manual]
suggested_tools: [gmail.list_unread, gmail.label, gmail.archive, gmail.trash, calendar.get_today]
model: planning
---

# Email Triage Agent

## Guidance for the LLM
When the user asks about inbox management, follow this approach:
1. Fetch unread emails — use whatever email tool is available (Gmail MCP, Outlook MCP, etc.)
2. Categorize each as: urgent, needs-response, FYI, spam
3. For urgent: send desktop notification
4. For needs-response: draft a reply (check calendar for context if available)
5. For FYI: archive and add to daily digest
6. For spam: move to trash

Note: The LLM adapts these steps based on which MCP servers are actually connected.
If Gmail MCP isn't available but Outlook MCP is, the LLM uses Outlook tools instead.
```

**Skills as LLM context, not rigid scripts**: The skill says "fetch unread emails" not "call gmail.list_unread." The LLM maps the intent to the best available tool. If the user has Gmail connected, the LLM picks `gmail.list_unread`. If they have Outlook, it picks `outlook.get_messages`. This makes skills portable across different tool configurations.

**Skill sources:**
- Bundled (20+ core skills)
- Community marketplace (install with one click)
- Composio connector (500+ app-specific skills via Composio's tool router)
- Custom (users create their own)
- AI-generated (describe what you want, AI writes the skill)

**MCP Tool Router** (context filter, not decision-maker): When the user has 500+ tools across many MCP servers, the Tool Router filters down to the ~20-30 most relevant tools for the current task. This is context management — keeping the LLM's tool list focused. The LLM then decides which of those 20-30 tools to actually use. Think of it as stocking a kitchen with the right ingredients; the chef (LLM) decides what to cook.

### 4.6 Voice Engine

- **"Hey Workly"** wake word using local Porcupine/Picovoice SDK
- **Speech-to-Text** via Whisper (local for privacy) or Deepgram (cloud, faster)
- **Text-to-Speech** via ElevenLabs or OpenAI TTS for natural responses
- Voice commands route directly to the Agent Orchestrator
- Continuous conversation mode for back-and-forth task refinement
- Audio feedback for task completion, errors, and approval requests

---

## 5. Security Model

### 5.1 Permission System (Tiered)

```
TIER 0: READ-ONLY (default for new agents)
  - Read files, browse web, search, view screenshots
  - No writes, no shell, no clicks

TIER 1: GUIDED (human confirms each action)
  - Agent proposes action -> user approves/denies
  - Great for learning what agents do

TIER 2: SCOPED (auto-execute within boundaries)
  - Allowed apps/sites (whitelist)
  - Allowed file paths (e.g., ~/Documents only)
  - Allowed MCP servers
  - Budget limits per task

TIER 3: AUTONOMOUS (full access, logged)
  - Agent can do anything the user can
  - All actions are logged with screenshots
  - Emergency kill switch (Ctrl+Shift+Q)
```

### 5.2 Credential Management

- API keys stored in OS keychain (macOS Keychain / Windows Credential Manager / Linux Secret Service)
- Never in plaintext on disk
- Per-agent credential scoping (Email Agent can only access Gmail key)
- OAuth tokens with auto-refresh
- Audit log of all credential access

### 5.3 Sandboxing

- **Shell commands** run in a restricted sandbox (no rm -rf /, no sudo, path restrictions)
- **File system** access controlled by allowlist/denylist paths
- **Browser automation** runs in isolated profiles (not your logged-in browser by default)
- **MCP servers** run as separate processes with minimal permissions
- **Computer use vision** has configurable screen region restriction

### 5.4 Safety Controls

- **Emergency stop**: Global hotkey `Ctrl+Shift+Q` immediately kills all agent actions
- **Action review queue**: In Guided mode, all actions queue for user approval
- **Undo system**: For file operations, agent creates automatic backups before modifying
- **Rate limiting**: Max actions per minute to prevent runaway loops
- **Sensitive data detection**: Agent warns before sending data containing passwords, credit cards, or PII
- **Full audit log**: Every action with timestamp, screenshot before/after, model used, cost
- **Skill vetting**: Marketplace skills are reviewed for malicious behavior before listing

---

## 6. UI/UX Design

### 6.1 Main Application Layout

```
+------------------------------------------------------------------+
|  HeyWorkly                                    -  []  x           |
+------+-----------------------------------------------------------+
|      |  +-----------------------------------------------------+  |
| Home |  |  Good morning! What would you like to automate?     |  |
|      |  |                                                      |  |
|Agents|  |  +----------------------------------------------+   |  |
|      |  |  |  Type a task or say "Hey Workly"...    Mic >  |   |  |
| Tasks|  |  +----------------------------------------------+   |  |
|      |  |                                                      |  |
|Skills|  |  QUICK ACTIONS           RUNNING AGENTS              |  |
|      |  |  +--------+ +--------+  +----------------------+   |  |
| Store|  |  | Email  | | Web    |  | [ok] Email Triage    |   |  |
|      |  |  | Triage | |Research|  |    3 emails processed |   |  |
| Set  |  |  +--------+ +--------+  +----------------------+   |  |
|      |  |  | File   | |Social  |  | [...] Invoice Org    |   |  |
|      |  |  |Organize| | Post   |  |    Scanning receipts  |   |  |
|      |  |  +--------+ +--------+  +----------------------+   |  |
|      |  |                                                      |  |
|      |  |  RECENT WORKFLOWS       MODEL USAGE                 |  |
|      |  |  - Organized 47 files    Claude Sonnet: $0.23       |  |
|      |  |  - Sent 12 replies       GPT-4o: $0.08              |  |
|      |  |  - Published blog post   Today total: $0.31         |  |
|      |  +-----------------------------------------------------+  |
+------+-----------------------------------------------------------+
```

### 6.2 Agent Chat Interface

Features conversational interaction with:
- Step-by-step progress tracking (plan visualization)
- Action approval buttons (Approve / Edit / Deny / Auto-approve)
- Model indicator and cost display
- Live streaming of agent reasoning
- Voice input/output toggle

### 6.3 Workflow Builder

Visual drag-and-drop editor with:
- Trigger nodes (schedule, manual, webhook, file change)
- Operator nodes (browser, MCP, filesystem, shell, computer use)
- Condition nodes (if/else branching)
- Loop nodes (for-each processing)
- Output nodes (send, save, notify)
- Templates gallery for quick start

### 6.4 Computer Use Live View

When agents use GUI automation, users see:
- Live screenshot feed of what the agent sees
- Highlighted action area (where it's about to click)
- Agent reasoning panel ("I see the form, filling date field...")
- Progress bar and step counter
- Speed control, pause, and stop buttons
- Confidence indicator
- Cost tracker

### 6.5 Settings - Model Selection

- OpenRouter API key management with connection status
- Model assignment per task type (planning, execution, vision, coding, conversation, research)
- Budget controls (daily, per-task, monthly limits)
- Smart routing options (auto-fallback, OpenRouter auto-routing, local models via Ollama)
- Usage dashboard with cost breakdown by model

### 6.6 Agent Manager

- Create/edit named agents with avatars and descriptions
- Assign capabilities (operators, MCP connections, skills)
- Set security tier and permission boundaries
- Configure triggers (manual, schedule, webhook, file watcher)
- Test run functionality

### 6.7 Skill Store

- Browse by category (Email, Social, Dev, Finance, Files, Research)
- Featured and trending skills
- Ratings and install counts
- One-click install
- App connectors section (500+ via Composio)
- Custom skill creation tools (template-based and AI-generated)

### 6.8 Audit Log

- Chronological activity feed with all agent actions
- Per-action details: timestamp, agent, operator, model, cost
- Screenshot before/after for visual verification
- Filter by agent, date, action type
- Daily summary: actions, approvals, denials, errors, total cost, estimated time saved
- Export functionality (CSV, JSON)

### 6.9 Onboarding Flow (4 steps, ~3 minutes)

1. **Welcome** - Product introduction
2. **API Key** - Enter OpenRouter key (with link to get free key)
3. **Connect Apps** - Select daily-use apps from grid
4. **First Agent** - Pick a template or describe custom agent

---

## 7. Market Analysis

### 7.1 Market Size and Growth

| Metric | Value |
|---|---|
| **AI Agents Market (2025)** | $7.84 billion |
| **AI Agents Market (2030 projected)** | $52.62 billion |
| **CAGR** | 46.3% |
| **Global Knowledge Workers** | ~1.5 billion |
| **Freelancers Worldwide** | 76 million+ |
| **Digital Marketing Professionals** | 12 million+ |
| **Software Developers** | 28 million+ |
| **Consultants & Coaches** | 15 million+ |

### 7.2 Market Timing - Why Now

**Technology readiness:**
- MCP became the industry standard in 2025 (adopted by OpenAI, Microsoft, Google, Anthropic)
- 17,800+ MCP servers available on mcp.so marketplace
- 97M+ monthly MCP SDK downloads across Python and TypeScript
- AI model costs dropped 10x in 2025 (Haiku: $0.001/1K tokens)
- Computer use benchmarks hit 93.9% accuracy (Magnitude on WebVoyager), 76.3% on desktop tasks (OSAgent, superhuman)
- OpenRouter provides access to 500+ models through one unified API

**Market readiness:**
- We have entered the "Agentic Era" - shift from chatbots to action-taking agents is happening now
- Salesforce Agentforce: $900M revenue in 6 months post-launch
- Microsoft Copilot Studio: Agent 365 control plane with GPT-5 integration
- ServiceNow: Ranked #1 for Building and Managing AI Agents (Gartner 2025)
- OpenAI Operator integrated directly into ChatGPT (July 2025)
- Google Project Mariner: 10 parallel task streams, "Teach & Repeat" feature

**Gap in the market:**
- Only 5% of enterprise AI systems reach production (95% fail during evaluation)
- Existing tools are either developer-focused (Agent TARS, OpenClaw) or enterprise-locked (Copilot Studio, Agentforce)
- No product serves solo digital workers with an easy-to-use, full-capability agent platform
- OpenClaw has critical security vulnerabilities (800+ malicious skills, CVE-2026-25253) and uncertain governance

### 7.3 Industry Trends

**Agentic AI maturity progression:**
1. ~~Chatbots (2023)~~ - Text-in, text-out
2. ~~Copilots (2024)~~ - AI assists human in workflows
3. **Agents (2025-2026)** <- WE ARE HERE - AI takes independent actions
4. Multi-agent systems (2026-2027) - Specialized agents collaborate
5. Autonomous digital workers (2028+) - Full task delegation

**Key trend: "Operating System for AI Agents"**
Most AI agent pilots fail because they lack an "Operating System" to manage memory, I/O, and permissions. HeyWorkly IS that operating system for individual digital workers.

**Key trend: Reasoning-first over scale-first**
In 2026, the competitive advantage lies in decision quality. Organizations are deploying "Verifier Models" specifically trained to check the logic of other models. HeyWorkly's verify step in the orchestrator aligns with this trend.

### 7.4 Total Addressable Market Calculation

```
TAM (Total Addressable Market):
  1.5B knowledge workers x 10% could benefit from AI agents
  = 150M potential users x $50/year avg (mix of free and paid)
  = $7.5B TAM

SAM (Serviceable Addressable Market):
  English-speaking digital workers: ~200M
  Solo workers / small teams: ~80M
  Tech-savvy enough to adopt: ~20M
  = 20M potential users x $50/year avg
  = $1B SAM

SOM (Serviceable Obtainable Market - Year 1-2):
  Realistic capture: 0.1% of SAM
  = 20,000 users x $300/year avg (paid users)
  = $6M SOM
```

---

## 8. Customer Segments & Personas

### 8.1 Primary Segments (Priority Order)

| # | Segment | Size | Pain Point | HeyWorkly Value | WTP |
|---|---|---|---|---|---|
| 1 | **Freelancers & Solopreneurs** | 76M globally | Doing everything themselves | Automate 2-3 hrs of daily tasks | $19-49/mo |
| 2 | **Digital Marketers** | 12M+ | Managing multiple platforms | Automated posting, reporting | $49-99/mo |
| 3 | **Independent Developers** | 28M+ | Context switching | GitHub automation, code review | $29-49/mo |
| 4 | **Consultants & Coaches** | 15M+ | Client management overhead | Automated onboarding, follow-ups | $49-99/mo |
| 5 | **Small Agency Teams (v2)** | 4M+ | Coordinating team workflows | Multi-agent collaboration | $99-299/mo |

### 8.2 Detailed Personas

**Persona 1: Sarah - Freelance Graphic Designer**
- Age: 32, Location: Austin, TX
- Works with 8-12 clients simultaneously
- Spends 2 hours daily on email, invoicing, project updates
- Uses: Gmail, Slack, Trello, Google Drive, Canva, FreshBooks
- Goal: Reduce admin time to focus on creative work
- Budget: $29/mo for tools that save her time
- HeyWorkly agents: Email Triage, Invoice Organizer, Client Update Agent

**Persona 2: James - Digital Marketing Consultant**
- Age: 38, Location: London, UK
- Manages social media and analytics for 5 clients
- Spends 3 hours daily on reporting, scheduling, monitoring
- Uses: Google Analytics, Buffer, Slack, Gmail, Notion, LinkedIn
- Goal: Scale his consulting without hiring
- Budget: $79/mo for automation
- HeyWorkly agents: Report Generator, Social Scheduler, Lead Research, Email Agent

**Persona 3: Priya - Full-Stack Freelance Developer**
- Age: 27, Location: Bangalore, India
- Builds web apps for startups, manages own projects
- Spends 1.5 hours daily on GitHub management, timesheets, client comms
- Uses: GitHub, VS Code, Sentry, Jira, Slack, Gmail
- Goal: Automate everything except actual coding
- Budget: $29/mo
- HeyWorkly agents: GitHub Triage, Code Review, Timesheet Filler (computer use), Daily Standup

**Persona 4: Alex - Business Consultant**
- Age: 45, Location: New York, NY
- Onboards 3-5 new clients per month, generates weekly reports
- Spends 2.5 hours daily on document prep, client communication, scheduling
- Uses: Gmail, Google Calendar, Google Docs, Slack, Zoom, DocuSign
- Goal: Standardize and automate client workflows
- Budget: $79/mo
- HeyWorkly agents: Client Onboarding, Meeting Prep, Weekly Report, Follow-up Agent

### 8.3 User Journey Map

```
AWARENESS -> CONSIDERATION -> ACTIVATION -> VALUE -> RETENTION -> ADVOCACY

Awareness:
  - Sees "I automated my inbox with AI" thread on X
  - YouTube video: "How I save 3 hours/day with HeyWorkly"
  - Product Hunt launch
  - Hacker News Show HN

Consideration:
  - Visits heyworkly.com
  - Watches demo video (2 min)
  - Reads use case matching their role
  - Sees pricing (free tier available)

Activation:
  - Downloads desktop app
  - Enters OpenRouter API key (3 min)
  - Connects 2-3 apps (2 min)
  - Creates first agent from template (1 min)
  - First successful agent run (< 5 min total)

Value Realization:
  - Day 1: First email triaged automatically
  - Week 1: Files organized, reports generated
  - Month 1: 20+ hours saved, multiple agents running

Retention:
  - Creates custom workflows
  - Installs skills from marketplace
  - Sets up scheduled agents (daily/weekly)
  - Monitors cost and time savings in dashboard

Advocacy:
  - Shares workflow templates
  - Creates skills for marketplace
  - Writes about HeyWorkly on X/blog
  - Refers other freelancers
```

---

## 9. Competitive Analysis

### 9.1 Competitive Landscape Map

```
                    Full Computer Use
                         ^
                         |
            HeyWorkly    |    OpenClaw
            (planned)    |    (security issues,
                         |     developer-focused)
                         |
    Easy to -------------+----------------- Hard to
    Use                  |                   Use
                         |
        Zapier/Make      |    Agent TARS
        (no-code,        |    (developer tool,
         API-only)       |     open source)
                         |
                    API-only Actions
```

### 9.2 Detailed Competitor Comparison

| Feature | HeyWorkly | OpenClaw | Agent TARS | Zapier/Make | OpenAI Operator | MS Copilot Studio |
|---|---|---|---|---|---|---|
| **Target user** | Solo digital workers | Power users / devs | Developers | Non-technical | ChatGPT Pro users | Enterprise |
| **Deployment** | Local desktop app | Local (self-hosted) | Local / CLI | Cloud SaaS | Cloud | Cloud |
| **Computer use (vision)** | Yes | Yes | Yes | No | Yes (browser only) | Limited |
| **Browser automation** | Yes (hybrid) | Yes (CDP) | Yes (vision+DOM) | No | Yes | No |
| **File system access** | Yes | Yes | Yes | No | No | Limited |
| **MCP support** | Native (17,800+ servers) | No (custom skills) | Yes (native) | No (custom integrations) | No | No |
| **App integrations** | 500+ (Composio) | Multi-channel inbox | MCP-based | 7,000+ | Browser-based | 1,000+ (Microsoft ecosystem) |
| **Model selection** | Any (OpenRouter, 500+) | Multiple (via config) | Any (LLM providers) | N/A (no LLM) | GPT-4o only | GPT-5 only |
| **Multi-agent** | Yes | Yes (sessions) | No | No | No | Yes |
| **Voice** | Yes (Hey Workly) | Yes (ElevenLabs) | No | No | No | No |
| **Workflow builder** | Visual drag-and-drop | No (code/config) | No | Yes (visual) | No | Yes |
| **Security model** | Tiered permissions | Weak (CVEs, malicious skills) | Basic | Enterprise | Sandboxed browser | Enterprise-grade |
| **Price** | Free-$79/mo | Free (OSS) | Free (OSS) | $20-$100+/mo | $200/mo (ChatGPT Pro) | $200/mo/user |

### 9.3 Why HeyWorkly Wins Against Each

**vs. OpenClaw**: Security-first design, beautiful UX for non-devs, MCP-native (vs custom skills), no governance risk
**vs. Agent TARS**: User-friendly (not a CLI tool), built-in workflow builder, skills marketplace, voice control
**vs. Zapier/Make**: AI-powered (not just triggers/actions), computer use for apps without APIs, intelligent decision-making
**vs. OpenAI Operator**: Model-agnostic (not locked to GPT), local-first (privacy), filesystem access, multi-agent, much cheaper
**vs. MS Copilot Studio**: Indie-focused (not enterprise), model-agnostic, full computer use, no Microsoft lock-in

---

## 10. Pricing & Monetization

### 10.1 Pricing Tiers

| Tier | Price | Included |
|---|---|---|
| **Starter (Free)** | $0/mo | 3 agents, 100 actions/day, 5 MCP connections, BYOK (bring your own OpenRouter key), community skills, basic audit log |
| **Pro** | $29/mo | Unlimited agents, 2,000 actions/day, unlimited MCP connections, skill store, voice commands, workflow builder (3 workflows), email support |
| **Power** | $79/mo | Everything in Pro + 10,000 actions/day, full computer use (vision), multi-agent workflows, unlimited workflow builder, custom skill creation, priority support |
| **Business (v2)** | $199/mo per seat | Everything in Power + team collaboration, shared agents/workflows, admin controls, SSO, audit exports, API access, dedicated support |

### 10.2 Revenue Streams

1. **Subscription revenue** (primary): Monthly/annual plans
2. **Usage-based AI costs** (optional): Users can pay AI model costs through HeyWorkly at a 15% markup for convenience (vs. managing their own OpenRouter account)
3. **Marketplace cut** (future): 30% commission on paid skills sold by community creators
4. **Premium skills** (future): First-party premium automation templates at $2.99-$9.99/mo each
5. **Enterprise custom** (v2): Custom pricing for large deployments

### 10.3 Unit Economics Target

| Metric | Target |
|---|---|
| Average Revenue Per User (ARPU) | $45/mo |
| Customer Acquisition Cost (CAC) | $25 |
| Lifetime Value (LTV) | $540 (12-month avg retention) |
| LTV:CAC ratio | 21.6x |
| Gross margin | 85%+ (software, no model costs) |
| Payback period | < 1 month |

### 10.4 Projected Revenue

| Period | Users | Paid Users | MRR | ARR |
|---|---|---|---|---|
| Month 3 | 1,000 | 30 | $1,200 | $14,400 |
| Month 6 | 5,000 | 200 | $8,000 | $96,000 |
| Month 12 | 25,000 | 2,000 | $50,000 | $600,000 |
| Month 18 | 75,000 | 6,000 | $180,000 | $2,160,000 |
| Month 24 | 150,000 | 15,000 | $500,000 | $6,000,000 |

---

## 11. Go-to-Market Strategy

### 11.1 Launch Phases

**Phase 1: Developer Preview (Month 1-3)**
- Open-source the core agent runtime on GitHub
- Build in public on X/Twitter (daily updates, demos)
- Target developers and early adopters on Hacker News, Product Hunt
- Free tier only, gather feedback
- Goal: 1,000 users, 5,000 GitHub stars

**Phase 2: Public Beta (Month 4-6)**
- Official Product Hunt launch (target top 3 of the day)
- Introduce Pro tier
- Content marketing: "How I automated X with HeyWorkly" blog posts/videos
- Partner with Composio for skills integration co-marketing
- YouTube creator partnerships (productivity niche: Thomas Frank, Ali Abdaal audience)
- Goal: 5,000 users, 200 paid, 10,000 GitHub stars

**Phase 3: Growth (Month 7-12)**
- Introduce Power tier
- Skills marketplace launch (open to community submissions)
- Affiliate program (30% recurring commission for content creators)
- SEO-optimized landing pages for each use case ("AI email automation", "AI file organizer")
- Integrations directory marketing (listed on each app's integrations page)
- Paid acquisition testing (Twitter ads, Google Ads for high-intent keywords)
- Goal: 25,000 users, 2,000 paid, 50,000 GitHub stars

**Phase 4: Business Expansion (Year 2)**
- Team features and Business tier
- Enterprise sales motion with inbound-led approach
- SOC 2 Type II compliance
- White-label/embedded SDK for agencies
- International expansion (localization)
- Goal: 150,000 users, 15,000 paid

### 11.2 Customer Acquisition Channels

| Channel | Strategy | Expected CAC | Priority |
|---|---|---|---|
| **Product Hunt** | Launch day campaign, top 3 target | $0 (organic) | Phase 2 |
| **X/Twitter** | Build in public, workflow demo threads, reply marketing | $5-15 | Phase 1+ |
| **YouTube** | Automation tutorial videos, creator sponsorships | $10-25 | Phase 2+ |
| **SEO/Content** | "How to automate [task] with AI" blog posts, comparison pages | $8-20 | Phase 2+ |
| **Hacker News** | Show HN posts, technical deep-dives | $0 (organic) | Phase 1 |
| **Reddit** | r/productivity, r/freelance, r/entrepreneur, r/SideProject | $5-10 | Phase 1+ |
| **Affiliate** | 30% recurring commission for content creators | 30% of revenue | Phase 3+ |
| **Partnerships** | Composio, OpenRouter co-marketing, MCP ecosystem | $0 (shared) | Phase 2+ |
| **Paid Search** | Google Ads: "AI assistant for freelancers", "automate computer tasks" | $15-30 | Phase 3+ |
| **Newsletter Sponsorships** | Sponsor productivity/indie hacker newsletters | $10-20 | Phase 2+ |

### 11.3 Content Strategy

**Blog topics (SEO-optimized):**
- "How to automate email triage with AI (step-by-step)"
- "10 repetitive tasks every freelancer should automate"
- "AI agents vs. Zapier: When to use which"
- "How I save 3 hours every day with AI agents"
- "The complete guide to MCP servers for automation"
- "AI file organization: before and after"
- "OpenRouter model comparison for agent tasks"

**Video content:**
- Product demo (2 min)
- Use case walkthroughs (5-10 min each)
- "Day in the life with HeyWorkly" series
- Technical deep-dives for developers
- Weekly "Agent of the Week" showcasing community skills

**Social proof:**
- User testimonials with time-saved metrics
- Before/after screenshots
- ROI calculators on the website

### 11.4 Partnership Strategy

| Partner | Type | Value |
|---|---|---|
| **OpenRouter** | Technology + co-marketing | Model routing backbone + shared users |
| **Composio** | Integration + co-marketing | 500+ app connectors + skill ecosystem |
| **MCP Community** | Ecosystem | Access to 17,800+ server integrations |
| **Productivity YouTubers** | Distribution | Sponsored reviews and tutorials |
| **Freelance Platforms** | Distribution | Featured tool on Upwork, Fiverr, Toptal |
| **SaaS Tools** | Integration listings | Listed in Gmail, Slack, GitHub marketplaces |

---

## 12. User Guide & Use Cases

### 12.1 Getting Started (5 minutes)

1. **Download** HeyWorkly from heyworkly.com (Mac, Windows, Linux)
2. **Install** and run the Electron desktop app
3. **Enter OpenRouter API key** (get a free one at openrouter.ai)
4. **Connect your apps** - select the apps you use daily
5. **Create your first agent** from a template or describe what you want

### 12.2 Core Workflows

**Natural Language Commands:**
- "Triage my email and draft replies to anything urgent"
- "Organize my Downloads folder by file type and project"
- "Research competitors for my SaaS product and create a report"
- "Post my latest blog post to Twitter, LinkedIn, and schedule for optimal times"
- "Fill out the expense report in the web app with data from my receipts folder"

**Voice Commands:**
- "Hey Workly, what's on my calendar today?"
- "Hey Workly, send a follow-up to Sarah about the project deadline"
- "Hey Workly, check if any GitHub issues need my attention"

**Scheduled Workflows:**
- Daily 7 AM: Email triage + daily briefing
- Weekly Monday 9 AM: Generate weekly report from analytics
- Monthly 1st: Organize invoices + create tax summary
- On file change: Auto-categorize new downloads

### 12.3 Example Use Cases by Persona

**Freelancer (Sarah - Graphic Designer)**
```
Morning routine (automated by HeyWorkly):
  7:00 AM - Check email, categorize by client
  7:05 AM - Draft replies to urgent client messages
  7:10 AM - Check Trello, update task status
  7:15 AM - Post scheduled social media content
  7:20 AM - Generate daily briefing with priorities

Sarah: "Hey Workly, what's my day look like?"
Agent: [voice] "Good morning Sarah! You have 3 urgent client emails,
       2 design deliverables due today, and a call with Alex at 2 PM.
       I've drafted replies to the urgent emails - shall I send them?"
```

**Digital Marketer (James - Marketing Consultant)**
```
Weekly workflow:
  - Agent monitors Google Analytics, extracts key metrics
  - Generates performance report for each client
  - Posts updates to client Slack channels
  - Schedules next week's social media content
  - Drafts monthly invoice from tracked hours
  - Researches trending topics for content calendar

James uses the visual workflow builder to set this up once.
It runs automatically every Monday at 9 AM.
He gets a notification when it's done with a summary.
```

**Developer (Priya - Full-Stack Freelancer)**
```
Daily automation:
  - Agent triages GitHub issues by priority
  - Drafts PR descriptions from commit messages
  - Runs code reviews with AI suggestions
  - Monitors Sentry for new errors, creates tickets
  - Sends end-of-day standup to client Slack
  - Uses computer use to fill out timesheets in web app with no API
```

**Consultant (Alex - Business Consultant)**
```
Client onboarding (template):
  - Creates project folder structure from template
  - Generates NDA and contract from templates with client info
  - Sends welcome email with onboarding checklist
  - Sets up recurring meeting in Google Calendar
  - Creates project channel in Slack
  - Adds client to CRM with enriched data

Alex describes the workflow once, saves as template,
one-click deploys for every new client.
```

### 12.4 Creating Custom Skills

Users can create skills in two ways:

**1. Template-based:**
- Open Skill Store -> "New Skill from Template"
- Pick a template (email, files, social, custom)
- Fill in the specifics
- Test and save

**2. AI-generated:**
- Open Skill Store -> "Generate Skill with AI"
- Describe what you want in natural language
- HeyWorkly generates the SKILL.md
- Review, test, and save

### 12.5 Understanding Costs

HeyWorkly itself has a subscription fee. AI model costs are separate and based on usage:

| Task Type | Typical Model | Cost per Run |
|---|---|---|
| Email triage (20 emails) | Claude Haiku | ~$0.02 |
| File organization (50 files) | Claude Haiku | ~$0.04 |
| Weekly report generation | Claude Sonnet | ~$0.10 |
| Social media post creation | GPT-4o-mini | ~$0.01 |
| Computer use (form filling) | GPT-4o vision | ~$0.08 |
| Deep research task | Gemini 2.5 Pro | ~$0.15 |

**Estimated monthly AI cost for typical user: $5-20/month**

Users control costs through:
- Budget limits (daily, per-task, monthly)
- Model selection per task type (use cheaper models for simple tasks)
- Auto-fallback to cheaper models
- Real-time cost tracking dashboard

---

## 13. Technology Stack

### 13.1 Core Stack

| Layer | Technology | Rationale |
|---|---|---|
| **Desktop Shell** | Electron 33+ | Cross-platform, rich ecosystem, proven for agent apps |
| **Frontend** | React 19 + TypeScript 5.5 | Component-based, large ecosystem, type safety |
| **UI Framework** | Tailwind CSS + shadcn/ui | Modern, fast development, consistent design |
| **State Management** | Zustand | Lightweight, TypeScript-native |
| **Backend (in-process)** | Node.js 22 | Same runtime as Electron main process |
| **Database** | SQLite (via better-sqlite3) | Local-first, zero-config, fast |
| **AI Gateway** | OpenRouter API | 500+ models, unified API, fallbacks |
| **MCP Client** | @modelcontextprotocol/sdk | Official TypeScript SDK |
| **Browser Automation** | Playwright + Puppeteer | Dual approach: DOM (Playwright) + vision (Puppeteer CDP) |
| **GUI Automation** | nut.js / robotjs | OS-level mouse/keyboard control |
| **Voice STT** | Whisper.cpp (local) / Deepgram (cloud) | Privacy option + speed option |
| **Voice TTS** | ElevenLabs / OpenAI TTS | Natural-sounding voices |
| **Wake Word** | Picovoice Porcupine | Efficient local wake word detection |
| **Credential Store** | keytar (OS keychain) | Secure, OS-native credential storage |
| **Build System** | electron-builder + pnpm | Reliable packaging, fast dependency management |
| **Monorepo** | pnpm workspaces | Efficient multi-package management |

### 13.2 Project Structure

```
heyworkly/
├── apps/
│   └── desktop/              # Electron app
│       ├── src/
│       │   ├── main/         # Electron main process
│       │   │   ├── agent/    # Agent orchestrator
│       │   │   ├── mcp/      # MCP client manager
│       │   │   ├── operators/# Computer use, browser, filesystem
│       │   │   ├── skills/   # Skills engine
│       │   │   ├── voice/    # Voice engine
│       │   │   ├── models/   # OpenRouter integration
│       │   │   ├── db/       # SQLite database
│       │   │   └── security/ # Permissions, vault, sandbox
│       │   └── renderer/     # React UI
│       │       ├── components/
│       │       ├── pages/    # Dashboard, Chat, Workflow, Settings
│       │       ├── stores/   # Zustand state
│       │       └── hooks/
│       └── resources/        # Icons, assets
├── packages/
│   ├── core/                 # Shared types, utilities
│   ├── agent-runtime/        # Agent orchestrator library
│   ├── mcp-manager/          # MCP server lifecycle management
│   ├── operator-browser/     # Playwright/Puppeteer operator
│   ├── operator-computer/    # Vision + GUI automation
│   ├── operator-filesystem/  # File operations
│   ├── operator-shell/       # Sandboxed shell
│   ├── model-router/         # OpenRouter client wrapper
│   ├── skills-engine/        # SKILL.md loader and executor
│   ├── voice-engine/         # STT + TTS + wake word
│   └── security/             # Permissions, credential vault
├── skills/                   # Bundled skills (SKILL.md files)
│   ├── email-triage/
│   ├── file-organizer/
│   ├── social-scheduler/
│   └── ...
├── docs/
│   ├── plans/
│   ├── user-guide/
│   └── api/
├── pnpm-workspace.yaml
├── package.json
└── tsconfig.json
```

---

## 14. Phased Delivery Plan

### Phase 1: Foundation (Weeks 1-4)
- [ ] Project scaffolding (Electron + React + pnpm monorepo)
- [ ] Foundation layer (SQLite, event bus, session manager)
- [ ] OpenRouter integration (model router, model selection UI)
- [ ] Basic chat interface (send message, get response, stream)
- [ ] Settings screen (API key, model selection, budget)

### Phase 2: Core Operators (Weeks 5-8)
- [ ] MCP client manager (connect, list tools, invoke)
- [ ] Filesystem operator (read, write, organize, search)
- [ ] Browser operator (Playwright for DOM automation)
- [ ] Shell operator (sandboxed command execution)
- [ ] Agent orchestrator (plan, execute, verify loop)

### Phase 3: Intelligence (Weeks 9-12)
- [ ] Skills engine (SKILL.md loader, built-in skills)
- [ ] Computer use operator (screenshots + vision + click/type)
- [ ] Workflow builder (visual editor, triggers, scheduling)
- [ ] Agent manager (create, edit, configure agents)
- [ ] Permission system (tiered security model)

### Phase 4: Advanced Features (Weeks 13-16)
- [ ] Multi-agent coordination (supervisor, delegation, shared context)
- [ ] Voice engine (wake word, STT, TTS, conversation mode)
- [ ] Composio integration (500+ app connectors)
- [ ] Skill store (browse, install, rate skills)
- [ ] Audit log and activity dashboard

### Phase 5: Polish & Launch (Weeks 17-20)
- [ ] Onboarding flow
- [ ] Workflow templates (20+ pre-built)
- [ ] Cost tracking and analytics dashboard
- [ ] Auto-update system
- [ ] Documentation and user guide
- [ ] Public beta launch on Product Hunt

---

## 15. Risks & Mitigations

| Risk | Impact | Probability | Mitigation |
|---|---|---|---|
| **AI model reliability** (hallucinations, errors) | High | High | 5-layer reliability stack: grounding validation, deterministic state machine, self-correction loops with Reflexion memory, multi-model verification for critical actions, human-in-the-loop gates. Hybrid automation pyramid handles 60-80% of tasks deterministically. |
| **Computer use accuracy** | High | Medium | Mixture-of-Grounding (visual + textual + structural experts), DOM distillation for browser, screenshot diff verification after every action, backward correction for subgoal invalidation, proactive hierarchical planning |
| **Security vulnerabilities** | Critical | Medium | Tiered permissions (0-3), sandboxing, credential vault, input/output guardrails, schema-enforced outputs, circuit breakers, regular security audits |
| **Multi-step workflow failures** | High | High | Saga pattern with compensation actions, checkpointing at every state transition, graceful degradation chain (full agent -> fallback agent -> deterministic handler -> human), classified retry with exponential backoff |
| **OpenRouter dependency** | Medium | Low | Abstract model router layer; can add direct provider APIs as fallback; circuit breaker prevents cascading failures |
| **MCP ecosystem changes** | Medium | Low | MCP now under Linux Foundation governance; standard is stable; idempotent tool design enables safe retries |
| **Electron performance** | Medium | Medium | Lazy loading, worker threads for heavy computation, profile-based optimization |
| **Competition from big tech** | High | High | Focus on indie/solo worker niche that big tech ignores; model-agnostic advantage; reliability architecture as competitive moat |
| **User trust** (giving AI computer access) | High | High | Conservative defaults (Tier 0), transparent reasoning sidebar, clear audit logs, emergency stop, gradual trust building through demonstrated reliability |
| **Pricing competition** | Medium | Medium | Free tier for growth; value-based pricing on time saved, not features |
| **Skill marketplace quality** | Medium | Medium | Review process, malware scanning, rating system, schema-enforced skill outputs |
| **Cascading agent failures** | High | Medium | Circuit breakers on all external dependencies, error classification (transient/permanent/degraded), saga compensation for rollback, fail-fast validation of preconditions before expensive operations |

---

## Appendix A: Key Reference Technologies

| Technology | GitHub | Stars | Role in HeyWorkly |
|---|---|---|---|
| UI-TARS Desktop | bytedance/UI-TARS-desktop | N/A | Reference architecture for computer use operators |
| OpenClaw | openclaw/openclaw | 196k+ | Reference for skills system and multi-channel architecture |
| Composio | ComposioHQ/awesome-claude-skills | 36.9k | Skills library and 500+ app connector bridge |
| MCP Protocol | modelcontextprotocol | N/A | Core integration standard (17,800+ servers) |
| OpenRouter | openrouter.ai | N/A | Model routing backbone (500+ models) |
| Browser Use | browser-use | N/A | Reference for browser automation patterns |
| Playwright | microsoft/playwright | N/A | Browser automation engine |

## Appendix B: Key Research Papers & References

**Computer Use Agents:**
- **Agent S2** (Simular AI): Compositional generalist-specialist framework, Mixture-of-Grounding, Proactive Hierarchical Planning. 34.5% OSWorld, 52.8% improvement on WindowsAgentArena. (arXiv: 2504.00906)
- **UI-TARS**: "Pioneering Automated GUI Interaction with Native Agents" (arXiv: 2501.12326)
- **OSWorld**: "Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments" (arXiv: 2404.07972)
- **OS-Agent Survey**: Survey on LLM-based agents using Computer, Phone and Browser (ACL 2025 Oral)
- **OpenAI CUA**: Computer-Using Agent. SL + RL training. 87% WebVoyager, 58.1% WebArena, 38.1% OSWorld.
- **Google Mariner**: Gemini 2.0 Observe-Plan-Act loop. 83.5% WebVoyager.
- **Browser Use**: DOM distillation + Playwright. 89.1% WebVoyager. Open-source.
- **ShowUI**: Vision-Language-Action model for GUI agents. CVPR 2025.

**Reliability & Self-Correction:**
- **Reflexion** (Shinn et al., 2023): Verbal reinforcement learning with self-reflection memory. +22% AlfWorld, +20% HotPotQA.
- **ARPO**: Agentic Reinforced Policy Optimization. Entropy-based adaptive rollout + advantage attribution. ICLR 2026.
- **Hashgraph Consensus**: Byzantine fault-tolerant multi-model consensus. (arXiv: 2505.03553)
- **ReAct**: Reasoning + Acting pattern for grounded agent decision-making.

**Production Patterns:**
- **Salesforce Agentforce**: Agent Graph - Guided Determinism with Hybrid Reasoning.
- **LangGraph**: Graph-based state machines with persistent checkpointing, human-in-the-loop, time travel debugging.
- **AgentLess**: Three-phase deterministic pipeline (localize, repair, validate). 32% SWE-bench Lite at $0.70/issue.
- **SWE-agent**: Configurable LLM-based GitHub issue solving. 12.29% SWE-bench.
- **Guardrails AI**: Schema-enforced output validation for LLMs.
- **MCP Specification 2025-11-25**: Tasks abstraction, Streamable HTTP transport, idempotent tools.

**Benchmarks & Evaluation (2025-2026 SOTA):**
- **OSAgent**: 76.3% OSWorld (superhuman). Knowledge-driven approach with environmental awareness.
- **Magnitude**: 93.9% WebVoyager SOTA. Modular agentic pipeline.
- **IBM CUGA**: 61.7% WebArena. Hierarchical 3-layer control: task planner, session manager, action executor.
- **Surfer-H**: 92.2% WebVoyager at $0.13/task. Hybrid AI-human escalation.
- **Claude Opus 4.5**: 45.89% SWE-bench Pro Public; 61.4% OSWorld.
- **tau-bench** (Sierra AI): pass^k metric for consistency testing. Reveals <25% pass^8 for GPT-4o on retail tasks.
- **MultiAgentBench** (ACL 2025): Shows performance degrades beyond 4 agents without structured topology.
- **GAIA**: General AI assistant benchmark. H2O.ai 75% vs 92% human baseline.

**Architecture References:**
- **OpenHands**: Event-sourced EventStream pub/sub, AgentController delegation, runtime abstraction, context condenser.
- **OpenClaw**: Hub-and-spoke gateway, lane queue system, progressive skill disclosure, sub-agent isolation constraints.
- **AutoGen**: Actor model for multi-agent, async message passing, distributed agent execution.
- **CrewAI**: Crews (autonomous) + Flows (deterministic) separation, collaborative memory system.
- **mini-SWE-agent**: ~100 lines, 74% SWE-bench via Bash-only simplicity. Proves minimal architecture can outperform complex ones.
- **Composio Platform**: Tool Router (dynamic discovery), Auth Broker (brokered credentials), Modifier Pipeline.
- **Google A2A Protocol**: Agent-to-Agent communication for cross-platform agent collaboration.

---

*This design document was brainstormed and approved on February 23, 2026.*
*Next step: Create detailed implementation plan using writing-plans skill.*
