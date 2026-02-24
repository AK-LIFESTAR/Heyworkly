import { describe, it, expect, vi } from 'vitest';
import { ToolResultCache } from '../tool-cache.js';

describe('ToolResultCache', () => {
  it('should cache read-only tool results', async () => {
    const cache = new ToolResultCache();
    cache.setTTL('list_files', 30);
    const fn = vi.fn().mockResolvedValue(['a.txt', 'b.txt']);
    const r1 = await cache.getOrExecute('list_files', { path: '/tmp' }, fn);
    const r2 = await cache.getOrExecute('list_files', { path: '/tmp' }, fn);
    expect(r1).toEqual(['a.txt', 'b.txt']);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should not cache mutating tools', async () => {
    const cache = new ToolResultCache();
    const fn = vi.fn().mockResolvedValue('sent');
    await cache.getOrExecute('send_email', { to: 'a@b.com' }, fn);
    await cache.getOrExecute('send_email', { to: 'a@b.com' }, fn);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('should invalidate cache', async () => {
    const cache = new ToolResultCache();
    cache.setTTL('list_files', 60);
    const fn = vi.fn().mockResolvedValue(['x']);
    await cache.getOrExecute('list_files', {}, fn);
    cache.invalidate('list_files');
    await cache.getOrExecute('list_files', {}, fn);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
