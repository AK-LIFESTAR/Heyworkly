import { describe, it, expect, vi } from 'vitest';
import { createEventBus } from '../event-bus.js';
import type { HeyWorklyEvent } from '../types/event.js';

describe('EventBus', () => {
  it('should emit and receive events', () => {
    const bus = createEventBus();
    const handler = vi.fn();
    bus.on('agent:started', handler);

    const event: HeyWorklyEvent = {
      type: 'agent:started',
      timestamp: Date.now(),
      data: { goal: 'test' },
    };
    bus.emit(event);

    expect(handler).toHaveBeenCalledWith(event);
  });

  it('should unsubscribe when calling returned function', () => {
    const bus = createEventBus();
    const handler = vi.fn();
    const unsubscribe = bus.on('agent:started', handler);

    unsubscribe();
    bus.emit({ type: 'agent:started', timestamp: Date.now(), data: {} });

    expect(handler).not.toHaveBeenCalled();
  });

  it('should not call handlers for different event types', () => {
    const bus = createEventBus();
    const handler = vi.fn();
    bus.on('agent:started', handler);

    bus.emit({ type: 'agent:completed', timestamp: Date.now(), data: {} });

    expect(handler).not.toHaveBeenCalled();
  });

  it('should support multiple handlers for same event', () => {
    const bus = createEventBus();
    const handler1 = vi.fn();
    const handler2 = vi.fn();
    bus.on('agent:started', handler1);
    bus.on('agent:started', handler2);

    bus.emit({ type: 'agent:started', timestamp: Date.now(), data: {} });

    expect(handler1).toHaveBeenCalledTimes(1);
    expect(handler2).toHaveBeenCalledTimes(1);
  });

  it('should support onAny listener', () => {
    const bus = createEventBus();
    const handler = vi.fn();
    bus.onAny(handler);

    bus.emit({ type: 'agent:started', timestamp: Date.now(), data: {} });
    bus.emit({ type: 'agent:completed', timestamp: Date.now(), data: {} });

    expect(handler).toHaveBeenCalledTimes(2);
  });

  it('should remove all listeners', () => {
    const bus = createEventBus();
    const handler = vi.fn();
    bus.on('agent:started', handler);
    bus.on('agent:completed', handler);
    bus.onAny(handler);

    bus.removeAllListeners();
    bus.emit({ type: 'agent:started', timestamp: Date.now(), data: {} });
    bus.emit({ type: 'agent:completed', timestamp: Date.now(), data: {} });

    expect(handler).not.toHaveBeenCalled();
  });

  it('should remove listeners for specific event type', () => {
    const bus = createEventBus();
    const handler = vi.fn();
    bus.on('agent:started', handler);
    bus.on('agent:completed', handler);

    bus.removeAllListeners('agent:started');
    bus.emit({ type: 'agent:started', timestamp: Date.now(), data: {} });
    bus.emit({ type: 'agent:completed', timestamp: Date.now(), data: {} });

    expect(handler).toHaveBeenCalledTimes(1);
  });
});
