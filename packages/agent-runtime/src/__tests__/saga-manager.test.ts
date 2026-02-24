import { describe, it, expect } from 'vitest';
import { SagaManager } from '../saga-manager.js';

describe('SagaManager', () => {
  it('should record steps', () => {
    const saga = new SagaManager();
    saga.record('s1', 'create_file', { path: '/tmp/test' });
    saga.record('s2', 'send_email', { to: 'user@test.com' });
    expect(saga.completedSteps).toHaveLength(2);
  });

  it('should compensate in reverse order', async () => {
    const saga = new SagaManager();
    const order: string[] = [];
    saga.record('s1', 'a', {});
    saga.setCompensation('s1', async () => { order.push('undo-s1'); });
    saga.record('s2', 'b', {});
    saga.setCompensation('s2', async () => { order.push('undo-s2'); });
    await saga.compensate();
    expect(order).toEqual(['undo-s2', 'undo-s1']);
  });

  it('should handle compensation failures', async () => {
    const saga = new SagaManager();
    saga.record('s1', 'a', {});
    saga.setCompensation('s1', async () => { throw new Error('fail'); });
    await saga.compensate();
    expect(saga.getCompensationErrors()).toHaveLength(1);
  });
});
