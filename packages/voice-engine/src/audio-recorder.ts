/**
 * Audio recorder using MediaRecorder API.
 * Handles microphone access, recording, and silence detection.
 */
export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private silenceTimer: ReturnType<typeof setTimeout> | null = null;
  private recording = false;

  private silenceTimeoutMs: number;
  private maxRecordingMs: number;

  constructor(silenceTimeoutMs = 3000, maxRecordingMs = 30000) {
    this.silenceTimeoutMs = silenceTimeoutMs;
    this.maxRecordingMs = maxRecordingMs;
  }

  get isRecording(): boolean {
    return this.recording;
  }

  async start(): Promise<void> {
    if (this.recording) return;

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 16000 },
    });

    this.chunks = [];
    this.mediaRecorder = new MediaRecorder(this.stream, { mimeType: this.getSupportedMime() });

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) this.chunks.push(event.data);
    };

    this.mediaRecorder.start(100);
    this.recording = true;
  }

  async stop(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        reject(new Error('Recorder not active'));
        return;
      }

      this.clearTimers();

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: this.getSupportedMime() });
        this.cleanup();
        resolve(blob);
      };

      this.mediaRecorder.stop();
    });
  }

  async startWithAutoStop(onComplete: (blob: Blob) => void): Promise<void> {
    await this.start();

    const maxTimer = setTimeout(async () => {
      if (this.recording) {
        const blob = await this.stop();
        onComplete(blob);
      }
    }, this.maxRecordingMs);

    this.silenceTimer = maxTimer;
  }

  cancel(): void {
    this.clearTimers();
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
    this.cleanup();
  }

  private cleanup(): void {
    this.recording = false;
    if (this.stream) {
      for (const track of this.stream.getTracks()) track.stop();
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.chunks = [];
  }

  private clearTimers(): void {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
  }

  private getSupportedMime(): string {
    const mimeTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
    for (const mime of mimeTypes) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) return mime;
    }
    return 'audio/webm';
  }
}
