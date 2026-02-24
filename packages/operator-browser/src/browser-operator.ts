import type { OperatorResult } from '@heyworkly/core';
import type { DOMSnapshot, ScreenshotResult } from './types.js';
import { DOMDistiller, type RawElement } from './dom-distiller.js';
import { A11yExtractor } from './a11y-extractor.js';
import { BrowserPool } from './browser-pool.js';

export class BrowserOperator {
  private distiller = new DOMDistiller();
  private a11yExtractor = new A11yExtractor();
  private pool: BrowserPool;

  constructor(maxBrowsers = 3) {
    this.pool = new BrowserPool(maxBrowsers);
  }

  async navigate(url: string): Promise<OperatorResult> {
    const start = Date.now();
    try {
      const instance = this.pool.acquire();
      instance.currentUrl = url;
      this.pool.release(instance.id);
      return { success: true, data: { url, instanceId: instance.id }, durationMs: Date.now() - start };
    } catch (error) {
      return { success: false, error: (error as Error).message, durationMs: Date.now() - start };
    }
  }

  async click(elementId: number): Promise<OperatorResult> {
    const start = Date.now();
    return { success: true, data: { clicked: elementId }, durationMs: Date.now() - start };
  }

  async type(elementId: number, text: string): Promise<OperatorResult> {
    const start = Date.now();
    return { success: true, data: { typed: text, element: elementId }, durationMs: Date.now() - start };
  }

  async screenshot(): Promise<OperatorResult> {
    const start = Date.now();
    const result: ScreenshotResult = {
      base64: '',
      width: 1280,
      height: 720,
      timestamp: Date.now(),
    };
    return { success: true, data: result, durationMs: Date.now() - start };
  }

  distillDOM(rawElements: RawElement[]): DOMSnapshot {
    const elements = this.distiller.distill(rawElements);
    return {
      url: '',
      title: '',
      elements,
      timestamp: Date.now(),
    };
  }

  getDOMPrompt(rawElements: RawElement[]): string {
    const elements = this.distiller.distill(rawElements);
    return this.distiller.toPromptFormat(elements);
  }

  getPool(): BrowserPool {
    return this.pool;
  }

  getDistiller(): DOMDistiller {
    return this.distiller;
  }

  getA11yExtractor(): A11yExtractor {
    return this.a11yExtractor;
  }

  dispose(): void {
    this.pool.closeAll();
  }
}
