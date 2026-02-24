import type { VerificationResult } from '@heyworkly/core';

export type VerifyMethod = 'screenshot-diff' | 'api-response' | 'file-check' | 'multi-model' | 'schema' | 'none';

export interface VerifierConfig {
  defaultMethod: VerifyMethod;
  confidenceThreshold: number;
}

type LLMVerifyCall = (prompt: string) => Promise<{ passed: boolean; confidence: number; details: string }>;

export class Verifier {
  private config: VerifierConfig;

  constructor(config: VerifierConfig = { defaultMethod: 'schema', confidenceThreshold: 0.7 }) {
    this.config = config;
  }

  async verify(
    stepDescription: string,
    result: unknown,
    method: VerifyMethod,
    llmVerify?: LLMVerifyCall,
  ): Promise<VerificationResult> {
    switch (method) {
      case 'schema':
        return this.verifySchema(stepDescription, result);
      case 'file-check':
        return this.verifyFileCheck(result);
      case 'multi-model':
        if (llmVerify) return this.verifyMultiModel(stepDescription, result, llmVerify);
        return this.verifySchema(stepDescription, result);
      case 'api-response':
        return this.verifyApiResponse(result);
      case 'none':
        return { passed: true, confidence: 1.0, method: 'schema', details: 'Verification skipped' };
      default:
        return this.verifySchema(stepDescription, result);
    }
  }

  private verifySchema(stepDescription: string, result: unknown): VerificationResult {
    if (result === null || result === undefined) {
      return { passed: false, confidence: 0.9, method: 'schema', details: 'Result is null/undefined' };
    }

    if (typeof result === 'object' && result !== null && 'success' in result) {
      const opResult = result as { success: boolean; error?: string };
      return {
        passed: opResult.success,
        confidence: 0.95,
        method: 'schema',
        details: opResult.success ? 'Operation returned success' : `Operation failed: ${opResult.error ?? 'unknown'}`,
      };
    }

    if (typeof result === 'string' && result.length > 0) {
      return { passed: true, confidence: 0.7, method: 'schema', details: 'Non-empty string result' };
    }

    return { passed: true, confidence: 0.5, method: 'schema', details: `Result type: ${typeof result}` };
  }

  private verifyFileCheck(result: unknown): VerificationResult {
    if (typeof result === 'object' && result !== null && 'success' in result) {
      const opResult = result as { success: boolean; data?: unknown };
      return {
        passed: opResult.success,
        confidence: 0.95,
        method: 'file-check',
        details: opResult.success ? 'File operation verified' : 'File operation failed',
      };
    }
    return { passed: false, confidence: 0.3, method: 'file-check', details: 'Cannot verify: unexpected result format' };
  }

  private async verifyMultiModel(
    stepDescription: string,
    result: unknown,
    llmVerify: LLMVerifyCall,
  ): Promise<VerificationResult> {
    const prompt = `Verify this step result:\nStep: ${stepDescription}\nResult: ${JSON.stringify(result)}\nDid the step complete successfully?`;
    const llmResult = await llmVerify(prompt);
    return {
      passed: llmResult.passed && llmResult.confidence >= this.config.confidenceThreshold,
      confidence: llmResult.confidence,
      method: 'multi-model',
      details: llmResult.details,
    };
  }

  private verifyApiResponse(result: unknown): VerificationResult {
    if (typeof result === 'object' && result !== null) {
      const obj = result as Record<string, unknown>;
      if ('status' in obj) {
        const status = Number(obj.status);
        const passed = status >= 200 && status < 300;
        return { passed, confidence: 0.9, method: 'api-response', details: `HTTP status: ${status}` };
      }
    }
    return { passed: false, confidence: 0.3, method: 'api-response', details: 'No status in response' };
  }
}
