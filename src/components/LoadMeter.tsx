import { useCognitiveStore } from '../store/cognitiveStore';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export function LoadMeter() {
  const { loadScore, loadLevel, confidence, trend, microRecovery, recoveryTrend, momentumPreserve } = useCognitiveStore();

  const getColorClass = () => {
    switch (loadLevel) {
      case 'low':
        return 'from-emerald-400 to-teal-500';
      case 'medium':
        return 'from-amber-400 to-orange-500';
      case 'high':
        return 'from-orange-500 to-red-500';
      case 'critical':
        return 'from-red-500 to-rose-600';
      default:
        return 'from-gray-400 to-gray-500';
    }
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'increasing':
        return <TrendingUp className="w-4 h-4" />;
      case 'decreasing':
        return <TrendingDown className="w-4 h-4" />;
      default:
        return <Minus className="w-4 h-4" />;
    }
  };

  const getLoadLabel = () => {
    switch (loadLevel) {
      case 'low':
        return 'Comfortable';
      case 'medium':
        return 'Engaged';
      case 'high':
        return 'Focused';
      case 'critical':
        return 'Intense';
      default:
        return 'Unknown';
    }
  };

  return (
    <div
      className="relative w-full max-w-2xl mx-auto p-8 rounded-3xl bg-white/50 backdrop-blur-sm border border-gray-200"
      style={{
        transform: `scale(${1 / parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cognitive-font-scale') || '1')})`,
        transformOrigin: 'center',
        transition: 'transform 2s ease',
      }}
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-light text-gray-800">{getLoadLabel()}</h2>
          <p className="text-sm text-gray-500 mt-1">
            Confidence: {Math.round(confidence * 100)}%
          </p>
          {microRecovery && (
            <p className="text-xs text-emerald-500 mt-2 animate-pulse">
              Recovery detected — smoothing pace
              {recoveryTrend === 'sharp' && ' (sharp drop)'}
              {recoveryTrend === 'smooth' && ' (steady)'}
            </p>
          )}
          {momentumPreserve && !microRecovery && (
            <p className="text-xs text-blue-500 mt-2">
              Preserving flow — minimizing interruptions
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 text-gray-600">
          {getTrendIcon()}
          <span className="text-sm capitalize">{trend}</span>
        </div>
      </div>

      <div className="relative h-4 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full bg-gradient-to-r ${getColorClass()} transition-all duration-1000 ease-out`}
          style={{ width: `${loadScore}%` }}
        />
      </div>

      <div className="mt-4 flex justify-between text-xs text-gray-400">
        <span>0</span>
        <span>25</span>
        <span>50</span>
        <span>75</span>
        <span>100</span>
      </div>
    </div>
  );
}
