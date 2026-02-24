import type { A11yNode } from './types.js';

export class A11yExtractor {
  flatten(tree: A11yNode, maxDepth = 5): A11yNode[] {
    const result: A11yNode[] = [];
    this.walk(tree, result, 0, maxDepth);
    return result;
  }

  toPromptFormat(tree: A11yNode, maxDepth = 4): string {
    return this.formatNode(tree, 0, maxDepth);
  }

  findByRole(tree: A11yNode, role: string): A11yNode[] {
    const results: A11yNode[] = [];
    this.walkFind(tree, role, results);
    return results;
  }

  private walk(node: A11yNode, result: A11yNode[], depth: number, maxDepth: number): void {
    if (depth > maxDepth) return;
    result.push(node);
    for (const child of node.children) {
      this.walk(child, result, depth + 1, maxDepth);
    }
  }

  private walkFind(node: A11yNode, role: string, results: A11yNode[]): void {
    if (node.role === role) results.push(node);
    for (const child of node.children) {
      this.walkFind(child, role, results);
    }
  }

  private formatNode(node: A11yNode, indent: number, maxDepth: number): string {
    if (indent > maxDepth) return '';
    const prefix = '  '.repeat(indent);
    let line = `${prefix}[${node.role}] "${node.name}"`;
    if (node.value) line += ` value="${node.value}"`;
    const lines = [line];
    for (const child of node.children) {
      const childStr = this.formatNode(child, indent + 1, maxDepth);
      if (childStr) lines.push(childStr);
    }
    return lines.join('\n');
  }
}
