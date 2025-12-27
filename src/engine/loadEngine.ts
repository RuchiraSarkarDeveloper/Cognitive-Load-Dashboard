import { CognitiveSignal, CognitiveLoadLevel } from '../types/cognitive';
import {
  ANALYSIS_WINDOW_MS,
  MAX_SIGNALS_STORED,
  COGNITIVE_THRESHOLDS,
} from '../constants/cognitive';

export class CognitiveLoadEngine {
  private signals: CognitiveSignal[] = [];
  private historicalScores: number[] = [];
  private lastRecoveryScore: number | null = null;
  private isInRecovery: boolean = false;
  private recoveryWindow: number = 15000; // 15 seconds for micro-recovery detection
  private lastRecoveryAt: number | null = null;

  addSignal(signal: CognitiveSignal) {
    this.signals.push(signal);

    if (this.signals.length > MAX_SIGNALS_STORED) {
      this.signals.shift();
    }

    this.pruneOldSignals();
  }

  /**
   * Returns an object with microRecovery (boolean), recoveryTrend: 'smooth'|'sharp'|null, momentumPreserve (boolean), forecast (optional), and the rest as before
   */
  calculateLoad(): {
    score: number;
    level: CognitiveLoadLevel;
    confidence: number;
    trend: 'increasing' | 'decreasing' | 'stable';
    microRecovery?: boolean;
    recoveryTrend?: 'smooth' | 'sharp' | null;
    momentumPreserve?: boolean;
    forecast?: {
      predictedScore: number;
      predictedLevel: CognitiveLoadLevel;
      confidence: number;
      horizonSeconds: number;
    };
  } {
    const recentSignals = this.getRecentSignals();

    if (recentSignals.length === 0) {
      this.isInRecovery = false;
      return {
        score: 0,
        level: 'low',
        confidence: 0,
        trend: 'stable',
        microRecovery: false,
        recoveryTrend: null,
        momentumPreserve: false,
      };
    }

    const weightedSum = recentSignals.reduce((sum, signal) => {
      return sum + signal.value * signal.weight;
    }, 0);
    const totalWeight = recentSignals.reduce((sum, signal) => sum + signal.weight, 0);
    const rawScore = totalWeight > 0 ? weightedSum / totalWeight : 0;

    const score = Math.max(0, Math.min(100, rawScore));

    const level = this.getLoadLevel(score);
    const confidence = this.calculateConfidence(recentSignals.length);
    const trend = this.calculateTrend(score);

    // MICRO-RECOVERY DETECTION:
    // If the trend switched from high/increasing to lower/stable with focus steadiness, slower scroll, fewer tab switches -- mark as micro-recovery.
    let microRecovery = false;
    let recoveryTrend: 'smooth' | 'sharp' | null = null;
    const now = Date.now();
    // Use historicalScores to check if load has dropped progressively and behavioral signals show positive change
    const lastScore = this.historicalScores.length > 0 ? this.historicalScores[this.historicalScores.length - 1] : null;
    if (lastScore !== null && lastScore - score > 8 && trend !== 'increasing') {
      // Look for positive patterns (simulate: low 'tab_switch'/'focus_blur'/scroll, high focus periods)
      const recentTabSwitches = recentSignals.filter(sig => sig.type === 'tab_switch').length;
      const recentFocusBlurs = recentSignals.filter(sig => sig.type === 'focus_blur').length;
      const avgSignalVal = recentSignals.reduce((a, b) => a + b.value, 0) / recentSignals.length;
      // "Smooth" recovery is if above are all low (real rest, not bouncing between overload/low)
      if (recentTabSwitches < 2 && recentFocusBlurs < 2 && avgSignalVal < 50) {
        microRecovery = true;
        recoveryTrend = (score - lastScore < -15) ? 'sharp' : 'smooth';
        // Mark last recovery timestamp
        this.lastRecoveryScore = score;
        this.lastRecoveryAt = now;
        this.isInRecovery = true;
      } else {
        this.isInRecovery = false;
      }
    } else if (this.isInRecovery && this.lastRecoveryAt && now - this.lastRecoveryAt < this.recoveryWindow) {
      microRecovery = true;
      recoveryTrend = 'smooth'; // maintain effect during window
    } else {
      this.isInRecovery = false;
    }

    // COGNITIVE MOMENTUM PRESERVATION:
    // High Load + Low Interaction Variance = Preserve Momentum (user is in flow, don't interrupt)
    // High Load + High Variance = Reduce Complexity (user is thrashing, help them)
    let momentumPreserve = false;
    if (score >= COGNITIVE_THRESHOLDS.LOW && recentSignals.length >= 5) {
      // Calculate interaction variance: variance in signal timestamps (how spread out interactions are)
      const timestamps = recentSignals.map(s => s.timestamp).sort((a, b) => a - b);
      const timeDeltas: number[] = [];
      for (let i = 1; i < timestamps.length; i++) {
        timeDeltas.push(timestamps[i] - timestamps[i - 1]);
      }
      const meanDelta = timeDeltas.reduce((a, b) => a + b, 0) / timeDeltas.length;
      const variance = timeDeltas.reduce((sum, delta) => sum + Math.pow(delta - meanDelta, 2), 0) / timeDeltas.length;
      const stdDev = Math.sqrt(variance);
      const coefficientOfVariation = meanDelta > 0 ? stdDev / meanDelta : 0;
      
      // Low variance (CV < 0.5) means steady, focused interaction = momentum
      // High variance (CV > 1.0) means erratic, thrashing interaction = reduce complexity
      if (score >= COGNITIVE_THRESHOLDS.MEDIUM && coefficientOfVariation < 0.5) {
        momentumPreserve = true; // Preserve momentum: suppress non-critical updates
      }
    }

    this.historicalScores.push(score);
    if (this.historicalScores.length > 20) {
      this.historicalScores.shift();
    }

    // COGNITIVE LOAD FORECAST (30-90 seconds ahead):
    // Predict overload before it happens using:
    // - Rising volatility in signals
    // - Acceleration in indecision signals (scroll reversals, hover hesitation)
    // - Shrinking focus windows (time between focus/blur getting shorter)
    const forecast = this.calculateForecast(recentSignals, score, trend);

    return { score, level, confidence, trend, microRecovery, recoveryTrend, momentumPreserve, forecast };
  }

