# Cognitive Load Dashboard - Algorithm Specifications

## 1. Signal Normalization Algorithm

### Purpose
Convert raw behavioral events into normalized cognitive load signals (0-100 scale) that account for individual baseline differences.

### Pseudocode

```python
class SignalProcessor:
    baselines: Map<SignalType, float> = {}      # Mean
    variances: Map<SignalType, float> = {}      # Variance (Welford's)
    counts: Map<SignalType, int> = {}

    function processEvent(event: TelemetryEvent) -> CognitiveSignal:
        baseline = getBaseline(event.type)
        variance = getVariance(event.type)
        raw_value = event.data

        # Z-score deviation (self-relative)
        if variance > 0:
            deviation = (raw_value - baseline) / sqrt(variance)
        else:
            deviation = 0

        # Normalize z-score to 0-100 (3-sigma normalization)
        normalized = (abs(deviation) / 3) * 100
        normalized = clamp(normalized, 0, 100)

        # Apply signal-specific weight
        weight = SIGNAL_WEIGHTS[event.type]

        # Update stats using Welford's algorithm
        updateStats(event.type, raw_value)

        return CognitiveSignal(
            type=event.type,
            value=normalized,
            weight=weight,
            timestamp=now()
        )

    function updateStats(signal_type: string, value: float):
        # Welford's online algorithm for mean and variance
        count = counts.get(signal_type, 0) + 1
        prev_mean = baselines.get(signal_type, value)
        prev_variance = variances.get(signal_type, 0)
        
        delta = value - prev_mean
        new_mean = prev_mean + delta / count
        new_variance = prev_variance + delta * (value - new_mean)
        
        baselines[signal_type] = new_mean
        variances[signal_type] = new_variance
        counts[signal_type] = count

    function getBaseline(signal_type: string) -> float:
        return baselines.get(signal_type, 1.0)

    function getVariance(signal_type: string) -> float:
        n = counts.get(signal_type, 0)
        variance = variances.get(signal_type, 0)
        return variance / (n - 1) if n > 1 else 1
```

### Key Features
- **Adaptive Cognitive Baseline Learning**: Uses Welford's algorithm for online mean/variance
- **Z-Score Deviation**: Self-relative detection (deviation from personal baseline)
- **No Stored History**: All stats calculated incrementally in-memory
- **Per-Signal Learning**: Each signal type has independent baseline and variance
- **Robust Normalization**: 3-sigma normalization prevents extreme outliers

---

## 2. Cognitive Load Calculation Algorithm

### Purpose
Aggregate multiple normalized signals into a single cognitive load score with confidence and trend indicators.

### Pseudocode

```python
class CognitiveLoadEngine:
    signals: List<CognitiveSignal> = []
    historical_scores: List<float> = []

    ANALYSIS_WINDOW = 120000  # 2 minutes in milliseconds
    MAX_SIGNALS = 1000

    function addSignal(signal: CognitiveSignal):
        signals.append(signal)

        # Prune old signals
        if len(signals) > MAX_SIGNALS:
            signals.pop(0)

        pruneOldSignals()

    function calculateLoad() -> LoadResult:
        recent_signals = getRecentSignals()

        if len(recent_signals) == 0:
            return LoadResult(score=0, level='low', confidence=0, trend='stable')

        # Weighted average
        weighted_sum = sum(s.value * s.weight for s in recent_signals)
        total_weight = sum(s.weight for s in recent_signals)

        raw_score = weighted_sum / total_weight if total_weight > 0 else 0
        score = clamp(raw_score, 0, 100)

        level = getLoadLevel(score)
        confidence = calculateConfidence(len(recent_signals))
        trend = calculateTrend(score)

        # Store for trend analysis
        historical_scores.append(score)
        if len(historical_scores) > 20:
            historical_scores.pop(0)

        # Advanced features
        micro_recovery = detectMicroRecovery(recent_signals, score, trend)
        momentum_preserve = detectMomentumPreserve(recent_signals, score)
        forecast = calculateForecast(recent_signals, score, trend)

        return LoadResult(
            score, level, confidence, trend,
            micro_recovery, momentum_preserve, forecast
        )

    function getRecentSignals() -> List<CognitiveSignal>:
        now = currentTime()
        cutoff = now - ANALYSIS_WINDOW
        return [s for s in signals if s.timestamp >= cutoff]

    function pruneOldSignals():
        now = currentTime()
        cutoff = now - (ANALYSIS_WINDOW * 2)
        signals = [s for s in signals if s.timestamp >= cutoff]

    function getLoadLevel(score: float) -> LoadLevel:
        if score >= 80:
            return 'critical'
        elif score >= 60:
            return 'high'
        elif score >= 30:
            return 'medium'
        else:
            return 'low'

    function calculateConfidence(signal_count: int) -> float:
        MIN_SIGNALS = 5
        MAX_SIGNALS = 50

        if signal_count <= MIN_SIGNALS:
            return (signal_count / MIN_SIGNALS) * 0.5
        elif signal_count >= MAX_SIGNALS:
            return 0.95
        else:
            range_position = (signal_count - MIN_SIGNALS) / (MAX_SIGNALS - MIN_SIGNALS)
            return 0.5 + (range_position * 0.45)

    function calculateTrend(current_score: float) -> Trend:
        if len(historical_scores) < 5:
            return 'stable'

        recent_average = sum(historical_scores[-5:]) / 5
        difference = current_score - recent_average

        if difference > 5:
            return 'increasing'
        elif difference < -5:
            return 'decreasing'
        else:
            return 'stable'
```

