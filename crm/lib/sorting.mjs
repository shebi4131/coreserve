// One way to sort every main list. Newest added comes first unless the person picks another order.
const name = r => String(r.name || r.customer || r.title || '').trim().toLowerCase();
export const baseSorts = {
  newest: ['Newest added', r => r.createdAt, 'desc'],
  oldest: ['Oldest added', r => r.createdAt, 'asc'],
  updated: ['Recently updated', r => r.updatedAt, 'desc'],
  name: ['Name A–Z', name, 'asc'],
};
/** Sort a copy of rows. Empty values always go last; ties fall back to newest added. */
export function sortRows(rows, key, extra = {}) {
  const all = {...baseSorts, ...extra}, [, get, dir] = all[key] || all.newest;
  const value = r => { const v = get(r); return v === undefined || v === null || v === '' ? null : v; };
  return [...rows].sort((a, b) => {
    const x = value(a), y = value(b);
    if (x === null || y === null) { if (x !== y) return x === null ? 1 : -1; }
    else if (x !== y) return (x < y ? -1 : 1) * (dir === 'desc' ? -1 : 1);
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });
}
