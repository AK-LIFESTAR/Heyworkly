import { describe, it, expect, vi } from 'vitest';
import { ActionExecutor } from '../action-executor.js';

describe('ActionExecutor', () => {
  it('should execute click action', async () => {
    const nativeFn = vi.fn().mockResolvedValue(undefined);
    const executor = new ActionExecutor(nativeFn);
    const result = await executor.click(100, 200);
    expect(result.success).toBe(true);
    expect(nativeFn).toHaveBeenCalledWith({ type: 'click', x: 100, y: 200, button: 'left' });
  });

  it('should execute type action', async () => {
    const nativeFn = vi.fn().mockResolvedValue(undefined);
    const executor = new ActionExecutor(nativeFn);
    const result = await executor.type('hello world');
    expect(result.success).toBe(true);
    expect(nativeFn).toHaveBeenCalledWith({ type: 'type', text: 'hello world' });
  });

  it('should handle native action errors', async () => {
    const nativeFn = vi.fn().mockRejectedValue(new Error('OS error'));
    const executor = new ActionExecutor(nativeFn);
    const result = await executor.click(50, 50);
    expect(result.success).toBe(false);
    expect(result.error).toContain('OS error');
  });

  it('should simulate when no native action provided', async () => {
    const executor = new ActionExecutor();
    const result = await executor.click(100, 200);
    expect(result.success).toBe(true);
    expect((result.data as { simulated: boolean }).simulated).toBe(true);
  });

  it('should execute keypress action', async () => {
    const nativeFn = vi.fn().mockResolvedValue(undefined);
    const executor = new ActionExecutor(nativeFn);
    const result = await executor.keypress('ctrl+c');
    expect(result.success).toBe(true);
  });

  it('should execute scroll action', async () => {
    const nativeFn = vi.fn().mockResolvedValue(undefined);
    const executor = new ActionExecutor(nativeFn);
    const result = await executor.scroll(500, 300, 'down');
    expect(result.success).toBe(true);
  });
});
