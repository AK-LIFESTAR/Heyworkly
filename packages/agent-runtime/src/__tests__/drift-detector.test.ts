import { describe, it, expect } from 'vitest';
import { DriftDetector } from '../drift-detector.js';

describe('DriftDetector', () => {
  it('should detect accuracy below threshold', () => {
    const d = new DriftDetector({ windowSize: 10, alertThreshold: 0.8 });
    for (let i = 0; i < 7; i++) d.record('email', 'claude', true);
    for (let i = 0; i < 3; i++) d.record('email', 'claude', false);
    expect(d.isDrifting('email', 'claude')).toBe(true);
  });

  it('should not alert above threshold', () => {
    const d = new DriftDetector({ windowSize: 10, alertThreshold: 0.8 });
    for (let i = 0; i < 9; i++) d.record('email', 'claude', true);
    d.record('email', 'claude', false);
    expect(d.isDrifting('email', 'claude')).toBe(false);
  });

  it('should recommend model fallback', () => {
    const d = new DriftDetector({ windowSize: 5, alertThreshold: 0.8 });
    for (let i = 0; i < 3; i++) d.record('browser', 'claude', true);
    for (let i = 0; i < 2; i++) d.record('browser', 'claude', false);
    for (let i = 0; i < 4; i++) d.record('browser', 'gpt-4o', true);
    d.record('browser', 'gpt-4o', false);
    expect(d.recommendFallback('browser', 'claude')).toBe('gpt-4o');
  });

  it('should return rolling accuracy', () => {
    const d = new DriftDetector({ windowSize: 4, alertThreshold: 0.8 });
    d.record('email', 'claude', true);
    d.record('email', 'claude', true);
    d.record('email', 'claude', false);
    d.record('email', 'claude', true);
    expect(d.getAccuracy('email', 'claude')).toBeCloseTo(0.75);
  });
});
