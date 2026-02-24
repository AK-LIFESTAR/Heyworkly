import type { VerificationResult } from '@heyworkly/core';

export interface CorrectionResult {
  canRetry: boolean;
  unrecoverable: boolean;
  correctedParams?: Record<string, unknown>;
  critique: string;
  insight: string;
}

export class SelfCorrector {
  async correct(
    step: { id: string; description: string; params: Record<string, unknown>; retryCount?: number },
    result: unknown,
    verification: VerificationResult,
    generateCritique: (prompt: string) => Promise<string>,
  ): Promise<CorrectionResult> {
    const critiquePrompt = [
      `Step "${step.description}" failed verification.`,
      `Verification details: ${verification.details}`,
      `Confidence: ${verification.confidence}`,
      `Result: ${JSON.stringify(result)}`,
      `What went wrong and what should be done differently?`,
    ].join('\n');

    const critique = await generateCritique(critiquePrompt);
    const maxRetries = 3;
    const canRetry = (step.retryCount ?? 0) < maxRetries && !verification.details.includes('permanent');

    return {
      canRetry,
      unrecoverable: !canRetry && verification.confidence < 0.2,
      correctedParams: canRetry ? step.params : undefined,
      critique,
      insight: `Failed at "${step.description}": ${critique}`,
    };
  }
}
