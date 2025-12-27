import { create } from 'zustand';
import { CognitiveState, TelemetryEvent } from '../types/cognitive';
import { TelemetryEngine } from '../engine/telemetry';
import { SignalProcessor } from '../engine/signalProcessor';
import { CognitiveLoadEngine } from '../engine/loadEngine';
import { AdaptiveUISystem } from '../engine/adaptiveUI';
import { SoftFailureAnticipation } from '../engine/softFailure';
import { PaceRegulator } from '../engine/paceRegulator';
import { TrustCalibrationEngine } from '../engine/trustCalibration';

interface CognitiveStore extends CognitiveState {
  initialize: () => void;
  shutdown: () => void;
  toggle: () => void;
  setShowTransparency: (show: boolean) => void;
  updateLoad: () => void;
  recordHover: (element: string, x: number, y: number) => void;
  recordClick: (element: string, hoverDuration: number) => void;
  getSoftFailureMitigations: (element: string, x: number, y: number) => {
    increaseHitArea: boolean;
    addMicroDelay: boolean;
    requireIntentStabilization: boolean;
  };
  getPaceInfo: () => {
    paceMultiplier: number;
    tooltipDelay: number;
    shouldShowTooltips: boolean;
    autoAdvancePause: number;
  };
}

let telemetryEngine: TelemetryEngine | null = null;
let signalProcessor: SignalProcessor | null = null;
let loadEngine: CognitiveLoadEngine | null = null;
let adaptiveUI: AdaptiveUISystem | null = null;
let softFailureEngine: SoftFailureAnticipation | null = null;
let paceRegulator: PaceRegulator | null = null;
let trustCalibration: TrustCalibrationEngine | null = null;
let updateInterval: NodeJS.Timeout | null = null;
let lastAdaptationLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
let lastAdaptationIntensity: number = 0;

export const useCognitiveStore = create<CognitiveStore>((set, get) => ({
  loadScore: 0,
  loadLevel: 'low',
  confidence: 0,
  signals: [],
  trend: 'stable',
  isEnabled: true,
  showTransparency: false,
  microRecovery: false,
  recoveryTrend: null,
  momentumPreserve: false,

  initialize: () => {
    const { isEnabled } = get();
    if (!isEnabled) return;

    signalProcessor = new SignalProcessor();
    loadEngine = new CognitiveLoadEngine();
    adaptiveUI = new AdaptiveUISystem();
    softFailureEngine = new SoftFailureAnticipation();
    paceRegulator = new PaceRegulator();
    trustCalibration = new TrustCalibrationEngine();
    lastAdaptationLevel = 'low'; // Reset on initialize
    lastAdaptationIntensity = 0;

    telemetryEngine = new TelemetryEngine((event: TelemetryEvent) => {
      if (!signalProcessor || !loadEngine) return;

      const signal = signalProcessor.processEvent(event);
      loadEngine.addSignal(signal);
    });

    telemetryEngine.start();

    updateInterval = setInterval(() => {
      get().updateLoad();
    }, 1000);
  },

  shutdown: () => {
    if (telemetryEngine) {
      telemetryEngine.stop();
      telemetryEngine = null;
    }

    if (updateInterval) {
      clearInterval(updateInterval);
      updateInterval = null;
    }

    if (adaptiveUI) {
      adaptiveUI.reset();
      adaptiveUI = null;
    }

    signalProcessor = null;
    loadEngine = null;
    if (softFailureEngine) {
      softFailureEngine.reset();
      softFailureEngine = null;
    }
    if (paceRegulator) {
      paceRegulator.reset();
      paceRegulator = null;
    }
    if (trustCalibration) {
      trustCalibration.reset();
      trustCalibration = null;
    }
  },

  toggle: () => {
    const { isEnabled } = get();

    if (isEnabled) {
      // User disabling system = resistance signal
      if (trustCalibration) {
        trustCalibration.recordResistance(lastAdaptationIntensity);
      }
      get().shutdown();
    } else {
      get().initialize();
    }

    set({ isEnabled: !isEnabled });
  },

  setShowTransparency: (show: boolean) => {
    set({ showTransparency: show });
  },

  updateLoad: () => {
    if (!loadEngine || !adaptiveUI) return;

    const { score, level, confidence, trend, microRecovery, recoveryTrend, momentumPreserve, forecast } = loadEngine.calculateLoad();
    const signals = loadEngine.getSignals();

    // TRUST CALIBRATION: Track adaptation changes and infer user responses
    if (trustCalibration && level !== lastAdaptationLevel) {
      // Calculate adaptation intensity (how much UI changed)
      const intensityMap = { low: 0.1, medium: 0.3, high: 0.6, critical: 0.9 };
      const intensity = Math.abs(intensityMap[level] - intensityMap[lastAdaptationLevel]);
      lastAdaptationIntensity = intensity;
      
      // Record adaptation
      trustCalibration.recordAdaptation(level, intensity);
      
      // Infer user response from behavior patterns
      const recentSignals = signals.filter(s => Date.now() - s.timestamp < 10000);
      const rapidBacktracking = softFailureEngine?.detectBacktracking() || false;
      const continuedInteraction = recentSignals.length > 5;
      const frustrationSignals = recentSignals.some(s => 
        s.type === 'scroll_reversal' && s.value > 70
      );
      
      trustCalibration.inferResponseFromBehavior(intensity, {
        rapidBacktracking,
        continuedInteraction,
        systemDisabled: !get().isEnabled,
        frustrationSignals,
      });
      
      lastAdaptationLevel = level;
    }

    // Get trust-based adaptation multiplier
    const trustMultiplier = trustCalibration?.getAdaptationMultiplier() || 1.0;

    // Get pace multiplier from pace regulator
    const paceMultiplier = paceRegulator?.getPaceMultiplier() || 1.0;
    const animationSpeedMultiplier = paceRegulator?.getAnimationSpeedMultiplier() || 1.0;

    adaptiveUI.adapt(level, score, { 
      microRecovery, 
      recoveryTrend, 
      momentumPreserve,
      paceMultiplier,
      animationSpeedMultiplier,
      forecast,
      trustMultiplier,
    });

    set({
      loadScore: score,
      loadLevel: level,
      confidence,
      trend,
      signals,
      microRecovery,
      recoveryTrend,
      momentumPreserve,
      forecast,
    });
  },

  recordHover: (element: string, x: number, y: number) => {
    if (softFailureEngine) {
      softFailureEngine.recordHover(element, x, y);
    }
  },

  recordClick: (element: string, hoverDuration: number) => {
    if (softFailureEngine) {
      softFailureEngine.recordClick(element, hoverDuration);
    }
    // Also record reaction time for pace regulation
    if (paceRegulator && hoverDuration > 0) {
      paceRegulator.recordHoverToClick(Date.now() - hoverDuration);
    }
  },

  getSoftFailureMitigations: (element: string, x: number, y: number) => {
    if (!softFailureEngine) {
      return { increaseHitArea: false, addMicroDelay: false, requireIntentStabilization: false };
    }
    return softFailureEngine.getMitigationsForElement(element, x, y);
  },

  getPaceInfo: () => {
    if (!paceRegulator) {
      return {
        paceMultiplier: 1.0,
        tooltipDelay: 500,
        shouldShowTooltips: true,
        autoAdvancePause: 3000,
      };
    }
    return {
      paceMultiplier: paceRegulator.getPaceMultiplier(),
      tooltipDelay: paceRegulator.getTooltipDelay(),
      shouldShowTooltips: paceRegulator.shouldShowTooltips(),
      autoAdvancePause: paceRegulator.getAutoAdvancePause(),
    };
  },
}));
