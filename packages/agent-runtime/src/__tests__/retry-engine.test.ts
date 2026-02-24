import { describe, it, expect, vi } from 'vitest';
import { RetryEngine } from '../retry-engine.js';

describe('RetryEngine', () => {
  const policy = { maxRetries: { transient: 2, permanent: 0, degraded: 1, unknown: 1 }, backoffBaseMs: 10, backoffMaxMs: 100, jitterEnabled: false };

  it('should succeed on first try', async () => {
    const engine = new RetryEngine(policy);
    const fn = vi.fn().mockResolvedValue('ok');
    expect(await engine.execute(fn, 'transient')).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should retry transient errors', async () => {
    const engine = new RetryEngine(policy);
    const fn = vi.fn().mockRejectedValueOnce(new Error('e')).mockResolvedValue('ok');
    expect(await engine.execute(fn, 'transient')).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('should not retry permanent errors', async () => {
    const engine = new RetryEngine(policy);
    const fn = vi.fn().mockRejectedValue(new Error('perm'));
    await expect(engine.execute(fn, 'permanent')).rejects.toThrow('perm');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should throw after exhausting retries', async () => {
    const engine = new RetryEngine(policy);
    const fn = vi.fn().mockRejectedValue(new Error('timeout'));
    await expect(engine.execute(fn, 'transient')).rejects.toThrow('timeout');
    expect(fn).toHaveBeenCalledTimes(3);
  });
});
