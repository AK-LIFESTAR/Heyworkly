import { describe, it, expect } from 'vitest';
import { BrowserPool } from '../browser-pool.js';

describe('BrowserPool', () => {
  it('should acquire and release instances', () => {
    const pool = new BrowserPool(3);
    const instance = pool.acquire();
    expect(instance.status).toBe('busy');
    pool.release(instance.id);
    expect(pool.getIdleCount()).toBe(1);
  });

  it('should reuse idle instances', () => {
    const pool = new BrowserPool(3);
    const a = pool.acquire();
    pool.release(a.id);
    const b = pool.acquire();
    expect(b.id).toBe(a.id);
  });

  it('should throw when pool is exhausted', () => {
    const pool = new BrowserPool(2);
    pool.acquire();
    pool.acquire();
    expect(() => pool.acquire()).toThrow('pool exhausted');
  });

  it('should close all instances', () => {
    const pool = new BrowserPool(5);
    pool.acquire();
    pool.acquire();
    pool.closeAll();
    expect(pool.getActiveCount()).toBe(0);
  });

  it('should track active and idle counts', () => {
    const pool = new BrowserPool(5);
    const a = pool.acquire();
    pool.acquire();
    pool.release(a.id);
    expect(pool.getActiveCount()).toBe(2);
    expect(pool.getIdleCount()).toBe(1);
  });
});