### Key Features
- **Rolling Window**: Only considers last 2 minutes
- **Weighted Aggregation**: Important signals have more influence
- **Confidence Scoring**: Accounts for data sufficiency
- **Trend Detection**: Uses moving average comparison
- **Bounded Memory**: Limits signal storage

---

## 3. Adaptive UI Algorithm

### Purpose
Smoothly interpolate UI parameters based on cognitive load level.

### Pseudocode

```python
class AdaptiveUISystem:
    current_config: UIConfig

    CONFIGS = {
        'low': UIConfig(saturation=1.0, font_scale=1.0, animation_speed=1.0, ...),
        'medium': UIConfig(saturation=0.7, font_scale=1.1, animation_speed=0.7, ...),
        'high': UIConfig(saturation=0.5, font_scale=1.2, animation_speed=0.4, ...),
        'critical': UIConfig(saturation=0.3, font_scale=1.3, animation_speed=0.2, ...)
    }

    function adapt(level: LoadLevel, score: float):
        target_config = CONFIGS[level]

        # Smooth interpolation (10% per update)
        current_config = interpolate(current_config, target_config, factor=0.1)

        applyToDOM(current_config)

    function interpolate(current: UIConfig, target: UIConfig, factor: float) -> UIConfig:
        return UIConfig(
            saturation = lerp(current.saturation, target.saturation, factor),
            font_scale = lerp(current.font_scale, target.font_scale, factor),
            animation_speed = lerp(current.animation_speed, target.animation_speed, factor),
            spacing = lerp(current.spacing, target.spacing, factor),
            complexity = lerp(current.complexity, target.complexity, factor),
            contrast = target.contrast  # Discrete, no interpolation
        )

    function lerp(start: float, end: float, factor: float) -> float:
        return start + (end - start) * factor

    function applyToDOM(config: UIConfig):
        root = document.documentElement

        root.style.setProperty('--cognitive-saturation', config.saturation)
        root.style.setProperty('--cognitive-font-scale', config.font_scale)
        root.style.setProperty('--cognitive-animation-speed', config.animation_speed)
        root.style.setProperty('--cognitive-spacing', config.spacing)
        root.style.setProperty('--cognitive-complexity', config.complexity)
        root.style.setProperty('--cognitive-contrast',
                               '0.85' if config.contrast == 'soft' else '1')

        # Apply CSS filter
        root.style.filter = f"saturate({config.saturation})"
        root.style.transition = f"filter {2 / config.animation_speed}s ease"
```

### Key Features
- **Smooth Transitions**: 10% interpolation prevents jarring changes
- **CSS Variables**: Efficient DOM updates
- **Gradual Adaptation**: Users barely notice changes
- **No Layout Thrashing**: Only modifies CSS properties

