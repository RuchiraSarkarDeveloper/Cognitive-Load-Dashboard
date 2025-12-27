import { useState, useRef, useCallback } from 'react';
import { useCognitiveStore } from '../store/cognitiveStore';

interface UseSoftFailureReturn {
  onMouseEnter: (e: React.MouseEvent) => void;
  onMouseMove: (e: React.MouseEvent) => void;
  onClick: (e: React.MouseEvent, onClickHandler: () => void) => void;
  mitigations: {
    increaseHitArea: boolean;
    addMicroDelay: boolean;
    requireIntentStabilization: boolean;
  };
  className: string;
  style: React.CSSProperties;
}

/**
 * Hook for applying soft failure anticipation mitigations to interactive elements
 */
export function useSoftFailure(elementId: string): UseSoftFailureReturn {
  const { recordHover, recordClick, getSoftFailureMitigations } = useCognitiveStore();
  const hoverStartTime = useRef<number>(0);
  const [mitigations, setMitigations] = useState({
    increaseHitArea: false,
    addMicroDelay: false,
    requireIntentStabilization: false,
  });
  const [requiresStabilization, setRequiresStabilization] = useState(false);
  const stabilizationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = useCallback((e: React.MouseEvent) => {
    hoverStartTime.current = Date.now();
    recordHover(elementId, e.clientX, e.clientY);
    
    const mitigations = getSoftFailureMitigations(elementId, e.clientX, e.clientY);
    setMitigations(mitigations);
  }, [elementId, recordHover, getSoftFailureMitigations]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    recordHover(elementId, e.clientX, e.clientY);
    
    const mitigations = getSoftFailureMitigations(elementId, e.clientX, e.clientY);
    setMitigations(mitigations);
  }, [elementId, recordHover, getSoftFailureMitigations]);

  const handleClick = useCallback((e: React.MouseEvent, onClickHandler: () => void) => {
    const hoverDuration = Date.now() - hoverStartTime.current;
    recordClick(elementId, hoverDuration);

    const mitigations = getSoftFailureMitigations(elementId, e.clientX, e.clientY);

    // Intent stabilization: require hover for a minimum duration before allowing click
    if (mitigations.requireIntentStabilization && hoverDuration < 300) {
      e.preventDefault();
      e.stopPropagation();
      setRequiresStabilization(true);
      
      // Clear any existing timeout
      if (stabilizationTimeoutRef.current) {
        clearTimeout(stabilizationTimeoutRef.current);
      }
      
      // Show message briefly, then allow click
      stabilizationTimeoutRef.current = setTimeout(() => {
        setRequiresStabilization(false);
        // Retry click after stabilization
        onClickHandler();
      }, 200);
      return;
    }

    // Micro-delay: add small delay before executing action
    if (mitigations.addMicroDelay) {
      e.preventDefault();
      e.stopPropagation();
      setTimeout(() => {
        onClickHandler();
      }, 150);
      return;
    }

    // Normal click
    onClickHandler();
  }, [elementId, recordClick, getSoftFailureMitigations]);

  // Build className and style based on mitigations
  const className = [
    mitigations.increaseHitArea ? 'soft-failure-hit-area' : '',
    mitigations.addMicroDelay ? 'soft-failure-delay' : '',
    mitigations.requireIntentStabilization ? 'soft-failure-stabilize' : '',
  ].filter(Boolean).join(' ');

  const style: React.CSSProperties = {
    padding: mitigations.increaseHitArea ? '0.75rem 1.5rem' : undefined,
    minWidth: mitigations.increaseHitArea ? '120px' : undefined,
    minHeight: mitigations.increaseHitArea ? '44px' : undefined,
    transition: mitigations.addMicroDelay ? 'all 0.15s ease' : undefined,
    cursor: mitigations.requireIntentStabilization && requiresStabilization ? 'wait' : undefined,
  };

  return {
    onMouseEnter: handleMouseEnter,
    onMouseMove: handleMouseMove,
    onClick: handleClick,
    mitigations,
    className,
    style,
  };
}

