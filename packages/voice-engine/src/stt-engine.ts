import type { STTResult, VoiceEngineConfig } from './types.js';

/**
 * Speech-to-Text engine.
 * Supports OpenAI Whisper API or browser-native Web Speech API.
 */
export class STTEngine {
  private config: VoiceEngineConfig;

  constructor(config: VoiceEngineConfig) {
    this.config = config;
  }

  async transcribe(audioBlob: Blob): Promise<STTResult> {
    const start = Date.now();

    if (this.config.sttProvider === 'whisper-api') {
      return this.transcribeWhisper(audioBlob, start);
    }

    return this.transcribeBrowserNative(audioBlob, start);
  }

  private async transcribeWhisper(audioBlob: Blob, start: number): Promise<STTResult> {
    if (!this.config.apiKey) {
      throw new Error('API key required for Whisper API transcription');
    }

    const formData = new FormData();
    formData.append('file', audioBlob, 'audio.webm');
    formData.append('model', 'whisper-1');
    if (this.config.language) formData.append('language', this.config.language);

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.config.apiKey}` },
      body: formData,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(`Whisper API error: ${(err as any).error?.message ?? response.status}`);
    }

    const data = await response.json();
    return {
      text: data.text,
      language: data.language,
      durationMs: Date.now() - start,
    };
  }

  private async transcribeBrowserNative(_audioBlob: Blob, start: number): Promise<STTResult> {
    return new Promise((resolve, reject) => {
      const SpeechRecognition = (globalThis as any).SpeechRecognition || (globalThis as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        reject(new Error('Browser speech recognition not available'));
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.lang = this.config.language ?? 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        resolve({ text, durationMs: Date.now() - start });
      };

      recognition.onerror = (event: any) => {
        reject(new Error(`Speech recognition error: ${event.error}`));
      };

      recognition.start();
    });
  }

  updateConfig(config: Partial<VoiceEngineConfig>): void {
    Object.assign(this.config, config);
  }
}
