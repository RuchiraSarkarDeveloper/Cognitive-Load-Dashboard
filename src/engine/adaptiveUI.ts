import { CognitiveLoadLevel, AdaptiveUIConfig } from '../types/cognitive';
import { ADAPTIVE_UI_CONFIGS } from '../constants/cognitive';

export class AdaptiveUISystem {
  private currentConfig: AdaptiveUIConfig;
  private root: HTMLElement;

  constructor() {
    this.currentConfig = ADAPTIVE_UI_CONFIGS.low;
    this.root = document.documentElement;
  }

  /**
   * Optionally receives details about microRecovery status, momentumPreserve, and pace regulation to stabilize transitions and smooth the UI when recovery occurs or momentum is detected.
   */
  adapt(level: CognitiveLoadLevel, score: number, opts?: { 
    microRecovery?: boolean; 
    recoveryTrend?: 'smooth' | 'sharp' | null; 
    momentumPreserve?: boolean;
    paceMultiplier?: number;
    animationSpeedMultiplier?: number;
    forecast?: {
      predictedScore: number;
      predictedLevel: CognitiveLoadLevel;
      confidence: number;
      horizonSeconds: number;
    };
    trustMultiplier?: number;
  }) {
    let targetConfig = ADAPTIVE_UI_CONFIGS[level];

    // If microRecovery detected, temporarily stabilize config (minimize change intensity)
    if (opts?.microRecovery) {
      // During recovery, soften all transitions more and smoothen scores
      targetConfig = {
        ...targetConfig,
        colorSaturation: Math.max(targetConfig.colorSaturation, 0.7),
        fontScale: Math.min(targetConfig.fontScale, 1.1),
        animationSpeed: Math.max(targetConfig.animationSpeed, 0.6),
        spacing: Math.min(targetConfig.spacing, 1.1),
        complexity: Math.max(targetConfig.complexity, 0.7),
      };
    }

    // COGNITIVE MOMENTUM PRESERVATION:
    // If high load + low variance (user is in flow), preserve momentum by:
    // - Freezing layout shifts (minimize spacing/font changes)
    // - Delaying animations (slower transitions)
    // - Suppressing non-critical UI updates (minimize config interpolation)
    if (opts?.momentumPreserve) {
      // Freeze layout: keep current spacing/fontScale (don't change aggressively)
      targetConfig = {
        ...targetConfig,
        spacing: this.currentConfig.spacing, // Freeze spacing
        fontScale: this.currentConfig.fontScale, // Freeze font scale
        animationSpeed: Math.max(targetConfig.animationSpeed, 0.3), // Delay animations (slower)
        complexity: Math.max(this.currentConfig.complexity, targetConfig.complexity), // Don't reduce complexity further
      };
    }

    // INVISIBLE PACE REGULATOR:
    // Adjust animation speed based on user's cognitive tempo (reaction times)
    if (opts?.animationSpeedMultiplier !== undefined) {
      // Lower multiplier = slower user = slower animations
      targetConfig = {
        ...targetConfig,
        animationSpeed: targetConfig.animationSpeed * opts.animationSpeedMultiplier,
      };
    }

    // COGNITIVE LOAD FORECAST:
    // Preemptively simplify UI if forecast predicts overload 30-90 seconds ahead
    // No visible warning - just smoother experience
    if (opts?.forecast && opts.forecast.confidence > 0.6) {
      const { predictedLevel, predictedScore } = opts.forecast;
      
      // If forecast predicts higher load than current, start adapting preemptively
      if (predictedScore > score + 10) {
        // Blend current config with predicted config (70% current, 30% predicted)
        // This creates a smooth transition before overload hits
        const predictedConfig = ADAPTIVE_UI_CONFIGS[predictedLevel];
        targetConfig = {
          colorSaturation: targetConfig.colorSaturation * 0.7 + predictedConfig.colorSaturation * 0.3,
          fontScale: targetConfig.fontScale * 0.7 + predictedConfig.fontScale * 0.3,
          animationSpeed: targetConfig.animationSpeed * 0.7 + predictedConfig.animationSpeed * 0.3,
          spacing: targetConfig.spacing * 0.7 + predictedConfig.spacing * 0.3,
          complexity: targetConfig.complexity * 0.7 + predictedConfig.complexity * 0.3,
          contrast: predictedConfig.contrast, // Use predicted contrast
        };
      }
    }

    // USER-TRUST CALIBRATION:
    // Adjust adaptation intensity based on user acceptance/resistance
    // High trust = full adaptation, Low trust = conservative adaptation
    const trustMultiplier = opts?.trustMultiplier ?? 1.0;
    
    // Apply trust multiplier to adaptation intensity
    // Lower trust = blend less aggressively toward target (more conservative)
    const baseInterpolationFactor = opts?.momentumPreserve ? 0.03 : (opts?.microRecovery ? 0.08 : 0.1);
    const interpolationFactor = baseInterpolationFactor * trustMultiplier;

    // Also modulate config changes based on trust
    // Low trust: keep closer to current config
    if (trustMultiplier < 0.6) {
      // Conservative adaptation: blend target config more gently
      targetConfig = {
        colorSaturation: this.lerp(this.currentConfig.colorSaturation, targetConfig.colorSaturation, trustMultiplier),
        fontScale: this.lerp(this.currentConfig.fontScale, targetConfig.fontScale, trustMultiplier),
        animationSpeed: this.lerp(this.currentConfig.animationSpeed, targetConfig.animationSpeed, trustMultiplier),
        spacing: this.lerp(this.currentConfig.spacing, targetConfig.spacing, trustMultiplier),
        complexity: this.lerp(this.currentConfig.complexity, targetConfig.complexity, trustMultiplier),
        contrast: targetConfig.contrast,
      };
    }

    this.currentConfig = this.interpolateConfig(
      this.currentConfig,
      targetConfig,
      interpolationFactor
    );

    this.applyToDOM(opts?.momentumPreserve, opts?.paceMultiplier);
  }

