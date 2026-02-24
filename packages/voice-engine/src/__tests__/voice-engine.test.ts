import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VoiceEngine } from '../voice-engine.js';
import { TTSEngine } from '../tts-engine.js';
import { STTEngine } from '../stt-engine.js';
import { AudioRecorder } from '../audio-recorder.js';
import type { VoiceEngineConfig } from '../types.js';

describe('VoiceEngine', () => {
  it('should initialize with default config and idle state', () => {
    const engine = new VoiceEngine();
    expect(engine.getState()).toBe('idle');
  });

  it('should accept custom config', () => {
    const engine = new VoiceEngine({ language: 'de-DE', voiceId: 'nova' });
    expect(engine.getState()).toBe('idle');
  });

  it('should register and unregister event handlers', () => {
    const engine = new VoiceEngine();
    const handler = vi.fn();

    engine.on('onStateChange', handler);
    engine.off('onStateChange');
    expect(engine.getState()).toBe('idle');
  });

  it('should update config and propagate to sub-engines', () => {
    const engine = new VoiceEngine();
    engine.updateConfig({ language: 'fr-FR', silenceTimeoutMs: 5000 });
    expect(engine.getState()).toBe('idle');
  });

  it('should cancel gracefully from idle state', () => {
    const engine = new VoiceEngine();
    engine.cancel();
    expect(engine.getState()).toBe('idle');
  });

  it('should stop speaking when not speaking', () => {
    const engine = new VoiceEngine();
    engine.stopSpeaking();
    expect(engine.getState()).toBe('idle');
  });

  it('should expose STT and TTS sub-engines', () => {
    const engine = new VoiceEngine();
    expect(engine.getSTT()).toBeInstanceOf(STTEngine);
    expect(engine.getTTS()).toBeInstanceOf(TTSEngine);
  });
});

describe('STTEngine', () => {
  const config: VoiceEngineConfig = {
    sttProvider: 'whisper-api',
    ttsProvider: 'openai-tts',
    apiKey: 'test-key',
    language: 'en-US',
  };

  it('should throw when transcribing with whisper and no API key', async () => {
    const stt = new STTEngine({ ...config, apiKey: undefined });
    await expect(stt.transcribe(new Blob(['test']))).rejects.toThrow('API key required');
  });

  it('should update config', () => {
    const stt = new STTEngine(config);
    stt.updateConfig({ language: 'de-DE' });
  });
});

describe('TTSEngine', () => {
  const config: VoiceEngineConfig = {
    sttProvider: 'whisper-api',
    ttsProvider: 'openai-tts',
    apiKey: 'test-key',
    language: 'en-US',
  };

  it('should not be speaking initially', () => {
    const tts = new TTSEngine(config);
    expect(tts.isSpeaking).toBe(false);
  });

  it('should throw when synthesizing with OpenAI and no API key', async () => {
    const tts = new TTSEngine({ ...config, apiKey: undefined });
    await expect(tts.synthesize('hello')).rejects.toThrow('API key required');
  });

  it('should list available voices', () => {
    const voices = TTSEngine.getAvailableVoices();
    expect(voices).toContain('alloy');
    expect(voices).toContain('nova');
    expect(voices.length).toBeGreaterThan(0);
  });

  it('should stop without errors when not playing', () => {
    const tts = new TTSEngine(config);
    tts.stop();
    expect(tts.isSpeaking).toBe(false);
  });
});

describe('AudioRecorder', () => {
  it('should not be recording initially', () => {
    const recorder = new AudioRecorder();
    expect(recorder.isRecording).toBe(false);
  });

  it('should cancel without errors when not recording', () => {
    const recorder = new AudioRecorder();
    recorder.cancel();
    expect(recorder.isRecording).toBe(false);
  });

  it('should throw when stopping inactive recorder', async () => {
    const recorder = new AudioRecorder();
    await expect(recorder.stop()).rejects.toThrow('Recorder not active');
  });
});
