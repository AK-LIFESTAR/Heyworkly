import type { EventType, EventHandler, EventBus, HeyWorklyEvent } from './types/event.js';

export function createEventBus(): EventBus {
  const listeners = new Map<EventType, Set<EventHandler>>();
  const anyListeners = new Set<EventHandler>();

  return {
    on(type: EventType, handler: EventHandler): () => void {
      if (!listeners.has(type)) {
        listeners.set(type, new Set());
      }
      listeners.get(type)!.add(handler);
      return () => {
        listeners.get(type)?.delete(handler);
      };
    },

    onAny(handler: EventHandler): () => void {
      anyListeners.add(handler);
      return () => {
        anyListeners.delete(handler);
      };
    },

    emit(event: HeyWorklyEvent): void {
      const handlers = listeners.get(event.type);
      if (handlers) {
        for (const handler of handlers) {
          handler(event);
        }
      }
      for (const handler of anyListeners) {
        handler(event);
      }
    },

    removeAllListeners(type?: EventType): void {
      if (type) {
        listeners.delete(type);
      } else {
        listeners.clear();
        anyListeners.clear();
      }
    },
  };
}
