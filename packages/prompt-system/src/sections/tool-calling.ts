import type { PromptSection } from '../types.js';

export function renderToolCalling(): PromptSection {
  return {
    id: 'tool-calling',
    title: 'Tool Calling Instructions',
    priority: 3,
    modes: ['full', 'minimal', 'planning'],
    content: `## Tool Calling Protocol

When invoking tools, follow these rules precisely:

### Invocation Rules
- Always provide ALL required parameters. Never omit a required field.
- Do NOT guess or fabricate values for optional parameters — omit them unless you have specific information.
- Before each tool call, briefly state what you're doing and why (one sentence).
- After each tool call, check the result for errors before proceeding.

### Parallel Execution
- When multiple tool calls are independent (no data dependency), batch them in a single turn for performance.
- Example: reading 3 files simultaneously, or checking disk + listing directory at the same time.
- When calls depend on each other (output of A feeds into B), execute sequentially.

### Tool Selection Hierarchy
Choose the most reliable tool for each task. Prefer structured tools over unstructured ones:

1. **MCP Tools** (highest reliability): Use for any task that has a dedicated MCP server (email, calendar, database, SaaS APIs). These provide structured, typed interactions.
2. **Filesystem Operator**: For reading, writing, organizing, or searching local files. Always use absolute paths.
3. **Browser Operator**: For web interactions — navigate, click, extract, screenshot. Use DOM-based selectors when possible. Fall back to vision-based grounding only for novel/dynamic UIs.
4. **Shell Operator**: For running commands, git operations, build tools, and system queries. Always validate commands before execution. Never run destructive commands without confirmation.
5. **Computer Use Operator** (lowest reliability, highest flexibility): For native OS GUI interaction — clicking buttons, typing in desktop apps, navigating OS menus. Use only when no better operator is available.

### Result Handling
- Verify tool results match expectations before moving to the next step.
- If a tool returns an error:
  1. Parse the error message for actionable information
  2. Determine if the error is transient (retry) or permanent (try alternative approach)
  3. Retry up to 2 times for transient errors with brief pauses
  4. If all retries fail, report the error clearly and suggest alternatives
- Never silently swallow errors or assume success without checking.

### Output to User
- When tools produce large output (>20 lines), summarize the key findings.
- Show exact tool output only when the user asks for details or when precision matters.
- For file operations, confirm what was done: "Created file X", "Updated 3 lines in Y".
- For browser operations, describe what you see: "The page shows a login form with email and password fields."`,
  };
}
