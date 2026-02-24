import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { SkillLoader } from '../skill-loader.js';

describe('SkillLoader', () => {
  let tmpDir: string;
  const loader = new SkillLoader();

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'hw-skills-test-'));
    const skillDir = path.join(tmpDir, 'test-skill');
    await fs.mkdir(skillDir, { recursive: true });
    await fs.writeFile(
      path.join(skillDir, 'SKILL.md'),
      `---
name: test-skill
description: A test skill
version: 1.0.0
author: Test
category: test
---
# Test Skill
Do the test thing.`,
    );
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('should load skills from directory', async () => {
    const skills = await loader.loadFromDirectory(tmpDir, 'user');
    expect(skills).toHaveLength(1);
    expect(skills[0].name).toBe('test-skill');
    expect(skills[0].source).toBe('user');
  });

  it('should load a single skill file', async () => {
    const skill = await loader.loadFromFile(path.join(tmpDir, 'test-skill', 'SKILL.md'), 'bundled');
    expect(skill.name).toBe('test-skill');
  });

  it('should return empty array for non-existent directory', async () => {
    const skills = await loader.loadFromDirectory('/nonexistent', 'bundled');
    expect(skills).toEqual([]);
  });
});
