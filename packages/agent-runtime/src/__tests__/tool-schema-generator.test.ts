import { describe, it, expect } from 'vitest';
import { ToolSchemaGenerator } from '../tool-schema-generator.js';
import type { ToolDefinition } from '../tool-router.js';

describe('ToolSchemaGenerator', () => {
  const gen = new ToolSchemaGenerator(30);

  const sampleTools: ToolDefinition[] = [
    { name: 'read_file', description: 'Read file contents', operator: 'filesystem', inputSchema: { filePath: 'string' }, readOnly: true, riskLevel: 'low', cacheable: true },
    { name: 'write_file', description: 'Write to a file', operator: 'filesystem', inputSchema: { filePath: 'string', content: 'string' }, readOnly: false, riskLevel: 'medium', cacheable: false },
    { name: 'execute_command', description: 'Run a shell command', operator: 'shell', inputSchema: { command: 'string' }, readOnly: false, riskLevel: 'high', cacheable: false },
  ];

  it('should generate OpenAI-compatible schemas from ToolDefinitions', () => {
    const schemas = gen.generate(sampleTools);
    expect(schemas).toHaveLength(3);
    expect(schemas[0].type).toBe('function');
    expect(schemas[0].function.name).toBe('read_file');
    expect(schemas[0].function.description).toContain('[read-only]');
    expect(schemas[0].function.parameters).toHaveProperty('type', 'object');
    expect(schemas[0].function.parameters).toHaveProperty('properties');
  });

  it('should include risk level for high-risk tools', () => {
    const schemas = gen.generate(sampleTools);
    const shellSchema = schemas.find((s) => s.function.name === 'execute_command');
    expect(shellSchema?.function.description).toContain('[risk: high');
  });

  it('should not include risk tag for low-risk tools', () => {
    const schemas = gen.generate(sampleTools);
    const readSchema = schemas.find((s) => s.function.name === 'read_file');
    expect(readSchema?.function.description).not.toContain('[risk:');
  });

  it('should cap tools at maxTools limit', () => {
    const limited = new ToolSchemaGenerator(2);
    const schemas = limited.generate(sampleTools);
    expect(schemas).toHaveLength(2);
  });

  it('should generate MCP tool schemas with prefixed names', () => {
    const mcpTools = [
      { name: 'RUBE_SEARCH_TOOLS', description: 'Search Composio tools', serverId: 'composio-rube' },
      { name: 'RUBE_EXECUTE_TOOL', description: 'Execute a Composio tool', serverId: 'composio-rube', inputSchema: { tool_slug: { type: 'string' } } },
    ];
    const schemas = gen.generateFromMCPTools(mcpTools);
    expect(schemas).toHaveLength(2);
    expect(schemas[0].function.name).toBe('mcp__composio-rube__RUBE_SEARCH_TOOLS');
    expect(schemas[0].function.description).toContain('[MCP: composio-rube]');
  });

  it('should combine router and MCP tools', () => {
    const mcpTools = [
      { name: 'RUBE_SEARCH', description: 'Search', serverId: 'rube' },
    ];
    const schemas = gen.generateCombined(sampleTools, mcpTools);
    expect(schemas.length).toBe(4);
    expect(schemas.some((s) => s.function.name.startsWith('mcp__'))).toBe(true);
  });

  it('should parse MCP tool call names', () => {
    const parsed = gen.parseMCPToolCallName('mcp__composio-rube__RUBE_SEARCH_TOOLS');
    expect(parsed).toEqual({ serverId: 'composio-rube', toolName: 'RUBE_SEARCH_TOOLS' });
  });

  it('should return null for non-MCP tool names', () => {
    expect(gen.parseMCPToolCallName('read_file')).toBeNull();
  });

  it('should normalize simple string-type schemas to proper JSON Schema', () => {
    const schemas = gen.generate([sampleTools[0]]);
    const params = schemas[0].function.parameters;
    expect(params).toEqual({
      type: 'object',
      properties: { filePath: { type: 'string' } },
      required: ['filePath'],
    });
  });

  it('should pass through proper JSON Schema objects unchanged', () => {
    const tools: ToolDefinition[] = [{
      name: 'test',
      description: 'test',
      operator: 'filesystem',
      inputSchema: { type: 'object', properties: { a: { type: 'number' } }, required: ['a'] },
      readOnly: true,
      riskLevel: 'low',
      cacheable: false,
    }];
    const schemas = gen.generate(tools);
    expect(schemas[0].function.parameters).toEqual({ type: 'object', properties: { a: { type: 'number' } }, required: ['a'] });
  });
});
