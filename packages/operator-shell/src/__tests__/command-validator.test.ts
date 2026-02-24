import { describe, it, expect } from 'vitest';
import { CommandValidator } from '../command-validator.js';

describe('CommandValidator', () => {
  it('should allow safe commands', () => {
    const v = new CommandValidator([], ['rm', 'sudo']);
    expect(v.validate('ls -la').allowed).toBe(true);
    expect(v.validate('echo hello').allowed).toBe(true);
    expect(v.validate('pwd').allowed).toBe(true);
  });

  it('should block listed commands', () => {
    const v = new CommandValidator([], ['rm', 'sudo']);
    expect(v.validate('rm test.txt').allowed).toBe(false);
    expect(v.validate('sudo apt update').allowed).toBe(false);
  });

  it('should enforce allowlist', () => {
    const v = new CommandValidator(['ls', 'cat'], []);
    expect(v.validate('ls').allowed).toBe(true);
    expect(v.validate('cat file.txt').allowed).toBe(true);
    expect(v.validate('rm file.txt').allowed).toBe(false);
  });

  it('should block always-dangerous patterns', () => {
    const v = new CommandValidator([], []);
    expect(v.validate('rm -rf /').allowed).toBe(false);
    expect(v.validate(':(){:|:&};:').allowed).toBe(false);
  });

  it('should detect blocked commands in chains', () => {
    const v = new CommandValidator([], ['rm']);
    expect(v.validate('echo test && rm file').allowed).toBe(false);
    expect(v.validate('echo test || rm file').allowed).toBe(false);
    expect(v.validate('echo test; rm file').allowed).toBe(false);
  });
});
