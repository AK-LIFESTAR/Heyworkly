export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking' | 'error';

export interface VoiceEngineConfig {
  wakeWord?: string;
  sttProvider: 'whisper-api' | 'browser-native';
  ttsProvider: 'openai-tts' | 'browser-native';
  apiKey?: string;
  language?: string;
  voiceId?: string;
  silenceTimeoutMs?: number;
  maxRecordingMs?: number;
}

export interface VoiceEngineEvents {
  onStateChange: (state: VoiceState) => void;
  onWakeWord: () => void;
  onTranscript: (text: string, isFinal: boolean) => void;
  onSpeakingStart: () => void;
  onSpeakingEnd: () => void;
  onError: (error: Error) => void;
}

export interface STTResult {
  text: string;
  language?: string;
  durationMs: number;
}

export interface TTSResult {
  audio: ArrayBuffer;
  durationMs: number;
}
