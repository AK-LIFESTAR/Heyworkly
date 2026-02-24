import type { VoiceState, VoiceEngineConfig, VoiceEngineEvents } from './types.js';
import { AudioRecorder } from './audio-recorder.js';
import { STTEngine } from './stt-engine.js';
import { TTSEngine } from './tts-engine.js';

const DEFAULT_CONFIG: VoiceEngineConfig = {
  wakeWord: 'hey workly',
  sttProvider: 'whisper-api',
  ttsProvider: 'openai-tts',
  language: 'en-US',
  voiceId: 'alloy',
  silenceTimeoutMs: 3000,
  maxRecordingMs: 30000,
};

/**
 * Unified voice engine for HeyWorkly.
 * Manages microphone recording, speech-to-text, and text-to-speech
 * with state management and event callbacks.
 */
export class VoiceEngine {
  private config: VoiceEngineConfig;
  private state: VoiceState = 'idle';
  private recorder: AudioRecorder;
  private stt: STTEngine;
  private tts: TTSEngine;
  private events: Partial<VoiceEngineEvents> = {};

  constructor(config: Partial<VoiceEngineConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.recorder = new AudioRecorder(this.config.silenceTimeoutMs, this.config.maxRecordingMs);
    this.stt = new STTEngine(this.config);
    this.tts = new TTSEngine(this.config);
  }

  getState(): VoiceState {
    return this.state;
  }

  on<K extends keyof VoiceEngineEvents>(event: K, handler: VoiceEngineEvents[K]): void {
    this.events[event] = handler;
  }

  off(event: keyof VoiceEngineEvents): void {
    delete this.events[event];
  }

  /**
   * Start listening for voice input.
   * Records audio, transcribes it, and calls onTranscript.
   */
  async startListening(): Promise<void> {
    if (this.state !== 'idle') return;

    try {
      this.setState('listening');

      await this.recorder.startWithAutoStop(async (blob) => {
        this.setState('processing');
        try {
          const result = await this.stt.transcribe(blob);
          this.events.onTranscript?.(result.text, true);
        } catch (error) {
          this.events.onError?.(error as Error);
        } finally {
          this.setState('idle');
        }
      });
    } catch (error) {
      this.setState('error');
      this.events.onError?.(error as Error);
      this.setState('idle');
    }
  }

  /**
   * Stop listening and get the transcription.
   */
  async stopListening(): Promise<string | null> {
    if (this.state !== 'listening') return null;

    try {
      const blob = await this.recorder.stop();
      this.setState('processing');

      const result = await this.stt.transcribe(blob);
      this.events.onTranscript?.(result.text, true);
      this.setState('idle');
      return result.text;
    } catch (error) {
      this.events.onError?.(error as Error);
      this.setState('idle');
      return null;
    }
  }

  /**
   * Speak text aloud using TTS.
   */
  async speak(text: string): Promise<void> {
    if (this.state === 'speaking') {
      this.tts.stop();
    }

    this.setState('speaking');
    try {
      await this.tts.speak(
        text,
        () => this.events.onSpeakingStart?.(),
        () => {
          this.events.onSpeakingEnd?.();
          this.setState('idle');
        },
      );
    } catch (error) {
      this.events.onError?.(error as Error);
      this.setState('idle');
    }
  }

  stopSpeaking(): void {
    this.tts.stop();
    this.setState('idle');
  }

  cancel(): void {
    if (this.recorder.isRecording) this.recorder.cancel();
    if (this.tts.isSpeaking) this.tts.stop();
    this.setState('idle');
  }

  updateConfig(config: Partial<VoiceEngineConfig>): void {
    Object.assign(this.config, config);
    this.stt.updateConfig(config);
    this.tts.updateConfig(config);
    if (config.silenceTimeoutMs || config.maxRecordingMs) {
      this.recorder = new AudioRecorder(
        this.config.silenceTimeoutMs,
        this.config.maxRecordingMs,
      );
    }
  }

  getSTT(): STTEngine {
    return this.stt;
  }

  getTTS(): TTSEngine {
    return this.tts;
  }

  private setState(state: VoiceState): void {
    this.state = state;
    this.events.onStateChange?.(state);
  }
}
