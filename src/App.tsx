import { useEffect, useState } from 'react';
import { useGameStore } from './store/gameStore.ts';
import { getDecadeThemeForYear, resolveIsDark } from './utils/decadeTheme.ts';
import {
  BottomNav,
  CharacterCreator,
  SaveDrawer,
  TabArchive,
  TabCareer,
  TabFamily,
  type MainTabId,
} from './components/ui/index.ts';
import { StoryStage } from './components/ui/StoryStage.tsx';
import { ModularAvatarSVG } from './components/avatar/index.ts';
import { formatPPUAsCurrency } from './engine/marketEngine.ts';
import { QUICK_ACTIONS } from './store/uiHelpers.ts';
import { soundEngine } from './utils/soundEngine.ts';

export function App() {
  const store = useGameStore();
  const { game, uiMeta, lastNotice, clearNotice, themeMode, setThemeMode, audioMuted, toggleMute } = store;

  const [activeTab, setActiveTab] = useState<MainTabId>('year');
  const [saveDrawerOpen, setSaveDrawerOpen] = useState(false);
  const [showCreator, setShowCreator] = useState(!game);
  const [sheetOpen, setSheetOpen] = useState(false);
  const year = game?.currentYear ?? 1975;
  const crisis = Boolean(game?.activeCrisisName);

  useEffect(() => soundEngine.setMood(year, crisis), [year, crisis]);
  useEffect(() => {
    const press = (e: Event) => {
      soundEngine.startMusic();
      if ((e.target as Element).closest?.('button')) {
        soundEngine.play('tap');
        navigator.vibrate?.(12);
      }
    };
    const hide = () => soundEngine.setHidden(document.hidden);
    document.addEventListener('pointerdown', press);
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);
  const toggleSheet = (open: boolean) => {
    soundEngine.play(open ? 'open' : 'close');
    setSheetOpen(open);
  };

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

  const openTab = (tab: MainTabId) => {
    setActiveTab(tab);
    toggleSheet(tab !== 'year');
  };

  return (
    <div data-era-theme={eraTheme.id} className="h-dvh w-screen overflow-hidden flex justify-center halftone-bg">
      <div className="relative w-full max-w-[430px] h-full flex flex-col overflow-hidden bg-[var(--paper)]">
        <header className="shrink-0 border-b-2 border-[var(--ink)] px-3 pb-1.5 pt-[max(0.4rem,env(safe-area-inset-top))] text-[var(--ink)]">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="truncate font-editorial text-base font-black">{focused.firstName} {focused.lastName}</h1>
              <p className="truncate text-[11px] font-bold text-[var(--ink-muted)]">
                {focused.age} th · {game.currentYear} · {formatPPUAsCurrency(focused.personalCashPPU, game.currency)}
              </p>
            </div>
            <button type="button" onClick={toggleMute} aria-label={audioMuted ? 'Aktifkan suara' : 'Bisukan suara'}
              className="h-10 w-10 shrink-0 rounded-xl border-2 border-[var(--ink)] active:scale-95">
              {audioMuted ? '🔇' : '🔊'}
            </button>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pt-1">
            {game.dynasty.activeCharacterIds.map((id) => game.characters[id]).filter(Boolean).map((c) => (
              <button key={c.id} type="button" onClick={() => store.focusCharacter(c.id)} aria-label={c.firstName}
                className={`shrink-0 rounded-lg border-2 ${c.id === focused.id ? 'border-[var(--riso-accent)]' : 'border-transparent'}`}>
                <ModularAvatarSVG dna={c.dna} age={c.age} currentYear={game.currentYear} size={38} />
              </button>
            ))}
          </div>
        </header>

        <StoryStage game={game} focused={focused} uiMeta={uiMeta} onResolve={store.resolveActiveEvent}
          onNextYear={() => store.advanceYear(1, true)}>
          {({ label, disabled, onNext }) => (
            <div className="shrink-0 grid grid-cols-[1fr_2fr] gap-2 px-3 pb-2">
              <button type="button" onClick={() => toggleSheet(true)}
                className="min-h-12 rounded-xl border-2 border-[var(--ink)] font-black text-[var(--ink)] active:scale-95">
                Aksi
              </button>
              <button type="button" onClick={onNext} disabled={disabled}
                className="min-h-12 rounded-xl border-2 border-[var(--ink)] bg-[var(--riso-accent)] font-black text-[var(--riso-accent-text)] active:scale-95 disabled:opacity-40">
                {disabled ? 'Pilih dulu' : label}
              </button>
            </div>
          )}
        </StoryStage>

        <BottomNav activeTab={activeTab} onChangeTab={openTab} />

        {sheetOpen && (
          <div role="dialog" aria-modal="true" aria-label="Aksi" className="absolute inset-0 z-40 flex flex-col justify-end bg-black/50">
            <button type="button" aria-label="Tutup" className="flex-1" onClick={() => toggleSheet(false)} />
            <div className="story-in max-h-[85%] flex flex-col rounded-t-2xl border-t-2 border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)]">
              <div className="grid grid-cols-5 gap-1 p-2 text-[11px] font-black">
                {([['year', 'Harian'], ['career', 'Kerja'], ['family', 'Keluarga'], ['archive', 'Aset']] as const).map(([id, name]) => (
                  <button key={id} type="button" onClick={() => setActiveTab(id)}
                    className={`min-h-10 rounded-lg border-2 border-[var(--ink)] ${activeTab === id ? 'bg-[var(--riso-accent)] text-[var(--riso-accent-text)]' : ''}`}>
                    {name}
                  </button>
                ))}
                <button type="button" onClick={() => toggleSheet(false)} className="min-h-10">✕ Tutup</button>
              </div>
              <div className="min-h-0 overflow-y-auto px-3 pb-4">
                {lastNotice && <p role="status" className="mb-2 rounded-lg border-2 border-[var(--ink)] p-2 text-xs font-bold">{lastNotice}</p>}
                {activeTab === 'year' && (
                  <div className="flex flex-col gap-2">
                    {QUICK_ACTIONS.map((a) => (
                      <button key={a.id} type="button" onClick={() => store.performQuickAction(focused.id, a.id)}
                        className="min-h-11 rounded-xl border-2 border-[var(--ink)] text-sm font-bold active:scale-95">
                        {a.label}
                      </button>
                    ))}
                    <button type="button" onClick={() => setSaveDrawerOpen(true)} className="min-h-11 rounded-xl border-2 border-[var(--ink)] text-sm font-bold">Simpan / Muat</button>
                    <button type="button" onClick={cycleTheme} className="min-h-11 rounded-xl border-2 border-[var(--ink)] text-sm font-bold">Tema: {themeMode}</button>
                  </div>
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
              </div>
            </div>
          </div>
        )}

        <SaveDrawer
          open={saveDrawerOpen}
          onClose={() => setSaveDrawerOpen(false)}
          onReturnToCreator={() => { setSheetOpen(false); setShowCreator(true); }}
        />
      </div>
    </div>
  );
}

export default App;
