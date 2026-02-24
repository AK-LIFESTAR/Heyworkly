import type { ScreenDiffResult } from './types.js';

export class ScreenshotDiffer {
  diff(before: string, after: string): ScreenDiffResult {
    if (!before || !after) {
      return { changed: true, changePercentage: 100, changedRegions: [] };
    }

    if (before === after) {
      return { changed: false, changePercentage: 0, changedRegions: [] };
    }

    const similarity = this.computeStringSimilarity(before, after);
    const changePercentage = Math.round((1 - similarity) * 100);

    return {
      changed: changePercentage > 1,
      changePercentage,
      changedRegions: changePercentage > 1 ? [{ x: 0, y: 0, width: 100, height: 100 }] : [],
    };
  }

  hasExpectedChange(before: string, after: string, minChange = 1, maxChange = 80): boolean {
    const result = this.diff(before, after);
    return result.changed && result.changePercentage >= minChange && result.changePercentage <= maxChange;
  }

  private computeStringSimilarity(a: string, b: string): number {
    if (a === b) return 1;
    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0) return 1;

    let matches = 0;
    const checkLen = Math.min(a.length, b.length, 1000);
    for (let i = 0; i < checkLen; i++) {
      if (a[i] === b[i]) matches++;
    }
    return matches / checkLen;
  }
}
