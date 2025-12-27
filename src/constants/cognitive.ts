import { SignalType } from '../types/cognitive';

export const COGNITIVE_THRESHOLDS = {
  LOW: 30,
  MEDIUM: 60,
  HIGH: 80,
  CRITICAL: 100,
} as const;

export const SIGNAL_WEIGHTS: Record<SignalType, number> = {
  tab_switch: 0.15,
  focus_blur: 0.18,
  scroll_velocity: 0.12,
  scroll_reversal: 0.16,
  cursor_jitter: 0.10,
  idle_burst: 0.14,
  hover_hesitation: 0.08,
  navigation_loop: 0.07,
};

export const ANALYSIS_WINDOW_MS = 120000;
export const SAMPLING_RATE_MS = 100;
export const MAX_SIGNALS_STORED = 1000;

export const ADAPTIVE_UI_CONFIGS = {
  low: {
    colorSaturation: 1.0,
    fontScale: 1.0,
    animationSpeed: 1.0,
    spacing: 1.0,
    complexity: 1.0,
    contrast: 'normal' as const,
  },
  medium: {
    colorSaturation: 0.7,
    fontScale: 1.1,
    animationSpeed: 0.7,
    spacing: 1.15,
    complexity: 0.7,
    contrast: 'normal' as const,
  },
  high: {
    colorSaturation: 0.5,
    fontScale: 1.2,
    animationSpeed: 0.4,
    spacing: 1.3,
    complexity: 0.4,
    contrast: 'soft' as const,
  },
  critical: {
    colorSaturation: 0.3,
    fontScale: 1.3,
    animationSpeed: 0.2,
    spacing: 1.5,
    complexity: 0.2,
    contrast: 'soft' as const,
  },
} as const;

export const CALM_MESSAGES = {
  high: [
    "Let's simplify things for a moment.",
    "Taking it one step at a time.",
    "Focusing on what matters most.",
  ],
  critical: [
    "Let's slow things down for a moment.",
    "Everything can wait 30 seconds.",
    "A brief pause helps everything.",
  ],
} as const;