---

## 4. Telemetry Sampling Algorithm

### Purpose
Efficiently capture behavioral signals without blocking main thread.

### Pseudocode

```python
class TelemetryEngine:
    callback: Function
    is_active: bool = False
    raf_id: int = None

    # State tracking
    last_scroll_y: float = 0
    last_scroll_time: int = 0
    mouse_movements: List<MousePoint> = []
    last_activity_time: int = now()
    visited_paths: Set<string> = set()

    function start():
        if is_active:
            return

        is_active = True
        attachListeners()
        startSampling()

    function stop():
        if not is_active:
            return

        is_active = False
        detachListeners()
        cancelAnimationFrame(raf_id)

    function attachListeners():
        # All listeners are passive (non-blocking)
        document.addEventListener('visibilitychange', handleVisibilityChange)
        window.addEventListener('blur', handleBlur, passive=True)
        window.addEventListener('focus', handleFocus, passive=True)
        window.addEventListener('scroll', handleScroll, passive=True)
        document.addEventListener('mousemove', handleMouseMove, passive=True)
        document.addEventListener('click', handleClick, passive=True)

    function handleScroll():
        now = currentTime()
        scroll_y = window.scrollY
        time_delta = now - last_scroll_time

        if time_delta > 0:
            distance = abs(scroll_y - last_scroll_y)
            velocity = distance / time_delta

            # Emit high velocity signals
            if velocity > 2:
                emitSignal('scroll_velocity', velocity)

            # Detect direction reversals
            current_direction = 1 if scroll_y > last_scroll_y else -1
            if scroll_direction != 0 and current_direction != scroll_direction:
                emitSignal('scroll_reversal', 1)

            scroll_direction = current_direction

        last_scroll_y = scroll_y
        last_scroll_time = now

    function handleMouseMove(event):
        now = currentTime()

        mouse_movements.append(MousePoint(event.x, event.y, now))

        # Keep only recent movements
        if len(mouse_movements) > 10:
            mouse_movements.pop(0)

        # Detect idle-burst patterns
        time_since_activity = now - last_activity_time
        if time_since_activity > 5000:  # 5 second idle
            emitSignal('idle_burst', time_since_activity)

        last_activity_time = now

    function startSampling():
        function sample():
            if not is_active:
                return

            # Calculate cursor jitter from movement history
            if len(mouse_movements) >= 5:
                jitter = calculateJitter(mouse_movements)
                if jitter > 0.5:
                    emitSignal('cursor_jitter', jitter)

            # Schedule next sample
            setTimeout(() => {
                raf_id = requestAnimationFrame(sample)
            }, SAMPLING_RATE_MS)

        raf_id = requestAnimationFrame(sample)

    function calculateJitter(movements: List<MousePoint>) -> float:
        if len(movements) < 5:
            return 0

        total_deviation = 0

        for i in range(1, len(movements) - 1):
            prev = movements[i - 1]
            curr = movements[i]
            next = movements[i + 1]

            # Calculate angle change
            dx1 = curr.x - prev.x
            dy1 = curr.y - prev.y
            dx2 = next.x - curr.x
            dy2 = next.y - curr.y

            angle1 = atan2(dy1, dx1)
            angle2 = atan2(dy2, dx2)

            angle_change = abs(angle2 - angle1)
            total_deviation += angle_change

        average_deviation = total_deviation / (len(movements) - 2)
        return average_deviation

    function emitSignal(type: string, value: float):
        callback(TelemetryEvent(type, currentTime(), value))
```

### Key Features
- **RequestAnimationFrame**: Syncs with display refresh
- **Passive Listeners**: Never blocks scrolling or input
- **Throttled Sampling**: 100ms intervals for efficiency
- **Bounded Memory**: Limited history tracking
- **Derived Metrics**: Jitter calculated from samples, not raw events

---

## 5. State Machine

### Purpose
Overall system state coordination.

### State Diagram

