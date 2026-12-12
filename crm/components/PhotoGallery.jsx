'use client';
// Job photos: compress in the browser before upload (about 300 KB each), preview before sending,
// at most 10 photos per job, and a full-screen viewer with previous / next.
import {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {ChevronLeft, ChevronRight, ExternalLink, ImagePlus, ImageOff, Upload, X} from 'lucide-react';
import {API_ORIGIN, api} from '../lib/api';

export const MAX_PHOTOS = 10;
const TARGET = 300 * 1024;
const kb = n => n >= 1024 * 1024 ? (n / 1024 / 1024).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB';
const when = s => s ? new Date(s).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : '';
export const photoUrl = e => `${API_ORIGIN}/api/media/${e.id}`;

/** Resize and re-encode an image as JPEG until it is about 300 KB (or as close as a readable photo allows). */
export async function compressImage(file, target = TARGET) {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw Error(`${file.name} could not be read. Use a JPG, PNG or WebP photo.`);
  let scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height)), blob = null;
  for (let pass = 0; pass < 6; pass++) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.72, 0.62, 0.52]) {
      blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', quality));
      if (blob && blob.size <= target) break;
    }
    if (blob && blob.size <= target) break;
    scale *= 0.8;
  }
  bitmap.close?.();
  if (!blob) throw Error(`${file.name} could not be compressed.`);
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', {type: 'image/jpeg'});
}

/** Thumbnails that open the full-screen viewer. */
export function PhotoGallery({photos, empty = 'No photos yet', showStage = true}) {
  const [open, setOpen] = useState(-1);
  if (!photos.length) return <div className="gallery-empty"><ImageOff size={22} /><span>{empty}</span></div>;
  return <>
    <div className="gallery">{photos.map((e, i) => <button type="button" key={e.id} className="gallery-item" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1} of ${photos.length}: ${e.stage}`}>
      <img src={photoUrl(e)} alt={`${e.stage}: ${e.name}`} loading="lazy" />
      <span className="gallery-meta">{showStage && <b className={'stage-' + String(e.stage).toLowerCase()}>{e.stage}</b>}<small>{when(e.created)}</small></span>
    </button>)}</div>
    {open >= 0 && <Lightbox photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(-1)} />}
  </>;
}

function Lightbox({photos, index, onIndex, onClose}) {
  const photo = photos[index], go = step => onIndex((index + step + photos.length) % photos.length);
  useEffect(() => {
    const key = e => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', key); const overflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = overflow; };
  });
  return createPortal(<div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <header><span><b className={'stage-' + String(photo.stage).toLowerCase()}>{photo.stage}</b>{when(photo.created)} · {index + 1} of {photos.length}</span>
      <span><a className="icon-button" href={photoUrl(photo)} target="_blank" rel="noopener noreferrer" aria-label="Open original in a new tab"><ExternalLink size={19} /></a><button type="button" className="icon-button" onClick={onClose} aria-label="Close viewer" autoFocus><X size={22} /></button></span></header>
    <img src={photoUrl(photo)} alt={`${photo.stage}: ${photo.name}`} />
    {photos.length > 1 && <><button type="button" className="lightbox-nav prev" onClick={() => go(-1)} aria-label="Previous photo"><ChevronLeft size={30} /></button><button type="button" className="lightbox-nav next" onClick={() => go(1)} aria-label="Next photo"><ChevronRight size={30} /></button></>}
  </div>, document.body);
}

/** Choose photos, see them compressed, then upload. Stops at 10 photos per job. */
export function PhotoUploader({job, count, disabled, run, busy}) {
  const [stage, setStage] = useState('Before'), [items, setItems] = useState([]), [working, setWorking] = useState(false), [error, setError] = useState('');
  const room = Math.max(0, MAX_PHOTOS - count);
  useEffect(() => () => items.forEach(i => URL.revokeObjectURL(i.preview)), [items]);
  async function choose(files) {
    setError(''); const list = [...files];
    if (!list.length) return;
    if (list.length > room - items.length) setError(`Only ${room - items.length} more photo${room - items.length === 1 ? '' : 's'} can be added to this job (maximum ${MAX_PHOTOS}).`);
    setWorking(true);
    try {
      const ready = [];
      for (const file of list.slice(0, Math.max(0, room - items.length))) { const small = await compressImage(file); ready.push({file: small, before: file.size, preview: URL.createObjectURL(small), name: file.name}); }
      setItems(prev => [...prev, ...ready]);
    } catch (e) { setError(e.message); } finally { setWorking(false); }
  }
  const remove = i => setItems(prev => { URL.revokeObjectURL(prev[i].preview); return prev.filter((_, n) => n !== i); });
  async function upload() {
    const ok = await run(async () => {
      for (const item of items) { const form = new FormData(); form.set('stage', stage); form.set('file', item.file); await api(`/jobs/${job.id}/photos`, {method: 'POST', body: form}); }
    }, `${items.length} photo${items.length === 1 ? '' : 's'} uploaded privately.`);
    if (ok !== false) setItems([]);
  }
  return <fieldset className="plain-fieldset photo-uploader" disabled={disabled}>
    <div className="uploader-row">
      <div className="stage-toggle" role="group" aria-label="Photo stage">{['Before', 'After'].map(s => <button type="button" key={s} className={stage === s ? 'selected' : ''} aria-pressed={stage === s} onClick={() => setStage(s)}>{s}</button>)}</div>
      <span className="photo-count"><b>{count}</b> of {MAX_PHOTOS} photos</span>
    </div>
    {room > items.length ? <label className={`dropzone${working ? ' working' : ''}`} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (!disabled) choose(e.dataTransfer.files); }}>
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e => { choose(e.target.files); e.target.value = ''; }} />
      <ImagePlus size={26} /><strong>{working ? 'Compressing…' : 'Add photos'}</strong><small>Tap to choose or drop here · compressed to about 300 KB each</small>
    </label> : <p className="notice">This job has the maximum of {MAX_PHOTOS} photos.</p>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {!!items.length && <>
      <div className="upload-previews">{items.map((item, i) => <figure key={item.preview}><img src={item.preview} alt={item.name} /><figcaption>{kb(item.before)} → <b>{kb(item.file.size)}</b></figcaption><button type="button" className="preview-remove" onClick={() => remove(i)} aria-label={`Remove ${item.name}`}><X size={14} /></button></figure>)}</div>
      <button type="button" className="button" disabled={busy || working} onClick={upload}><Upload size={17} />Upload {items.length} {stage.toLowerCase()} photo{items.length === 1 ? '' : 's'}</button>
    </>}
  </fieldset>;
}
