export type MainTabId = 'story' | 'actions' | 'tree' | 'career' | 'assets';

const ICONS: Record<Exclude<MainTabId, 'story'>, string> = {
  actions: 'M9 11V5a2 2 0 0 1 4 0v6l4 1a2 2 0 0 1 1.5 2.3L17.5 20H10l-4-6a1.5 1.5 0 0 1 2.4-1.7L9 13',
  tree: 'M12 3v6m0 0H6v4m6-4h6v4M4 13h4v4H4zm12 0h4v4h-4zM10 3h4v4h-4z',
  career: 'M3 8h18v11H3zM9 8V5h6v3M3 13h18',
  assets: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',
};

export interface CenterAction { label: string; disabled: boolean; pending: boolean; onPress: () => void }

export function BottomNav({ activeTab, onChangeTab, center }: { activeTab: MainTabId; onChangeTab: (tab: MainTabId) => void; center: CenterAction }) {
  const tab = (id: Exclude<MainTabId, 'story'>, label: string) => (
    <button type="button" aria-current={activeTab === id ? 'page' : undefined} onClick={() => onChangeTab(id)}
      className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-bold active:scale-95 ${activeTab === id ? 'text-[var(--terracotta-text)]' : 'text-[var(--warm-muted)]'}`}>
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={ICONS[id]} />
      </svg>
      {label}
    </button>
  );
  return (
    <nav aria-label="Navigasi utama" className="grid shrink-0 grid-cols-5 items-end border-t border-[var(--warm-border)] bg-[var(--surface)] px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {tab('actions', 'Aksi')}
      {tab('tree', 'Pohon')}
      <button type="button" onClick={center.onPress} disabled={center.disabled}
        className="relative -mt-6 flex flex-col items-center gap-0.5 text-[11px] font-black text-[var(--terracotta-text)] active:scale-95">
        <span className={`relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-[var(--surface)] bg-[var(--terracotta)] text-3xl leading-none text-white shadow-lg ${center.disabled ? 'opacity-50' : ''}`}>
          <span aria-hidden="true">+</span>
          {center.pending && <span className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full border-2 border-[var(--surface)] bg-[var(--bar-low)]" aria-label="Masih ada kejadian" />}
        </span>
        {center.label}
      </button>
      {tab('career', 'Karir')}
      {tab('assets', 'Aset')}
    </nav>
  );
}
