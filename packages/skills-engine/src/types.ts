export interface SkillParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array';
  description?: string;
  default?: unknown;
  required?: boolean;
}

export interface ParsedSkill {
  name: string;
  description: string;
  version: string;
  author: string;
  category: string;
  tags: string[];
  operators: string[];
  mcpServers: string[];
  securityTier: 0 | 1 | 2 | 3;
  triggers: string[];
  parameters: SkillParameter[];
  successRate?: string;
  instructions: string;
  filePath: string;
  source: 'bundled' | 'user' | 'marketplace';
  enabled: boolean;
}

export interface SkillSearchOptions {
  category?: string;
  operator?: string;
  query?: string;
  source?: 'bundled' | 'user' | 'marketplace';
}