  private interpolateConfig(
    current: AdaptiveUIConfig,
    target: AdaptiveUIConfig,
    factor: number
  ): AdaptiveUIConfig {
    return {
      colorSaturation: this.lerp(current.colorSaturation, target.colorSaturation, factor),
      fontScale: this.lerp(current.fontScale, target.fontScale, factor),
      animationSpeed: this.lerp(current.animationSpeed, target.animationSpeed, factor),
      spacing: this.lerp(current.spacing, target.spacing, factor),
      complexity: this.lerp(current.complexity, target.complexity, factor),
      contrast: target.contrast,
    };
  }

  private lerp(start: number, end: number, factor: number): number {
    return start + (end - start) * factor;
  }

  private applyToDOM(momentumPreserve?: boolean, paceMultiplier?: number) {
    const { colorSaturation, fontScale, animationSpeed, spacing, complexity, contrast } =
      this.currentConfig;

    this.root.style.setProperty('--cognitive-saturation', colorSaturation.toFixed(2));
    this.root.style.setProperty('--cognitive-font-scale', fontScale.toFixed(2));
    this.root.style.setProperty('--cognitive-animation-speed', animationSpeed.toFixed(2));
    this.root.style.setProperty('--cognitive-spacing', spacing.toFixed(2));
    this.root.style.setProperty('--cognitive-complexity', complexity.toFixed(2));
    this.root.style.setProperty('--cognitive-contrast', contrast === 'soft' ? '0.85' : '1');
    
    // Pace regulation: set multiplier for UI timing
    if (paceMultiplier !== undefined) {
      this.root.style.setProperty('--cognitive-pace-multiplier', paceMultiplier.toFixed(2));
    }

    // Always set filter
    this.root.style.filter = `saturate(${colorSaturation})`;

    // Momentum preservation: delay animations, prevent layout shifts
    if (momentumPreserve) {
      // Slow down all transitions significantly (delay animations)
      this.root.style.transition = `filter ${4 / animationSpeed}s ease, transform ${4 / animationSpeed}s ease, opacity ${4 / animationSpeed}s ease`;
      // Prevent layout thrashing by hinting browser to optimize
      this.root.style.setProperty('--cognitive-momentum-preserve', '1');
      this.root.style.willChange = 'auto'; // Let browser optimize, don't force repaints
    } else {
      // Apply pace multiplier to transition duration
      const transitionDuration = paceMultiplier ? (2 / animationSpeed) / paceMultiplier : (2 / animationSpeed);
      this.root.style.transition = `filter ${transitionDuration}s ease`;
      this.root.style.setProperty('--cognitive-momentum-preserve', '0');
    }
  }

  getCurrentConfig(): AdaptiveUIConfig {
    return { ...this.currentConfig };
  }

  reset() {
    this.currentConfig = ADAPTIVE_UI_CONFIGS.low;
    this.applyToDOM();
  }
}
