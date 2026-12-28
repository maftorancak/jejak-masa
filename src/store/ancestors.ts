import { generateUniqueAvatarDNA } from '../engine/avatarGenetics.ts';
import { DeterministicRNG, mixSeed } from '../engine/rng.ts';
import type { Character } from '../types/index.ts';
import { pickRandomName } from './uiHelpers.ts';

export interface Ancestor {
  id: string; role: string; name: string; birthYear: number; deathYear: number; job: string; trait: string;
  closeness: number; dna: Character['dna']; gender: 'male' | 'female';
}

/** Orang tua & kakek-nenek tokoh pendiri. Deterministik dari DNA, jadi save lama pun punya silsilah. */
export function getAncestors(c: Character): Ancestor[] {
  if (c.parentIds.length) return [];
  const rng = new DeterministicRNG(mixSeed(c.dna.seed, 77), 0);
  const jobs = ['Petani', 'Guru SD', 'Pedagang pasar', 'Penjahit', 'Nelayan', 'Pegawai kantor', 'Bidan', 'Tukang kayu'];
  const traits = ['Penyabar', 'Pekerja keras', 'Humoris', 'Tegas', 'Lembut hati', 'Hemat', 'Pemberani'];
  const roles = [['Ayah', 'male'], ['Ibu', 'female'], ['Kakek (ayah)', 'male'], ['Nenek (ayah)', 'female'], ['Kakek (ibu)', 'male'], ['Nenek (ibu)', 'female']] as const;
  // Nama leluhur tidak boleh kembar dengan tokoh atau sesama leluhur.
  const taken = new Set([c.firstName]);
  return roles.map(([role, gender], i) => {
    const birthYear = c.birthYear - (i < 2 ? rng.int(20, 34) : rng.int(46, 64));
    let name = pickRandomName(rng, gender, c.country, c.region).firstName;
    for (let tries = 0; taken.has(name) && tries < 20; tries += 1) name = pickRandomName(rng, gender, c.country, c.region).firstName;
    taken.add(name);
    return {
      id: `anc_${c.id}_${i}`, role, gender, birthYear,
      name: role === 'Ayah' ? `${name} ${c.lastName}` : name,
      deathYear: birthYear + rng.int(i < 2 ? 62 : 55, 90),
      job: rng.pick(jobs), trait: rng.pick(traits), closeness: i < 2 ? rng.int(70, 95) : rng.int(45, 80),
      dna: generateUniqueAvatarDNA({ baseSeed: mixSeed(c.dna.seed, i + 1), birthYear, country: c.country, gender, generation: 1, usedDnaHashes: new Set<string>() }),
    };
  });
}
