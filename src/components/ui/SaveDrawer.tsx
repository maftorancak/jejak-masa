import { useState } from 'react';
import { useGameStore, type SaveSlotIndex } from '../../store/gameStore.ts';

export interface SaveDrawerProps {
  open: boolean;
  onClose: () => void;
  onReturnToCreator: () => void;
}

export function SaveDrawer({ open, onClose, onReturnToCreator }: SaveDrawerProps) {
  const {
    game,
    activeSlot,
    slots,
    saveToSlot,
    loadFromSlot,
    deleteSlot,
    exportSaveJSON,
    importSaveJSON,
  } = useGameStore();
  const [importText, setImportText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleDownload = () => {
    const json = exportSaveJSON();
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jejak-masa-${game?.dynasty.familyName ?? 'save'}-${game?.currentYear ?? 0}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('File JSON berhasil diunduh.');
  };

  const handleImport = () => {
    if (!importText.trim()) return;
    const res = importSaveJSON(importText, activeSlot);
    if (res.ok) {
      setImportText('');
      setMsg('Import JSON sukses!');
      onClose();
    } else {
      setMsg(`Gagal: ${res.error}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-end justify-center p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-[430px] max-h-[88vh] overflow-y-auto riso-card rounded-t-2xl sm:rounded-2xl p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-editorial text-lg font-black text-[var(--ink)]">Slot Simpan & Cadangan</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] font-black text-[var(--ink)]"
          >
            ✕
          </button>
        </div>

        <div className="space-y-2">
          {slots.map((s) => {
            const slotIdx = s.slot as SaveSlotIndex;
            const isCurrent = activeSlot === slotIdx;
            return (
              <div
                key={s.slot}
                className={`rounded-xl border-2 border-[var(--ink)] p-2.5 ${
                  isCurrent ? 'bg-[var(--paper-tint)]' : 'bg-[var(--paper)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-[var(--ink)]">
                    Slot {s.slot} {isCurrent ? '• Aktif' : ''}
                  </span>
                  {!s.isEmpty && (
                    <span className="text-[11px] font-bold text-[var(--ink-muted)]">
                      {s.currentYear} · {s.activeCount} aktif
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-[var(--ink)] mt-0.5">
                  {s.isEmpty ? 'Kosong' : `Dinasti ${s.familyName} (${s.totalCharacters} jiwa)`}
                </p>
                <div className="mt-2 flex gap-1.5">
                  {game && (
                    <button
                      type="button"
                      onClick={() => saveToSlot(slotIdx)}
                      className="flex-1 min-h-[40px] rounded-lg border-2 border-[var(--ink)] bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] text-xs font-black"
                    >
                      Simpan
                    </button>
                  )}
                  {!s.isEmpty && (
                    <button
                      type="button"
                      onClick={() => {
                        loadFromSlot(slotIdx);
                        onClose();
                      }}
                      className="flex-1 min-h-[40px] rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-card)] text-[var(--ink)] text-xs font-black"
                    >
                      Muat
                    </button>
                  )}
                  {!s.isEmpty && (
                    <button
                      type="button"
                      onClick={() => deleteSlot(slotIdx)}
                      className="px-3 min-h-[40px] rounded-lg border-2 border-[var(--ink)] bg-[#FEE2E2] text-[#991B1B] text-xs font-black"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t-2 border-dashed border-[var(--ink)]/30 space-y-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!game}
              className="flex-1 riso-btn rounded-xl bg-[var(--paper-tint)] text-[var(--ink)] text-xs font-black disabled:opacity-40"
            >
              Unduh JSON
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onReturnToCreator();
              }}
              className="flex-1 riso-btn rounded-xl bg-[var(--riso-accent)] text-[var(--riso-accent-text)] text-xs font-black"
            >
              Dinasti Baru
            </button>
          </div>

          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Tempel JSON save di sini untuk Import..."
            rows={3}
            className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] p-2 text-xs text-[var(--ink)]"
          />
          <button
            type="button"
            onClick={handleImport}
            disabled={!importText.trim()}
            className="w-full riso-btn rounded-xl bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] text-xs font-black disabled:opacity-40"
          >
            Import JSON ke Slot {activeSlot}
          </button>
          {msg && <p className="text-xs font-bold text-[var(--riso-secondary)]">{msg}</p>}
        </div>
      </div>
    </div>
  );
}
