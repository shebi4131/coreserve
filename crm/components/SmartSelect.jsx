'use client';
// Searchable dropdowns for the whole workspace.
// SelectEnhancer is mounted once: any <select> opened with a mouse or keyboard shows this popover instead of the
// browser's list. The real <select> keeps its value, so forms, FormData and React onChange work as before.
// Touch devices keep their native picker. Add data-native-select to an element to opt out.
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Check, ChevronDown, Search, X} from 'lucide-react';

const setValue = Object.getOwnPropertyDescriptor(globalThis.HTMLSelectElement?.prototype || {}, 'value')?.set;
const eligible = el => el instanceof HTMLSelectElement && !el.multiple && !el.disabled && el.size <= 1 && !el.closest('[data-native-select]');

function place(anchor, height) {
  const r = anchor.getBoundingClientRect(), gap = 6, below = innerHeight - r.bottom - gap - 8, above = r.top - gap - 8;
  const up = below < Math.min(height, 260) && above > below;
  const width = Math.max(r.width, 240), left = Math.min(Math.max(8, r.left), innerWidth - width - 8);
  return {left, width, ...(up ? {bottom: innerHeight - r.top + gap, maxHeight: Math.min(380, above)} : {top: r.bottom + gap, maxHeight: Math.min(380, below)})};
}

/** The popover: search box, scrollable list, keyboard support. Shared by single and multi select. */
function Popover({anchor, items, selected, multiple = false, onPick, onClose, searchable}) {
  const [query, setQuery] = useState(''), [active, setActive] = useState(0), [pos, setPos] = useState(null);
  const box = useRef(null), list = useRef(null), input = useRef(null);
  const q = query.trim().toLowerCase();
  const shown = useMemo(() => items.filter(i => !q || i.label.toLowerCase().includes(q)), [items, q]);
  useLayoutEffect(() => {
    const update = () => setPos(place(anchor, box.current?.offsetHeight || 320));
    update(); addEventListener('resize', update);
    const scroll = e => { if (!box.current?.contains(e.target)) onClose(false); };
    addEventListener('scroll', scroll, true);
    return () => { removeEventListener('resize', update); removeEventListener('scroll', scroll, true); };
  }, [anchor]);
  useEffect(() => {
    const first = Math.max(0, shown.findIndex(i => selected.includes(i.value) && !i.disabled));
    setActive(q ? shown.findIndex(i => !i.disabled) : first);
  }, [q]);
  useEffect(() => { (input.current || box.current)?.focus({preventScroll: true}); }, []);
  useEffect(() => { list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({block: 'nearest'}); }, [active, pos]);
  useEffect(() => {
    const down = e => { if (!box.current?.contains(e.target) && !anchor.contains(e.target)) onClose(false); };
    document.addEventListener('mousedown', down, true);
    return () => document.removeEventListener('mousedown', down, true);
  }, [anchor]);
  const move = step => { if (!shown.length) return; let i = active; for (let n = 0; n < shown.length; n++) { i = (i + step + shown.length) % shown.length; if (!shown[i].disabled) break; } setActive(i); };
  const key = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Home' && !searchable) { e.preventDefault(); setActive(0); }
    else if (e.key === 'End' && !searchable) { e.preventDefault(); setActive(shown.length - 1); }
    else if (e.key === 'Enter' || (e.key === ' ' && !searchable)) { e.preventDefault(); const item = shown[active]; if (item && !item.disabled) onPick(item.value); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(true); }
    else if (e.key === 'Tab') onClose(false);
  };
  return createPortal(<div ref={box} className={`smart-pop${pos ? ' ready' : ''}`} style={pos || {left: -9999, top: 0}} onKeyDown={key} tabIndex={-1} onMouseDown={e => { if (e.target === box.current) e.preventDefault(); }}>
    {searchable && <label className="smart-search"><Search size={16} /><input ref={input} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search…" aria-label="Search options" role="combobox" aria-expanded="true" aria-controls="smart-list" aria-activedescendant={shown[active] ? 'smart-opt-' + active : undefined} />{query && <button type="button" className="smart-clear" aria-label="Clear search" onClick={() => { setQuery(''); input.current?.focus(); }}><X size={14} /></button>}</label>}
    <ul ref={list} id="smart-list" role="listbox" aria-multiselectable={multiple || undefined}>
      {shown.map((item, i) => {
        const on = selected.includes(item.value);
        return <li key={item.value + i} id={'smart-opt-' + i} data-index={i} role="option" aria-selected={on} aria-disabled={item.disabled || undefined}
          className={`${i === active ? 'active' : ''}${on ? ' selected' : ''}${item.placeholder ? ' placeholder' : ''}${item.disabled ? ' disabled' : ''}`}
          onMouseEnter={() => setActive(i)} onMouseDown={e => e.preventDefault()} onClick={() => { if (!item.disabled) onPick(item.value); }}>
          {multiple ? <span className={`smart-box${on ? ' on' : ''}`}>{on && <Check size={12} strokeWidth={3} />}</span> : null}
          <span className="smart-label">{item.label}</span>
          {!multiple && on && !item.placeholder ? <Check size={16} className="smart-tick" /> : null}
        </li>;
      })}
      {!shown.length && <li className="smart-empty">No match for “{query}”</li>}
    </ul>
  </div>, document.body);
}

