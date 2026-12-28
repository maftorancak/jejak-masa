import type { Character, GameState } from '../types/index.ts';
import { useGameStore } from './gameStore.ts';
import { rp } from './rp.ts';
import { generateDatingPoolForCharacter } from './uiHelpers.ts';

/** Satu kabar asmara/keluarga per tahun; selalu ada pilihan gratis untuk menunda. */
export function relationCard(c: Character, game: GameState) {
  if (!c.isAlive || c.age < 18 || c.underworld.isInPrison) return null;
  const store = useGameStore.getState;
  const link = c.relationships.find((r) => (r.role === 'spouse' || r.role === 'partner') && game.characters[r.targetCharacterId]?.isAlive);
  const mate = link ? game.characters[link.targetCharacterId] : undefined;
  if (!link || !mate) {
    if (c.age > 60 || (game.currentYear - c.birthYear) % 2) return null;
    const x = generateDatingPoolForCharacter(c, game)[0];
    if (!x) return null;
    return { dna: x.dna, age: x.age, title: `Bertemu ${x.firstName}`, text: `${x.firstName}, ${x.jobTitle}, beberapa kali berpapasan denganmu. Obrolan singkat tadi terasa lain.`,
      options: [{ label: 'Dekati dan pacaran', run: () => store().dateOrMarryCandidate(c.id, x, { asSpouse: false, sharedSurname: false }) }] };
  }
  const card = { dna: mate.dna, age: mate.age };
  if (link.role === 'partner') {
    if ((link.sinceYear ?? game.currentYear) >= game.currentYear) return null;
    return { ...card, title: `Melamar ${mate.firstName}?`, text: `Karena kalian bertahan sejak ${link.sinceYear}, keluarga mulai bertanya kapan diresmikan.`,
      options: [{ label: 'Menikah sederhana (Gratis)', run: () => { store().updatePartnerLink(c.id, mate.id, { role: 'spouse' }); store().updatePartnerLink(mate.id, c.id, { role: 'spouse' }); } }] };
  }
  const lastBirth = Math.max(0, ...c.childrenIds.map((id) => game.characters[id]?.birthYear ?? 0));
  if (c.age > 45 || c.childrenIds.length >= 4 || game.currentYear - lastBirth < 2) return null;
  const mode: 'bio' | 'adopt' = mate.gender === c.gender ? 'adopt' : 'bio';
  const cost = mode === 'adopt' ? 6 : 1.5;
  return { ...card, title: 'Menambah anggota keluarga?', text: `Rumah terasa siap. ${mate.firstName} menanyakan pendapatmu soal anak.`,
    options: c.personalCashPPU >= cost ? [{ label: rp(`${mode === 'bio' ? 'Punya anak' : 'Adopsi anak'} (${cost} PPU)`), run: () => store().haveOrAdoptChild(c.id, mode) }] : [] };
}
