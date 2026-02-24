import type { OperatorType } from '@heyworkly/core';

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  operators: OperatorType[];
  skills: string[];
  securityTier: 0 | 1 | 2 | 3;
  maxConcurrency: number;
  canDelegateFrom?: string[];
}

export interface AgentCapabilityScore {
  agent: AgentConfig;
  score: number;
  matchedOperators: OperatorType[];
  matchedSkills: string[];
}

export class AgentRegistry {
  private agents = new Map<string, AgentConfig>();

  register(config: AgentConfig): void {
    this.agents.set(config.id, config);
  }

  unregister(id: string): void {
    this.agents.delete(id);
  }

  get(id: string): AgentConfig | undefined {
    return this.agents.get(id);
  }

  getAll(): AgentConfig[] {
    return [...this.agents.values()];
  }

  findBestAgent(
    requiredOperators: OperatorType[],
    requiredSkills: string[],
    taskDescription: string,
    excludeIds: string[] = [],
  ): AgentCapabilityScore | null {
    const candidates = this.getAll().filter((a) => !excludeIds.includes(a.id));
    if (candidates.length === 0) return null;

    const scored: AgentCapabilityScore[] = candidates.map((agent) => {
      let score = 0;
      const matchedOperators: OperatorType[] = [];
      const matchedSkills: string[] = [];

      for (const op of requiredOperators) {
        if (agent.operators.includes(op)) {
          matchedOperators.push(op);
          score += 10;
        }
      }

      for (const skill of requiredSkills) {
        const skillLower = skill.toLowerCase();
        if (agent.skills.some((s) => s.toLowerCase().includes(skillLower))) {
          matchedSkills.push(skill);
          score += 15;
        }
      }

      const descLower = taskDescription.toLowerCase();
      const agentDescLower = agent.description.toLowerCase();
      const keywords = descLower.split(/\s+/).filter((w) => w.length > 3);
      for (const kw of keywords) {
        if (agentDescLower.includes(kw)) score += 2;
      }

      if (agent.securityTier >= 2) score += 3;

      return { agent, score, matchedOperators, matchedSkills };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0].score > 0 ? scored[0] : null;
  }

  getDelegationTargets(fromAgentId: string): AgentConfig[] {
    return this.getAll().filter((a) => {
      if (a.id === fromAgentId) return false;
      if (!a.canDelegateFrom) return true;
      return a.canDelegateFrom.includes(fromAgentId);
    });
  }

  clear(): void {
    this.agents.clear();
  }
}
