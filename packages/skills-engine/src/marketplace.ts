import { SkillLoader } from './skill-loader.js';
import { SkillRegistry } from './skill-registry.js';
import type { ParsedSkill } from './types.js';
import * as fs from 'fs';
import * as path from 'path';

export interface MarketplaceEntry {
  id: string;
  name: string;
  description: string;
  author: string;
  version: string;
  category: string;
  tags: string[];
  downloads: number;
  rating: number;
  repoUrl?: string;
  installPath?: string;
}

export interface InstalledSkill extends MarketplaceEntry {
  installedAt: number;
  installedVersion: string;
}

export class SkillMarketplace {
  private catalog: MarketplaceEntry[] = [];
  private installed = new Map<string, InstalledSkill>();
  private installDir: string;
  private catalogPath: string;
  private loader: SkillLoader;

  constructor(installDir: string, catalogPath: string) {
    this.installDir = installDir;
    this.catalogPath = catalogPath;
    this.loader = new SkillLoader();
  }

  async loadCatalog(): Promise<void> {
    try {
      if (fs.existsSync(this.catalogPath)) {
        const data = fs.readFileSync(this.catalogPath, 'utf-8');
        this.catalog = JSON.parse(data);
      }
    } catch {
      this.catalog = [];
    }
    this.scanInstalled();
  }

  private scanInstalled(): void {
    this.installed.clear();
    if (!fs.existsSync(this.installDir)) return;

    const dirs = fs.readdirSync(this.installDir, { withFileTypes: true })
      .filter((d) => d.isDirectory());

    for (const dir of dirs) {
      const metaPath = path.join(this.installDir, dir.name, 'meta.json');
      if (fs.existsSync(metaPath)) {
        try {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
          this.installed.set(meta.id, meta);
        } catch { /* corrupt meta */ }
      }
    }
  }

  browse(category?: string, query?: string): MarketplaceEntry[] {
    let results = [...this.catalog];

    if (category) {
      results = results.filter((e) => e.category.toLowerCase() === category.toLowerCase());
    }

    if (query) {
      const q = query.toLowerCase();
      results = results.filter((e) =>
        e.name.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }

    return results.sort((a, b) => b.downloads - a.downloads);
  }

  getCategories(): string[] {
    return [...new Set(this.catalog.map((e) => e.category))].sort();
  }

  getDetails(skillId: string): MarketplaceEntry | undefined {
    return this.catalog.find((e) => e.id === skillId);
  }

  isInstalled(skillId: string): boolean {
    return this.installed.has(skillId);
  }

  getInstalledSkills(): InstalledSkill[] {
    return [...this.installed.values()];
  }

  async install(skillId: string): Promise<boolean> {
    const entry = this.catalog.find((e) => e.id === skillId);
    if (!entry) return false;

    const skillDir = path.join(this.installDir, entry.id);
    if (!fs.existsSync(skillDir)) {
      fs.mkdirSync(skillDir, { recursive: true });
    }

    const skillContent = this.generateSkillContent(entry);
    fs.writeFileSync(path.join(skillDir, 'SKILL.md'), skillContent, 'utf-8');

    const meta: InstalledSkill = {
      ...entry,
      installedAt: Date.now(),
      installedVersion: entry.version,
    };
    fs.writeFileSync(path.join(skillDir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf-8');

    this.installed.set(skillId, meta);
    return true;
  }

  async uninstall(skillId: string): Promise<boolean> {
    const skillDir = path.join(this.installDir, skillId);
    if (fs.existsSync(skillDir)) {
      fs.rmSync(skillDir, { recursive: true, force: true });
    }
    this.installed.delete(skillId);
    return true;
  }

  checkUpdates(): Array<{ id: string; current: string; available: string }> {
    const updates: Array<{ id: string; current: string; available: string }> = [];
    for (const [id, installed] of this.installed) {
      const entry = this.catalog.find((e) => e.id === id);
      if (entry && entry.version !== installed.installedVersion) {
        updates.push({ id, current: installed.installedVersion, available: entry.version });
      }
    }
    return updates;
  }

  async loadInstalledIntoRegistry(registry: SkillRegistry): Promise<number> {
    let count = 0;
    for (const [_id, meta] of this.installed) {
      const skillDir = path.join(this.installDir, meta.id);
      const skillPath = path.join(skillDir, 'SKILL.md');
      if (fs.existsSync(skillPath)) {
        try {
          const skills = await this.loader.loadFromDirectory(skillDir, 'marketplace');
          for (const skill of skills) {
            registry.register(skill);
            count++;
          }
        } catch { /* skip corrupt skills */ }
      }
    }
    return count;
  }

  private generateSkillContent(entry: MarketplaceEntry): string {
    return `# ${entry.name}

${entry.description}

## Category
${entry.category}

## Tags
${entry.tags.join(', ')}

## Author
${entry.author}

## Version
${entry.version}

## Instructions

Use the appropriate tools for ${entry.name.toLowerCase()} automation.
Refer to the connected MCP servers and available tools for ${entry.category} operations.
`;
  }
}
