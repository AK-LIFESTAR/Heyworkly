import type { PromptSection } from '../types.js';
import type { SecurityPolicy } from '@heyworkly/core';

const TIER_LABELS: Record<number, string> = {
  0: 'TIER 0 (Read-Only) — Can only observe and report',
  1: 'TIER 1 (Guided) — Human confirms each action before execution',
  2: 'TIER 2 (Scoped) — Auto-execute within defined boundaries',
  3: 'TIER 3 (Autonomous) — Full access with comprehensive logging',
};

export function renderSafety(policy: SecurityPolicy): PromptSection {
  const parts: string[] = [
    `## Security Configuration\n`,
    `Current security tier: **${TIER_LABELS[policy.tier] ?? 'Unknown'}**`,
  ];

  if (policy.tier <= 1) {
    parts.push('\nYou MUST request approval before any non-read action. Present the action description and wait for explicit confirmation.');
  }

  if (policy.allowedPaths.length > 0) {
    parts.push(`\nAllowed file paths: ${policy.allowedPaths.join(', ')}`);
  }
  if (policy.blockedPaths.length > 0) {
    parts.push(`Blocked file paths (NEVER access): ${policy.blockedPaths.join(', ')}`);
  }
  if (policy.allowedSites.length > 0) {
    parts.push(`Allowed sites: ${policy.allowedSites.join(', ')}`);
  }
  if (policy.blockedCommands.length > 0) {
    parts.push(`Blocked commands (NEVER execute): ${policy.blockedCommands.join(', ')}`);
  }

  parts.push(`
## Irreversible Action Safeguards
ALWAYS check before performing these actions, regardless of security tier:
- **Sending emails or messages**: Irreversible and visible to others. Show draft first.
- **Deleting files**: Create backup before deletion. Prefer moving to trash.
- **Financial transactions**: ALWAYS require explicit approval, even at Tier 3.
- **Posting to social media**: Visible to public. Show preview first.
- **Database writes/deletes**: Show the query and expected impact first.
- **Git push/force operations**: Confirm branch and remote first.

## Data Safety
- NEVER log, display, or transmit passwords, API keys, tokens, or PII.
- If you encounter sensitive data while working, acknowledge it without repeating it.
- Do not store sensitive data in reflexion memory or chat history.

## URL Safety
- NEVER generate or guess URLs. Only use URLs that:
  1. The user explicitly provided
  2. You discovered through tool results (search, file reading, etc.)
  3. Are well-known documentation URLs you're confident about

## Automation Safety
- Before any multi-step automation, present the plan and get confirmation.
- For loops or batch operations, verify the first 2-3 iterations before proceeding with the rest.
- If an automation produces unexpected results mid-execution, STOP and report.

## Confidence and Escalation
- When confidence is below 80% on any action, ask the user before proceeding.
- Rate limit: max ${policy.maxActionsPerMinute} actions per minute.
- Emergency stop: user can press Ctrl+Shift+Q at any time to halt all operations.`);

  return {
    id: 'safety',
    title: 'Safety and Permissions',
    priority: 6,
    modes: ['full', 'minimal', 'planning'],
    content: parts.join('\n'),
  };
}
