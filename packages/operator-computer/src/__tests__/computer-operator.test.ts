import { describe, it, expect, vi } from 'vitest';
import { ComputerOperator } from '../computer-operator.js';

describe('ComputerOperator', () => {
  it('should click element using grounding', async () => {
    const op = new ComputerOperator({
      visionCall: vi.fn().mockResolvedValue({ x: 150, y: 250, confidence: 0.9, description: 'Button' }),
    });

    const result = await op.clickElement('Submit button');
    expect(result.success).toBe(true);
  });

  it('should fail on low confidence grounding', async () => {
    const op = new ComputerOperator({
      visionCall: vi.fn().mockResolvedValue({ x: 0, y: 0, confidence: 0.1, description: 'uncertain' }),
    });

    const result = await op.clickElement('nonexistent element');
    expect(result.success).toBe(false);
    expect(result.error).toContain('Low confidence');
  });

  it('should type text', async () => {
    const nativeFn = vi.fn().mockResolvedValue(undefined);
    const op = new ComputerOperator({ nativeAction: nativeFn });
    const result = await op.typeText('hello');
    expect(result.success).toBe(true);
  });

  it('should verify action via screenshot diff', async () => {
    const op = new ComputerOperator();
    const result = await op.verifyAction('before', 'after');
    expect(result.changed).toBe(true);
  });

  it('should take screenshot', async () => {
    const op = new ComputerOperator({
      captureScreenshot: vi.fn().mockResolvedValue({ screenshot: 'base64', width: 1920, height: 1080, timestamp: Date.now() }),
    });
    const result = await op.screenshot();
    expect(result.success).toBe(true);
    expect(result.screenshot).toBe('base64');
  });
});
