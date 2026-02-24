import * as fs from 'fs/promises';
import * as path from 'path';
import { SkillParser } from './skill-parser.js';
import type { ParsedSkill } from './types.js';

export class SkillLoader {
  private parser = new SkillParser();

  async loadFromDirectory(dirPath: string, source: 'bundled' | 'user' | 'marketplace'): Promise<ParsedSkill[]> {
    const skills: ParsedSkill[] = [];

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const skillMdPath = path.join(dirPath, entry.name, 'SKILL.md');

        try {
          const content = await fs.readFile(skillMdPath, 'utf-8');
          const skill = this.parser.parse(content, skillMdPath, source);
          skills.push(skill);
        } catch {
          // Skip directories without valid SKILL.md
        }
      }
    } catch {
      // Directory doesn't exist yet
    }

    return skills;
  }

  async loadFromFile(filePath: string, source: 'bundled' | 'user' | 'marketplace'): Promise<ParsedSkill> {
    const content = await fs.readFile(filePath, 'utf-8');
    return this.parser.parse(content, filePath, source);
  }

  getParser(): SkillParser {
    return this.parser;
  }
}
