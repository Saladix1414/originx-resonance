import { frequencies, type Frequency } from './model.ts';
export type LibraryFilter = 'All' | 'Solfeggio' | 'Tuning' | 'Favorites';
export const libraryFilters: readonly LibraryFilter[] = ['All', 'Solfeggio', 'Tuning', 'Favorites'];
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export function filterLibrary(query: string, filter: LibraryFilter, favorites: readonly number[], localizedName: (f: Frequency) => string): Frequency[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return frequencies.filter(f => {
    if (filter === 'Favorites' && !favorites.includes(f.hz)) return false;
    if (filter !== 'All' && filter !== 'Favorites' && f.type !== filter) return false;
    const type = f.type === 'Tuning' ? 'Tuning Afinación' : 'Solfeggio Solfeo';
    const searchable = normalize(`${f.hz} Hz ${f.name} ${localizedName(f)} ${type}`);
    return words.every(w => searchable.includes(w));
  });
}
