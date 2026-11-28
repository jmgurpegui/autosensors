import { useState } from 'react';
import { AppProvider } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { QuizView } from './components/QuizView';
import { CatalogView } from './components/CatalogView';
import { LeaderboardView } from './components/LeaderboardView';
import { FpGuideView } from './components/FpGuideView';
import { ProfileView } from './components/ProfileView';
import { ImageZoomModal } from './components/ImageZoomModal';
import { OnboardingModal } from './components/OnboardingModal';
import type { AppTab, SensorCategory } from './types';

function AppShell() {
  const [activeTab, setActiveTab] = useState<AppTab>('play');
  const [practiceCategory, setPracticeCategory] = useState<SensorCategory | 'Todos' | undefined>(
    undefined
  );
  const [zoomState, setZoomState] = useState<{
    src: string;
    title: string;
    subtitle?: string;
  } | null>(null);

  const handleZoomImage = (src: string, title: string, subtitle?: string) => {
    setZoomState({ src, title, subtitle });
  };

  const handlePracticeCategory = (category: SensorCategory) => {
    setPracticeCategory(category);
    setActiveTab('play');
  };

  return (
    <div className="min-h-screen bg-[#F3F5F9] text-slate-950 flex flex-col">
      <TopBar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 md:px-6 pt-5 pb-24 md:pb-12">
        {activeTab === 'play' && (
          <QuizView
            initialCategory={practiceCategory}
            onClearInitialCategory={() => setPracticeCategory(undefined)}
            onZoomImage={handleZoomImage}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'catalog' && (
          <CatalogView
            onZoomImage={handleZoomImage}
            onPracticeCategory={handlePracticeCategory}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView onNavigateTab={setActiveTab} />
        )}

        {activeTab === 'guide' && <FpGuideView onZoomImage={handleZoomImage} />}

        {activeTab === 'profile' && <ProfileView />}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <OnboardingModal />

      {zoomState && (
        <ImageZoomModal
          key={zoomState.src}
          src={zoomState.src}
          title={zoomState.title}
          subtitle={zoomState.subtitle}
          onClose={() => setZoomState(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
