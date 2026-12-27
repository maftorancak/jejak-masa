import { useEffect, useState } from 'react';
import { useGameStore } from './store/gameStore.ts';
import { getDecadeThemeForYear, resolveIsDark } from './utils/decadeTheme.ts';
import {
  ActiveCharacterStrip,
  BottomNav,
  CharacterCreator,
  SaveDrawer,
  TabArchive,
  TabCareer,
  TabFamily,
  TabYear,
  TopBar,
  type MainTabId,
} from './components/ui/index.ts';

export function App() {
  const store = useGameStore();
  const { game, uiMeta, lastNotice, clearNotice, themeMode, setThemeMode, audioMuted, toggleMute } = store;

  const [activeTab, setActiveTab] = useState<MainTabId>('year');
  const [saveDrawerOpen, setSaveDrawerOpen] = useState(false);
  const [showCreator, setShowCreator] = useState(!game);

  const eraTheme = getDecadeThemeForYear(game?.currentYear ?? 1975);

  // Terapkan Tema Reaktif Dekade & Dark Mode otomatis/manual pada <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-era-theme', eraTheme.id);

    const applyDark = () => {
      root.classList.toggle('dark', resolveIsDark(themeMode));
    };
    applyDark();

    if (themeMode === 'auto' && typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => applyDark();
      mq.addEventListener?.('change', handler);
      return () => mq.removeEventListener?.('change', handler);
    }
    return undefined;
  }, [eraTheme.id, themeMode]);

  // Sembunyikan toast notice otomatis setelah 3.5 detik
  useEffect(() => {
    if (!lastNotice) return;
    const t = window.setTimeout(() => clearNotice(), 3500);
    return () => window.clearTimeout(t);
  }, [lastNotice, clearNotice]);

  const cycleTheme = () => {
    const next = themeMode === 'auto' ? 'dark' : themeMode === 'dark' ? 'light' : 'auto';
    setThemeMode(next);
  };

  if (!game || showCreator) {
    return (
      <CharacterCreator
        onStarted={() => {
          setShowCreator(false);
          setActiveTab('year');
        }}
      />
    );
  }

  const focused =
    game.characters[game.dynasty.focusedCharacterId] ??
    game.characters[game.dynasty.activeCharacterIds[0]] ??
    Object.values(game.characters)[0];

  if (!focused) {
    return <CharacterCreator onStarted={() => setShowCreator(false)} />;
  }

  const hasEventBadge = Boolean(uiMeta.pendingEvents[focused.id]);

  return (
    <div data-era-theme={eraTheme.id} className="min-h-screen halftone-bg flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen flex flex-col bg-[var(--paper)] sm:border-x-[2.5px] sm:border-[var(--ink)] sm:shadow-[0_0_0_6px_var(--paper-tint)] relative overflow-x-hidden">
        <TopBar
          game={game}
          focused={focused}
          themeMode={themeMode}
          audioMuted={audioMuted}
          onCycleTheme={cycleTheme}
          onToggleMute={toggleMute}
          onOpenSaveDrawer={() => setSaveDrawerOpen(true)}
        />

        <ActiveCharacterStrip
          game={game}
          pendingEvents={uiMeta.pendingEvents}
          onSelect={store.focusCharacter}
          onAutoAll={store.autoPilotAllActiveThisYear}
        />

        <main className="flex-1 px-3 pt-3 overflow-y-auto">
          {lastNotice && (
            <div
              role="status"
              className="mb-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)] px-3 py-2 text-xs font-bold flex items-center justify-between gap-2 animate-card-in"
            >
              <span className="leading-snug">{lastNotice}</span>
              <button type="button" onClick={clearNotice} className="font-black px-1 shrink-0" aria-label="Tutup pemberitahuan">
                ✕
              </button>
            </div>
          )}

          {activeTab === 'year' && (
            <TabYear
              game={game}
              focused={focused}
              uiMeta={uiMeta}
              onResolveEvent={store.resolveActiveEvent}
              onDismissOutcome={store.dismissEventOutcome}
              onQuickAction={store.performQuickAction}
              onFocusCharacter={store.focusCharacter}
              onAutoPilotOne={store.autoPilotCharacterThisYear}
              onAdvanceYear={(yrs) => store.advanceYear(yrs, true)}
              onAddSecretTest={store.addTestSecretFlag}
            />
          )}

          {activeTab === 'career' && (
            <TabCareer
              game={game}
              focused={focused}
              onEnrollEducation={store.enrollEducation}
              onAdvanceEdu={store.advanceOrGraduateEducation}
              onEarnCert={store.earnCertification}
              onApplyCareer={store.applyForCareer}
              onWorkHard={store.workHardAndTryPromotion}
              onResignOrRetire={store.resignOrRetireCareer}
              onSetUnderworldMode={store.setUnderworldMode}
              onLaunder={store.launderDirtyCash}
              onExitStrategy={store.advanceExitStrategy}
              onSideHustle={store.doSideHustle}
              onFoundBusiness={store.foundFamilyBusiness}
              onRecruitCeo={store.recruitCeoToBusiness}
            />
          )}

          {activeTab === 'family' && (
            <TabFamily
              game={game}
              focused={focused}
              uiMeta={uiMeta}
              onFocus={store.focusCharacter}
              onPromote={store.promoteToActive}
              onRefreshDates={store.refreshDatingCandidates}
              onMarry={store.dateOrMarryCandidate}
              onUpdatePartner={store.updatePartnerLink}
              onDivorceOrReconcile={store.divorceOrReconcile}
              onChild={store.haveOrAdoptChild}
              onSaveWill={store.updateWill}
            />
          )}

          {activeTab === 'archive' && (
            <TabArchive
              game={game}
              focused={focused}
              uiMeta={uiMeta}
              onBuyCatalog={store.buyCatalogInstrument}
              onSellHolding={store.sellHolding}
              onBuyProperty={store.buyCatalogProperty}
              onToggleRent={store.togglePropertyRented}
              onBuyVehicle={store.buyVehicle}
              onBuyStory={store.buyStoryItem}
              onTransferTreasury={store.transferTreasury}
              onFundLegacy={store.fundLegacyProject}
              onOpenSaveDrawer={() => setSaveDrawerOpen(true)}
            />
          )}
        </main>

        <BottomNav
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          hasEventBadge={hasEventBadge}
        />

        <SaveDrawer
          open={saveDrawerOpen}
          onClose={() => setSaveDrawerOpen(false)}
          onReturnToCreator={() => setShowCreator(true)}
        />
      </div>
    </div>
  );
}

export default App;