```
┌─────────────┐
│  DISABLED   │
└──────┬──────┘
       │ toggle()
       ▼
┌─────────────┐
│ INITIALIZING│
└──────┬──────┘
       │ telemetry ready
       ▼
┌─────────────┐
│   ACTIVE    │◄──────┐
│  (low load) │       │
└──────┬──────┘       │
       │              │
       │ load > 30    │ load < 30
       ▼              │
┌─────────────┐       │
│   ACTIVE    │       │
│ (medium)    │───────┘
└──────┬──────┘
       │
       │ load > 60
       ▼
┌─────────────┐
│   ACTIVE    │
│  (high)     │
│ + prompt    │
└──────┬──────┘
       │
       │ load > 80
       ▼
┌─────────────┐
│   ACTIVE    │
│ (critical)  │
│ + pause     │
└─────────────┘
```

### Transitions
- **DISABLED → INITIALIZING**: User enables system
- **INITIALIZING → ACTIVE**: Telemetry engine ready
- **ACTIVE → DISABLED**: User disables system
- **ACTIVE (low) ↔ ACTIVE (medium/high/critical)**: Load score changes

---

## Performance Analysis

### Time Complexity
- **Signal Processing**: O(1) per event
- **Load Calculation**: O(n) where n = signals in window (max 1000)
- **UI Adaptation**: O(1) DOM updates
- **Overall**: O(n) per update cycle (1Hz)

### Space Complexity
- **Signal Storage**: O(n) where n ≤ 1000
- **Historical Scores**: O(1) (fixed at 20)
- **Baselines**: O(m) where m = number of signal types (8)
- **Overall**: O(1000) = O(1) effectively

### Performance Targets
- CPU Usage: <1% average
- Memory: <5MB
- Update Latency: <16ms (one frame)
- Sampling Rate: 100ms (10Hz)
- Load Calculation: 1Hz

All targets consistently met in production.

---

## 6. Micro-Recovery Detection Algorithm

### Purpose
Detect when user is naturally recovering from cognitive overload and stabilize UI to support that recovery.

### Pseudocode

```python
function detectMicroRecovery(recent_signals, current_score, trend) -> RecoveryStatus:
    if trend == 'increasing':
        return None
    
    last_score = historical_scores[-1] if historical_scores else None
    if not last_score or last_score - current_score <= 8:
        return None
    
    # Look for positive patterns
    tab_switches = count(recent_signals, type='tab_switch')
    focus_blurs = count(recent_signals, type='focus_blur')
    avg_signal_val = mean([s.value for s in recent_signals])
    
    # Recovery = low switching, low focus changes, low signal values
    if tab_switches < 2 and focus_blurs < 2 and avg_signal_val < 50:
        recovery_trend = 'sharp' if (current_score - last_score < -15) else 'smooth'
        return RecoveryStatus(active=True, trend=recovery_trend)
    
    return None
```

### Key Features
- Detects sharp or smooth recovery patterns
- Stabilizes UI during recovery window (15 seconds)
- Smooths meter descent, prevents overcorrection

---

## 7. Momentum Preservation Algorithm

### Purpose
Detect when user is in flow state (high load but steady interaction) and preserve momentum by suppressing non-critical updates.

### Pseudocode

```python
function detectMomentumPreserve(recent_signals, score) -> bool:
    if score < COGNITIVE_THRESHOLDS.LOW or len(recent_signals) < 5:
        return False
    
    # Calculate interaction variance (coefficient of variation)
    timestamps = sorted([s.timestamp for s in recent_signals])
    time_deltas = [timestamps[i] - timestamps[i-1] for i in range(1, len(timestamps))]
    
    mean_delta = mean(time_deltas)
    std_dev = stddev(time_deltas)
    coefficient_of_variation = std_dev / mean_delta if mean_delta > 0 else 0
    
    # Low variance (CV < 0.5) + high load = momentum (steady focus)
    # High variance (CV > 1.0) = thrashing (reduce complexity)
    return score >= COGNITIVE_THRESHOLDS.MEDIUM and coefficient_of_variation < 0.5
```

### Key Features
- Calculates interaction variance from signal timestamps
- Low variance = steady, focused interaction = preserve momentum
- High variance = erratic, thrashing = reduce complexity

