export interface SpanAttributes {
  'agent.id'?: string;
  'agent.run_id'?: string;
  'agent.step_id'?: string;
  'llm.model'?: string;
  'llm.input_tokens'?: number;
  'llm.output_tokens'?: number;
  'llm.cost_usd'?: number;
  'llm.latency_ms'?: number;
  'tool.name'?: string;
  'tool.server'?: string;
  'tool.success'?: boolean;
  'verification.method'?: string;
  'verification.confidence'?: number;
  'verification.passed'?: boolean;
  'error.class'?: string;
  'error.message'?: string;
}

interface Span {
  id: string;
  name: string;
  attributes: SpanAttributes;
  startTime: number;
  endTime?: number;
}

export class AgentTracer {
  private spans: Span[] = [];

  startSpan(name: string, attributes: SpanAttributes = {}): string {
    const id = `span-${this.spans.length}`;
    this.spans.push({ id, name, attributes, startTime: Date.now() });
    return id;
  }

  endSpan(spanId: string, additionalAttributes?: SpanAttributes): void {
    const span = this.spans.find((s) => s.id === spanId);
    if (span) {
      span.endTime = Date.now();
      if (additionalAttributes) Object.assign(span.attributes, additionalAttributes);
    }
  }

  getTrace(): Span[] {
    return [...this.spans];
  }

  getMetrics(): {
    totalTokens: number;
    totalCostUsd: number;
    toolSuccessRate: number;
    verificationPassRate: number;
    avgLatencyMs: number;
  } {
    const toolSpans = this.spans.filter((s) => s.attributes['tool.name']);
    const verifySpans = this.spans.filter((s) => s.attributes['verification.method']);
    const llmSpans = this.spans.filter((s) => s.attributes['llm.model']);

    return {
      totalTokens: llmSpans.reduce((s, sp) => s + (sp.attributes['llm.input_tokens'] ?? 0) + (sp.attributes['llm.output_tokens'] ?? 0), 0),
      totalCostUsd: llmSpans.reduce((s, sp) => s + (sp.attributes['llm.cost_usd'] ?? 0), 0),
      toolSuccessRate: toolSpans.length ? toolSpans.filter((s) => s.attributes['tool.success']).length / toolSpans.length : 1,
      verificationPassRate: verifySpans.length ? verifySpans.filter((s) => s.attributes['verification.passed']).length / verifySpans.length : 1,
      avgLatencyMs: llmSpans.length ? llmSpans.reduce((s, sp) => s + (sp.attributes['llm.latency_ms'] ?? 0), 0) / llmSpans.length : 0,
    };
  }

  clear(): void {
    this.spans = [];
  }
}
