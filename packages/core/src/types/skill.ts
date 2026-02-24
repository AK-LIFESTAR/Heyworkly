export interface SkillDefinition {
  name: string;
  description: string;
  triggers: string[];
  suggestedTools: string[];
  model: string;
  instructions: string;
  filePath: string;
}

export interface SkillMetadata {
  name: string;
  description: string;
  version: string;
  author: string;
  rating?: number;
  installs?: number;
  category: string;
  tags: string[];
}

export interface SkillStoreEntry extends SkillMetadata {
  id: string;
  price: number;
  installed: boolean;
  source: 'bundled' | 'marketplace' | 'composio' | 'custom';
}
