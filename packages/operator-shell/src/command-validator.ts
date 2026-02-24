export interface ValidationResult {
  allowed: boolean;
  reason?: string;
}

const ALWAYS_BLOCKED = new Set([
  'rm -rf /',
  'rm -rf ~',
  'mkfs',
  'dd if=/dev/zero',
  ':(){:|:&};:',
  '> /dev/sda',
  'chmod -R 777 /',
]);

export class CommandValidator {
  private allowedCommands: Set<string>;
  private blockedCommands: Set<string>;

  constructor(allowed: string[], blocked: string[]) {
    this.allowedCommands = new Set(allowed);
    this.blockedCommands = new Set(blocked);
  }

  validate(command: string): ValidationResult {
    const trimmed = command.trim();

    for (const dangerous of ALWAYS_BLOCKED) {
      if (trimmed.includes(dangerous)) {
        return { allowed: false, reason: `Dangerous pattern detected: ${dangerous}` };
      }
    }

    const baseCommand = this.extractBaseCommand(trimmed);

    if (this.blockedCommands.has(baseCommand)) {
      return { allowed: false, reason: `Command '${baseCommand}' is blocked` };
    }

    if (this.allowedCommands.size > 0 && !this.allowedCommands.has(baseCommand)) {
      return { allowed: false, reason: `Command '${baseCommand}' is not in the allowed list` };
    }

    if (trimmed.includes('&&') || trimmed.includes('||') || trimmed.includes(';')) {
      const parts = trimmed.split(/&&|\|\||;/).map((p) => p.trim());
      for (const part of parts) {
        const sub = this.extractBaseCommand(part);
        if (this.blockedCommands.has(sub)) {
          return { allowed: false, reason: `Chained command '${sub}' is blocked` };
        }
      }
    }

    return { allowed: true };
  }

  private extractBaseCommand(cmd: string): string {
    const withoutEnvVars = cmd.replace(/^(\w+=\S+\s+)*/, '');
    return withoutEnvVars.split(/\s+/)[0] || cmd;
  }
}
