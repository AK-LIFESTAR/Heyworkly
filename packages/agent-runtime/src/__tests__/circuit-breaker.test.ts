import { describe, it, expect, vi } from 'vitest';
import { CircuitBreaker } from '../circuit-breaker.js';

describe('CircuitBreaker', () => {
  it('should pass calls through when closed', async () => {
    const cb = new CircuitBreaker({ failureThreshold: 3, resetTimeoutMs: 1000, halfOpenMaxAttempts: 1 });
    expect(await cb.call(() => Promise.resolve('ok'))).toBe('ok');
    expect(cb.state).toBe('closed');
  });

  it('should open after failure threshold', async () => {
    const cb = new CircuitBreaker({ failureThreshold: 2, resetTimeoutMs: 1000, halfOpenMaxAttempts: 1 });
    const fn = vi.fn().mockRejectedValue(new Error('fail'));
    await expect(cb.call(fn)).rejects.toThrow('fail');
    await expect(cb.call(fn)).rejects.toThrow('fail');
    expect(cb.state).toBe('open');
    await expect(cb.call(fn)).rejects.toThrow('Circuit breaker is open');
  });

  it('should half-open after reset timeout', async () => {
    const cb = new CircuitBreaker({ failureThreshold: 1, resetTimeoutMs: 50, halfOpenMaxAttempts: 1 });
    await expect(cb.call(() => Promise.reject(new Error('fail')))).rejects.toThrow();
    expect(cb.state).toBe('open');
    await new Promise((r) => setTimeout(r, 60));
    expect(await cb.call(() => Promise.resolve('recovered'))).toBe('recovered');
    expect(cb.state).toBe('closed');
  });
});
