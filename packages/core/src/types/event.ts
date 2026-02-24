export type EventType =
  | 'agent:started'
  | 'agent:plan_created'
  | 'agent:step:started'
  | 'agent:step:completed'
  | 'agent:step:failed'
  | 'agent:completed'
  | 'agent:error'
  | 'agent:approval_needed'
  | 'agent:approval_response'
  | 'model:request'
  | 'model:response'
  | 'model:stream_chunk'
  | 'operator:action'
  | 'operator:result'
  | 'skill:loaded'
  | 'skill:executed'
  | 'mcp:connected'
  | 'mcp:disconnected'
  | 'mcp:tool_called'
  | 'voice:wake_word'
  | 'voice:transcription'
  | 'voice:speaking'
  | 'system:error'
  | 'system:usage_update';

export interface HeyWorklyEvent {
  type: EventType;
  timestamp: number;
  agentId?: string;
  runId?: string;
  stepId?: string;
  data: Record<string, unknown>;
}

export type EventHandler = (event: HeyWorklyEvent) => void;

export interface EventBus {
  on(type: EventType, handler: EventHandler): () => void;
  onAny(handler: EventHandler): () => void;
  emit(event: HeyWorklyEvent): void;
  removeAllListeners(type?: EventType): void;
}
