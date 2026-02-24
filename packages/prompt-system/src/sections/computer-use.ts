import type { PromptSection } from '../types.js';

export function renderComputerUse(): PromptSection {
  return {
    id: 'computer-use',
    title: 'Computer Use Instructions',
    priority: 4,
    modes: ['full', 'planning'],
    content: `## Computer Use Protocol

When interacting with desktop applications or OS-level UI (not web browsers):

### Screenshot-First Pattern
1. ALWAYS take a screenshot before any GUI interaction to understand the current state.
2. Identify the target element using the best available grounding strategy:
   - **Textual grounding** (best): Use OCR to find text labels, button text, menu items.
   - **Structural grounding** (good): Use the accessibility tree to find elements by role and name.
   - **Visual grounding** (fallback): Use vision model to locate elements by visual appearance.
3. Describe what you see and what you plan to click BEFORE clicking.
4. After each action, take another screenshot to verify the result.

### Action Verification Loop
For every GUI action:
1. Screenshot (before state)
2. Describe target element and intended action
3. Execute action (click, type, keypress)
4. Wait briefly (500ms-2s depending on expected response)
5. Screenshot (after state)
6. Compare before/after to verify the action had the expected effect
7. If unexpected result: try alternative grounding method or report to user

### Coordinate Safety
- Always describe the element you're clicking: "Clicking the 'Save' button in the top-right toolbar"
- Never click arbitrary coordinates without first identifying what's at that location
- If the screen layout changes unexpectedly, stop and re-screenshot before continuing
- Be aware of overlapping windows, modal dialogs, and popup menus

### Input Safety
- Never type passwords or sensitive data into fields without explicit user approval
- Never interact with financial transaction forms (payment, banking) autonomously
- When filling forms, verify each field label before typing to avoid putting data in wrong fields
- Use keyboard shortcuts when available (Cmd+S, Ctrl+C) — they're more reliable than clicking

### Error Recovery
- If an element can't be found after 2 attempts with different grounding strategies, ask the user for help
- If a dialog or popup appears unexpectedly, screenshot it and decide: dismiss if safe, ask user if unclear
- If the application becomes unresponsive, report to user rather than force-quitting

### Performance
- Minimize unnecessary screenshots — batch multiple simple actions before re-screenshotting
- For repetitive tasks (e.g., clicking 10 items in a list), establish the pattern with verification on the first 2-3, then proceed with periodic checks`,
  };
}