export function SelectEnhancer() {
  const [open, setOpen] = useState(null);
  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches) return;
    const show = el => { el.focus({preventScroll: true}); setOpen(o => o?.select === el ? null : {select: el, key: Date.now()}); };
    const down = e => { const el = e.target.closest?.('select'); if (e.button !== 0 || !eligible(el)) return; e.preventDefault(); show(el); };
    const key = e => {
      const el = e.target; if (!eligible(el)) return;
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp', 'F4'].includes(e.key) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); show(el); }
    };
    document.addEventListener('mousedown', down, true);
    document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('mousedown', down, true); document.removeEventListener('keydown', key, true); };
  }, []);
  useEffect(() => { if (!open) return; open.select.classList.add('smart-open'); return () => open.select.classList.remove('smart-open'); }, [open]);
  if (!open || !open.select.isConnected) return null;
  const el = open.select;
  const items = [...el.options].map(o => ({value: o.value, label: o.text || ' ', disabled: o.disabled, placeholder: o.value === '' }));
  const close = refocus => { setOpen(null); if (refocus) el.focus({preventScroll: true}); };
  return <Popover key={open.key} anchor={el} items={items} selected={[el.value]} searchable={items.length > 6}
    onClose={close}
    onPick={value => {
      if (value !== el.value) { setValue?.call(el, value); el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); }
      close(true);
    }} />;
}

/** Choose several values (for example services). Saved as one comma-separated value under `name`. */
export function MultiSelect({name, label, options, value = '', required = false, disabled = false, help, placeholder = 'Choose one or more'}) {
  const start = Array.isArray(value) ? value : String(value || '').split(',').map(s => s.trim()).filter(Boolean);
  const [chosen, setChosen] = useState(start), [open, setOpen] = useState(false), trigger = useRef(null);
  const all = [...new Set([...options.filter(Boolean), ...start])];
  const toggle = v => setChosen(c => c.includes(v) ? c.filter(x => x !== v) : [...c, v]);
  return <div className="op-field multi-field">
    <span>{label}{required ? ' *' : ''}</span>
    <input type="hidden" name={name} value={chosen.join(', ')} />
    <div ref={trigger} role="button" tabIndex={disabled ? -1 : 0} aria-haspopup="listbox" aria-expanded={open} aria-label={label} aria-disabled={disabled || undefined}
      className={`multi-trigger${open ? ' smart-open' : ''}${disabled ? ' disabled' : ''}`}
      onMouseDown={e => { if (disabled || e.target.closest('.chip-x')) return; e.preventDefault(); trigger.current.focus(); setOpen(o => !o); }}
      onKeyDown={e => { if (!disabled && ['Enter', ' ', 'ArrowDown'].includes(e.key)) { e.preventDefault(); setOpen(true); } }}>
      {chosen.length ? chosen.map(v => <span className="multi-chip" key={v}>{v}{!disabled && <button type="button" className="chip-x" aria-label={'Remove ' + v} onClick={() => toggle(v)}><X size={12} /></button>}</span>) : <span className="multi-placeholder">{placeholder}</span>}
      <ChevronDown size={16} className="multi-caret" />
    </div>
    {required && <input className="multi-required" tabIndex={-1} aria-hidden="true" required value={chosen.length ? 'ok' : ''} onChange={() => {}} onFocus={() => trigger.current?.focus()} />}
    {help && <small>{help}</small>}
    {open && <Popover anchor={trigger.current} items={all.map(v => ({value: v, label: v}))} selected={chosen} multiple searchable={all.length > 6}
      onPick={toggle} onClose={refocus => { setOpen(false); if (refocus) trigger.current?.focus(); }} />}
  </div>;
}
