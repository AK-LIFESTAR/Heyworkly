import type { ActionCommand } from './types.js';
import type { OperatorResult } from '@heyworkly/core';

export type NativeActionFn = (command: ActionCommand) => Promise<void>;

export class ActionExecutor {
  private nativeAction: NativeActionFn | null;

  constructor(nativeAction?: NativeActionFn) {
    this.nativeAction = nativeAction ?? null;
  }

  async execute(command: ActionCommand): Promise<OperatorResult> {
    const start = Date.now();

    if (!this.nativeAction) {
      return {
        success: true,
        data: { action: command.type, simulated: true },
        durationMs: Date.now() - start,
      };
    }

    try {
      await this.nativeAction(command);
      return {
        success: true,
        data: { action: command.type },
        durationMs: Date.now() - start,
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
        durationMs: Date.now() - start,
      };
    }
  }

  async click(x: number, y: number, button: 'left' | 'right' | 'double' = 'left'): Promise<OperatorResult> {
    return this.execute({ type: 'click', x, y, button });
  }

  async type(text: string): Promise<OperatorResult> {
    return this.execute({ type: 'type', text });
  }

  async keypress(keys: string): Promise<OperatorResult> {
    return this.execute({ type: 'keypress', keys });
  }

  async scroll(x: number, y: number, direction: 'up' | 'down'): Promise<OperatorResult> {
    return this.execute({ type: 'scroll', x, y, direction });
  }

  async moveMouse(x: number, y: number): Promise<OperatorResult> {
    return this.execute({ type: 'moveMouse', x, y });
  }
}
