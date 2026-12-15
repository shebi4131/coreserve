'use client';
// One "⋮" button per row; its actions open in a small menu. Items: {label, icon, onClick, danger, disabled, href}.
import {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Icon} from './ui';

export default function RowMenu({label, items}) {
  const [pos, setPos] = useState(null), box = useRef(null), list = useRef(null);
  const open = !!pos, shown = items.filter(Boolean);
  function toggle() {
    if (open) { setPos(null); return; }
    const r = box.current.getBoundingClientRect(), height = 16 + shown.length * 40;
    const up = innerHeight - r.bottom < height + 12 && r.top > height + 12;
    setPos({right: Math.max(8, innerWidth - r.right), ...(up ? {bottom: innerHeight - r.top + 6} : {top: r.bottom + 6})});
  }
  useEffect(() => {
    if (!open) return;
    const close = e => { if (!box.current?.contains(e.target) && !list.current?.contains(e.target)) setPos(null); };
    const esc = e => { if (e.key === 'Escape') { setPos(null); box.current?.querySelector('button')?.focus(); } };
    const away = e => { if (!list.current?.contains(e.target)) setPos(null); };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc);
    addEventListener('scroll', away, true); addEventListener('resize', away);
    list.current?.querySelector('button,a')?.focus();
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); removeEventListener('scroll', away, true); removeEventListener('resize', away); };
  }, [open]);
  if (!shown.length) return null;
  return <div className="row-menu" ref={box}>
    <button type="button" className="icon-button row-menu-toggle" aria-haspopup="menu" aria-expanded={open} aria-label={'Actions for ' + label} title="Actions" onClick={toggle}><Icon name="EllipsisVertical" size={18} /></button>
    {open && createPortal(<div ref={list} className="row-menu-list" role="menu" style={pos}>{shown.map(item => item.href
      ? <a role="menuitem" key={item.label} href={item.href} onClick={() => setPos(null)}><Icon name={item.icon} size={16} />{item.label}</a>
      : <button type="button" role="menuitem" key={item.label} className={item.danger ? 'danger' : ''} disabled={item.disabled} onClick={() => { setPos(null); item.onClick(); }}><Icon name={item.icon} size={16} />{item.label}</button>)}</div>, document.body)}
  </div>;
}
