import { useCognitiveStore } from '../store/cognitiveStore';
import { SignalType } from '../types/cognitive';
import { Activity, MousePointer, Eye, ScrollText, Timer, Navigation, Focus } from 'lucide-react';

const SIGNAL_ICONS: Record<SignalType, any> = {
  tab_switch: Navigation,
  focus_blur: Focus,
  scroll_velocity: ScrollText,
  scroll_reversal: Activity,
  cursor_jitter: MousePointer,
  idle_burst: Timer,
  hover_hesitation: Eye,
  navigation_loop: Navigation,
};

const SIGNAL_LABELS: Record<SignalType, string> = {
  tab_switch: 'Tab Switching',
  focus_blur: 'Focus Changes',
  scroll_velocity: 'Scroll Speed',
  scroll_reversal: 'Scroll Reversals',
  cursor_jitter: 'Cursor Patterns',
  idle_burst: 'Activity Bursts',
  hover_hesitation: 'Hover Duration',
  navigation_loop: 'Path Revisits',
};

export function SignalVisualization() {
  const { signals, loadLevel } = useCognitiveStore();

  const signalCounts = signals.reduce((acc, signal) => {
    acc[signal.type] = (acc[signal.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const signalTypes = Object.keys(signalCounts) as SignalType[];
  const maxCount = Math.max(...Object.values(signalCounts), 1);

  const shouldSimplify = loadLevel === 'high' || loadLevel === 'critical';
  const displayedSignals = shouldSimplify ? signalTypes.slice(0, 4) : signalTypes;

  return (
    <div
      className="w-full max-w-4xl mx-auto p-6 rounded-2xl bg-white/40 backdrop-blur-sm border border-gray-200"
      style={{
        opacity: parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue('--cognitive-complexity') || '1'
        ),
        transition: 'opacity 2s ease',
      }}
    >
      <h3 className="text-lg font-light text-gray-700 mb-6">Behavioral Patterns</h3>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {displayedSignals.map((type) => {
          const Icon = SIGNAL_ICONS[type];
          const count = signalCounts[type];
          const intensity = (count / maxCount) * 100;

          return (
            <div
              key={type}
              className="flex flex-col items-center p-4 rounded-xl bg-gray-50/50 border border-gray-100"
            >
              <Icon className="w-6 h-6 text-gray-600 mb-2" />
              <span className="text-xs text-gray-500 text-center mb-2">
                {SIGNAL_LABELS[type]}
              </span>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-400 to-indigo-500 transition-all duration-500"
                  style={{ width: `${intensity}%` }}
                />
              </div>
              <span className="text-xs text-gray-400 mt-1">{count}</span>
            </div>
          );
        })}
      </div>

      {shouldSimplify && signalTypes.length > 4 && (
        <p className="text-xs text-gray-400 text-center mt-4">
          Showing key patterns only
        </p>
      )}
    </div>
  );
}
