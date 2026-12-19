'use client';
// The job's checklist. Each job can have its own list (add, rename, remove, reorder); every check is optional.
import {useState} from 'react';
import {ArrowDown, ArrowUp, ListChecks, PencilLine, Plus, RotateCcw, Trash2} from 'lucide-react';
import {has} from '../lib/permissions.mjs';
import {checkItems, defaultChecks} from '../lib/operations.mjs';

export default function JobChecklist({job, user, busy, locked, patchJob}) {
  const items = checkItems(job), ticks = items.map((_, i) => !!job.checklist?.[i]), done = ticks.filter(Boolean).length;
  const canEdit = has(user, 'jobs.edit') && !locked, canTick = has(user, 'jobs.work') && !locked;
  const [editing, setEditing] = useState(false), [draft, setDraft] = useState(items), [quick, setQuick] = useState('');
  const save = list => patchJob({checklistItems: list.map(s => s.trim()).filter(Boolean)}).then(ok => { if (ok) setEditing(false); return ok; });
  const move = (i, d) => { const l = [...draft], j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; setDraft(l); };

  return <section className="panel padded">
    <div className="section-title"><span className="section-icon"><ListChecks size={18} /></span>
      <div><h2>Job checklist</h2><p>Optional. Tick what applies to this job; nothing has to be ticked to finish.</p></div>
      <span>{items.length ? `${done} of ${items.length} done` : 'No checks'}</span>
      {canEdit && !editing && <button className="button secondary small" onClick={() => { setDraft(items); setEditing(true); }}><PencilLine size={15} />Edit list</button>}</div>

    {!editing && <>
      {items.length > 0 && <div className="progress-track" role="progressbar" aria-label="Checklist progress" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done}><span style={{width: `${done / items.length * 100}%`}} /></div>}
      <div className="checklist">
        {items.map((c, i) => <label key={i + c}><input type="checkbox" disabled={busy || !canTick} checked={ticks[i]} onChange={() => { const list = [...ticks]; list[i] = !list[i]; patchJob({checklist: list}); }} />{c}</label>)}
        {!items.length && <p className="muted-text">No checklist for this job.{canEdit ? ' Add a check below if you want one.' : ''}</p>}
      </div>
      {canEdit && <form className="check-quick" onSubmit={e => { e.preventDefault(); if (quick.trim()) save([...items, quick]).then(ok => { if (ok) setQuick(''); }); }}>
        <input value={quick} onChange={e => setQuick(e.target.value)} placeholder="Add a check for this job, e.g. Clean inside the oven" aria-label="New check" maxLength={160} />
        <button className="button small" disabled={busy || !quick.trim()}><Plus size={15} />Add</button>
      </form>}
    </>}

    {editing && <div className="check-edit">
      {draft.map((c, i) => <div className="check-row" key={i}>
        <span className="check-num">{i + 1}</span>
        <input value={c} maxLength={160} onChange={e => setDraft(draft.map((x, k) => k === i ? e.target.value : x))} aria-label={`Check ${i + 1}`} />
        <button type="button" className="icon-button" aria-label="Move up" disabled={!i} onClick={() => move(i, -1)}><ArrowUp size={15} /></button>
        <button type="button" className="icon-button" aria-label="Move down" disabled={i === draft.length - 1} onClick={() => move(i, 1)}><ArrowDown size={15} /></button>
        <button type="button" className="icon-button danger" aria-label="Remove" onClick={() => setDraft(draft.filter((_, k) => k !== i))}><Trash2 size={15} /></button>
      </div>)}
      {!draft.length && <p className="muted-text">No checks. Save to have no checklist on this job.</p>}
      <div className="check-tools">
        <button type="button" className="button secondary small" disabled={draft.length >= 40} onClick={() => setDraft([...draft, ''])}><Plus size={15} />Add a check</button>
        <button type="button" className="text-link" onClick={() => setDraft(defaultChecks)}><RotateCcw size={14} />Use the standard list</button>
        <button type="button" className="text-link" onClick={() => setDraft([])}><Trash2 size={14} />Clear all</button>
      </div>
      <p className="muted check-hint">Ticks stay with their check when you reorder. Changing a check’s wording clears its tick.</p>
      <div className="reg-buttons"><button className="button" disabled={busy} onClick={() => save(draft)}>Save checklist</button><button className="button secondary" onClick={() => setEditing(false)}>Cancel</button></div>
    </div>}
  </section>;
}
