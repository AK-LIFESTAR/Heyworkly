import type { ScreenObservation, GroundingExpertResult } from '../types.js';
import { VisualExpert, type VisionModelCall } from './visual-expert.js';
import { TextualExpert, type OCRCall } from './textual-expert.js';
import { StructuralExpert, type A11yTreeCall } from './structural-expert.js';

export type GroundingStrategy = 'visual' | 'textual' | 'structural' | 'auto';

export interface GroundingRouterConfig {
  visionCall?: VisionModelCall;
  ocrCall?: OCRCall;
  a11yCall?: A11yTreeCall;
  confidenceThreshold?: number;
}

export class GroundingExpertRouter {
  private visual: VisualExpert;
  private textual: TextualExpert;
  private structural: StructuralExpert;
  private confidenceThreshold: number;

  constructor(config: GroundingRouterConfig = {}) {
    this.visual = new VisualExpert(config.visionCall);
    this.textual = new TextualExpert(config.ocrCall);
    this.structural = new StructuralExpert(config.a11yCall);
    this.confidenceThreshold = config.confidenceThreshold ?? 0.6;
  }

  async route(
    description: string,
    observation: ScreenObservation,
    strategy: GroundingStrategy = 'auto',
  ): Promise<GroundingExpertResult> {
    if (strategy !== 'auto') {
      return this.callExpert(strategy, description, observation);
    }

    const results = await Promise.all([
      this.visual.ground(description, observation),
      this.textual.ground(description, observation),
      this.structural.ground(description),
    ]);

    results.sort((a, b) => b.confidence - a.confidence);

    const best = results[0];
    if (best.confidence >= this.confidenceThreshold) {
      return best;
    }

    for (const result of results) {
      if (result.confidence >= this.confidenceThreshold) return result;
    }

    return best;
  }

  private async callExpert(
    strategy: GroundingStrategy,
    description: string,
    observation: ScreenObservation,
  ): Promise<GroundingExpertResult> {
    switch (strategy) {
      case 'visual': return this.visual.ground(description, observation);
      case 'textual': return this.textual.ground(description, observation);
      case 'structural': return this.structural.ground(description);
      default: return this.visual.ground(description, observation);
    }
  }
}
