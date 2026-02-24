import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SkillMarketplace } from '../marketplace.js';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

describe('SkillMarketplace', () => {
  let marketplace: SkillMarketplace;
  let tmpDir: string;
  let installDir: string;
  let catalogPath: string;

  const testCatalog = [
    {
      id: 'slack-automation',
      name: 'Slack Automation',
      description: 'Automate Slack messaging',
      author: 'HeyWorkly',
      version: '1.0.0',
      category: 'Communication',
      tags: ['slack', 'messaging'],
      downloads: 2000,
      rating: 4.8,
    },
    {
      id: 'github-automation',
      name: 'GitHub Automation',
      description: 'Automate GitHub repos and PRs',
      author: 'HeyWorkly',
      version: '1.0.0',
      category: 'Code & DevOps',
      tags: ['github', 'devops'],
      downloads: 3000,
      rating: 4.9,
    },
    {
      id: 'gmail-automation',
      name: 'Gmail Automation',
      description: 'Automate Gmail email',
      author: 'HeyWorkly',
      version: '1.2.0',
      category: 'Email',
      tags: ['gmail', 'email'],
      downloads: 1500,
      rating: 4.7,
    },
  ];

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'marketplace-test-'));
    installDir = path.join(tmpDir, 'installed');
    catalogPath = path.join(tmpDir, 'marketplace.json');

    fs.mkdirSync(installDir, { recursive: true });
    fs.writeFileSync(catalogPath, JSON.stringify(testCatalog));

    marketplace = new SkillMarketplace(installDir, catalogPath);
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('loads catalog from JSON file', async () => {
    await marketplace.loadCatalog();
    const all = marketplace.browse();
    expect(all).toHaveLength(3);
  });

  it('browses by category', async () => {
    await marketplace.loadCatalog();
    const comm = marketplace.browse('Communication');
    expect(comm).toHaveLength(1);
    expect(comm[0].id).toBe('slack-automation');
  });

  it('searches by query', async () => {
    await marketplace.loadCatalog();
    const results = marketplace.browse(undefined, 'github');
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe('github-automation');
  });

  it('searches by tag', async () => {
    await marketplace.loadCatalog();
    const results = marketplace.browse(undefined, 'email');
    expect(results.length).toBeGreaterThanOrEqual(1);
  });

  it('returns categories', async () => {
    await marketplace.loadCatalog();
    const cats = marketplace.getCategories();
    expect(cats).toContain('Communication');
    expect(cats).toContain('Code & DevOps');
    expect(cats).toContain('Email');
  });

  it('returns details for a skill', async () => {
    await marketplace.loadCatalog();
    const detail = marketplace.getDetails('slack-automation');
    expect(detail).toBeDefined();
    expect(detail!.name).toBe('Slack Automation');
  });

  it('installs a skill', async () => {
    await marketplace.loadCatalog();
    const success = await marketplace.install('slack-automation');
    expect(success).toBe(true);
    expect(marketplace.isInstalled('slack-automation')).toBe(true);

    const skillDir = path.join(installDir, 'slack-automation');
    expect(fs.existsSync(path.join(skillDir, 'SKILL.md'))).toBe(true);
    expect(fs.existsSync(path.join(skillDir, 'meta.json'))).toBe(true);
  });

  it('uninstalls a skill', async () => {
    await marketplace.loadCatalog();
    await marketplace.install('slack-automation');
    const success = await marketplace.uninstall('slack-automation');
    expect(success).toBe(true);
    expect(marketplace.isInstalled('slack-automation')).toBe(false);
  });

  it('returns installed skills', async () => {
    await marketplace.loadCatalog();
    await marketplace.install('slack-automation');
    await marketplace.install('github-automation');

    const installed = marketplace.getInstalledSkills();
    expect(installed).toHaveLength(2);
  });

  it('checks for updates', async () => {
    await marketplace.loadCatalog();
    await marketplace.install('gmail-automation');

    const skillDir = path.join(installDir, 'gmail-automation');
    const meta = JSON.parse(fs.readFileSync(path.join(skillDir, 'meta.json'), 'utf-8'));
    meta.installedVersion = '1.0.0';
    fs.writeFileSync(path.join(skillDir, 'meta.json'), JSON.stringify(meta));

    await marketplace.loadCatalog();
    const updates = marketplace.checkUpdates();
    expect(updates).toHaveLength(1);
    expect(updates[0].id).toBe('gmail-automation');
    expect(updates[0].current).toBe('1.0.0');
    expect(updates[0].available).toBe('1.2.0');
  });

  it('returns false when installing nonexistent skill', async () => {
    await marketplace.loadCatalog();
    const success = await marketplace.install('nonexistent-skill');
    expect(success).toBe(false);
  });

  it('sorts browse results by downloads descending', async () => {
    await marketplace.loadCatalog();
    const all = marketplace.browse();
    for (let i = 0; i < all.length - 1; i++) {
      expect(all[i].downloads).toBeGreaterThanOrEqual(all[i + 1].downloads);
    }
  });
});
