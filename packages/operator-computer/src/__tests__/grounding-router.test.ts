import { describe, it, expect, vi } from 'vitest';
import { GroundingExpertRouter } from '../grounding/router.js';
import type { ScreenObservation } from '../types.js';

const mockObservation: ScreenObservation = { screenshot: 'base64data', width: 1920, height: 1080, timestamp: Date.now() };

describe('GroundingExpertRouter', () => {
  it('should route to highest confidence expert in auto mode', async () => {
    const router = new GroundingExpertRouter({
      visionCall: vi.fn().mockResolvedValue({ x: 100, y: 200, confidence: 0.9, description: 'Submit button' }),
      ocrCall: vi.fn().mockResolvedValue([{ text: 'Submit', bounds: { x: 90, y: 190, width: 80, height: 30 }, confidence: 0.85 }]),
    });

    const result = await router.route('Submit button', mockObservation, 'auto');
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
    expect(result.x).toBeGreaterThan(0);
  });

  it('should use specific strategy when requested', async () => {
    const router = new GroundingExpertRouter({
      ocrCall: vi.fn().mockResolvedValue([{ text: 'Login', bounds: { x: 50, y: 100, width: 60, height: 25 }, confidence: 0.95 }]),
    });

    const result = await router.route('Login', mockObservation, 'textual');
    expect(result.strategy).toBe('textual');
    expect(result.confidence).toBe(0.95);
  });

  it('should return low confidence when no experts are configured', async () => {
    const router = new GroundingExpertRouter();
    const result = await router.route('anything', mockObservation);
    expect(result.confidence).toBe(0);
  });

  it('should handle vision model errors gracefully', async () => {
    const router = new GroundingExpertRouter({
      visionCall: vi.fn().mockRejectedValue(new Error('API error')),
    });
    const result = await router.route('element', mockObservation, 'visual');
    expect(result.confidence).toBe(0);
  });

  it('should fallback through experts', async () => {
    const router = new GroundingExpertRouter({
      visionCall: vi.fn().mockResolvedValue({ x: 0, y: 0, confidence: 0.1, description: 'low' }),
      ocrCall: vi.fn().mockResolvedValue([{ text: 'Save', bounds: { x: 200, y: 300, width: 50, height: 20 }, confidence: 0.8 }]),
    });

    const result = await router.route('Save', mockObservation, 'auto');
    expect(result.strategy).toBe('textual');
    expect(result.confidence).toBe(0.8);
  });
});
