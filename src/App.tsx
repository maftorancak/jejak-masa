import { RelationList, TaskList } from './components/ui/Extras.tsx';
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
import { FamilyTree } from './components/ui/FamilyTree.tsx';
import { flushSave } from './store/gameStore.ts';
import { ACTIONS_PER_YEAR } from './store/uiHelpers.ts';
import { IntroScreen } from './components/ui/IntroScreen.tsx';
import { StoryStage } from './components/ui/StoryStage.tsx';
import { ModularAvatarSVG } from './components/avatar/index.ts';
import { formatPPUAsCurrency } from './engine/marketEngine.ts';
import { QUICK_ACTIONS } from './store/uiHelpers.ts';
import { soundEngine } from './utils/soundEngine.ts';

const readUI = (key: string): string | null => {
  try { return localStorage.getItem(key); } catch { return null; }
};

export function App() {
  const store = useGameStore();
  const { game, uiMeta, lastNotice, clearNotice, themeMode, setThemeMode, audioMuted, toggleMute } = store;

  const [activeTab, setActiveTab] = useState<MainTabId>(() => (readUI('jm_tab') ?? 'story') as MainTabId);
  const [saveDrawerOpen, setSaveDrawerOpen] = useState(false);
  const [showCreator, setShowCreator] = useState(!game);
  const [intro, setIntro] = useState(true);
  const [sub, setSub] = useState(() => readUI('jm_sub') ?? 'harian');
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem('jm_tab', activeTab);
      localStorage.setItem('jm_sub', sub);
    } catch { /* penyimpanan penuh/diblokir */ }
  }, [activeTab, sub]);
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') flushSave(); };
    document.addEventListener('visibilitychange', onHide);
    document.addEventListener('pause', flushSave);
    window.addEventListener('pagehide', flushSave);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      document.removeEventListener('pause', flushSave);
      window.removeEventListener('pagehide', flushSave);
    };
  }, []);
  useEffect(() => {
    const t = window.setInterval(() => setPlaying(soundEngine.isPlaying()), 700);
    return () => window.clearInterval(t);
  }, []);
  const year = game?.currentYear ?? 1975;
  const crisis = Boolean(game?.activeCrisisName);

  useEffect(() => soundEngine.setMood(year, crisis), [year, crisis]);
  useEffect(() => {
    const press = (e: Event) => {
      soundEngine.unlock();
      if ((e.target as Element).closest?.('button')) {
        soundEngine.play('tap');
        navigator.vibrate?.(12);
      }
    };
    const hide = () => soundEngine.setHidden(document.hidden);
    const unlock = () => soundEngine.unlock();
    document.addEventListener('pointerdown', press);
    document.addEventListener('click', unlock);
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('click', unlock);
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);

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

  if (intro) {
    const enter = (fresh: boolean) => {
      soundEngine.unlock();
      if (fresh) setShowCreator(true);
      setIntro(false);
    };
    return <IntroScreen canContinue={Boolean(game)} onStart={() => enter(true)} onContinue={() => enter(false)} />;
  }

  if (!game || showCreator) {
    return (
      <CharacterCreator
        onStarted={() => {
          setShowCreator(false);
          setActiveTab('story');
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

  const tabs = ['story', 'actions', 'tree', 'career', 'assets'] as const;
  const openTab = (tab: MainTabId) => {
    soundEngine.play('open');
    setActiveTab(tab);
    if (tab === 'actions') setSub('harian');
    if (tab === 'assets') setSub('aset');
    if (tab === 'tree') setSub('silsilah');
  };
  const pill = 'min-h-11 rounded-xl border-2 border-[var(--ink)] text-sm font-bold active:scale-95';
  const subTabs = (items: string[][]) => (
    <div className="grid shrink-0 grid-cols-3 gap-1 p-2">
      {items.map(([id, name]) => (
        <button key={id} type="button" onClick={() => setSub(id)}
          className={`${pill} ${sub === id ? 'bg-[var(--riso-accent)] text-[var(--riso-accent-text)]' : ''}`}>{name}</button>
      ))}
    </div>
  );
  const notice = lastNotice && <p role="status" className="mx-2 shrink-0 rounded-lg border-2 border-[var(--ink)] p-2 text-xs font-bold">{lastNotice}</p>;
  const page = (id: MainTabId) => ({ inert: activeTab !== id, className: 'flex h-full w-1/5 min-h-0 shrink-0 flex-col' });

  return (
    <div data-era-theme={eraTheme.id} className="h-dvh w-screen overflow-hidden flex justify-center">
      <div className="relative w-full max-w-[430px] h-full flex flex-col overflow-hidden bg-[var(--paper)] text-[var(--ink)]">
        <header className="shrink-0 border-b-2 border-[var(--ink)] px-3 pb-1.5 pt-[max(0.4rem,env(safe-area-inset-top))] text-[var(--ink)]">
          <div className="flex items-center justify-between gap-2">
            <ModularAvatarSVG dna={focused.dna} age={focused.age} currentYear={game.currentYear} size={44} />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-editorial text-base font-black">{focused.firstName} {focused.lastName}</h1>
              <p className="truncate text-[11px] font-bold text-[var(--ink-muted)]">
                {focused.age} th · {game.currentYear} · {formatPPUAsCurrency(focused.personalCashPPU, game.currency)}
              </p>
              <p className="grid grid-cols-4 text-[11px] font-black">
                {([['Bahagia', '😊', focused.stats.happiness], ['Sehat', '❤️', focused.stats.health], ['Pintar', '🧠', focused.stats.smarts], ['Sosial', '🤝', focused.stats.reputation]] as const).map(([n, i, v]) => (
                  <span key={n} title={n} aria-label={`${n} ${Math.round(v)}`}>{i}{Math.round(v)}</span>
                ))}
              </p>
            </div>
            <button type="button" onClick={toggleMute} aria-label={audioMuted ? 'Aktifkan suara' : 'Bisukan suara'}
              className="h-10 w-10 shrink-0 rounded-xl border-2 border-[var(--ink)] active:scale-95">
              {audioMuted ? '🔇' : playing ? '🔊♪' : '🔈'}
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

        <div className="min-h-0 flex-1 overflow-hidden">
          <div className="flex h-full w-[500%] transition-transform duration-300 motion-reduce:transition-none"
            style={{ transform: `translateX(-${tabs.indexOf(activeTab) * 20}%)` }}>
            <section {...page('story')}>
              <StoryStage game={game} focused={focused} uiMeta={uiMeta} onResolve={store.resolveActiveEvent}
                onNextYear={() => store.advanceYear(1, true)}>
                {({ label, disabled, onNext }) => (
                  <div className="shrink-0 px-3 pb-2">
                    <button type="button" onClick={onNext} disabled={disabled}
                      className="min-h-12 w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--riso-accent)] font-black text-[var(--riso-accent-text)] active:scale-95 disabled:opacity-40">
                      {disabled ? 'Pilih dulu' : label}
                    </button>
                  </div>
                )}
              </StoryStage>
            </section>

            <section {...page('actions')}>
              {activeTab === 'actions' && (<>
                {subTabs([['harian', 'Harian'], ['relasi', 'Relasi']])}
                {notice}
                <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
                  {sub === 'harian' && (
                    <div className="grid grid-cols-2 gap-2">
                      <p className="col-span-2 text-xs font-black">Sisa Aksi Tahun Ini: {Math.max(0, ACTIONS_PER_YEAR - (store.uiMeta.quickActionsUsed[focused.id]?.length ?? 0))}/{ACTIONS_PER_YEAR}</p>
                      {QUICK_ACTIONS.map((a) => (
                        <button key={a.id} type="button" onClick={() => store.performQuickAction(focused.id, a.id)} className={pill}>{a.label}</button>
                      ))}
                    </div>
                  )}
{sub === 'relasi' && (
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
                </div>
              </>)}
            </section>

            <section {...page('tree')}>
              {activeTab === 'tree' && (<>
                {subTabs([['silsilah', 'Pohon Silsilah'], ['daftar', 'Daftar Relasi']])}
                {notice}
                <div className="min-h-0 flex-1 overflow-y-auto px-3">
                  {sub === 'daftar' ? <RelationList game={game} c={focused} /> : <FamilyTree game={game} focused={focused} onFocus={(id) => { store.focusCharacter(id); setActiveTab('story'); }} />}
                </div>
              </>)}
            </section>

            <section {...page('career')}>
              {activeTab === 'career' && (<>
                {notice}
                <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
                  <TaskList c={focused} />
                  {(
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
                </div>
              </>)}
            </section>

            <section {...page('assets')}>
              {activeTab === 'assets' && (<>
                {subTabs([['aset', 'Aset'], ['ringkas', 'Profil'], ['atur', 'Pengaturan']])}
                {notice}
                <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
                  {sub === 'ringkas' && (
                    <dl className="riso-card grid grid-cols-2 gap-1 rounded-xl p-3 text-sm">
                      {[['Sehat', focused.stats.health], ['Bahagia', focused.stats.happiness], ['Cerdas', focused.stats.smarts], ['Reputasi', focused.stats.reputation],
                        ['Stres', focused.stats.stress], ['Karier', focused.career?.title ?? '–'], ['Pola asuh', focused.parentingReceived],
                        ['Sifat menonjol', Object.entries(focused.traits).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k]) => k).join(', ')]].map(([k, v]) => (
                        <div key={k} className="contents"><dt className="font-black">{k}</dt><dd>{v}</dd></div>
                      ))}
                    </dl>
                  )}
{sub === 'aset' && !focused.holdings?.some((h) => /prop|house|rumah/i.test(JSON.stringify(h))) && (
                    <p className="riso-card mb-2 rounded-xl p-2 text-xs font-bold">🏚️ Hunian: {focused.age < 18 ? 'Rumah Orang Tua' : 'Rumah Jadul / Rumah Orang Tua'}</p>
                  )}
{sub === 'aset' && (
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
                  {sub === 'atur' && (
                    <div className="flex flex-col gap-3">
                      <label className="text-sm font-bold">Volume musik
                        <input type="range" min="0" max="1" step="0.1" defaultValue={soundEngine.getVolume()}
                          onChange={(e) => soundEngine.setVolume(Number(e.target.value))} className="block w-full" />
                      </label>
                      <button type="button" onClick={() => setSaveDrawerOpen(true)} className={pill}>Simpan / Muat</button>
                      <button type="button" onClick={cycleTheme} className={pill}>Tema: {themeMode}</button>
                    </div>
                  )}
                </div>
              </>)}
            </section>
          </div>
        </div>

        <BottomNav activeTab={activeTab} onChangeTab={openTab} />
        <SaveDrawer open={saveDrawerOpen} onClose={() => setSaveDrawerOpen(false)} onReturnToCreator={() => setShowCreator(true)} />
      </div>
    </div>
  );
}

export default App;
