import { TelemetryEvent, SignalType } from '../types/cognitive';
import { SAMPLING_RATE_MS } from '../constants/cognitive';

type TelemetryCallback = (event: TelemetryEvent) => void;

export class TelemetryEngine {
  private callback: TelemetryCallback;
  private isActive = false;
  private rafId: number | null = null;

  private lastScrollY = 0;
  private lastScrollTime = 0;
  private scrollDirection = 0;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private mouseMovements: Array<{ x: number; y: number; time: number }> = [];
  private lastActivityTime = Date.now();
  private tabSwitchCount = 0;
  private focusBlurCount = 0;
  private visitedPaths = new Set<string>();
  private lastPath = '';
  private hoverStartTime = 0;

  constructor(callback: TelemetryCallback) {
    this.callback = callback;
  }

  start() {
    if (this.isActive) return;
    this.isActive = true;

    this.attachListeners();
    this.startSampling();
  }

  stop() {
    if (!this.isActive) return;
    this.isActive = false;

    this.detachListeners();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private attachListeners() {
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('focus', this.handleFocus);
    window.addEventListener('scroll', this.handleScroll, { passive: true });
    document.addEventListener('mousemove', this.handleMouseMove, { passive: true });
    document.addEventListener('mouseenter', this.handleMouseEnter);
    document.addEventListener('click', this.handleClick);
  }

  private detachListeners() {
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('focus', this.handleFocus);
    window.removeEventListener('scroll', this.handleScroll);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseenter', this.handleMouseEnter);
    document.removeEventListener('click', this.handleClick);
  }

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.tabSwitchCount++;
      this.emitSignal('tab_switch', this.tabSwitchCount);
    }
  };

  private handleBlur = () => {
    this.focusBlurCount++;
    this.emitSignal('focus_blur', this.focusBlurCount);
  };

  private handleFocus = () => {
    this.focusBlurCount++;
    this.emitSignal('focus_blur', this.focusBlurCount);
  };

  private handleScroll = () => {
    const now = Date.now();
    const scrollY = window.scrollY;
    const timeDelta = now - this.lastScrollTime;

    if (timeDelta > 0) {
      const distance = Math.abs(scrollY - this.lastScrollY);
      const velocity = distance / timeDelta;

      if (velocity > 2) {
        this.emitSignal('scroll_velocity', velocity);
      }

      const currentDirection = scrollY > this.lastScrollY ? 1 : -1;
      if (this.scrollDirection !== 0 && currentDirection !== this.scrollDirection) {
        this.emitSignal('scroll_reversal', 1);
      }

      this.scrollDirection = currentDirection;
    }

    this.lastScrollY = scrollY;
    this.lastScrollTime = now;
  };

  private handleMouseMove = (e: MouseEvent) => {
    const now = Date.now();
    this.mouseMovements.push({ x: e.clientX, y: e.clientY, time: now });

    if (this.mouseMovements.length > 10) {
      this.mouseMovements.shift();
    }

    const timeSinceLastActivity = now - this.lastActivityTime;
    if (timeSinceLastActivity > 5000) {
      this.emitSignal('idle_burst', timeSinceLastActivity);
    }

    this.lastActivityTime = now;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  };

  private handleMouseEnter = () => {
    this.hoverStartTime = Date.now();
  };

  private handleClick = () => {
    const now = Date.now();
    const hoverDuration = now - this.hoverStartTime;

    if (hoverDuration > 2000) {
      this.emitSignal('hover_hesitation', hoverDuration);
    }

    const currentPath = window.location.pathname;
    if (currentPath !== this.lastPath) {
      if (this.visitedPaths.has(currentPath)) {
        this.emitSignal('navigation_loop', this.visitedPaths.size);
      }
      this.visitedPaths.add(currentPath);
      this.lastPath = currentPath;
    }

    this.lastActivityTime = now;
  };

  private startSampling() {
    const sample = () => {
      if (!this.isActive) return;

      if (this.mouseMovements.length >= 5) {
        const jitter = this.calculateJitter();
        if (jitter > 0.5) {
          this.emitSignal('cursor_jitter', jitter);
        }
      }

      setTimeout(() => {
        this.rafId = requestAnimationFrame(sample);
      }, SAMPLING_RATE_MS);
    };

    this.rafId = requestAnimationFrame(sample);
  }

  private calculateJitter(): number {
    if (this.mouseMovements.length < 5) return 0;

    let totalDeviation = 0;
    for (let i = 1; i < this.mouseMovements.length - 1; i++) {
      const prev = this.mouseMovements[i - 1];
      const curr = this.mouseMovements[i];
      const next = this.mouseMovements[i + 1];

      const dx1 = curr.x - prev.x;
      const dy1 = curr.y - prev.y;
      const dx2 = next.x - curr.x;
      const dy2 = next.y - curr.y;

      const angle = Math.abs(Math.atan2(dy2, dx2) - Math.atan2(dy1, dx1));
      totalDeviation += angle;
    }

    return totalDeviation / (this.mouseMovements.length - 2);
  }

  private emitSignal(type: SignalType, value: number) {
    this.callback({
      type,
      timestamp: Date.now(),
      data: value,
    });
  }
}
