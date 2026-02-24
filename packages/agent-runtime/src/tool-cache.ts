export class ToolResultCache {
  private cache = new Map<string, { result: unknown; timestamp: number }>();
  private ttlConfig = new Map<string, number | undefined>();

  setTTL(toolName: string, ttlSeconds: number | undefined): void {
    this.ttlConfig.set(toolName, ttlSeconds);
  }

  async getOrExecute(toolName: string, args: Record<string, unknown>, executeFn: () => Promise<unknown>): Promise<unknown> {
    const ttl = this.ttlConfig.get(toolName);
    if (ttl === undefined) return executeFn();

    const key = this.makeKey(toolName, args);
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < ttl * 1000) {
      return cached.result;
    }

    const result = await executeFn();
    this.cache.set(key, { result, timestamp: Date.now() });
    return result;
  }

  invalidate(toolName?: string): void {
    if (toolName) {
      for (const [key] of this.cache) {
        if (key.startsWith(toolName + ':')) this.cache.delete(key);
      }
    } else {
      this.cache.clear();
    }
  }

  get size(): number {
    return this.cache.size;
  }

  private makeKey(toolName: string, args: Record<string, unknown>): string {
    return `${toolName}:${JSON.stringify(args, Object.keys(args).sort())}`;
  }
}
