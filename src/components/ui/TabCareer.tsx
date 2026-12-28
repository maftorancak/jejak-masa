import { useGameStore } from '../../store/gameStore.ts';
import { useMemo, useState } from 'react';
import type { Character, EducationLevel, GameState, UnderworldVisibilityMode } from '../../types/index.ts';
import { CAREER_CATALOG, CAREERS_DATA, EDUCATION_DATA } from '../../data/index.ts';
import { formatPPUAsCurrency } from '../../engine/index.ts';
import { getEducationRank, SIDE_HUSTLES } from '../../store/uiHelpers.ts';
import { StampOverlay } from '../illustrations/index.ts';

export interface TabCareerProps {
  game: GameState;
  focused: Character;
  onEnrollEducation: (id: string, level: EducationLevel, major: string, isNight: boolean, scholarship: boolean) => void;
  onAdvanceEdu: (id: string) => void;
  onEarnCert: (id: string, certId: string) => void;
  onApplyCareer: (id: string, careerId: string, mode?: UnderworldVisibilityMode) => void;
  onWorkHard: (id: string) => void;
  onResignOrRetire: (id: string, retire?: boolean) => void;
  onSetUnderworldMode: (id: string, mode: UnderworldVisibilityMode) => void;
  onLaunder: (id: string, amount: number) => void;
  onExitStrategy: (id: string) => void;
  onSideHustle: (id: string, hustleId: string) => void;
  onFoundBusiness: (id: string, name: string, sector: string, capitalPPU: number) => void;
  onRecruitCeo: (businessId: string, charId: string) => void;
}

type CareerSubTab = 'job' | 'edu' | 'biz';

