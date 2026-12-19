'use client';
import {useEffect, useState} from 'react';
import {ArrowDownUp} from 'lucide-react';
import {baseSorts} from '../lib/sorting.mjs';

/** The sort order for one list, remembered on this device. */
export function useSort(list, fallback = 'newest') {
  const [sort, setSort] = useState(fallback);
  useEffect(() => { try { const saved = localStorage.getItem('crm.sort.' + list); if (saved) setSort(saved); } catch {} }, [list]);
  const choose = v => { setSort(v); try { localStorage.setItem('crm.sort.' + list, v); } catch {} };
  return [sort, choose];
}

export default function SortSelect({value, onChange, extra = {}, className = 'op-filter'}) {
  const options = {...baseSorts, ...extra};
  return <label className={className + ' sort-select'}><ArrowDownUp size={16} /><select aria-label="Sort list" value={options[value] ? value : 'newest'} onChange={e => onChange(e.target.value)}>{Object.entries(options).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}</select></label>;
}