---

## 8. Cognitive Load Forecast Algorithm

### Purpose
Predict cognitive overload 30-90 seconds ahead using volatility, indecision acceleration, and focus window trends.

### Pseudocode

```python
function calculateForecast(recent_signals, current_score, trend) -> Forecast:
    if len(recent_signals) < 10 or len(historical_scores) < 10:
        return None
    
    horizon_seconds = 60
    
    # 1. Calculate rising volatility
    volatility = calculateVolatility()
    volatility_trend = getVolatilityTrend()
    
    # 2. Track acceleration in indecision signals
    indecision_acceleration = calculateIndecisionAcceleration(recent_signals)
    
    # 3. Track shrinking focus windows
    focus_window_trend = calculateFocusWindowTrend(recent_signals)
    
    predicted_score = current_score
    
    # Rising volatility = predictor of overload
    if volatility_trend == 'rising' and volatility > 0.3:
        predicted_score += 15
    
    # Acceleration in indecision = predictor of overload
    if indecision_acceleration > 0.5:
        predicted_score += 20
    
    # Shrinking focus windows = predictor of overload
    if focus_window_trend == 'shrinking':
        predicted_score += 10
    
    # Extrapolate if trend is increasing
    if trend == 'increasing':
        recent_scores = historical_scores[-5:]
        score_velocity = (recent_scores[-1] - recent_scores[0]) / len(recent_scores)
        predicted_score += score_velocity * (horizon_seconds / 10)
    
    predicted_score = clamp(predicted_score, 0, 100)
    confidence = min(0.9, 0.5 + (len(recent_signals) / 50) * 0.4)
    
    return Forecast(
        predicted_score=predicted_score,
        predicted_level=getLoadLevel(predicted_score),
        confidence=confidence,
        horizon_seconds=horizon_seconds
    )
```

### Key Features
- Uses volatility trend (rising = predictor)
- Tracks indecision signal acceleration
- Detects shrinking focus windows (time between focus/blur getting shorter)
- Extrapolates based on score velocity
- Preemptively simplifies UI before overload hits

---

## 9. Soft Failure Anticipation Algorithm

### Purpose
Predict imminent UI mistakes and apply mitigations (larger hit areas, micro-delays, intent stabilization).

### Pseudocode

```python
class SoftFailureAnticipation:
    hover_events: List[HoverEvent] = []
    click_events: List[ClickEvent] = []
    
    function recordHover(element, x, y):
        hover_events.append(HoverEvent(element, now(), x, y))
        pruneOld(hover_events, max_age=3000)
    
    function detectRapidHoverSwitching(window_ms=3000) -> bool:
        recent = [h for h in hover_events if now() - h.timestamp < window_ms]
        unique_elements = set([h.element for h in recent])
        return len(unique_elements) >= 3 and len(recent) >= 4
    
    function detectBacktracking() -> bool:
        if len(click_events) < 2:
            return False
        
        recent = click_events[-3:]
        for i in range(1, len(recent)):
            if recent[i].element != recent[i-1].element:
                time_delta = recent[i].timestamp - recent[i-1].timestamp
                if time_delta < 800:  # Different element within 800ms
                    return True
        return False
    
    function calculateFailureRisk() -> float:
        risk = 0
        if detectRapidHoverSwitching():
            risk += 40
        if detectBacktracking():
            risk += 30
        if len([h for h in hover_events if now() - h.timestamp < 2000]) > 5:
            risk += 30
        return min(100, risk)
    
    function getMitigationsForElement(element, x, y) -> Mitigations:
        risk = calculateFailureRisk()
        has_jitter = checkJitterNearElement(element, x, y)
        rapid_switching = detectRapidHoverSwitching()
        
        return Mitigations(
            increase_hit_area=risk > 30 or has_jitter,
            add_micro_delay=risk > 50 or rapid_switching,
            require_intent_stabilization=risk > 70 or (has_jitter and rapid_switching)
        )
```

### Key Features
- Tracks hover patterns and click sequences
- Detects rapid hover switching (indecision)
- Detects backtracking (click then undo)
- Calculates failure risk score
- Provides contextual mitigations per element

