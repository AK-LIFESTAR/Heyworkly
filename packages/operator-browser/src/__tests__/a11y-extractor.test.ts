import { describe, it, expect } from 'vitest';
import { A11yExtractor } from '../a11y-extractor.js';
import type { A11yNode } from '../types.js';

describe('A11yExtractor', () => {
  const tree: A11yNode = {
    role: 'document',
    name: 'Page',
    children: [
      {
        role: 'navigation',
        name: 'Main Nav',
        children: [
          { role: 'link', name: 'Home', children: [] },
          { role: 'link', name: 'About', children: [] },
        ],
      },
      {
        role: 'main',
        name: 'Content',
        children: [
          { role: 'heading', name: 'Welcome', children: [] },
          { role: 'button', name: 'Sign Up', children: [] },
        ],
      },
    ],
  };

  it('should flatten the tree', () => {
    const extractor = new A11yExtractor();
    const nodes = extractor.flatten(tree);
    expect(nodes.length).toBe(7);
  });

  it('should find nodes by role', () => {
    const extractor = new A11yExtractor();
    const links = extractor.findByRole(tree, 'link');
    expect(links).toHaveLength(2);
    expect(links[0].name).toBe('Home');
  });

  it('should format as prompt text', () => {
    const extractor = new A11yExtractor();
    const text = extractor.toPromptFormat(tree);
    expect(text).toContain('[document]');
    expect(text).toContain('[navigation]');
    expect(text).toContain('"Home"');
    expect(text).toContain('[button]');
  });

  it('should respect max depth', () => {
    const extractor = new A11yExtractor();
    const shallow = extractor.flatten(tree, 1);
    expect(shallow.length).toBeLessThan(7);
  });
});
