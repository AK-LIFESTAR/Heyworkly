import type { ScreenObservation, GroundingExpertResult } from '../types.js';

export interface OCRResult {
  text: string;
  bounds: { x: number; y: number; width: number; height: number };
  confidence: number;
}

export type OCRCall = (screenshot: string) => Promise<OCRResult[]>;

export class TextualExpert {
  constructor(private ocrCall?: OCRCall) {}

  async ground(
    targetText: string,
    observation: ScreenObservation,
  ): Promise<GroundingExpertResult> {
    if (!this.ocrCall) {
      return { strategy: 'textual', x: 0, y: 0, confidence: 0, elementDescription: 'No OCR available' };
    }

    try {
      const results = await this.ocrCall(observation.screenshot);
      const match = this.findBestMatch(targetText, results);

      if (!match) {
        return { strategy: 'textual', x: 0, y: 0, confidence: 0, elementDescription: `Text "${targetText}" not found` };
      }

      return {
        strategy: 'textual',
        x: Math.round(match.bounds.x + match.bounds.width / 2),
        y: Math.round(match.bounds.y + match.bounds.height / 2),
        confidence: match.confidence,
        elementDescription: match.text,
      };
    } catch {
      return { strategy: 'textual', x: 0, y: 0, confidence: 0, elementDescription: 'OCR failed' };
    }
  }

  private findBestMatch(target: string, results: OCRResult[]): OCRResult | undefined {
    const targetLower = target.toLowerCase();

    const exact = results.find((r) => r.text.toLowerCase() === targetLower);
    if (exact) return exact;

    const contains = results.find((r) => r.text.toLowerCase().includes(targetLower));
    if (contains) return contains;

    const fuzzy = results.find((r) => targetLower.includes(r.text.toLowerCase()) && r.text.length > 2);
    return fuzzy;
  }
}
