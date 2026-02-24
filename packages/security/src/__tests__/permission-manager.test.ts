import { describe, it, expect } from 'vitest';
import { PermissionManager } from '../permission-manager.js';
import type { SecurityPolicy } from '@heyworkly/core';

describe('PermissionManager', () => {
  it('tier 0: should deny all write operations', () => {
    const pm = new PermissionManager({ tier: 0 } as SecurityPolicy);
    expect(pm.canExecute('filesystem', 'write', '/tmp/test.txt')).toBe(false);
    expect(pm.canExecute('shell', 'execute', 'ls')).toBe(false);
    expect(pm.canExecute('browser', 'click', 'button')).toBe(false);
  });

  it('tier 0: should allow read operations within allowed paths', () => {
    const pm = new PermissionManager({
      tier: 0,
      allowedPaths: ['/Users/test'],
      blockedPaths: [],
      allowedSites: ['*'],
      blockedSites: [],
      allowedCommands: [],
      blockedCommands: [],
      maxActionsPerMinute: 30,
      requireApproval: false,
    });
    expect(pm.canExecute('filesystem', 'read', '/Users/test/file.txt')).toBe(true);
    expect(pm.canExecute('browser', 'screenshot', '')).toBe(true);
  });

  it('tier 1: should require approval for non-read actions', () => {
    const pm = new PermissionManager({
      tier: 1,
      allowedPaths: ['/Users/test'],
      blockedPaths: [],
      allowedSites: ['*'],
      blockedSites: [],
      allowedCommands: ['ls'],
      blockedCommands: ['rm', 'sudo'],
      maxActionsPerMinute: 30,
      requireApproval: true,
    });
    expect(pm.requiresApproval('filesystem', 'write')).toBe(true);
    expect(pm.requiresApproval('shell', 'execute')).toBe(true);
    expect(pm.requiresApproval('filesystem', 'read')).toBe(false);
  });

  it('tier 2: should allow within scoped boundaries', () => {
    const pm = new PermissionManager({
      tier: 2,
      allowedPaths: ['/Users/test/Documents'],
      blockedPaths: ['/Users/test/Documents/secret'],
      allowedSites: ['mail.google.com', 'github.com'],
      blockedSites: [],
      allowedCommands: ['ls', 'cat', 'grep'],
      blockedCommands: ['rm', 'sudo', 'chmod'],
      maxActionsPerMinute: 30,
      requireApproval: false,
    });
    expect(pm.canExecute('filesystem', 'write', '/Users/test/Documents/file.txt')).toBe(true);
    expect(pm.canExecute('filesystem', 'write', '/Users/test/Documents/secret/key.txt')).toBe(false);
    expect(pm.canExecute('filesystem', 'write', '/etc/passwd')).toBe(false);
    expect(pm.canExecute('browser', 'navigate', 'https://mail.google.com')).toBe(true);
    expect(pm.canExecute('browser', 'navigate', 'https://evil.com')).toBe(false);
    expect(pm.canExecute('shell', 'execute', 'ls -la')).toBe(true);
    expect(pm.canExecute('shell', 'execute', 'rm -rf /')).toBe(false);
  });

  it('tier 3: should allow everything', () => {
    const pm = new PermissionManager({
      tier: 3,
      allowedPaths: [],
      blockedPaths: [],
      allowedSites: [],
      blockedSites: [],
      allowedCommands: [],
      blockedCommands: [],
      maxActionsPerMinute: 60,
      requireApproval: false,
    });
    expect(pm.canExecute('filesystem', 'write', '/any/path')).toBe(true);
    expect(pm.canExecute('shell', 'execute', 'anything')).toBe(true);
  });

  it('should enforce rate limiting', () => {
    const pm = new PermissionManager({
      tier: 3, allowedPaths: [], blockedPaths: [], allowedSites: [], blockedSites: [],
      allowedCommands: [], blockedCommands: [], maxActionsPerMinute: 2, requireApproval: false,
    });
    expect(pm.checkRateLimit()).toBe(true);
    pm.recordAction();
    expect(pm.checkRateLimit()).toBe(true);
    pm.recordAction();
    expect(pm.checkRateLimit()).toBe(false);
  });
});
