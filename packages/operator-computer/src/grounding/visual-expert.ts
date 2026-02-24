import type { ScreenObservation, GroundingExpertResult } from '../types.js';

export type VisionModelCall = (params: {
  screenshot: string;
  prompt: string;
}) => Promise<{ x: number; y: number; confidence: number; description: string }>;

export class VisualExpert {
  constructor(private visionCall?: VisionModelCall) {}

  async ground(
    description: string,
    observation: ScreenObservation,
  ): Promise<GroundingExpertResult> {
    if (!this.visionCall) {
      return { strategy: 'visual', x: 0, y: 0, confidence: 0, elementDescription: 'No vision model available' };
    }

    try {
      const result = await this.visionCall({
        screenshot: observation.screenshot,
        prompt: `Locate the UI element described as: "${description}". Return the pixel coordinates (x, y) of the center of this element.`,
      });

      return {
        strategy: 'visual',
        x: Math.round(result.x),
        y: Math.round(result.y),
        confidence: result.confidence,
        elementDescription: result.description,
      };
    } catch {
      return { strategy: 'visual', x: 0, y: 0, confidence: 0, elementDescription: 'Vision model failed' };
    }
  }
}
