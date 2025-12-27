import { useState } from 'react';
import { Brain, Zap, Target, Sparkles } from 'lucide-react';
import { useSoftFailure } from '../hooks/useSoftFailure';
import { CognitiveLoadLevel } from '../types/cognitive';
import { useCognitiveStore } from '../store/cognitiveStore';

function TabButton({ tab, globalTabIndex, activeTab, loadLevel, actionUses, onAction }: {
  tab: { icon: any; label: string };
  globalTabIndex: number;
  activeTab: number;
  loadLevel: CognitiveLoadLevel;
  actionUses: { [k: number]: number };
  onAction: (index: number) => void;
}) {
  const Icon = tab.icon;
  const softFailure = useSoftFailure(`tab-${globalTabIndex}`);
  return (
    <button
      onClick={(e) => softFailure.onClick(e, () => onAction(globalTabIndex))}
      onMouseEnter={softFailure.onMouseEnter}
      onMouseMove={softFailure.onMouseMove}
      className={`flex-1 flex items-center justify-center gap-2 py-4 px-6 transition-all ${softFailure.className} ${
        activeTab === globalTabIndex
          ? 'bg-white text-gray-800 border-b-2 border-blue-500'
          : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50/50'
      }`}
      style={softFailure.style}
    >
      <Icon className="w-4 h-4" />
      <span className="text-sm font-medium">{tab.label}</span>
      {loadLevel === 'high' || loadLevel === 'critical' ? (
        <span className="ml-2 text-xs text-gray-400">
          {actionUses[globalTabIndex] || 0}
        </span>
      ) : null}
      {softFailure.mitigations.requireIntentStabilization && (
        <span className="ml-2 text-xs text-amber-500">Stabilizing...</span>
      )}
    </button>
  );
}

function InteractiveItem({ item, loadLevel, onUse }: {
  item: number;
  loadLevel: CognitiveLoadLevel;
  onUse: () => void;
}) {
  const softFailure = useSoftFailure(`item-${item}`);
  return (
    <div
      onClick={(e) => softFailure.onClick(e, onUse)}
      onMouseEnter={softFailure.onMouseEnter}
      onMouseMove={softFailure.onMouseMove}
      className={`p-4 bg-gray-50/50 rounded-xl border border-gray-100 hover:border-gray-200 transition-all cursor-pointer ${softFailure.className}`}
      style={softFailure.style}
    >
      <h5 className="text-sm font-medium text-gray-700 mb-1">
        Interactive Item {item}
      </h5>
      <p className="text-xs text-gray-500">
        Hover and click to generate behavioral signals
      </p>
      {softFailure.mitigations.increaseHitArea && (
        <p className="text-xs text-blue-500 mt-2">Larger target area activated</p>
      )}
    </div>
  );
}

