import { useCognitiveStore } from '../store/cognitiveStore';
import { Shield, Info, Power, X, Sparkles } from 'lucide-react';
import { useState } from 'react';

export function PrivacyControls() {
  const { isEnabled, showTransparency, toggle, setShowTransparency } = useCognitiveStore();
  const [showExplainability, setShowExplainability] = useState(false);

  return (
    <div className="fixed top-4 right-4 z-40 flex gap-2">
      <button
        onClick={() => setShowExplainability(!showExplainability)}
        className="p-3 rounded-full bg-white border border-gray-200 shadow-lg hover:shadow-xl transition-all hover:scale-105"
        title="What we noticed"
      >
        <Sparkles className="w-5 h-5 text-gray-600" />
      </button>

      <button
        onClick={() => setShowTransparency(!showTransparency)}
        className="p-3 rounded-full bg-white border border-gray-200 shadow-lg hover:shadow-xl transition-all hover:scale-105"
        title="How it works"
      >
        <Info className="w-5 h-5 text-gray-600" />
      </button>

      <button
        onClick={toggle}
        className={`p-3 rounded-full border shadow-lg hover:shadow-xl transition-all hover:scale-105 ${
          isEnabled
            ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
            : 'bg-gray-50 border-gray-200 text-gray-400'
        }`}
        title={isEnabled ? 'Disable tracking' : 'Enable tracking'}
      >
        <Power className="w-5 h-5" />
      </button>

      {showTransparency && <TransparencyPanel onClose={() => setShowTransparency(false)} />}
      {showExplainability && <ExplainabilityPanel onClose={() => setShowExplainability(false)} />}
    </div>
  );
}

function TransparencyPanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/20 backdrop-blur-sm p-4">
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="p-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center">
                <Shield className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <h2 className="text-2xl font-light text-gray-800">How It Works</h2>
                <p className="text-sm text-gray-500">Privacy-first cognitive monitoring</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <div className="space-y-6">
            <Section
              title="What We Track"
              content="We observe behavioral patterns like how you navigate, scroll, and interact with the interface. These signals help us understand cognitive load."
            />

            <Section
              title="What We Don't Track"
              content="No content. No personal data. No screenshots. No keylogging. No biometric data. No network requests."
            />

            <Section
              title="Where Data Goes"
              content="Nowhere. All processing happens in your browser's memory. Nothing is stored, logged, or transmitted. When you close the tab, everything is gone."
            />

            <Section
              title="How UI Adapts"
              content="As cognitive load increases, the interface automatically simplifies: reduced colors, larger text, fewer choices, and slower animations to reduce mental strain."
            />

            <Section
              title="Your Control"
              content="You can disable tracking anytime using the power button. The system is completely optional and transparent."
            />

            <div className="pt-4 border-t border-gray-100">
              <p className="text-sm text-gray-500 italic">
                This system is designed to protect you, not monitor you. It never judges,
                diagnoses, or shares your data.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExplainabilityPanel({ onClose }: { onClose: () => void }) {
  const { 
    loadLevel, 
    trend, 
    microRecovery, 
    momentumPreserve, 
    forecast,
    signals 
  } = useCognitiveStore();

  // Generate contextual, natural language explanations
  const explanations = generateExplanations({
    loadLevel,
    trend,
    microRecovery,
    momentumPreserve,
    forecast,
    signals,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/20 backdrop-blur-sm p-4">
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="p-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-indigo-500" />
              </div>
              <div>
                <h2 className="text-2xl font-light text-gray-800">What We Noticed</h2>
                <p className="text-sm text-gray-500">Here's how the interface adjusted to support you</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <div className="space-y-6">
            {explanations.length > 0 ? (
              explanations.map((explanation, index) => (
                <ExplanationCard key={index} explanation={explanation} />
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500 italic">
                  The interface is adapting quietly in the background. 
                  When significant changes occur, we'll explain them here.
                </p>
              </div>
            )}
          </div>

          <div className="pt-6 mt-6 border-t border-gray-100">
            <p className="text-xs text-gray-400 text-center">
              These explanations are generated in real-time based on your interaction patterns. 
              No data is stored or shared.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExplanationCard({ explanation }: { explanation: { title: string; content: string; type: 'positive' | 'neutral' | 'adaptive' } }) {
  const colorClasses = {
    positive: 'bg-emerald-50 border-emerald-100 text-emerald-800',
    neutral: 'bg-blue-50 border-blue-100 text-blue-800',
    adaptive: 'bg-indigo-50 border-indigo-100 text-indigo-800',
  };

  return (
    <div className={`p-4 rounded-xl border ${colorClasses[explanation.type]}`}>
      <h3 className="text-sm font-medium mb-2">{explanation.title}</h3>
      <p className="text-sm leading-relaxed">{explanation.content}</p>
    </div>
  );
}

function generateExplanations(state: {
  loadLevel: string;
  trend: string;
  microRecovery?: boolean;
  momentumPreserve?: boolean;
  forecast?: any;
  signals: any[];
}): Array<{ title: string; content: string; type: 'positive' | 'neutral' | 'adaptive' }> {
  const explanations: Array<{ title: string; content: string; type: 'positive' | 'neutral' | 'adaptive' }> = [];

  // Recovery explanations
  if (state.microRecovery) {
    explanations.push({
      title: "You're finding your rhythm again",
      content: "We noticed you're settling into a steadier pace. The interface is stabilizing to support this natural recovery.",
      type: 'positive',
    });
  }

  // Momentum preservation
  if (state.momentumPreserve) {
    explanations.push({
      title: "Preserving your focus",
      content: "You're in a flow state. We're minimizing interruptions and keeping the interface stable so you can maintain your momentum.",
      type: 'adaptive',
    });
  }

  // Forecast explanations
  if (state.forecast && state.forecast.confidence > 0.6) {
    const predictedHigher = state.forecast.predictedScore > (state.loadLevel === 'low' ? 30 : state.loadLevel === 'medium' ? 60 : 80);
    if (predictedHigher) {
      explanations.push({
        title: "Preparing for what's ahead",
        content: "We're noticing patterns that suggest things might get more intense soon. The interface is gently simplifying now to help you stay comfortable.",
        type: 'adaptive',
      });
    }
  }

  // Trend explanations
  if (state.trend === 'increasing') {
    explanations.push({
      title: "Things are getting more intense",
      content: "We're noticing increased activity and decision-making. The interface is gradually simplifying to reduce mental strain.",
      type: 'adaptive',
    });
  } else if (state.trend === 'decreasing') {
    explanations.push({
      title: "Finding more ease",
      content: "Your activity patterns are becoming more relaxed. The interface is returning to a more comfortable state.",
      type: 'positive',
    });
  }

  // Load level explanations
  if (state.loadLevel === 'high' || state.loadLevel === 'critical') {
    explanations.push({
      title: "Simplifying to support you",
      content: "The interface has reduced visual complexity, increased spacing, and slowed animations to help you focus on what matters most.",
      type: 'adaptive',
    });
  }

  // Signal-based explanations (natural language, no numbers)
  const recentSignals = state.signals.filter(s => Date.now() - s.timestamp < 30000);
  const scrollReversals = recentSignals.filter(s => s.type === 'scroll_reversal').length;
  const hoverHesitation = recentSignals.filter(s => s.type === 'hover_hesitation').length;

  if (scrollReversals > 3) {
    explanations.push({
      title: "Noticing some hesitation",
      content: "We saw you moving back and forth while reading. The text layout has been adjusted to make it easier to focus on one section at a time.",
      type: 'adaptive',
    });
  }

  if (hoverHesitation > 2) {
    explanations.push({
      title: "Taking your time",
      content: "You're spending more time considering options. We've increased button sizes and added subtle delays to prevent accidental clicks.",
      type: 'adaptive',
    });
  }

  return explanations.slice(0, 4); // Limit to 4 most relevant explanations
}

function Section({ title, content }: { title: string; content: string }) {
  return (
    <div>
      <h3 className="text-sm font-medium text-gray-700 mb-2">{title}</h3>
      <p className="text-sm text-gray-600 leading-relaxed">{content}</p>
    </div>
  );
}
