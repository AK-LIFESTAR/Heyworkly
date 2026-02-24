import type { PromptSection } from '../types.js';
import type { SkillMetadata } from '@heyworkly/core';

export interface ActiveSkillInfo {
  name: string;
  instructions: string;
  operators: string[];
  parameters: Record<string, unknown>;
}

export function renderSkills(
  skills: SkillMetadata[],
  activeSkill?: ActiveSkillInfo,
): PromptSection {
  const parts: string[] = [];

  if (activeSkill) {
    parts.push(`## Active Skill: ${activeSkill.name}\n`);
    parts.push(activeSkill.instructions);

    if (Object.keys(activeSkill.parameters).length > 0) {
      parts.push('\n### Resolved Parameters');
      for (const [key, value] of Object.entries(activeSkill.parameters)) {
        parts.push(`- **${key}**: ${JSON.stringify(value)}`);
      }
    }

    if (activeSkill.operators.length > 0) {
      parts.push(`\n### Required Operators: ${activeSkill.operators.join(', ')}`);
    }

    parts.push('\n---\n');
  }

  if (skills.length === 0) {
    parts.push('No skills are currently installed. You can still perform tasks using your available operators and tools.');
    return buildSection(parts);
  }

  parts.push(`## Available Skills (${skills.length} installed)\n`);
  parts.push('Skills provide domain-specific guidance. When a user task matches a skill, its full instructions will be loaded automatically.\n');

  const byCategory = new Map<string, SkillMetadata[]>();
  for (const s of skills) {
    const cat = s.category || 'general';
    if (!byCategory.has(cat)) byCategory.set(cat, []);
    byCategory.get(cat)!.push(s);
  }

  for (const [category, catSkills] of byCategory) {
    parts.push(`**${category}**`);
    for (const s of catSkills) {
      parts.push(`- ${s.name}: ${s.description}`);
    }
    parts.push('');
  }

  parts.push('To use a skill, incorporate its approach into your plan. Skills are guidance, not rigid scripts — adapt based on available tools and context.');

  return buildSection(parts);
}

function buildSection(parts: string[]): PromptSection {
  return {
    id: 'skills',
    title: 'Skills Context',
    priority: 5,
    modes: ['full', 'planning'],
    content: parts.join('\n'),
  };
}
