export type MainTabId = 'story' | 'actions' | 'tree' | 'career' | 'assets';

const TABS: Array<[MainTabId, string, string]> = [['story', 'Cerita', '📖'], ['actions', 'Aksi', '✋'], ['tree', 'Pohon', '🌳'], ['career', 'Karir', '💼'], ['assets', 'Aset', '🏠']];

export function BottomNav({ activeTab, onChangeTab }: { activeTab: MainTabId; onChangeTab: (tab: MainTabId) => void }) {
  return (
    <nav aria-label="Navigasi utama" className="grid shrink-0 grid-cols-5 gap-1 border-t-2 border-[var(--ink)] bg-[var(--paper-card)] px-1.5 pt-1 pb-[max(0.4rem,env(safe-area-inset-bottom))]">
      {TABS.map(([id, label, icon]) => (
        <button key={id} type="button" aria-current={activeTab === id ? 'page' : undefined} onClick={() => onChangeTab(id)}
          className={`min-h-12 rounded-xl text-[11px] font-black active:scale-95 ${activeTab === id ? 'bg-[var(--riso-accent)] text-[var(--riso-accent-text)]' : 'text-[var(--ink-muted)]'}`}>
          <span aria-hidden="true" className="block text-base leading-none">{icon}</span>{label}
        </button>
      ))}
    </nav>
  );
}
