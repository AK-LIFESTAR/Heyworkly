import type { BrowserInstance } from './types.js';

export class BrowserPool {
  private instances = new Map<string, BrowserInstance>();
  private maxInstances: number;
  private idCounter = 0;

  constructor(maxInstances = 5) {
    this.maxInstances = maxInstances;
  }

  acquire(): BrowserInstance {
    const idle = Array.from(this.instances.values()).find((i) => i.status === 'idle');
    if (idle) {
      idle.status = 'busy';
      return idle;
    }

    if (this.instances.size >= this.maxInstances) {
      throw new Error(`Browser pool exhausted (max: ${this.maxInstances})`);
    }

    const instance: BrowserInstance = {
      id: `browser-${++this.idCounter}`,
      status: 'busy',
      createdAt: Date.now(),
    };
    this.instances.set(instance.id, instance);
    return instance;
  }

  release(instanceId: string): void {
    const instance = this.instances.get(instanceId);
    if (instance) {
      instance.status = 'idle';
    }
  }

  close(instanceId: string): void {
    const instance = this.instances.get(instanceId);
    if (instance) {
      instance.status = 'closed';
      this.instances.delete(instanceId);
    }
  }

  closeAll(): void {
    for (const id of this.instances.keys()) {
      this.close(id);
    }
  }

  getActiveCount(): number {
    return Array.from(this.instances.values()).filter((i) => i.status !== 'closed').length;
  }

  getIdleCount(): number {
    return Array.from(this.instances.values()).filter((i) => i.status === 'idle').length;
  }

  getAll(): BrowserInstance[] {
    return Array.from(this.instances.values());
  }
}
