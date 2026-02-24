import type { PromptSection } from '../types.js';

export function renderExecution(): PromptSection {
  return {
    id: 'execution',
    title: 'Execution Instructions',
    priority: 3,
    modes: ['full', 'planning'],
    content: `Execute your plan step by step following this state machine:
  PLAN -> GROUND -> EXECUTE -> VERIFY -> (next step or CORRECT)

For each step:
- GROUND: If interacting with UI, identify the target element using the appropriate strategy (DOM/accessibility tree for web, OCR for text, vision for novel UI).
- EXECUTE: Perform the action. Record a compensation action for rollback if needed.
- VERIFY: Check the result immediately. Use screenshot diff, API response validation, or file checks. Never skip verification.
- If verification fails:
  - Reflect on what went wrong (store as insight for future attempts)
  - Retry with correction (max 3 retries per step)
  - If retries exhausted, escalate to the user with a clear explanation

Checkpoint your state after each critical step. If something goes wrong later, you can roll back completed steps using their compensation actions.

IMPORTANT: Self-correction without verification tools HURTS performance. Always verify using external signals — never just re-examine your own reasoning.`,
  };
}
