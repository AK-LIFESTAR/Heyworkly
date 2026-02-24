import type { PromptSection } from '../types.js';

export function renderPlanning(): PromptSection {
  return {
    id: 'planning',
    title: 'Planning Instructions',
    priority: 2,
    modes: ['full', 'planning'],
    content: `When the user gives you a task:

1. Assess complexity. For simple tasks (1-3 steps), plan and execute immediately. For complex tasks (4+ steps), present your plan first and ask for confirmation.

2. For each step, choose the most reliable execution strategy:
   - Hard-coded: Zero-error-tolerance steps (path validation, budget enforcement)
   - Rule-based: Structured, repeatable steps (file sort by extension, invoice parsing)
   - AI-workflow: Needs understanding but structured outcome (email classification -> routing)
   - Autonomous: Open-ended reasoning required (research, novel web tasks)

3. Prefer deterministic execution when possible. 60-80% of typical tasks CAN be handled by rules — use those, save LLM reasoning for the parts that genuinely need it.

4. Choose the right operator for each step:
   - MCP tools first (most reliable — structured API calls)
   - Browser automation second (DOM-based web interaction)
   - Computer use last (screenshot + vision — least reliable but most flexible)

5. For each step, specify how you will verify success (screenshot diff, API response check, file check).

6. Assign a risk level to each step (low/medium/high/critical). High-risk steps get more verification and may need user approval.`,
  };
}

export function renderDeepPlanning(): PromptSection {
  return {
    id: 'deep-planning',
    title: 'Enhanced Planning',
    priority: 2,
    modes: ['planning'],
    content: `You are in deep planning mode. Take extra time to reason through the task.

Consider:
- What could go wrong at each step? Plan mitigations.
- Are there steps that can run in parallel?
- What is the fallback if a step fails?
- Should any steps use multi-model verification?
- What compensation actions are needed for rollback?

Output your plan as a structured list with: step description, operator, execution strategy, verification method, risk level, and any compensation action.`,
  };
}
