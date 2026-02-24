import type { OperatorResult } from '@heyworkly/core';
import type { ScreenObservation, ActionCommand } from './types.js';
import { GroundingExpertRouter, type GroundingRouterConfig, type GroundingStrategy } from './grounding/router.js';
import { ActionExecutor, type NativeActionFn } from './action-executor.js';
import { ScreenshotDiffer } from './screenshot-differ.js';

export interface ComputerOperatorConfig extends GroundingRouterConfig {
  nativeAction?: NativeActionFn;
  captureScreenshot?: () => Promise<ScreenObservation>;
}

export class ComputerOperator {
  private router: GroundingExpertRouter;
  private executor: ActionExecutor;
  private differ = new ScreenshotDiffer();
  private captureScreenshot: (() => Promise<ScreenObservation>) | null;

  constructor(config: ComputerOperatorConfig = {}) {
    this.router = new GroundingExpertRouter(config);
    this.executor = new ActionExecutor(config.nativeAction);
    this.captureScreenshot = config.captureScreenshot ?? null;
  }

  async clickElement(
    description: string,
    strategy: GroundingStrategy = 'auto',
    button: 'left' | 'right' | 'double' = 'left',
  ): Promise<OperatorResult> {
    const start = Date.now();
    const observation = await this.getObservation();
    if (!observation) {
      return { success: false, error: 'Cannot capture screenshot', durationMs: Date.now() - start };
    }

    const grounding = await this.router.route(description, observation, strategy);
    if (grounding.confidence < 0.3) {
      return { success: false, error: `Low confidence grounding (${grounding.confidence}) for "${description}"`, durationMs: Date.now() - start };
    }

    const result = await this.executor.click(grounding.x, grounding.y, button);
    return { ...result, data: { ...result.data as object, grounding }, durationMs: Date.now() - start };
  }

  async typeText(text: string): Promise<OperatorResult> {
    return this.executor.type(text);
  }

  async pressKeys(keys: string): Promise<OperatorResult> {
    return this.executor.keypress(keys);
  }

  async screenshot(): Promise<OperatorResult> {
    const start = Date.now();
    const obs = await this.getObservation();
    if (!obs) return { success: false, error: 'No screenshot capture configured', durationMs: Date.now() - start };
    return { success: true, data: obs, screenshot: obs.screenshot, durationMs: Date.now() - start };
  }

  async verifyAction(beforeScreenshot: string, afterScreenshot: string): Promise<{ changed: boolean; changePercentage: number }> {
    return this.differ.diff(beforeScreenshot, afterScreenshot);
  }

  getRouter(): GroundingExpertRouter {
    return this.router;
  }

  getDiffer(): ScreenshotDiffer {
    return this.differ;
  }

  private async getObservation(): Promise<ScreenObservation | null> {
    if (!this.captureScreenshot) {
      return { screenshot: '', width: 1920, height: 1080, timestamp: Date.now() };
    }
    return this.captureScreenshot();
  }
}
