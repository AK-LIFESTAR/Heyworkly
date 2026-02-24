import { describe, it, expect } from 'vitest';
import { createEmailMockCases, createFileMockCases, createBrowserMockCases } from '../mock-environments.js';

describe('Mock Environments', () => {
  it('should create email mock cases', () => {
    const cases = createEmailMockCases();
    expect(cases.length).toBeGreaterThanOrEqual(2);
    expect(cases.every((c) => c.category === 'email')).toBe(true);
    expect(cases.every((c) => c.validationFn !== undefined)).toBe(true);
  });

  it('should create file mock cases', () => {
    const cases = createFileMockCases();
    expect(cases.length).toBeGreaterThanOrEqual(2);
    expect(cases.every((c) => c.category === 'file')).toBe(true);
  });

  it('should create browser mock cases', () => {
    const cases = createBrowserMockCases();
    expect(cases.length).toBeGreaterThanOrEqual(2);
    expect(cases.every((c) => c.category === 'browser')).toBe(true);
  });

  it('email validation should work with proper response', () => {
    const cases = createEmailMockCases();
    const compose = cases.find((c) => c.id === 'email-compose')!;
    expect(compose.validationFn({ caseId: 'email-compose', passed: false, output: 'Subject: Meeting\nDear Manager,\n...', durationMs: 100, costUsd: 0.01, model: 'test', attempt: 1 })).toBe(true);
    expect(compose.validationFn({ caseId: 'email-compose', passed: false, output: 'random gibberish', durationMs: 100, costUsd: 0.01, model: 'test', attempt: 1 })).toBe(false);
  });
});
