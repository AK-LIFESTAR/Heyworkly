import { describe, it, expect, vi } from 'vitest';
import { OpenRouterClient } from '../openrouter-client.js';

describe('OpenRouterClient - tool calling', () => {
  it('should parse tool_calls from response', async () => {
    const client = new OpenRouterClient('test-key');

    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'resp-1',
        model: 'test-model',
        choices: [
          {
            message: {
              role: 'assistant',
              content: null,
              tool_calls: [
                {
                  id: 'call-1',
                  type: 'function',
                  function: { name: 'read_file', arguments: '{"path":"/tmp/test.txt"}' },
                },
              ],
            },
            finish_reason: 'tool_calls',
          },
        ],
        usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15, cost: 0.001 },
      }),
    });
    global.fetch = mockFetch;

    const response = await client.chat({
      model: 'test',
      messages: [{ role: 'user', content: 'read file' }],
    });
    expect(response.choices[0].message.toolCalls).toHaveLength(1);
    expect(response.choices[0].message.toolCalls![0].function.name).toBe('read_file');
  });

  it('should execute chatWithTools loop', async () => {
    const client = new OpenRouterClient('test-key');
    let callCount = 0;

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'resp-1',
          model: 'test',
          choices: [
            {
              message: {
                role: 'assistant',
                content: null,
                tool_calls: [
                  {
                    id: 'tc-1',
                    type: 'function',
                    function: { name: 'read_file', arguments: '{"path":"test.txt"}' },
                  },
                ],
              },
              finish_reason: 'tool_calls',
            },
          ],
          usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15, cost: 0.001 },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'resp-2',
          model: 'test',
          choices: [
            {
              message: { role: 'assistant', content: 'File contains: hello world' },
              finish_reason: 'stop',
            },
          ],
          usage: { prompt_tokens: 20, completion_tokens: 10, total_tokens: 30, cost: 0.002 },
        }),
      });
    global.fetch = mockFetch;

    const toolExecutor = async (_name: string, _args: Record<string, unknown>) => {
      callCount++;
      return { result: 'hello world', success: true };
    };

    const onToolCall = vi.fn();

    const result = await client.chatWithTools({
      model: 'test',
      messages: [{ role: 'user', content: 'read test.txt' }],
      tools: [
        {
          type: 'function',
          function: {
            name: 'read_file',
            description: 'Read file',
            parameters: { type: 'object', properties: { path: { type: 'string' } } },
          },
        },
      ],
      toolExecutor,
      onToolCall,
    });

    expect(result.reply).toBe('File contains: hello world');
    expect(result.toolCalls).toHaveLength(1);
    expect(result.toolCalls[0].name).toBe('read_file');
    expect(result.toolCalls[0].success).toBe(true);
    expect(result.iterations).toBe(2);
    expect(result.usage.costUsd).toBeCloseTo(0.003);
    expect(callCount).toBe(1);
    expect(onToolCall).toHaveBeenCalledOnce();
  });

  it('should handle tool execution errors gracefully', async () => {
    const client = new OpenRouterClient('test-key');

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'resp-1',
          model: 'test',
          choices: [
            {
              message: {
                role: 'assistant',
                content: null,
                tool_calls: [
                  { id: 'tc-1', type: 'function', function: { name: 'bad_tool', arguments: '{}' } },
                ],
              },
              finish_reason: 'tool_calls',
            },
          ],
          usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15, cost: 0.001 },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 'resp-2',
          model: 'test',
          choices: [
            {
              message: { role: 'assistant', content: 'Tool failed, sorry.' },
              finish_reason: 'stop',
            },
          ],
          usage: { prompt_tokens: 20, completion_tokens: 10, total_tokens: 30, cost: 0.002 },
        }),
      });
    global.fetch = mockFetch;

    const result = await client.chatWithTools({
      model: 'test',
      messages: [{ role: 'user', content: 'do something' }],
      tools: [
        { type: 'function', function: { name: 'bad_tool', description: 'Fails', parameters: {} } },
      ],
      toolExecutor: async () => {
        throw new Error('Boom');
      },
    });

    expect(result.toolCalls[0].success).toBe(false);
    expect(result.toolCalls[0].result).toContain('Error: Boom');
    expect(result.reply).toBe('Tool failed, sorry.');
  });

  it('should cap iterations at maxIterations', async () => {
    const client = new OpenRouterClient('test-key');

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'resp',
        model: 'test',
        choices: [
          {
            message: {
              role: 'assistant',
              content: null,
              tool_calls: [
                { id: 'tc', type: 'function', function: { name: 'loop', arguments: '{}' } },
              ],
            },
            finish_reason: 'tool_calls',
          },
        ],
        usage: { prompt_tokens: 5, completion_tokens: 5, total_tokens: 10, cost: 0.001 },
      }),
    });
    global.fetch = mockFetch;

    const result = await client.chatWithTools({
      model: 'test',
      messages: [{ role: 'user', content: 'loop' }],
      tools: [
        { type: 'function', function: { name: 'loop', description: 'loops', parameters: {} } },
      ],
      toolExecutor: async () => ({ result: 'ok', success: true }),
      maxIterations: 3,
    });

    expect(result.iterations).toBe(3);
    expect(result.reply).toContain('Max tool calling iterations');
  });
});
