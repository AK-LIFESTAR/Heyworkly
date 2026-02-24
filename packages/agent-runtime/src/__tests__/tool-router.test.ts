import { describe, it, expect } from 'vitest';
import { ToolRouter, type ToolDefinition } from '../tool-router.js';

const sampleTools: ToolDefinition[] = [
  { name: 'read_file', description: 'Read file contents', operator: 'filesystem', inputSchema: {}, readOnly: true, riskLevel: 'low', cacheable: true, cacheTTL: 30 },
  { name: 'write_file', description: 'Write content to file', operator: 'filesystem', inputSchema: {}, readOnly: false, riskLevel: 'medium', cacheable: false },
  { name: 'list_directory', description: 'List directory contents', operator: 'filesystem', inputSchema: {}, readOnly: true, riskLevel: 'low', cacheable: true, cacheTTL: 30 },
  { name: 'execute_command', description: 'Run a shell command', operator: 'shell', inputSchema: {}, readOnly: false, riskLevel: 'high', cacheable: false },
  { name: 'navigate', description: 'Navigate browser to URL', operator: 'browser', inputSchema: {}, readOnly: false, riskLevel: 'low', cacheable: false },
  { name: 'click_element', description: 'Click a web page element', operator: 'browser', inputSchema: {}, readOnly: false, riskLevel: 'low', cacheable: false },
  { name: 'gmail_send', description: 'Send an email via Gmail', operator: 'mcp', server: 'gmail', inputSchema: {}, readOnly: false, riskLevel: 'medium', cacheable: false },
  { name: 'gmail_list', description: 'List emails from Gmail', operator: 'mcp', server: 'gmail', inputSchema: {}, readOnly: true, riskLevel: 'low', cacheable: true, cacheTTL: 60 },
];

describe('ToolRouter', () => {
  it('should register and retrieve tools', () => {
    const router = new ToolRouter();
    router.registerTools(sampleTools);
    expect(router.getAllTools()).toHaveLength(8);
  });

  it('should filter tools by operator', () => {
    const router = new ToolRouter();
    router.registerTools(sampleTools);
    expect(router.getToolsByOperator('filesystem')).toHaveLength(3);
    expect(router.getToolsByOperator('browser')).toHaveLength(2);
  });

  it('should route relevant tools for file intent', () => {
    const router = new ToolRouter();
    router.registerTools(sampleTools);
    const routed = router.route('read the contents of my files', ['filesystem', 'shell']);
    expect(routed.tools.length).toBeGreaterThan(0);
    expect(routed.tools[0].operator).toBe('filesystem');
  });

  it('should route relevant tools for browser intent', () => {
    const router = new ToolRouter();
    router.registerTools(sampleTools);
    const routed = router.route('browse to google and click the search button', ['browser']);
    expect(routed.tools.length).toBeGreaterThan(0);
    const browserTools = routed.tools.filter((t) => t.operator === 'browser');
    expect(browserTools.length).toBeGreaterThan(0);
  });

  it('should include MCP tools in routing', () => {
    const router = new ToolRouter();
    router.registerTools(sampleTools);
    const routed = router.route('send an email', ['filesystem'], 30);
    const mcpTools = routed.tools.filter((t) => t.operator === 'mcp');
    expect(mcpTools.length).toBeGreaterThan(0);
  });

  it('should respect maxTools limit', () => {
    const router = new ToolRouter();
    router.registerTools(sampleTools);
    const routed = router.route('do something', ['filesystem', 'shell', 'browser'], 3);
    expect(routed.tools.length).toBeLessThanOrEqual(3);
  });
});
