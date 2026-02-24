export interface SagaStepRecord {
  stepId: string;
  action: string;
  params: Record<string, unknown>;
  compensation?: () => Promise<void>;
}

export class SagaManager {
  completedSteps: SagaStepRecord[] = [];
  private compensationErrors: Error[] = [];

  record(stepId: string, action: string, params: Record<string, unknown>): void {
    this.completedSteps.push({ stepId, action, params });
  }

  setCompensation(stepId: string, compensation: () => Promise<void>): void {
    const step = this.completedSteps.find((s) => s.stepId === stepId);
    if (step) step.compensation = compensation;
  }

  async compensate(): Promise<void> {
    for (const step of [...this.completedSteps].reverse()) {
      if (step.compensation) {
        try {
          await step.compensation();
        } catch (error) {
          this.compensationErrors.push(error as Error);
        }
      }
    }
  }

  getCompensationErrors(): Error[] {
    return [...this.compensationErrors];
  }

  reset(): void {
    this.completedSteps = [];
    this.compensationErrors = [];
  }
}
