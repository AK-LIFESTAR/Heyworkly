import type { SecurityPolicy, SecurityTier } from '@heyworkly/core';

const READ_ONLY_ACTIONS = new Set(['read', 'list', 'search', 'screenshot', 'extractText', 'getDom']);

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

    if (operator === 'filesystem') {
      return this.isPathAllowed(resource);
    }

    if (operator === 'browser' && (action === 'navigate' || action === 'click')) {
      return this.isSiteAllowed(resource);
    }

    if (operator === 'shell') {
      return this.isCommandAllowed(resource);
    }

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

  getPolicy(): SecurityPolicy {
    return { ...this.policy };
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