  /**
   * Forecast cognitive load 30-90 seconds ahead
   */
  private calculateForecast(
    recentSignals: CognitiveSignal[],
    currentScore: number,
    currentTrend: 'increasing' | 'decreasing' | 'stable'
  ): {
    predictedScore: number;
    predictedLevel: CognitiveLoadLevel;
    confidence: number;
    horizonSeconds: number;
  } | undefined {
    if (recentSignals.length < 10 || this.historicalScores.length < 10) {
      return undefined; // Not enough data for forecast
    }

    const now = Date.now();
    const horizonSeconds = 60; // Predict 60 seconds ahead

    // 1. Calculate rising volatility
    const volatility = this.calculateVolatility();
    const volatilityTrend = this.getVolatilityTrend();

    // 2. Track acceleration in indecision signals
    const indecisionAcceleration = this.calculateIndecisionAcceleration(recentSignals);

    // 3. Track shrinking focus windows (time between focus/blur events)
    const focusWindowTrend = this.calculateFocusWindowTrend(recentSignals);

    // Combine predictors to forecast future score
    let predictedScore = currentScore;

    // Rising volatility = predictor of overload
    if (volatilityTrend === 'rising' && volatility > 0.3) {
      predictedScore += 15; // Add 15 points if volatility is rising
    }

    // Acceleration in indecision = predictor of overload
    if (indecisionAcceleration > 0.5) {
      predictedScore += 20; // Add 20 points if indecision is accelerating
    }

    // Shrinking focus windows = predictor of overload
    if (focusWindowTrend === 'shrinking') {
      predictedScore += 10; // Add 10 points if focus windows are shrinking
    }

    // If current trend is increasing, extrapolate
    if (currentTrend === 'increasing') {
      const recentScores = this.historicalScores.slice(-5);
      const scoreVelocity = recentScores.length > 1 
        ? (recentScores[recentScores.length - 1] - recentScores[0]) / recentScores.length
        : 0;
      predictedScore += scoreVelocity * (horizonSeconds / 10); // Extrapolate based on velocity
    }

    // Clamp predicted score
    predictedScore = Math.max(0, Math.min(100, predictedScore));

    // Calculate confidence based on data quality
    const confidence = Math.min(0.9, 
      0.5 + (recentSignals.length / 50) * 0.4 // More signals = higher confidence
    );

    const predictedLevel = this.getLoadLevel(predictedScore);

    return {
      predictedScore,
      predictedLevel,
      confidence,
      horizonSeconds,
    };
  }

  /**
   * Calculate volatility in recent scores (standard deviation)
   */
  private calculateVolatility(): number {
    if (this.historicalScores.length < 5) return 0;

    const recent = this.historicalScores.slice(-10);
    const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
    const variance = recent.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / recent.length;
    const stdDev = Math.sqrt(variance);
    
    // Normalize to 0-1 scale (assuming max stdDev of 30)
    return Math.min(1, stdDev / 30);
  }

  /**
   * Determine if volatility is rising, falling, or stable
   */
  private getVolatilityTrend(): 'rising' | 'falling' | 'stable' {
    if (this.historicalScores.length < 10) return 'stable';

    // Calculate volatility for first half and second half
    const mid = Math.floor(this.historicalScores.length / 2);
    const firstHalf = this.historicalScores.slice(0, mid);
    const secondHalf = this.historicalScores.slice(mid);

    const vol1 = this.calculateVolatilityForScores(firstHalf);
    const vol2 = this.calculateVolatilityForScores(secondHalf);

    if (vol2 > vol1 * 1.2) return 'rising';
    if (vol2 < vol1 * 0.8) return 'falling';
    return 'stable';
  }

