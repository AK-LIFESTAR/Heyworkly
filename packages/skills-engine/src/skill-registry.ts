import type { ParsedSkill, SkillSearchOptions } from './types.js';

export class SkillRegistry {
  private skills = new Map<string, ParsedSkill>();

  register(skill: ParsedSkill): void {
    this.skills.set(skill.name, skill);
  }

  registerAll(skills: ParsedSkill[]): void {
    for (const skill of skills) this.register(skill);
  }

  get(name: string): ParsedSkill | undefined {
    return this.skills.get(name);
  }

  getAll(): ParsedSkill[] {
    return Array.from(this.skills.values());
  }

  getEnabled(): ParsedSkill[] {
    return this.getAll().filter((s) => s.enabled);
  }

  enable(name: string): void {
    const skill = this.skills.get(name);
    if (skill) skill.enabled = true;
  }

  disable(name: string): void {
    const skill = this.skills.get(name);
    if (skill) skill.enabled = false;
  }

  remove(name: string): void {
    this.skills.delete(name);
  }

  search(options: SkillSearchOptions): ParsedSkill[] {
    let results = this.getAll();

    if (options.category) {
      results = results.filter((s) => s.category === options.category);
    }
    if (options.operator) {
      results = results.filter((s) => s.operators.includes(options.operator!));
    }
    if (options.source) {
      results = results.filter((s) => s.source === options.source);
    }
    if (options.query) {
      const q = options.query.toLowerCase();
      results = results.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }

    return results;
  }

  getCategories(): string[] {
    return [...new Set(this.getAll().map((s) => s.category))];
  }

  size(): number {
    return this.skills.size;
  }
}
