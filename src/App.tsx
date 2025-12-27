import { useEffect } from 'react';
import { useCognitiveStore } from './store/cognitiveStore';
import { LoadMeter } from './components/LoadMeter';
import { SignalVisualization } from './components/SignalVisualization';
import { CalmIntervention } from './components/CalmIntervention';
import { PrivacyControls } from './components/PrivacyControls';
import { DemoArea } from './components/DemoArea';
import { Brain } from 'lucide-react';

function App() {
  const { initialize, shutdown } = useCognitiveStore();

  useEffect(() => {
    initialize();

    return () => {
      shutdown();
    };
  }, [initialize, shutdown]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <PrivacyControls />
      <CalmIntervention />

      <div className="container mx-auto px-4 py-12">
        <header className="text-center mb-16">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white border border-gray-200 shadow-lg mb-6">
            <Brain className="w-8 h-8 text-blue-500" />
          </div>
          <h1 className="text-5xl font-extralight text-gray-800 mb-4">
            Cognitive Load Dashboard
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto leading-relaxed">
            A passive, privacy-first system that adapts to your mental state in real-time
            using only behavioral signals
          </p>
        </header>

        <div className="space-y-8">
          <LoadMeter />
          <SignalVisualization />
          <DemoArea />
        </div>

        <footer className="mt-16 text-center">
          <p className="text-sm text-gray-400">
            Built with ethical AI principles · No data collection · Client-side only
          </p>
        </footer>
      </div>
    </div>
  );
}

export default App;
