# Cognitive Load Dashboard - System Architecture

## Overview

A privacy-first, client-side cognitive load monitoring system that uses only behavioral telemetry to infer mental strain and adaptively simplifies the UI to reduce cognitive burden.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERACTIONS                        │
│  (mouse, keyboard, scroll, focus, navigation, tabs)             │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    TELEMETRY ENGINE                              │
│  • Event Listeners (passive, non-invasive)                      │
│  • RequestAnimationFrame sampling                               │
│  • Signal emission                                              │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                   SIGNAL PROCESSOR                               │
│  • Adaptive baseline learning (Welford's algorithm)             │
│  • Z-score deviation calculation                                │
│  • Per-signal variance tracking                                 │
│  • Self-personalizing thresholds                                │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│               COGNITIVE LOAD ENGINE                              │
│  • Rolling window analysis (2 min)                              │
│  • Weighted scoring (0-100)                                     │
│  • Confidence calculation                                       │
│  • Trend detection                                              │
│  • Micro-recovery detection                                     │
│  • Momentum preservation detection                              │
│  • Load forecast (30-90s ahead)                                │
└───────┬─────────────────────────────────────────────────────────┘
        │
        ├──────────────────────────────────────────────────────────┐
        │                                                          │
        ▼                                                          ▼
┌──────────────────────────────┐        ┌──────────────────────────────┐
│      SOFT FAILURE ENGINE     │        │      PACE REGULATOR          │
│  • Rapid hover detection     │        │  • Reaction time tracking   │
│  • Cursor jitter analysis    │        │  • Cognitive tempo inference│
│  • Backtracking detection    │        │  • Animation speed adapt    │
│  • Failure risk scoring      │        │  • Tooltip delay adapt       │
└──────────────┬───────────────┘        └──────────────┬───────────────┘
               │                                        │
               └────────────────┬───────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                  ADAPTIVE UI SYSTEM                              │
│  • CSS variable manipulation                                    │
│  • Color saturation reduction                                   │
│  • Font scaling                                                 │
│  • Animation speed adjustment                                   │
│  • Complexity reduction                                         │
│  • Trust-based intensity modulation                             │
│  • Pace-aware timing                                            │
│  • Preemptive simplification (forecast)                         │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    UI COMPONENTS                                 │
│  • Load Meter (visualization + recovery + momentum)             │
│  • Signal Visualization                                         │
│  • Calm Intervention (high load)                                │
│  • Privacy Controls (transparency + explainability)              │
│  • DemoArea (decision reduction + hesitation-aware)             │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              TRUST CALIBRATION ENGINE                            │
│  • Adaptation event tracking                                    │
│  • User response inference                                      │
│  • Trust score calculation                                      │
│  • Adaptation intensity modulation                              │
└─────────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Telemetry Engine (`/src/engine/telemetry.ts`)

**Purpose**: Passive behavioral signal capture

**Signals Tracked**:
- Tab switching (visibility changes)
- Focus/blur cycles (window attention)
- Scroll velocity (rapid movements)
- Scroll reversals (indecision)
- Cursor jitter (micro-movements)
- Idle-burst patterns (inactivity followed by activity)
- Hover hesitation (pre-click delays)
- Navigation loops (revisiting pages)

**Performance**:
- Uses `requestAnimationFrame` for efficient sampling
- Passive event listeners (no blocking)
- Target: <1% CPU usage

**Privacy**:
- No content capture
- No raw event storage
- Memory-only processing

### 2. Signal Processor (`/src/engine/signalProcessor.ts`)

**Purpose**: Normalize and weight behavioral signals with adaptive baseline learning

**Algorithm**:
```
1. Track per-signal mean and variance using Welford's algorithm (online)
2. Calculate z-score deviation: (value - mean) / sqrt(variance)
3. Normalize z-score to 0-100 scale (3-sigma normalization)
4. Apply signal-specific weights
5. Return normalized signal (0-100)
6. Update baseline adaptively (exponential moving average)
```

**Key Features**:
- **Adaptive Cognitive Baseline Learning**: Learns personal "normal" for each signal type
- Self-calibrating baselines using rolling mean/variance
- Z-score deviation (self-relative, not absolute thresholds)
- Handles individual behavioral patterns
- Reduces false positives
- No stored history - all in-memory, session-only

### 3. Cognitive Load Engine (`/src/engine/loadEngine.ts`)

**Purpose**: Calculate real-time cognitive load score with advanced features

**Algorithm**:
```
score = Σ(signal.value × signal.weight) / Σ(signal.weight)

Load Levels:
- Low: 0-30
- Medium: 31-60
- High: 61-80
- Critical: 81-100

Confidence = f(signal_count, min=5, max=50)
Trend = current_score vs. 5-point moving average
```

**Analysis Window**: 2 minutes (rolling)

**Advanced Features**:
- **Micro-Recovery Detection**: Detects when load drops with positive behavioral patterns (steady focus, reduced switching)
- **Momentum Preservation**: Calculates interaction variance - low variance + high load = preserve flow
- **Load Forecast**: Predicts overload 30-90s ahead using volatility, indecision acceleration, and focus window trends

**Output**:
- Load score (0-100)
- Load level (low/medium/high/critical)
- Confidence (0-1)
- Trend (increasing/decreasing/stable)
- Micro-recovery status (boolean, trend type)
- Momentum preserve status (boolean)
- Forecast (predicted score, level, confidence, horizon)

### 4. Adaptive UI System (`/src/engine/adaptiveUI.ts`)

**Purpose**: Dynamically modify interface based on cognitive load with advanced adaptations

**Adaptations by Load Level**:

| Metric           | Low  | Medium | High | Critical |
|------------------|------|--------|------|----------|
| Color Saturation | 100% | 70%    | 50%  | 30%      |
| Font Scale       | 1.0x | 1.1x   | 1.2x | 1.3x     |
| Animation Speed  | 1.0x | 0.7x   | 0.4x | 0.2x     |
| Spacing          | 1.0x | 1.15x  | 1.3x | 1.5x     |
| Complexity       | 100% | 70%    | 40%  | 20%      |
| Contrast Mode    | Normal | Normal | Soft | Soft   |

**Advanced Features**:
- **Micro-Recovery Support**: Stabilizes config during recovery, smooths transitions
- **Momentum Preservation**: Freezes layout shifts, delays animations when user is in flow
- **Pace Regulation**: Adjusts animation speeds based on user's cognitive tempo (reaction times)
- **Forecast-Based Preemption**: Starts simplifying before overload hits (blends current + predicted config)
- **Trust-Based Intensity**: Modulates adaptation strength based on user acceptance/resistance

**Implementation**:
- CSS custom properties (`--cognitive-*`, `--cognitive-pace-multiplier`)
- Smooth interpolation (variable rate based on trust and momentum)
- Applied to document root
- No layout thrashing

### 5. Soft Failure Anticipation (`/src/engine/softFailure.ts`)

**Purpose**: Predict and prevent imminent UI mistakes

**Features**:
- Tracks rapid hover switching (indecision pattern)
- Detects cursor jitter near interactive elements
- Detects repeated backtracking (click then undo)
- Calculates failure risk score (0-100)
- Provides mitigations: increase hit area, add micro-delay, require intent stabilization

**Integration**: Used via `useSoftFailure` hook in components

### 6. Pace Regulator (`/src/engine/paceRegulator.ts`)

**Purpose**: Match UI timing to user's cognitive tempo

**Features**:
- Tracks reaction times (hover-to-click, event-to-event)
- Calculates cognitive tempo from reaction time trends
- Adaptively learns user's baseline reaction time
- Provides pace multiplier (0.3-1.0)
- Adjusts animation speeds, tooltip delays, auto-advance pauses

**Integration**: Applied to all UI animations and timing

### 7. Trust Calibration Engine (`/src/engine/trustCalibration.ts`)

**Purpose**: Adjust adaptation intensity based on user acceptance/resistance

**Features**:
- Tracks adaptation events and user responses
- Infers acceptance (continued interaction) vs resistance (backtracking, disabling)
- Calculates trust score (0-1) from acceptance/resistance ratio
- Provides adaptation multiplier (0.3-1.0) based on trust
- Trust decays slightly if no recent feedback

**Integration**: Modulates all UI adaptation intensity

### 8. State Management (`/src/store/cognitiveStore.ts`)

**Purpose**: Central state management with Zustand

**State**:
- loadScore, loadLevel, confidence, trend
- signals array (last 1000)
- isEnabled, showTransparency
- microRecovery, recoveryTrend
- momentumPreserve
- forecast (predicted score, level, confidence, horizon)

**Actions**:
- initialize() - Start telemetry and all engines
- shutdown() - Stop telemetry and reset engines
- toggle() - Enable/disable system
- updateLoad() - Recalculate (1Hz)
- recordHover/recordClick() - For soft failure tracking
- getSoftFailureMitigations() - Get mitigations for element
- getPaceInfo() - Get pace-based timing info

## UI Components

### LoadMeter
- Visual representation of cognitive load
- Color-coded by level
- Shows trend direction
- Displays confidence
- Shows micro-recovery status
- Shows momentum preservation status

### SignalVisualization
- Per-signal type breakdown
- Adaptive complexity (reduces at high load)
- Real-time intensity bars

### CalmIntervention
- Appears at high/critical load
- Non-judgmental messaging
- Optional 30-second pause (critical only)
- Dismissible

### PrivacyControls
- Power toggle
- Transparency panel ("How it works")
- Explainability panel ("What we noticed")
- Natural language explanations
- Always accessible

### DemoArea
- Interactive demo with tabs and items
- Decision surface reduction (hides unused tabs/items under load)
- Hesitation-aware content reflow
- Soft failure mitigations (larger hit areas, micro-delays)
- Pace-aware interactions

## Key Innovations

### 1. Adaptive Cognitive Baseline Learning
Learns personal "normal" for each user without storing history. Uses Welford's algorithm for online mean/variance calculation. Detects deviations from self, not absolute thresholds. "We don't detect stress. We learn deviation from self."

### 2. Micro-Recovery Detection
Detects when users are naturally recovering (load dropping with positive patterns) and stabilizes UI to support that recovery. Smooths meter descent, prevents overcorrection.

### 3. Decision Surface Reduction AI
Dynamically reduces decision complexity by tracking action utility and hiding unused actions under load. "We optimize for fewer decisions, not fewer pixels."

### 4. Hesitation-Aware Content Reflow
Detects reading paralysis and adjusts text layout (spacing, width, focus highlighting) without messages or tooltips. UI helps thinking by changing shape.

### 5. Cognitive Momentum Preservation
Prevents breaking user's flow when they're barely holding it together. High load + low variance = preserve momentum. Suppresses non-critical updates, delays animations.

### 6. Soft Failure Anticipation
Predicts imminent mistakes (rapid hover switching, cursor jitter near actions) and softens UI (larger hit areas, micro-delays, intent stabilization). No "Are you sure?" dialogs.

### 7. Invisible Pace Regulator
Uses reaction time trends to estimate cognitive tempo. Animations slow when user is slower, tooltips delay appropriately, auto-advancing content pauses. Interface matches nervous system speed.

### 8. Cognitive Load Forecast
Predicts overload 30-90 seconds ahead using volatility, indecision acceleration, and focus window trends. Starts simplifying preemptively. "Prediction without intervention messaging = maturity."

### 9. User-Trust Calibration Engine
Adjusts adaptation intensity based on user acceptance/resistance. If user resists changes → dial down. If accepts → increase effectiveness. "Adaptive systems fail when they don't adapt the adaptation."

### 10. Explainability-on-Demand
Calm, natural language explanations of what interface noticed and how it adjusted. No numbers, no scary language, no judgment. Contextual, non-numeric explanations.

### 11. No-Network Architecture
Everything runs client-side. Zero data transmission. Privacy by design.

### 12. Ethical Design
- No emotion labeling
- No mental health diagnosis
- No productivity shaming
- No manipulation

### 13. Non-Intrusive Telemetry
Passive observation only. No content capture, screenshots, or keylogging.

## Performance Characteristics

- **Startup time**: <100ms
- **CPU usage**: <1% average
- **Memory**: ~5MB
- **Update frequency**: 1Hz (load calculation)
- **Sampling rate**: 100ms (telemetry)
- **Signal storage**: Last 1000 signals
- **Analysis window**: 2 minutes

## Privacy Guarantees

1. **No Storage**: All processing in-memory
2. **No Transmission**: Zero network requests for telemetry
3. **No Content**: Never reads text, images, or form data
4. **No Identifiers**: No tracking, cookies, or fingerprinting
5. **User Control**: Can disable anytime
6. **Transparency**: Full disclosure of methods

## Extensibility

### Adding New Signals
1. Define signal type in `types/cognitive.ts`
2. Add weight in `constants/cognitive.ts`
3. Implement detection in `TelemetryEngine`
4. Signal processor handles automatically

### Custom Adaptations
1. Define new adaptation in `AdaptiveUISystem`
2. Add CSS variables in `index.css`
3. Update `ADAPTIVE_UI_CONFIGS`

### Alternative Load Algorithms
Swap `CognitiveLoadEngine` implementation. Interface remains stable.

## Interview Talking Points

1. **Technical Depth**: Multi-layered architecture with clear separation of concerns
2. **UX Maturity**: Adaptive UI that helps rather than disrupts
3. **Performance**: Efficient telemetry using RAF and passive listeners
4. **Privacy Engineering**: Privacy by architecture, not policy
5. **Ethical AI**: Respects human autonomy and mental states
6. **Product Thinking**: Solves real problem (burnout) before users know they need it
7. **Scalability**: Plug-in architecture for future signals
8. **Accessibility**: Larger text, slower animations benefit all users
9. **Research-Backed**: Based on cognitive psychology and attention theory
10. **Novel Category**: Not a clone - creates new product space

## Future Enhancements

- Machine learning for personalized baselines
- Time-of-day awareness
- Break scheduling recommendations
- Integration with focus modes
- Multi-device synchronization (privacy-preserving)
- Exportable insights (aggregated only)
- Team dashboard (anonymous aggregate)
- Browser extension version
- Mobile SDK
- API for third-party tools

## Conclusion

This system demonstrates:
- Deep technical expertise
- UX design maturity
- Ethical technology principles
- Product innovation capability
- Research-to-implementation skills

It's not just a dashboard - it's a complete paradigm for human-centric, adaptive interfaces.
