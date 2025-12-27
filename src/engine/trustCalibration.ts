/**
 * User-Trust Calibration Engine
 * Adjusts how strongly the UI adapts based on user tolerance.
 * 
 * Measures user correction vs acceptance:
 * - If user resists changes → dial down adaptations
 * - If user accepts them → increase effectiveness
 * 
 * Reinforcement learning-style feedback without rewards:
 * - Track user actions that indicate acceptance (continuing to use adapted UI)
 * - Track user actions that indicate resistance (undoing changes, reverting behavior)
 */

interface AdaptationEvent {
  timestamp: number;
  adaptationLevel: 'low' | 'medium' | 'high' | 'critical';
  adaptationIntensity: number; // 0-1, how much UI changed
}

interface UserResponse {
  timestamp: number;
  type: 'acceptance' | 'resistance' | 'neutral';
  adaptationIntensity: number; // Intensity of adaptation when response occurred
}

export class TrustCalibrationEngine {
  private adaptationHistory: AdaptationEvent[] = [];
  private userResponses: UserResponse[] = [];
  private currentTrustScore: number = 0.7; // Start with moderate trust (0-1)
  private maxHistory = 50;

  /**
   * Record when UI adaptation occurs
   */
  recordAdaptation(level: 'low' | 'medium' | 'high' | 'critical', intensity: number) {
    this.adaptationHistory.push({
      timestamp: Date.now(),
      adaptationLevel: level,
      adaptationIntensity: intensity,
    });

    if (this.adaptationHistory.length > this.maxHistory) {
      this.adaptationHistory.shift();
    }
  }

  /**
   * Record user acceptance (user continues using adapted UI without reverting)
   * Indicators:
   * - User continues interacting after adaptation
   * - User doesn't undo changes
   * - User maintains or increases activity
   */
  recordAcceptance(intensity: number) {
    this.userResponses.push({
      timestamp: Date.now(),
      type: 'acceptance',
      adaptationIntensity: intensity,
    });

    this.updateTrustScore();
    this.pruneOldResponses();
  }

  /**
   * Record user resistance (user undoes or fights against adaptations)
   * Indicators:
   * - User immediately reverts behavior after adaptation
   * - User shows frustration signals (rapid clicking, backtracking)
   * - User disables system
   */
  recordResistance(intensity: number) {
    this.userResponses.push({
      timestamp: Date.now(),
      type: 'resistance',
      adaptationIntensity: intensity,
    });

    this.updateTrustScore();
    this.pruneOldResponses();
  }

  /**
   * Record neutral response (no clear acceptance or resistance)
   */
  recordNeutral(intensity: number) {
    this.userResponses.push({
      timestamp: Date.now(),
      type: 'neutral',
      adaptationIntensity: intensity,
    });

    this.updateTrustScore();
    this.pruneOldResponses();
  }

  /**
   * Update trust score based on recent user responses
   * Higher trust = user accepts adaptations = can adapt more aggressively
   * Lower trust = user resists = adapt more conservatively
   */
  private updateTrustScore() {
    const now = Date.now();
    const recentWindow = 60000; // Last 60 seconds
    const recentResponses = this.userResponses.filter(
      r => now - r.timestamp < recentWindow
    );

    if (recentResponses.length === 0) {
      // Decay trust score slightly if no recent feedback (user might be ignoring)
      this.currentTrustScore = Math.max(0.3, this.currentTrustScore * 0.99);
      return;
    }

    const acceptanceCount = recentResponses.filter(r => r.type === 'acceptance').length;
    const resistanceCount = recentResponses.filter(r => r.type === 'resistance').length;
    const neutralCount = recentResponses.filter(r => r.type === 'neutral').length;

    // Calculate acceptance ratio
    const totalResponses = recentResponses.length;
    const acceptanceRatio = acceptanceCount / totalResponses;
    const resistanceRatio = resistanceCount / totalResponses;

    // Update trust score: acceptance increases trust, resistance decreases it
    const alpha = 0.15; // Learning rate
    const targetTrust = acceptanceRatio - resistanceRatio * 0.5; // Resistance has stronger negative impact
    const clampedTarget = Math.max(0.2, Math.min(0.95, targetTrust)); // Clamp between 0.2 and 0.95

    // Smooth update
    this.currentTrustScore = this.currentTrustScore * (1 - alpha) + clampedTarget * alpha;
  }

  /**
   * Get current trust score (0-1)
   * Higher = user accepts adaptations = can adapt more aggressively
   * Lower = user resists = adapt more conservatively
   */
  getTrustScore(): number {
    return this.currentTrustScore;
  }

  /**
   * Get adaptation intensity multiplier based on trust
   * High trust (0.8+) = 1.0 (full adaptation)
   * Low trust (0.3-) = 0.3 (conservative adaptation)
   */
  getAdaptationMultiplier(): number {
    // Map trust score (0.2-0.95) to adaptation multiplier (0.3-1.0)
    const normalizedTrust = (this.currentTrustScore - 0.2) / (0.95 - 0.2);
    return 0.3 + normalizedTrust * 0.7; // Range: 0.3 to 1.0
  }

  /**
   * Infer user response from behavior patterns
   * Called automatically when detecting patterns that indicate acceptance/resistance
   */
  inferResponseFromBehavior(
    adaptationIntensity: number,
    signals: {
      rapidBacktracking: boolean;
      continuedInteraction: boolean;
      systemDisabled: boolean;
      frustrationSignals: boolean;
    }
  ) {
    if (signals.systemDisabled) {
      this.recordResistance(adaptationIntensity);
      return;
    }

    if (signals.rapidBacktracking || signals.frustrationSignals) {
      this.recordResistance(adaptationIntensity);
      return;
    }

    if (signals.continuedInteraction && !signals.rapidBacktracking) {
      // User continues interacting after adaptation = acceptance
      this.recordAcceptance(adaptationIntensity);
      return;
    }

    // Neutral if unclear
    this.recordNeutral(adaptationIntensity);
  }

  private pruneOldResponses() {
    const now = Date.now();
    const maxAge = 300000; // 5 minutes
    this.userResponses = this.userResponses.filter(
      r => now - r.timestamp < maxAge
    );
  }

  reset() {
    this.adaptationHistory = [];
    this.userResponses = [];
    this.currentTrustScore = 0.7;
  }
}

