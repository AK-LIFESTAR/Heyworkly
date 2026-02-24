import { exec, spawn } from 'child_process';
import type { OperatorResult } from '@heyworkly/core';
import { CommandValidator } from './command-validator.js';

export interface ShellOptions {
  cwd?: string;
  timeout?: number;
  maxOutputSize?: number;
}

const DEFAULT_TIMEOUT = 30_000;
const DEFAULT_MAX_OUTPUT = 1_048_576;

export class ShellOperator {
  private validator: CommandValidator;

  constructor(
    allowedCommands: string[] = [],
    blockedCommands: string[] = ['rm', 'sudo', 'chmod', 'chown', 'mkfs', 'dd', 'format'],
  ) {
    this.validator = new CommandValidator(allowedCommands, blockedCommands);
  }

  async execute(command: string, options: ShellOptions = {}): Promise<OperatorResult> {
    const start = Date.now();
    const timeout = options.timeout ?? DEFAULT_TIMEOUT;
    const maxOutput = options.maxOutputSize ?? DEFAULT_MAX_OUTPUT;

    const validation = this.validator.validate(command);
    if (!validation.allowed) {
      return {
        success: false,
        error: `Command blocked: ${validation.reason}`,
        durationMs: Date.now() - start,
      };
    }

    return new Promise((resolve) => {
      const proc = exec(
        command,
        {
          cwd: options.cwd,
          timeout,
          maxBuffer: maxOutput,
          env: { ...process.env, PATH: process.env.PATH },
        },
        (error, stdout, stderr) => {
          const durationMs = Date.now() - start;
          if (error) {
            resolve({
              success: false,
              error: error.message,
              data: { stdout: stdout?.slice(0, maxOutput), stderr: stderr?.slice(0, maxOutput), code: error.code },
              durationMs,
            });
          } else {
            resolve({
              success: true,
              data: { stdout: stdout.slice(0, maxOutput), stderr: stderr.slice(0, maxOutput) },
              durationMs,
            });
          }
        },
      );
    });
  }

  getValidator(): CommandValidator {
    return this.validator;
  }
}
