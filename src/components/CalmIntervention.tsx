import { useEffect, useState } from 'react';
import { useCognitiveStore } from '../store/cognitiveStore';
import { CALM_MESSAGES } from '../constants/cognitive';
import { Cloud } from 'lucide-react';

export function CalmIntervention() {
  const { loadLevel } = useCognitiveStore();
  const [showIntervention, setShowIntervention] = useState(false);
  const [message, setMessage] = useState('');
  const [countdown, setCountdown] = useState(30);

  useEffect(() => {
    if (loadLevel === 'critical') {
      const messages = CALM_MESSAGES.critical;
      setMessage(messages[Math.floor(Math.random() * messages.length)]);
      setShowIntervention(true);
      setCountdown(30);
    } else if (loadLevel === 'high' && !showIntervention) {
      const messages = CALM_MESSAGES.high;
      setMessage(messages[Math.floor(Math.random() * messages.length)]);
      setShowIntervention(true);
      setCountdown(15);
    } else if (loadLevel === 'low' || loadLevel === 'medium') {
      setShowIntervention(false);
    }
  }, [loadLevel]);

  useEffect(() => {
    if (showIntervention && countdown > 0 && loadLevel === 'critical') {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [showIntervention, countdown, loadLevel]);

  const handleDismiss = () => {
    setShowIntervention(false);
  };

  if (!showIntervention) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/20 backdrop-blur-sm">
      <div className="max-w-md w-full mx-4 p-8 rounded-3xl bg-white border border-gray-200 shadow-2xl animate-fade-in">
        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center mb-6">
            <Cloud className="w-8 h-8 text-blue-400" />
          </div>

          <h3 className="text-2xl font-light text-gray-800 mb-3">{message}</h3>

          {loadLevel === 'critical' && countdown > 0 && (
            <div className="mb-6">
              <div className="text-5xl font-extralight text-gray-300 mb-2">
                {countdown}
              </div>
              <p className="text-sm text-gray-400">seconds of calm</p>
            </div>
          )}

          {loadLevel === 'high' && (
            <p className="text-gray-500 mb-6">
              Taking a brief moment can help restore clarity.
            </p>
          )}

          <button
            onClick={handleDismiss}
            className="px-6 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
