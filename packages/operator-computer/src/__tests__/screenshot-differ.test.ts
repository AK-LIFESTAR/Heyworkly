import { describe, it, expect } from 'vitest';
import { ScreenshotDiffer } from '../screenshot-differ.js';

describe('ScreenshotDiffer', () => {
  const differ = new ScreenshotDiffer();

  it('should detect no change for identical screenshots', () => {
    const result = differ.diff('AAABBB', 'AAABBB');
    expect(result.changed).toBe(false);
    expect(result.changePercentage).toBe(0);
  });

  it('should detect change for different screenshots', () => {
    const result = differ.diff('AAABBB', 'XXXYYY');
    expect(result.changed).toBe(true);
    expect(result.changePercentage).toBeGreaterThan(0);
  });

  it('should detect 100% change for empty before', () => {
    const result = differ.diff('', 'AAABBB');
    expect(result.changed).toBe(true);
    expect(result.changePercentage).toBe(100);
  });

  it('should verify expected change within bounds', () => {
    expect(differ.hasExpectedChange('AAA', 'BBB', 1, 100)).toBe(true);
    expect(differ.hasExpectedChange('AAA', 'AAA', 1, 100)).toBe(false);
  });
});
