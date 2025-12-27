import { CognitiveSignal } from '../types/cognitive';

interface HoverEvent {
  element: string; // element identifier or selector
  timestamp: number;
  x: number;
  y: number;
}

interface ClickEvent {
  element: string;
  timestamp: number;
  hoverDuration: number;
}

/**
 * Soft Failure Anticipation Engine
 * Detects patterns that predict imminent mistakes:
 * - Rapid hover switching (hovering over multiple buttons quickly)
 * - Cursor jitter near destructive actions
 * - Repeated backtracking (clicking then immediately clicking back)
 */
export class SoftFailureAnticipation {
  private hoverEvents: HoverEvent[] = [];
  private clickEvents: ClickEvent[] = [];
  private recentHovers: Map<string, number> = new Map(); // element -> last hover time
  private maxHoverHistory = 20;
  private maxClickHistory = 10;

  /**
   * Record a hover event on an interactive element
   */
  recordHover(element: string, x: number, y: number) {
    const now = Date.now();
    this.hoverEvents.push({ element, timestamp: now, x, y });
    
    if (this.hoverEvents.length > this.maxHoverHistory) {
      this.hoverEvents.shift();
    }

    // Track rapid hover switching (hovering over different elements quickly)
    const lastHoverTime = this.recentHovers.get(element);
    if (lastHoverTime && now - lastHoverTime < 500) {
      // Rapid hover detected
    }
    this.recentHovers.set(element, now);
  }

  /**
   * Record a click event
   */
  recordClick(element: string, hoverDuration: number) {
    const now = Date.now();
    this.clickEvents.push({ element, timestamp: now, hoverDuration });
    
    if (this.clickEvents.length > this.maxClickHistory) {
      this.clickEvents.shift();
    }
  }

  /**
   * Check if cursor jitter is detected near an element
   */
  checkJitterNearElement(element: string, currentX: number, currentY: number, threshold: number = 30): boolean {
    const recentHovers = this.hoverEvents.filter(
      h => h.element === element && Date.now() - h.timestamp < 2000
    );
    
    if (recentHovers.length < 3) return false;

    // Check if cursor is moving erratically near this element
    const distances = recentHovers.map(h => 
      Math.sqrt(Math.pow(h.x - currentX, 2) + Math.pow(h.y - currentY, 2))
    );
    const avgDistance = distances.reduce((a, b) => a + b, 0) / distances.length;
    
    // High variance in distances = jitter
    const variance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
    return variance > threshold && avgDistance < 50; // Close but erratic
  }

  /**
   * Detect rapid hover switching (indecision pattern)
   */
  detectRapidHoverSwitching(windowMs: number = 3000): boolean {
    const now = Date.now();
    const recentHovers = this.hoverEvents.filter(h => now - h.timestamp < windowMs);
    
    if (recentHovers.length < 4) return false;

    // Count unique elements hovered over
    const uniqueElements = new Set(recentHovers.map(h => h.element));
    
    // If hovering over 3+ different elements rapidly, that's indecision
    return uniqueElements.size >= 3;
  }

  /**
   * Detect repeated backtracking (clicking then immediately clicking back)
   */
  detectBacktracking(): boolean {
    if (this.clickEvents.length < 2) return false;

    const recentClicks = this.clickEvents.slice(-3);
    
    // Check if user clicked, then quickly clicked a different element (backtracking)
    for (let i = 1; i < recentClicks.length; i++) {
      const prev = recentClicks[i - 1];
      const curr = recentClicks[i];
      const timeDelta = curr.timestamp - prev.timestamp;
      
      // If clicked different element within 800ms, likely backtracking
      if (prev.element !== curr.element && timeDelta < 800) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Calculate failure risk score (0-100) based on all patterns
   */
  calculateFailureRisk(): number {
    let risk = 0;

    // Rapid hover switching adds risk
    if (this.detectRapidHoverSwitching()) {
      risk += 40;
    }

    // Backtracking adds risk
    if (this.detectBacktracking()) {
      risk += 30;
    }

    // Recent jitter signals add risk
    const recentJitter = this.hoverEvents.filter(
      h => Date.now() - h.timestamp < 2000
    );
    if (recentJitter.length > 5) {
      risk += 30;
    }

    return Math.min(100, risk);
  }

  /**
   * Get recommended UI mitigations for an element
   */
  getMitigationsForElement(element: string, currentX: number, currentY: number): {
    increaseHitArea: boolean;
    addMicroDelay: boolean;
    requireIntentStabilization: boolean;
  } {
    const risk = this.calculateFailureRisk();
    const hasJitter = this.checkJitterNearElement(element, currentX, currentY);
    const rapidSwitching = this.detectRapidHoverSwitching();

    return {
      increaseHitArea: risk > 30 || hasJitter,
      addMicroDelay: risk > 50 || rapidSwitching,
      requireIntentStabilization: risk > 70 || (hasJitter && rapidSwitching),
    };
  }

  reset() {
    this.hoverEvents = [];
    this.clickEvents = [];
    this.recentHovers.clear();
  }
}

