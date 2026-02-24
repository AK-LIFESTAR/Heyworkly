import type { ErrorClass, RetryPolicy } from '@heyworkly/core';

export class RetryEngine {
  private policy: RetryPolicy;

  constructor(policy: RetryPolicy) {
    this.policy = policy;
  }

  async execute<T>(fn: () => Promise<T>, errorClass: ErrorClass): Promise<T> {
    const maxRetries = this.policy.maxRetries[errorClass];
    let lastError: Error | undefined;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;
        if (attempt < maxRetries) {
          const delay = Math.min(
            this.policy.backoffBaseMs * Math.pow(2, attempt) +
              (this.policy.jitterEnabled ? Math.random() * this.policy.backoffBaseMs : 0),
            this.policy.backoffMaxMs,
          );
          await new Promise((r) => setTimeout(r, delay));
        }
      }
    }
    throw lastError;
  }
}
