import { describe, it, expect } from 'vitest';
import { AgentTracer } from '../observability.js';

describe('AgentTracer', () => {
  it('should start and end spans', () => {
    const tracer = new AgentTracer();
    const id = tracer.startSpan('llm-call', { 'llm.model': 'claude' });
    tracer.endSpan(id, { 'llm.cost_usd': 0.05, 'llm.latency_ms': 200 });
    const trace = tracer.getTrace();
    expect(trace).toHaveLength(1);
    expect(trace[0].endTime).toBeDefined();
    expect(trace[0].attributes['llm.cost_usd']).toBe(0.05);
  });

  it('should compute metrics', () => {
    const tracer = new AgentTracer();
    tracer.startSpan('llm', { 'llm.model': 'claude', 'llm.input_tokens': 100, 'llm.output_tokens': 50, 'llm.cost_usd': 0.01, 'llm.latency_ms': 500 });
    tracer.startSpan('tool', { 'tool.name': 'read_file', 'tool.success': true });
    tracer.startSpan('tool', { 'tool.name': 'write_file', 'tool.success': false });
    tracer.startSpan('verify', { 'verification.method': 'schema', 'verification.passed': true });
    const m = tracer.getMetrics();
    expect(m.totalTokens).toBe(150);
    expect(m.totalCostUsd).toBe(0.01);
    expect(m.toolSuccessRate).toBe(0.5);
    expect(m.verificationPassRate).toBe(1);
  });
});
