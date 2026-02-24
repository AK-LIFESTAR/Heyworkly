export interface StrategyRule {
  match: string;
  action: string;
  destination: string;
}

export interface RuleBasedConfig {
  rules: StrategyRule[];
}

export interface StrategyResult {
  actions: Array<{ file: string; action: string; destination: string }>;
  unmatched: string[];
}

export interface StrategySummary {
  id: string;
  type: 'hard_coded' | 'rule_based';
  description: string;
}

export class RuleBasedStrategy {
  readonly type = 'rule_based' as const;

  constructor(readonly id: string, private config: RuleBasedConfig) {}

  async execute(input: { files: string[] }): Promise<StrategyResult> {
    const actions: StrategyResult['actions'] = [];
    const unmatched: string[] = [];

    for (const file of input.files) {
      const rule = this.config.rules.find((r) => {
        const ext = r.match.replace('*', '');
        return file.endsWith(ext);
      });
      if (rule) {
        actions.push({ file, action: rule.action, destination: rule.destination });
      } else {
        unmatched.push(file);
      }
    }

    return { actions, unmatched };
  }

  toSummary(): StrategySummary {
    return { id: this.id, type: 'rule_based', description: 'Deterministic rule-based execution (99%+ accuracy)' };
  }
}

export class ExecutionStrategyRegistry {
  private strategies = new Map<string, RuleBasedStrategy>();
  private hardcoded = new Map<string, (...args: unknown[]) => unknown>();

  register(strategy: RuleBasedStrategy): void {
    this.strategies.set(strategy.id, strategy);
  }

  get(id: string): RuleBasedStrategy | undefined {
    return this.strategies.get(id);
  }

  registerHardcoded(id: string, fn: (...args: unknown[]) => unknown): void {
    this.hardcoded.set(id, fn);
  }

  getHardcoded(id: string): ((...args: unknown[]) => unknown) | undefined {
    return this.hardcoded.get(id);
  }

  listForLLM(): StrategySummary[] {
    return Array.from(this.strategies.values()).map((s) => s.toSummary());
  }
}
