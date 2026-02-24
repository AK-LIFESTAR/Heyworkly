export interface PlanStepForReview {
  description: string;
  operator: string;
  tool: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface SupervisionRequest {
  userIntent: string;
  plan: PlanStepForReview[];
  executorModel: string;
}

export interface SupervisionResult {
  approved: boolean;
  shouldEscalate: boolean;
  reasoning: string;
  sideEffects: string[];
}

type ModelCallFn = (request: { model: string; prompt: string }) => Promise<{
  intentMatch: boolean;
  sideEffects: string[];
  verificationValid: boolean;
  shouldEscalate: boolean;
  reasoning: string;
}>;

const DIVERSITY_MAP: Record<string, string> = {
  claude: 'openai/gpt-4o',
  gpt: 'anthropic/claude-sonnet-4-6',
  gemini: 'anthropic/claude-sonnet-4-6',
};

export class AISupervisor {
  constructor(private modelCall: ModelCallFn) {}

  async review(request: SupervisionRequest): Promise<SupervisionResult> {
    const supervisorModel = this.selectDiverseModel(request.executorModel);
    const prompt = this.buildPrompt(request);
    const response = await this.modelCall({ model: supervisorModel, prompt });
    const approved = response.intentMatch && response.sideEffects.length === 0 && !response.shouldEscalate;
    return { approved, shouldEscalate: response.shouldEscalate, reasoning: response.reasoning, sideEffects: response.sideEffects };
  }

  private selectDiverseModel(executorModel: string): string {
    const family = Object.keys(DIVERSITY_MAP).find((f) => executorModel.includes(f));
    return family ? DIVERSITY_MAP[family] : 'openai/gpt-4o';
  }

  private buildPrompt(request: SupervisionRequest): string {
    return `You are an AI supervisor reviewing an agent plan.\n\nUSER INTENT: ${request.userIntent}\n\nPLAN:\n${request.plan.map((s, i) => `${i + 1}. [${s.riskLevel}] ${s.description} (${s.operator}:${s.tool})`).join('\n')}\n\nRespond JSON: { intentMatch, sideEffects[], verificationValid, shouldEscalate, reasoning }`;
  }
}
