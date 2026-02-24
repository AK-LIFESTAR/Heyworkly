import { describe, it, expect } from 'vitest';
import { ShellOperator } from '../shell-operator.js';

describe('ShellOperator', () => {
  it('should execute a safe command', async () => {
    const op = new ShellOperator();
    const result = await op.execute('echo hello');
    expect(result.success).toBe(true);
    expect((result.data as { stdout: string }).stdout.trim()).toBe('hello');
  });

  it('should block dangerous commands', async () => {
    const op = new ShellOperator([], ['rm', 'sudo']);
    const result = await op.execute('rm -rf /');
    expect(result.success).toBe(false);
    expect(result.error).toContain('blocked');
  });

  it('should enforce allowlist when set', async () => {
    const op = new ShellOperator(['ls', 'echo'], []);
    const allowed = await op.execute('echo test');
    expect(allowed.success).toBe(true);

    const blocked = await op.execute('cat /etc/passwd');
    expect(blocked.success).toBe(false);
    expect(blocked.error).toContain('not in the allowed list');
  });

  it('should handle command timeout', async () => {
    const op = new ShellOperator();
    const result = await op.execute('sleep 10', { timeout: 100 });
    expect(result.success).toBe(false);
  });

  it('should capture stderr', async () => {
    const op = new ShellOperator();
    const result = await op.execute('ls /nonexistent_path_12345');
    expect(result.success).toBe(false);
  });

  it('should block chained dangerous commands', async () => {
    const op = new ShellOperator([], ['rm']);
    const result = await op.execute('echo hi && rm -rf /');
    expect(result.success).toBe(false);
    expect(result.error).toContain('blocked');
  });

  it('should detect fork bombs', async () => {
    const op = new ShellOperator();
    const result = await op.execute(':(){:|:&};:');
    expect(result.success).toBe(false);
  });
});
