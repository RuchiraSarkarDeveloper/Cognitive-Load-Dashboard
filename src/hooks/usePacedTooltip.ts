import { useState, useEffect, useRef } from 'react';
import { useCognitiveStore } from '../store/cognitiveStore';

/**
 * Hook for tooltips that respect cognitive pace
 * - Slower user = longer delay before showing tooltip
 * - Very slow pace = tooltips hidden entirely
 */
export function usePacedTooltip(content: string, enabled: boolean = true) {
  const [showTooltip, setShowTooltip] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const { getPaceInfo } = useCognitiveStore();
  const paceInfo = getPaceInfo();

  const handleMouseEnter = () => {
    if (!enabled) return;
    
    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Don't show tooltips if pace is very slow
    if (!paceInfo.shouldShowTooltips) {
      return;
    }

    const delay = paceInfo.tooltipDelay;

    timeoutRef.current = setTimeout(() => {
      setShowTooltip(true);
    }, delay);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setShowTooltip(false);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    showTooltip: enabled && showTooltip,
    tooltipProps: {
      onMouseEnter: handleMouseEnter,
      onMouseLeave: handleMouseLeave,
    },
  };
}