export function TabCareer({
  game,
  focused,
  onEnrollEducation,
  onAdvanceEdu,
  onEarnCert,
  onApplyCareer,
  onWorkHard,
  onResignOrRetire,
  onSetUnderworldMode,
  onLaunder,
  onExitStrategy,
  onSideHustle,
  onFoundBusiness,
  onRecruitCeo,
}: TabCareerProps) {
  const focusUsed = useGameStore((s) => s.uiMeta.educationFocusYear?.[focused.id] === game.currentYear);
  const [subTab, setSubTab] = useState<CareerSubTab>('job');
  const [clusterFilter, setClusterFilter] = useState<number>(0);
  const [underworldChoice, setUnderworldChoice] = useState<UnderworldVisibilityMode>('secret');
  const [nightClass, setNightClass] = useState(false);
  const [useScholarship, setUseScholarship] = useState(true);
  const [bizName, setBizName] = useState(`Usaha ${game.dynasty.familyName}`);
  const [bizSector, setBizSector] = useState('Kuliner & Ritel');

  const filteredCareers = useMemo(() => {
    return CAREER_CATALOG.filter((c) => {
      if (clusterFilter !== 0 && c.clusterId !== clusterFilter) return false;
      return true;
    });
  }, [clusterFilter]);

  const currentCareerDef = focused.career
    ? CAREER_CATALOG.find((c) => c.id === focused.career?.careerId)
    : undefined;

  const familyMembers = Object.values(game.characters).filter((c) => c.isAlive && c.age >= 18);

  return (
    <div className="space-y-4 pb-6">
      {/* Sub-nav */}
      <div className="grid grid-cols-3 gap-1.5">
        {([
          { id: 'job', label: '32 Karier' },
          { id: 'edu', label: 'Studi & BLK' },
          { id: 'biz', label: 'Bisnis & Hustle' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[44px] rounded-xl border-2 border-[var(--ink)] text-xs font-black ${
              subTab === t.id
                ? 'bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] riso-shadow-sm'
                : 'bg-[var(--paper-card)] text-[var(--ink)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* SUBTAB: KARIER */}
      {subTab === 'job' && (
        <div className="space-y-3.5">
          {/* Status Karier & Tangga Jabatan */}
          <section className="riso-card rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-[var(--ink-muted)]">
                  Jabatan Saat Ini
                </p>
                <h3 className="font-editorial text-lg font-black text-[var(--ink)]">
                  {focused.career
                    ? focused.career.isRetired
                      ? `Pensiunan (${focused.career.title})`
                      : focused.career.title
                    : 'Belum Bekerja'}
                </h3>
              </div>
              {focused.underworld.isActive && (
                <StampOverlay label={focused.underworld.mode === 'secret' ? 'RAHASIA' : 'PUBLIK'} tone={focused.underworld.mode === 'secret' ? 'ink' : 'danger'} />
              )}
            </div>

            {focused.career && !focused.career.isRetired && (
              <>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg border border-[var(--ink)]/30 bg-[var(--paper-tint)] px-2.5 py-1.5">
                    <div className="text-[9.5px] font-bold text-[var(--ink-muted)]">Gaji / tahun</div>
                    <div className="font-black text-[var(--ink)]">
                      {formatPPUAsCurrency(focused.career.annualSalaryPPU, game.currency)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[var(--ink)]/30 bg-[var(--paper-tint)] px-2.5 py-1.5">
                    <div className="text-[9.5px] font-bold text-[var(--ink-muted)]">Kinerja</div>
                    <div className="font-black text-[var(--ink)]">{focused.career.performance} / 100</div>
                  </div>
                </div>

                {/* Tangga Jabatan Lv 1–5 */}
                <div>
                  <p className="text-[10px] font-black uppercase text-[var(--ink-muted)] mb-1">
                    Tangga Jabatan (Lv {focused.career.level}/5)
                  </p>
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((lv) => {
                      const reached = (focused.career?.level ?? 0) >= lv;
                      const lvInfo = currentCareerDef?.levels.find((x) => x.level === lv);
                      return (
                        <div
                          key={lv}
                          title={lvInfo?.title ?? `Level ${lv}`}
                          className={`rounded-md border-2 border-[var(--ink)] px-1 py-1 text-center text-[9.5px] font-black ${
                            reached
                              ? 'bg-[var(--riso-accent)] text-[var(--riso-accent-text)]'
                              : 'bg-[var(--paper)] text-[var(--ink-muted)]'
                          }`}
                        >
                          L{lv}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onWorkHard(focused.id)}
                    className="riso-btn rounded-xl bg-[var(--riso-accent)] text-[var(--riso-accent-text)] text-xs font-black px-2"
                  >
                    Kerja Keras / Promosi
                  </button>
                  <button
                    type="button"
                    onClick={() => onResignOrRetire(focused.id, focused.age >= 55)}
                    className="riso-btn rounded-xl bg-[var(--paper-tint)] text-[var(--ink)] text-xs font-black px-2"
                  >
                    {focused.age >= 55 ? 'Pensiun' : 'Resign'}
                  </button>
                </div>
              </>
            )}

            {/* Panel Khusus Dunia Bawah 18+ */}
            {focused.underworld.isActive && (
              <div className="mt-2 rounded-xl border-2 border-[var(--riso-danger)] bg-[#FEE2E2]/45 dark:bg-[#451414]/45 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-black text-[var(--ink)]">
                  <span>Dunia Bawah (Heat: {focused.underworld.heatLevel}/100)</span>
                  <span>Kotor: {focused.underworld.dirtyCashPPU.toFixed(1)} PPU</span>
                </div>
                <div className="h-2 rounded-full border border-[var(--ink)] bg-[var(--paper)] overflow-hidden">
                  <div className="h-full bg-[var(--riso-danger)]" style={{ width: `${focused.underworld.heatLevel}%` }} />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetUnderworldMode(focused.id, focused.underworld.mode === 'secret' ? 'public' : 'secret')}
                    className="min-h-[40px] rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-card)] text-[10.5px] font-black text-[var(--ink)]"
                  >
                    Mode: {focused.underworld.mode === 'secret' ? 'Rahasia' : 'Terbuka'}
                  </button>
                  <button
                    type="button"
                    disabled={focused.underworld.dirtyCashPPU <= 0}
                    onClick={() => onLaunder(focused.id, focused.underworld.dirtyCashPPU)}
                    className="min-h-[40px] rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-card)] text-[10.5px] font-black text-[var(--ink)] disabled:opacity-40"
                  >
                    Cuci Uang (-22%)
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onExitStrategy(focused.id)}
                  className="w-full min-h-[40px] rounded-lg border-2 border-[var(--ink)] bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] text-[11px] font-black"
                >
                  Exit Strategy ({focused.underworld.exitStrategyProgress}% · 5 PPU)
                </button>
              </div>
            )}
          </section>

          {/* Filter 9 Rumpun Karier */}
          <section className="space-y-2">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setClusterFilter(0)}
                className={`shrink-0 min-h-[38px] px-3 rounded-full border-2 border-[var(--ink)] text-[11px] font-black ${
                  clusterFilter === 0 ? 'bg-[var(--ink)] text-[var(--paper)]' : 'bg-[var(--paper-card)] text-[var(--ink)]'
                }`}
              >
                Semua (32)
              </button>
              {CAREERS_DATA.clusters.map((cl) => (
                <button
                  key={cl.id}
                  type="button"
                  onClick={() => setClusterFilter(cl.id)}
                  className={`shrink-0 min-h-[38px] px-3 rounded-full border-2 border-[var(--ink)] text-[11px] font-black ${
                    clusterFilter === cl.id ? 'bg-[var(--riso-accent)] text-[var(--riso-accent-text)]' : 'bg-[var(--paper-card)] text-[var(--ink)]'
                  }`}
                >
                  {cl.id}. {cl.name.split('&')[0].trim()}
                </button>
              ))}
            </div>

            {clusterFilter === 9 && (
              <div className="riso-card-sm rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-black text-[var(--ink)]">Mode Masuk 18+:</span>
                <div className="flex gap-1.5">
                  {(['secret', 'public'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setUnderworldChoice(m)}
                      className={`px-2.5 py-1.5 rounded-lg border-2 border-[var(--ink)] text-[11px] font-black ${
                        underworldChoice === m ? 'bg-[var(--ink)] text-[var(--paper)]' : 'bg-[var(--paper)] text-[var(--ink)]'
                      }`}
                    >
                      {m === 'secret' ? 'Rahasia' : 'Terbuka'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              {filteredCareers.map((c) => {
                const ageOk = focused.age >= c.minAge;
                const yearOk = !c.minStartYear || game.currentYear >= c.minStartYear;
                const eduOk = c.isUnderworld || getEducationRank(focused.education.highestCompleted) >= getEducationRank(c.minEducation);
                const eligible = ageOk && yearOk && eduOk;

                return (
                  <div key={c.id} className="riso-card-sm rounded-xl p-3 flex items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-black text-[var(--ink)]">{c.title}</span>
                        {c.isUnderworld && <StampOverlay label="18+" tone="danger" rotateDeg={0} />}
                      </div>
                      <p className="text-[10.5px] font-bold text-[var(--ink-muted)] mt-0.5">
                        Lv1: {formatPPUAsCurrency(c.levels[0].salaryPPU, game.currency)}/th · Min {c.minAge}th · {c.minEducation.replace('_', ' ')}
                      </p>
                      {!yearOk && <p className="text-[10px] font-black text-[var(--riso-accent)]">Tersedia mulai {c.minStartYear}</p>}
                    </div>
                    <button
                      type="button"
                      disabled={!eligible}
                      onClick={() => onApplyCareer(focused.id, c.id, c.isUnderworld ? underworldChoice : undefined)}
                      className="shrink-0 min-h-[44px] px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] text-xs font-black disabled:opacity-35"
                    >
                      Lamar
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB: PENDIDIKAN */}
      {subTab === 'edu' && (
        <div className="space-y-3.5">
          <section className="riso-card rounded-2xl p-3.5 space-y-2.5">
            <h3 className="font-editorial text-base font-black text-[var(--ink)]">Status Pendidikan</h3>
            <p className="text-xs font-bold text-[var(--ink-muted)]">
              Lulusan tertinggi: <strong className="text-[var(--ink)] uppercase">{focused.education.highestCompleted.replace('_', ' ')}</strong> · IPK {focused.education.gpa.toFixed(2)}
            </p>
            {focused.education.isEnrolled ? (
              <div className="rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-tint)] p-3 space-y-2">
                <div className="text-xs font-black text-[var(--ink)]">
                  Sedang menempuh: {focused.education.currentLevel.replace('_', ' ').toUpperCase()} ({focused.education.major ?? 'Umum'})
                </div>
                <div className="text-[11px] font-bold text-[var(--ink-muted)]">
                  Tahun ke-{focused.education.yearsInCurrentLevel} {focused.education.isNightClass ? '· Kelas Malam' : ''} {focused.education.hasScholarship ? '· Beasiswa' : ''}
                </div>
                <button
                  type="button"
                  disabled={focusUsed}
                  onClick={() => onAdvanceEdu(focused.id)}
                  className="w-full riso-btn rounded-xl bg-[var(--riso-accent)] text-[var(--riso-accent-text)] text-xs font-black disabled:opacity-50"
                >
                  {focusUsed ? 'Sudah fokus tahun ini' : 'Fokus Studi Tahun Ini →'}
                </button>
              </div>
            ) : (
              <div className="flex gap-3 text-xs font-bold text-[var(--ink)]">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={nightClass} onChange={(e) => setNightClass(e.target.checked)} className="w-4 h-4 accent-[var(--riso-secondary)]" />
                  Kelas Malam
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={useScholarship} onChange={(e) => setUseScholarship(e.target.checked)} className="w-4 h-4 accent-[var(--riso-accent)]" />
                  Ajukan Beasiswa
                </label>
              </div>
            )}
          </section>

          <div className="space-y-2">
            {EDUCATION_DATA.levels.map((lvl) => {
              const firstMajor =
                'majors' in lvl && lvl.majors
                  ? lvl.majors[0].name
                  : 'tracks' in lvl && lvl.tracks
                  ? lvl.tracks[0].name
                  : 'Umum';
              const majorOptions =
                'majors' in lvl && lvl.majors
                  ? lvl.majors.filter((m) => !('minStartYear' in m) || (m as { minStartYear?: number }).minStartYear! <= game.currentYear)
                  : 'tracks' in lvl && lvl.tracks
                  ? lvl.tracks
                  : [];
              return (
                <div key={lvl.id} className="riso-card-sm rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-[var(--ink)]">{lvl.label}</span>
                    <span className="text-[10.5px] font-bold text-[var(--ink-muted)]">
                      {lvl.durationYears} th · {formatPPUAsCurrency(lvl.annualTuitionPPU, game.currency)}/th
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {majorOptions.slice(0, 4).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={focused.age < lvl.minAge}
                        onClick={() => onEnrollEducation(focused.id, lvl.id as EducationLevel, m.name, nightClass && lvl.nightClassAvailable, useScholarship)}
                        className="min-h-[38px] px-2.5 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[10.5px] font-black text-[var(--ink)] disabled:opacity-35"
                      >
                        {m.name}
                      </button>
                    ))}
                    {majorOptions.length === 0 && (
                      <button
                        type="button"
                        onClick={() => onEnrollEducation(focused.id, lvl.id as EducationLevel, firstMajor, nightClass && lvl.nightClassAvailable, useScholarship)}
                        className="min-h-[38px] px-3 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[10.5px] font-black text-[var(--ink)]"
                      >
                        Daftar
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <section className="riso-card-sm rounded-2xl p-3.5 space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-[var(--ink)]">BLK & Sertifikasi Profesi</h4>
            {EDUCATION_DATA.blkAndCertifications.map((cert) => {
              const owned = focused.education.certifications.some((c) => c.id === cert.id);
              const yearOk = game.currentYear >= cert.minStartYear;
              return (
                <div key={cert.id} className="flex items-center justify-between gap-2 border-b border-[var(--ink)]/15 pb-2 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="text-xs font-black text-[var(--ink)] truncate">{cert.name}</div>
                    <div className="text-[10px] font-bold text-[var(--ink-muted)]">
                      +{cert.incomeBoostPct}% gaji · {formatPPUAsCurrency(cert.costPPU, game.currency)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={owned || !yearOk}
                    onClick={() => onEarnCert(focused.id, cert.id)}
                    className="shrink-0 min-h-[38px] px-2.5 rounded-lg border-2 border-[var(--ink)] bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] text-[10.5px] font-black disabled:opacity-40"
                  >
                    {owned ? 'Lulus' : !yearOk ? cert.minStartYear : 'Ambil'}
                  </button>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* SUBTAB: BISNIS & SIDE HUSTLE */}
      {subTab === 'biz' && (
        <div className="space-y-3.5">
          <section className="riso-card rounded-2xl p-3.5 space-y-2.5">
            <h3 className="font-editorial text-base font-black text-[var(--ink)]">Side Hustle</h3>
            <div className="grid grid-cols-1 gap-2">
              {SIDE_HUSTLES.map((h) => {
                const ok = focused.age >= h.minAge && game.currentYear >= h.minYear;
                return (
                  <button
                    key={h.id}
                    type="button"
                    disabled={!ok}
                    onClick={() => onSideHustle(focused.id, h.id)}
                    className="riso-btn rounded-xl bg-[var(--paper-tint)] text-[var(--ink)] px-3 py-2 flex items-center justify-between text-left disabled:opacity-40"
                  >
                    <div>
                      <div className="text-xs font-black">{h.label}</div>
                      <div className="text-[10px] font-bold text-[var(--ink-muted)]">
                        Stres +{h.stress} · {!ok ? `Mulai ${h.minYear}` : `${h.minAge}+ th`}
                      </div>
                    </div>
                    <span className="text-xs font-black text-[var(--riso-secondary)]">
                      +{formatPPUAsCurrency(h.payPPU, game.currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="riso-card rounded-2xl p-3.5 space-y-2.5">
            <h3 className="font-editorial text-base font-black text-[var(--ink)]">Bisnis Keluarga Bersama</h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={bizName}
                onChange={(e) => setBizName(e.target.value)}
                placeholder="Nama usaha"
                className="h-11 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] px-2.5 text-xs font-bold text-[var(--ink)]"
              />
              <select
                value={bizSector}
                onChange={(e) => setBizSector(e.target.value)}
                className="h-11 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] px-2 text-xs font-bold text-[var(--ink)]"
              >
                <option>Kuliner & Ritel</option>
                <option>Teknologi & AI</option>
                <option>Pariwisata Bali/Jawa</option>
                <option>Manufaktur & Agro</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => onFoundBusiness(focused.id, bizName, bizSector, 15)}
              className="w-full riso-btn rounded-xl bg-[var(--riso-accent)] text-[var(--riso-accent-text)] text-xs font-black"
            >
              Dirikan Bisnis Baru (Modal 15 PPU)
            </button>

            {game.dynasty.businesses.length > 0 && (
              <div className="space-y-2 pt-2">
                {game.dynasty.businesses.map((biz) => (
                  <div key={biz.id} className="rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-tint)] p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-[var(--ink)]">{biz.name}</span>
                      <span className="text-[10.5px] font-bold text-[var(--riso-secondary)]">
                        {formatPPUAsCurrency(biz.valuationPPU, game.currency)}
                      </span>
                    </div>
                    <p className="text-[10.5px] font-bold text-[var(--ink-muted)]">
                      {biz.sector} · Profit {formatPPUAsCurrency(biz.annualProfitPPU, game.currency)}/th · Sehat {biz.healthScore}%
                    </p>
                    <label className="flex items-center justify-between gap-2 text-[10.5px] font-bold text-[var(--ink)] pt-1">
                      <span>CEO Keluarga:</span>
                      <select
                        value={biz.ceoCharacterId ?? ''}
                        onChange={(e) => onRecruitCeo(biz.id, e.target.value)}
                        className="h-9 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-card)] px-2 text-[10.5px] font-black text-[var(--ink)]"
                      >
                        {familyMembers.map((m) => (
                          <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
