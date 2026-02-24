import type { GroundingStrategy, AgentStep, OperatorResult } from '@heyworkly/core';

export interface GroundingContext {
  step: AgentStep;
  domSnapshot?: string;
  a11yTree?: string;
  screenshot?: string;
  previousResult?: unknown;
}

export interface GroundingResult {
  strategy: GroundingStrategy;
  elementRef?: number;
  selector?: string;
  textMatch?: string;
  confidence: number;
}

export class GroundingRouter {
  selectStrategy(step: AgentStep): GroundingStrategy {
    if (step.groundingStrategy !== 'auto') return step.groundingStrategy;

    if (step.operator === 'browser') return 'structural';
    if (step.operator === 'filesystem') return 'textual';
    if (step.operator === 'shell') return 'textual';
    return 'textual';
  }

  async ground(context: GroundingContext): Promise<GroundingResult> {
    const strategy = this.selectStrategy(context.step);

    switch (strategy) {
      case 'visual':
        return this.groundVisual(context);
      case 'structural':
        return this.groundStructural(context);
      case 'textual':
      default:
        return this.groundTextual(context);
    }
  }

  private groundTextual(context: GroundingContext): GroundingResult {
    return {
      strategy: 'textual',
      textMatch: context.step.description,
      confidence: 0.8,
    };
  }

  private groundStructural(context: GroundingContext): GroundingResult {
    if (context.a11yTree) {
      return {
        strategy: 'structural',
        confidence: 0.85,
        textMatch: context.step.description,
      };
    }
    if (context.domSnapshot) {
      const idMatch = context.domSnapshot.match(/\[(\d+)\]/);
      return {
        strategy: 'structural',
        elementRef: idMatch ? parseInt(idMatch[1], 10) : undefined,
        confidence: 0.7,
      };
    }
    return { strategy: 'structural', confidence: 0.4 };
  }

  private groundVisual(context: GroundingContext): GroundingResult {
    if (context.screenshot) {
      return {
        strategy: 'visual',
        confidence: 0.75,
        textMatch: context.step.description,
      };
    }
    return { strategy: 'visual', confidence: 0.3 };
  }
}
