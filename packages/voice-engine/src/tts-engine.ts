import type { TTSResult, VoiceEngineConfig } from './types.js';

const DEFAULT_VOICE = 'alloy';
const TTS_VOICES = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'] as const;

/**
 * Text-to-Speech engine.
 * Supports OpenAI TTS API or browser-native Web Speech API.
 */
export class TTSEngine {
  private config: VoiceEngineConfig;
  private speaking = false;
  private audioContext: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;

  constructor(config: VoiceEngineConfig) {
    this.config = config;
  }

  get isSpeaking(): boolean {
    return this.speaking;
  }

  async synthesize(text: string): Promise<TTSResult> {
    const start = Date.now();

    if (this.config.ttsProvider === 'openai-tts') {
      return this.synthesizeOpenAI(text, start);
    }

    return this.synthesizeBrowserNative(text, start);
  }

  async speak(text: string, onStart?: () => void, onEnd?: () => void): Promise<void> {
    if (this.config.ttsProvider === 'browser-native') {
      return this.speakBrowserNative(text, onStart, onEnd);
    }

    const result = await this.synthesize(text);
    await this.playAudio(result.audio, onStart, onEnd);
  }

  stop(): void {
    if (this.currentSource) {
      this.currentSource.stop();
      this.currentSource = null;
    }
    if (typeof speechSynthesis !== 'undefined') {
      speechSynthesis.cancel();
    }
    this.speaking = false;
  }

  private async synthesizeOpenAI(text: string, start: number): Promise<TTSResult> {
    if (!this.config.apiKey) {
      throw new Error('API key required for OpenAI TTS');
    }

    const voice = this.config.voiceId ?? DEFAULT_VOICE;

    const response = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'tts-1',
        input: text,
        voice,
        response_format: 'mp3',
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(`TTS API error: ${(err as any).error?.message ?? response.status}`);
    }

    const audio = await response.arrayBuffer();
    return { audio, durationMs: Date.now() - start };
  }

  private async synthesizeBrowserNative(text: string, start: number): Promise<TTSResult> {
    return { audio: new ArrayBuffer(0), durationMs: Date.now() - start };
  }

  private async playAudio(buffer: ArrayBuffer, onStart?: () => void, onEnd?: () => void): Promise<void> {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }

    const audioBuffer = await this.audioContext.decodeAudioData(buffer.slice(0));
    const source = this.audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.audioContext.destination);

    this.currentSource = source;
    this.speaking = true;
    onStart?.();

    return new Promise((resolve) => {
      source.onended = () => {
        this.speaking = false;
        this.currentSource = null;
        onEnd?.();
        resolve();
      };
      source.start();
    });
  }

  private speakBrowserNative(text: string, onStart?: () => void, onEnd?: () => void): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof speechSynthesis === 'undefined') {
        reject(new Error('Browser speech synthesis not available'));
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = this.config.language ?? 'en-US';

      utterance.onstart = () => {
        this.speaking = true;
        onStart?.();
      };

      utterance.onend = () => {
        this.speaking = false;
        onEnd?.();
        resolve();
      };

      utterance.onerror = (event) => {
        this.speaking = false;
        reject(new Error(`TTS error: ${event.error}`));
      };

      speechSynthesis.speak(utterance);
    });
  }

  static getAvailableVoices(): readonly string[] {
    return TTS_VOICES;
  }

  updateConfig(config: Partial<VoiceEngineConfig>): void {
    Object.assign(this.config, config);
  }
}
