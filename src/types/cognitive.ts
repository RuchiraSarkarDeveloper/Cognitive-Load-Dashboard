export type CognitiveLoadLevel = 'low' | 'medium' | 'high' | 'critical';

export interface CognitiveSignal {
  type: SignalType;
  value: number;
  timestamp: number;
  weight: number;
}

export type SignalType =
  | 'tab_switch'
  | 'focus_blur'
  | 'scroll_velocity'
  | 'scroll_reversal'
  | 'cursor_jitter'
  | 'idle_burst'
  | 'hover_hesitation'
  | 'navigation_loop';

export interface CognitiveState {
  loadScore: number;
  loadLevel: CognitiveLoadLevel;
  confidence: number;
  signals: CognitiveSignal[];
  trend: 'increasing' | 'decreasing' | 'stable';
  isEnabled: boolean;
  showTransparency: boolean;
  microRecovery?: boolean;
  recoveryTrend?: 'smooth' | 'sharp' | null;
  momentumPreserve?: boolean;
  forecast?: {
    predictedScore: number;
    predictedLevel: CognitiveLoadLevel;
    confidence: number;
    horizonSeconds: number;
  };
}

export interface AdaptiveUIConfig {
  colorSaturation: number;
  fontScale: number;
  animationSpeed: number;
  spacing: number;
  complexity: number;
  contrast: 'normal' | 'soft';
}

export interface TelemetryEvent {
  type: SignalType;
  timestamp: number;
  data?: any;
}