export function DemoArea() {
  const [activeTab, setActiveTab] = useState(0);

  const tabs = [
    { icon: Brain, label: 'Focus', content: 'Deep work requires sustained attention.' },
    { icon: Zap, label: 'Energy', content: 'Mental energy fluctuates throughout the day.' },
    { icon: Target, label: 'Goals', content: 'Clear objectives reduce cognitive strain.' },
    { icon: Sparkles, label: 'Flow', content: 'Optimal performance happens in the flow state.' },
  ];

  // Decision Surface Reduction: Only show tabs that have recently been used or are the contextual primary action under high/critical load.
  // We'll track usage in session (frontend only).
  const { loadLevel, signals } = useCognitiveStore();
  // Detect hesitation events (high hover_hesitation or scroll_reversal in last 10s)
  const now = Date.now();
  const hasHesitation = signals.some(s => (
    (s.type === 'hover_hesitation' && now - s.timestamp < 10000 && s.value > 60) ||
    (s.type === 'scroll_reversal' && now - s.timestamp < 7000)
  ));
  const [actionUses, setActionUses] = useState<{ [k: number]: number }>({});
  const handleAction = (index: number) => {
    setActiveTab(index);
    setActionUses(u => ({ ...u, [index]: (u[index] || 0) + 1 }));
  };
  // Prune for high/critical: show only top-used + current, else all.
  let shownTabs = tabs;
  if (loadLevel === 'high' || loadLevel === 'critical') {
    const mostUsed = Object.entries(actionUses)
      .sort((a, b) => (b[1] || 0) - (a[1] || 0))
      .slice(0, 1)
      .map(([i]) => Number(i));
    shownTabs = tabs.filter((_, i) => i === activeTab || mostUsed.includes(i));
  }
  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h3 className="text-xl font-light text-gray-700 mb-2">
          Interactive Demo Area
        </h3>
        <p className="text-sm text-gray-500">
          Try switching tabs, scrolling, and interacting to see the system adapt
        </p>
        {hasHesitation && (
          <div className="text-xs text-indigo-500 bg-indigo-50 rounded-xl px-3 py-1 inline-block mt-2 animate-fade-in">
            Helping you focus: content reflowed due to hesitation
          </div>
        )}
      </div>

      <div className="bg-white/40 backdrop-blur-sm border border-gray-200 rounded-2xl overflow-hidden">
        <div className="flex border-b border-gray-200">
          {shownTabs.map((tab, index) => {
            const globalTabIndex = tabs.indexOf(tab);
            const Icon = tab.icon;
            return (
              <TabButton
                key={globalTabIndex}
                tab={tab}
                globalTabIndex={globalTabIndex}
                activeTab={activeTab}
                loadLevel={loadLevel}
                actionUses={actionUses}
                onAction={handleAction}
              />
            );
          })}
        </div>

        <div className="p-8">
          <div className="flex items-center gap-4 mb-4">
            {tabs.map((tab, index) => {
              const Icon = tab.icon;
              return (
                activeTab === index && (
                  <div key={index} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-blue-500" />
                    </div>
                    <h4 className="text-lg font-medium text-gray-800">{tab.label}</h4>
                  </div>
                )
              );
            })}
          </div>

          <p
            className={
              `text-gray-600 mb-6 transition-all duration-700 text-center` +
              (hasHesitation ?
                ' leading-loose max-w-lg mx-auto text-lg bg-indigo-50/40 px-4 py-2 rounded-xl shadow-inner ring-1 ring-indigo-100' :
                ' leading-relaxed max-w-2xl mx-auto')
            }
            style={{
              opacity: hasHesitation ? 1 : 0.95,
              filter: hasHesitation ? 'contrast(1.2) brightness(1.01)' : 'contrast(1) brightness(1)',
              transition: 'all 700ms cubic-bezier(.8,.28,.41,.94)'
            }}
          >
            {tabs[activeTab].content}
          </p>

          <div className="space-y-4">
            {/* Decision Surface: Prune items when under high/critical load unless recently clicked */}
            {([1, 2, 3, 4, 5].filter(item => {
              if (loadLevel === 'high' || loadLevel === 'critical') {
                // Only show if recently clicked in session
                return (actionUses[item] || 0) > 0;
              }
              return true;
            })).map((item) => (
              <InteractiveItem
                key={item}
                item={item}
                loadLevel={loadLevel}
                onUse={() => setActionUses(u => ({ ...u, [item]: (u[item] || 0) + 1 }))}
              />
            ))}
            {(loadLevel === 'high' || loadLevel === 'critical') &&
              Object.keys(actionUses).length === 0 && (
                <div className="text-xs text-gray-400 italic text-center">Most actions hidden for clarity during high load</div>
              )}
          </div>
        </div>
      </div>

      <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-100">
        <p className="text-sm text-gray-600 text-center leading-relaxed">
          As you interact, the system learns your patterns. Rapid switching, scrolling, and
          hesitation all contribute to the cognitive load calculation. Notice how the interface
          adapts to support you.
        </p>
      </div>
    </div>
  );
}
