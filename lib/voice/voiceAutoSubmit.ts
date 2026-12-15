export const VOICE_AUTO_SUBMIT_DELAY_MS = 4000;

export interface VoiceAutoSubmitCallbacks {
  onCountdownChange?: (secondsRemaining: number | null) => void;
  onAutoSubmit: (finalQuestion: string) => void;
}

/**
 * Deterministic 4-second inactivity controller for voice questions.
 * - Starts/restarts a 4-second timer only after a non-empty final speech result.
 * - Pauses/clears the timer if interim speech resumes or the user edits/cancels/stops.
 * - Guarantees at most one automatic submission per completed voice question.
 */
export class VoiceAutoSubmitController {
  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private hasSubmitted = false;
  private transcript = "";
  private readonly delayMs: number;
  private readonly callbacks: VoiceAutoSubmitCallbacks;

  constructor(
    callbacks: VoiceAutoSubmitCallbacks,
    delayMs: number = VOICE_AUTO_SUBMIT_DELAY_MS
  ) {
    this.callbacks = callbacks;
    this.delayMs = delayMs;
  }

  getTranscript(): string {
    return this.transcript;
  }

  hasPendingTimer(): boolean {
    return this.timeoutId !== null;
  }

  hasAlreadySubmitted(): boolean {
    return this.hasSubmitted;
  }

  resetSession(): void {
    this.clearTimer();
    this.hasSubmitted = false;
    this.transcript = "";
  }

  clearTimer(): void {
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.callbacks.onCountdownChange?.(null);
  }

  /** Called when interim speech arrives; pauses any pending countdown until final result. */
  handleInterimSpeech(): void {
    if (this.timeoutId !== null) {
      this.clearTimer();
    }
  }

  /**
   * Called when a final speech segment is recognized.
   * Appends to the accumulated transcript and restarts the 4-second countdown.
   */
  handleFinalSegment(segment: string): string {
    const clean = (segment || "").trim();
    if (!clean || this.hasSubmitted) {
      return this.transcript;
    }
    this.transcript = this.transcript.trim()
      ? `${this.transcript.trim()} ${clean}`
      : clean;
    this.startCountdown();
    return this.transcript;
  }

  /** Called when the user manually edits the input text; cancels automatic submission. */
  handleManualEdit(nextText: string): void {
    this.clearTimer();
    this.transcript = nextText;
  }

  /** Called when user stops, cancels, clears, or switches language. */
  cancel(): void {
    this.clearTimer();
    this.hasSubmitted = false;
    this.transcript = "";
  }

  private startCountdown(): void {
    this.clearTimer();
    if (this.hasSubmitted || !this.transcript.trim()) {
      return;
    }

    let remaining = Math.ceil(this.delayMs / 1000);
    this.callbacks.onCountdownChange?.(remaining);

    this.intervalId = setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        this.callbacks.onCountdownChange?.(remaining);
      } else {
        this.callbacks.onCountdownChange?.(0);
        if (this.intervalId !== null) {
          clearInterval(this.intervalId);
          this.intervalId = null;
        }
      }
    }, 1000);

    this.timeoutId = setTimeout(() => {
      this.triggerSubmit();
    }, this.delayMs);
  }

  private triggerSubmit(): void {
    this.clearTimer();
    if (this.hasSubmitted) return;
    const finalText = this.transcript.trim();
    if (!finalText) return;
    this.hasSubmitted = true;
    this.callbacks.onAutoSubmit(finalText);
  }
}
