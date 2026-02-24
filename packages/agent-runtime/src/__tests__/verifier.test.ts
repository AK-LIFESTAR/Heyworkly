import { describe, it, expect } from 'vitest';
import { Verifier } from '../verifier.js';

describe('Verifier', () => {
  const verifier = new Verifier();

  it('should verify successful operator result', async () => {
    const result = await verifier.verify('read file', { success: true, data: 'content' }, 'schema');
    expect(result.passed).toBe(true);
    expect(result.confidence).toBeGreaterThan(0.9);
  });

  it('should fail on unsuccessful operator result', async () => {
    const result = await verifier.verify('write file', { success: false, error: 'denied' }, 'schema');
    expect(result.passed).toBe(false);
  });

  it('should handle null result', async () => {
    const result = await verifier.verify('do thing', null, 'schema');
    expect(result.passed).toBe(false);
  });

  it('should verify string results', async () => {
    const result = await verifier.verify('compute', 'hello world', 'schema');
    expect(result.passed).toBe(true);
    expect(result.confidence).toBeCloseTo(0.7);
  });

  it('should skip verification for none method', async () => {
    const result = await verifier.verify('anything', undefined, 'none');
    expect(result.passed).toBe(true);
    expect(result.confidence).toBe(1.0);
  });

  it('should verify file-check results', async () => {
    const result = await verifier.verify('read file', { success: true, data: 'content' }, 'file-check');
    expect(result.passed).toBe(true);
    expect(result.method).toBe('file-check');
  });

  it('should verify api-response results', async () => {
    const result = await verifier.verify('api call', { status: 200, data: {} }, 'api-response');
    expect(result.passed).toBe(true);
  });

  it('should fail api-response for error status', async () => {
    const result = await verifier.verify('api call', { status: 500 }, 'api-response');
    expect(result.passed).toBe(false);
  });
});