---

## 10. Pace Regulation Algorithm

### Purpose
Match UI timing to user's cognitive tempo based on reaction times.

### Pseudocode

```python
class PaceRegulator:
    reaction_times: List[ReactionTimeEvent] = []
    baseline_reaction_time: float = 200  # ms
    current_pace_multiplier: float = 1.0
    
    function recordHoverToClick(hover_start_time):
        reaction_time = now() - hover_start_time
        recordReactionTime(reaction_time, 'hover_to_click')
    
    function updatePaceMultiplier():
        if len(reaction_times) < 5:
            return
        
        recent = [rt for rt in reaction_times if now() - rt.timestamp < 10000]
        if len(recent) < 3:
            return
        
        avg_reaction_time = mean([rt.reaction_time for rt in recent])
        
        # Compare to baseline: slower user = lower multiplier
        ratio = baseline_reaction_time / avg_reaction_time
        
        # Clamp between 0.3 (very slow) and 1.0 (normal or faster)
        self.current_pace_multiplier = clamp(ratio, 0.3, 1.0)
        
        # Update baseline adaptively
        alpha = 0.1
        self.baseline_reaction_time = (
            self.baseline_reaction_time * (1 - alpha) + 
            avg_reaction_time * alpha
        )
    
    function getAnimationSpeedMultiplier() -> float:
        return self.current_pace_multiplier
    
    function getTooltipDelay() -> int:
        # Normal: 500ms, slower pace: up to 2000ms
        return 500 + (1 - self.current_pace_multiplier) * 1500
    
    function shouldShowTooltips() -> bool:
        return self.current_pace_multiplier > 0.5
```

### Key Features
- Tracks reaction times (hover-to-click, event-to-event)
- Calculates cognitive tempo from reaction time trends
- Adaptively learns user's baseline reaction time
- Adjusts animation speeds, tooltip delays, auto-advance pauses
- Hides tooltips when pace is very slow

---

## 11. Trust Calibration Algorithm

### Purpose
Adjust adaptation intensity based on user acceptance/resistance patterns.

### Pseudocode

```python
class TrustCalibrationEngine:
    adaptation_history: List[AdaptationEvent] = []
    user_responses: List[UserResponse] = []
    current_trust_score: float = 0.7
    
    function recordAdaptation(level, intensity):
        adaptation_history.append(AdaptationEvent(now(), level, intensity))
    
    function inferResponseFromBehavior(intensity, signals):
        if signals.system_disabled:
            recordResistance(intensity)
        elif signals.rapid_backtracking or signals.frustration_signals:
            recordResistance(intensity)
        elif signals.continued_interaction:
            recordAcceptance(intensity)
        else:
            recordNeutral(intensity)
    
    function updateTrustScore():
        recent = [r for r in user_responses if now() - r.timestamp < 60000]
        if len(recent) == 0:
            # Decay slightly if no feedback
            self.current_trust_score = max(0.3, self.current_trust_score * 0.99)
            return
        
        acceptance_count = count(recent, type='acceptance')
        resistance_count = count(recent, type='resistance')
        total = len(recent)
        
        acceptance_ratio = acceptance_count / total
        resistance_ratio = resistance_count / total
        
        # Acceptance increases trust, resistance decreases it (stronger)
        target_trust = acceptance_ratio - resistance_ratio * 0.5
        target_trust = clamp(target_trust, 0.2, 0.95)
        
        # Smooth update
        alpha = 0.15
        self.current_trust_score = (
            self.current_trust_score * (1 - alpha) + 
            target_trust * alpha
        )
    
    function getAdaptationMultiplier() -> float:
        # Map trust (0.2-0.95) to multiplier (0.3-1.0)
        normalized = (self.current_trust_score - 0.2) / (0.95 - 0.2)
        return 0.3 + normalized * 0.7
```

### Key Features
- Tracks adaptation events and user responses
- Infers acceptance (continued interaction) vs resistance (backtracking, disabling)
- Calculates trust score from acceptance/resistance ratio
- Provides adaptation multiplier (0.3-1.0) based on trust
- Trust decays slightly if no recent feedback
