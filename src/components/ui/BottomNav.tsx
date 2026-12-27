export type MainTabId = 'year' | 'career' | 'family' | 'archive';

export interface BottomNavProps {
  activeTab: MainTabId;
  onChangeTab: (tab: MainTabId) => void;
  hasEventBadge?: boolean;
}

const TABS: Array<{ id: MainTabId; label: string; icon: string }> = [
  { id: 'year', label: 'Tahun', icon: '📰' },
  { id: 'career', label: 'Karier', icon: '💼' },
  { id: 'family', label: 'Keluarga', icon: '🌳' },
  { id: 'archive', label: 'Arsip', icon: '📈' },
];

export function BottomNav({ activeTab, onChangeTab, hasEventBadge = false }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="sticky bottom-0 z-30 border-t-[2.5px] border-[var(--ink)] bg-[var(--paper-card)] px-1.5 pt-1 pb-[max(0.45rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-4 gap-1">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`relative min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-black transition-all ${
                active
                  ? 'bg-[var(--riso-accent)] text-[var(--riso-accent-text)] border-2 border-[var(--ink)] riso-shadow-sm'
                  : 'text-[var(--ink-muted)] border-2 border-transparent hover:bg-[var(--paper-tint)]'
              }`}
            >
              <span className="text-base leading-none" aria-hidden="true">{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.id === 'year' && hasEventBadge && !active && (
                <span className="absolute top-1.5 right-3 w-2.5 h-2.5 rounded-full bg-[var(--riso-accent)] border border-[var(--paper-card)]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
