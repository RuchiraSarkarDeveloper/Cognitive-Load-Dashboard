/**
 * Invisible Pace Regulator
 * Uses reaction time trends to estimate cognitive tempo and adjust UI timing accordingly.
 * 
 * The interface matches the user's nervous system speed:
 * - Animations slow down when user is slower
 * - Auto-advancing content pauses
 * - Tooltips delay or disappear
 */

interface ReactionTimeEvent {
  timestamp: number;
  reactionTime: number; // milliseconds
  type: 'hover_to_click' | 'event_to_event' | 'scroll_response';
}

export class PaceRegulator {
  private reactionTimes: ReactionTimeEvent[] = [];
  private maxHistory = 30;
  private baselineReactionTime: number = 200; // milliseconds - typical human reaction time
  private currentPaceMultiplier: number = 1.0; // 1.0 = normal pace, < 1.0 = slower, > 1.0 = faster

  /**
   * Record a reaction time event
   */
  recordReactionTime(reactionTime: number, type: ReactionTimeEvent['type']) {
    this.reactionTimes.push({
      timestamp: Date.now(),
      reactionTime,
      type,
    });

    if (this.reactionTimes.length > this.maxHistory) {
      this.reactionTimes.shift();
    }

    this.updatePaceMultiplier();
  }

  /**
   * Record hover-to-click reaction time
   */
  recordHoverToClick(hoverStartTime: number) {
    const reactionTime = Date.now() - hoverStartTime;
    this.recordReactionTime(reactionTime, 'hover_to_click');
  }

  /**
   * Record time between two events (e.g., scroll to next action)
   */
  recordEventToEvent(timeDelta: number) {
    this.recordReactionTime(timeDelta, 'event_to_event');
  }

  /**
   * Update pace multiplier based on recent reaction times
   */
  private updatePaceMultiplier() {
    if (this.reactionTimes.length < 5) {
      this.currentPaceMultiplier = 1.0;
      return;
    }

    // Get recent reaction times (last 10 seconds)
    const now = Date.now();
    const recent = this.reactionTimes.filter(
      rt => now - rt.timestamp < 10000
    );

    if (recent.length < 3) {
      this.currentPaceMultiplier = 1.0;
      return;
    }

    // Calculate average reaction time
    const avgReactionTime = recent.reduce((sum, rt) => sum + rt.reactionTime, 0) / recent.length;

    // Compare to baseline: if user is slower, pace multiplier decreases
    // If user is faster, pace multiplier increases (but cap at 1.0 to not rush them)
    const ratio = this.baselineReactionTime / avgReactionTime;
    
    // Clamp between 0.3 (very slow) and 1.0 (normal or faster)
    // If user is faster than baseline, keep at 1.0 (don't rush)
    this.currentPaceMultiplier = Math.max(0.3, Math.min(1.0, ratio));

    // Update baseline adaptively (learn user's normal pace)
    const alpha = 0.1; // learning rate
    this.baselineReactionTime = this.baselineReactionTime * (1 - alpha) + avgReactionTime * alpha;
  }

  /**
   * Get current pace multiplier (0.3 - 1.0)
   * Lower = slower cognitive tempo = slower UI
   */
  getPaceMultiplier(): number {
    return this.currentPaceMultiplier;
  }

  /**
   * Get recommended animation speed multiplier
   * Lower pace = slower animations
   */
  getAnimationSpeedMultiplier(): number {
    return this.currentPaceMultiplier;
  }

  /**
   * Get recommended tooltip delay (ms)
   * Slower pace = longer delay before showing tooltips
   */
  getTooltipDelay(): number {
    // Normal delay: 500ms, slower pace: up to 2000ms
    return 500 + (1 - this.currentPaceMultiplier) * 1500;
  }

  /**
   * Get recommended auto-advance pause duration (ms)
   * Slower pace = longer pause between auto-advancing content
   */
  getAutoAdvancePause(): number {
    // Normal: 3000ms, slower pace: up to 8000ms
    return 3000 + (1 - this.currentPaceMultiplier) * 5000;
  }

  /**
   * Should tooltips be shown at all?
   * Very slow pace = hide tooltips to reduce cognitive load
   */
  shouldShowTooltips(): boolean {
    return this.currentPaceMultiplier > 0.5;
  }

  /**
   * Get recommended transition duration multiplier
   */
  getTransitionMultiplier(): number {
    // Slower pace = longer transitions
    return 1 / this.currentPaceMultiplier;
  }

  reset() {
    this.reactionTimes = [];
    this.currentPaceMultiplier = 1.0;
    this.baselineReactionTime = 200;
  }
}

