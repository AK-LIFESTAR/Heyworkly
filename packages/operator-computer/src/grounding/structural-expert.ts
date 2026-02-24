import type { GroundingExpertResult } from '../types.js';

export interface A11yElement {
  role: string;
  name: string;
  bounds: { x: number; y: number; width: number; height: number };
  value?: string;
  children?: A11yElement[];
}

export type A11yTreeCall = () => Promise<A11yElement[]>;

export class StructuralExpert {
  constructor(private a11yCall?: A11yTreeCall) {}

  async ground(
    description: string,
    _domSnapshot?: string,
  ): Promise<GroundingExpertResult> {
    if (!this.a11yCall) {
      return { strategy: 'structural', x: 0, y: 0, confidence: 0, elementDescription: 'No a11y tree available' };
    }

    try {
      const elements = await this.a11yCall();
      const match = this.findMatch(description, elements);

      if (!match) {
        return { strategy: 'structural', x: 0, y: 0, confidence: 0, elementDescription: `Element "${description}" not found` };
      }

      return {
        strategy: 'structural',
        x: Math.round(match.bounds.x + match.bounds.width / 2),
        y: Math.round(match.bounds.y + match.bounds.height / 2),
        confidence: 0.85,
        elementDescription: `${match.role}: ${match.name}`,
        selector: `[role="${match.role}"][name="${match.name}"]`,
      };
    } catch {
      return { strategy: 'structural', x: 0, y: 0, confidence: 0, elementDescription: 'A11y tree failed' };
    }
  }

  private findMatch(description: string, elements: A11yElement[]): A11yElement | undefined {
    const descLower = description.toLowerCase();

    for (const el of elements) {
      if (el.name.toLowerCase().includes(descLower) || descLower.includes(el.name.toLowerCase())) {
        return el;
      }
      if (el.children) {
        const child = this.findMatch(description, el.children);
        if (child) return child;
      }
    }
    return undefined;
  }
}
