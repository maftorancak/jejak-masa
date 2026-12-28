import { EventIllustration } from './EventIllustration.tsx';

export function IntroScreen({ canContinue, onStart, onContinue }: { canContinue: boolean; onStart: () => void; onContinue: () => void }) {
  const button = 'min-h-12 rounded-2xl border-2 border-[var(--ink)] font-black active:scale-95';
  return (
    <div className="flex h-dvh w-screen justify-center overflow-hidden bg-[var(--paper)] text-[var(--ink)]">
      <main className="flex h-full w-full max-w-[430px] flex-col justify-center gap-4 p-5 text-center">
        <h1 className="font-editorial text-5xl font-black">Jejak Masa</h1>
        <p className="text-sm italic text-[var(--ink-muted)]">Setiap langkah kecil meninggalkan cerita<br />bagi mereka yang datang sesudahmu.</p>
        <EventIllustration text="keluarga" />
        <EventIllustration text="perjalanan langkah" />
        <button type="button" onClick={onStart} className={`${button} bg-[var(--riso-accent)] text-[var(--riso-accent-text)]`}>Mulai Cerita</button>
        {canContinue && <button type="button" onClick={onContinue} className={button}>Lanjutkan</button>}
      </main>
    </div>
  );
}
