import { CognitiveSignal, TelemetryEvent } from '../types/cognitive';
import { SIGNAL_WEIGHTS } from '../constants/cognitive';

export class SignalProcessor {
  private signalBaselines: Map<string, number> = new Map();
  private signalVariances: Map<string, number> = new Map();
  private signalCounts: Map<string, number> = new Map();

  processEvent(event: TelemetryEvent): CognitiveSignal {
    const baseline = this.getBaseline(event.type);
    const variance = this.getVariance(event.type);
    const rawValue = typeof event.data === 'number' ? event.data : 1;

    // Z-score deviation (self-relative logic)
    const deviation = variance > 0 ? (rawValue - baseline) / Math.sqrt(variance) : 0;
    const normalizedDeviation = (Math.abs(deviation) / 3) * 100; // Empirical ~3-sigma normalization
    const normalizedValue = Math.max(0, Math.min(100, normalizedDeviation));
    const weight = SIGNAL_WEIGHTS[event.type] || 0.1;

    this.updateStats(event.type, rawValue);

    return {
      type: event.type,
      value: normalizedValue,
      timestamp: event.timestamp,
      weight,
    };
  }

  // Rolling mean & variance (Welford's algorithm, in-memory only)
  private updateStats(type: string, value: number) {
    const prevCount = this.signalCounts.get(type) || 0;
    const newCount = prevCount + 1;
    const prevMean = this.signalBaselines.get(type) || value;
    const prevVariance = this.signalVariances.get(type) || 0;
    const delta = value - prevMean;
    const newMean = prevMean + delta / newCount;
    const newVariance = prevVariance + delta * (value - newMean);
    this.signalBaselines.set(type, newMean);
    this.signalVariances.set(type, newVariance);
    this.signalCounts.set(type, newCount);
  }

  private getBaseline(type: string): number {
    return this.signalBaselines.get(type) || 1;
  }

  private getVariance(type: string): number {
    const n = this.signalCounts.get(type) || 0;
    const variance = this.signalVariances.get(type) || 0;
    return n > 1 ? variance / (n - 1) : 1;
  }

  reset() {
    this.signalBaselines.clear();
    this.signalCounts.clear();
    this.signalVariances.clear();
  }
}

