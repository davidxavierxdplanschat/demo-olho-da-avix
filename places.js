import cities from './cities.json' with { type: 'json' };
export const rows = cities.rows;
const fold = (s) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const names = rows.map(([name]) => fold(name));
function place(id) {
  const [name, lat, lon, , country] = rows[id];
  return { id, name, lat, lon, country };
}
export function search(text) {
  const q = fold(text);
  if (!q) return [];
  const found = [];
  for (let i = 0; i < names.length; i++) {
    if (names[i] === q) found.unshift(place(i));
    else if (found.length < 8 && names[i].startsWith(q)) found.push(place(i));
  }
  return found.slice(0, 8);
}