  private calculateVolatilityForScores(scores: number[]): number {
    if (scores.length < 2) return 0;
    const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
    const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length;
    return Math.sqrt(variance);
  }

  /**
   * Calculate acceleration in indecision signals (scroll reversals, hover hesitation)
   */
  private calculateIndecisionAcceleration(recentSignals: CognitiveSignal[]): number {
    const indecisionTypes: Array<CognitiveSignal['type']> = ['scroll_reversal', 'hover_hesitation', 'navigation_loop'];
    
    const now = Date.now();
    const window1 = recentSignals.filter(s => 
      indecisionTypes.includes(s.type) && now - s.timestamp < 30000 // Last 30 seconds
    );
    const window2 = recentSignals.filter(s => 
      indecisionTypes.includes(s.type) && now - s.timestamp >= 30000 && now - s.timestamp < 60000 // 30-60 seconds ago
    );

    const rate1 = window1.length / 30; // Signals per second
    const rate2 = window2.length / 30;

    if (rate2 === 0) return rate1 > 0 ? 1 : 0; // If no previous signals, any current signals = acceleration

    // Acceleration = rate change
    const acceleration = (rate1 - rate2) / rate2;
    return Math.max(0, Math.min(1, acceleration)); // Clamp 0-1
  }

  /**
   * Calculate if focus windows are shrinking (time between focus/blur getting shorter)
   */
  private calculateFocusWindowTrend(recentSignals: CognitiveSignal[]): 'shrinking' | 'expanding' | 'stable' {
    const focusBlurSignals = recentSignals
      .filter(s => s.type === 'focus_blur')
      .sort((a, b) => a.timestamp - b.timestamp);

    if (focusBlurSignals.length < 6) return 'stable';

    // Calculate average time between focus/blur events in first half vs second half
    const mid = Math.floor(focusBlurSignals.length / 2);
    const firstHalf = focusBlurSignals.slice(0, mid);
    const secondHalf = focusBlurSignals.slice(mid);

    const avgWindow1 = this.calculateAvgFocusWindow(firstHalf);
    const avgWindow2 = this.calculateAvgFocusWindow(secondHalf);

    if (avgWindow2 < avgWindow1 * 0.8) return 'shrinking';
    if (avgWindow2 > avgWindow1 * 1.2) return 'expanding';
    return 'stable';
  }

  private calculateAvgFocusWindow(signals: CognitiveSignal[]): number {
    if (signals.length < 2) return 0;
    const deltas: number[] = [];
    for (let i = 1; i < signals.length; i++) {
      deltas.push(signals[i].timestamp - signals[i - 1].timestamp);
    }
    return deltas.reduce((a, b) => a + b, 0) / deltas.length;
  }

  private getRecentSignals(): CognitiveSignal[] {
    const now = Date.now();
    return this.signals.filter(
      (signal) => now - signal.timestamp <= ANALYSIS_WINDOW_MS
    );
  }

  private pruneOldSignals() {
    const now = Date.now();
    this.signals = this.signals.filter(
      (signal) => now - signal.timestamp <= ANALYSIS_WINDOW_MS * 2
    );
  }

  private getLoadLevel(score: number): CognitiveLoadLevel {
    if (score >= COGNITIVE_THRESHOLDS.HIGH) return 'critical';
    if (score >= COGNITIVE_THRESHOLDS.MEDIUM) return 'high';
    if (score >= COGNITIVE_THRESHOLDS.LOW) return 'medium';
    return 'low';
  }

  private calculateConfidence(signalCount: number): number {
    const minSignals = 5;
    const maxSignals = 50;

    if (signalCount <= minSignals) {
      return (signalCount / minSignals) * 0.5;
    }

    if (signalCount >= maxSignals) {
      return 0.95;
    }

    return 0.5 + ((signalCount - minSignals) / (maxSignals - minSignals)) * 0.45;
  }

  private calculateTrend(currentScore: number): 'increasing' | 'decreasing' | 'stable' {
    if (this.historicalScores.length < 5) {
      return 'stable';
    }

    const recentScores = this.historicalScores.slice(-5);
    const average = recentScores.reduce((a, b) => a + b, 0) / recentScores.length;

    const difference = currentScore - average;

    if (difference > 5) return 'increasing';
    if (difference < -5) return 'decreasing';
    return 'stable';
  }

  getSignals(): CognitiveSignal[] {
    return [...this.signals];
  }

  reset() {
    this.signals = [];
    this.historicalScores = [];
  }
}
