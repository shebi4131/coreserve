// Catalogue → Price list: sections kept as records and printed as one branded A4 price list.
// A section with column headings prints as a table (cells split by "|"); without headings it prints as numbered points.
import {company} from './documents.mjs';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
/** Plain text with **bold** and a bold "Label:" at the start of a line. */
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const cells = line => String(line).split('|').map(c => c.trim());
export const sectionLines = s => String(s || '').split('\n').map(l => l.trim()).filter(Boolean);
export const sortSections = list => [...list].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0) || String(a.name).localeCompare(String(b.name)));

export const priceListDefaults = {
  title: 'Price List',
  subtitle: `${company.name} | Preston, Lancashire & the North West`,
  note: '**Important:** All prices below are **exclusive of VAT**; add VAT only if applicable, and show the final customer total clearly. Prices are starting rates for normal condition and may change after photos or a survey.',
  footer: `${company.legalName} | Staff use only | Prices subject to approval`,
};

/** A starting price list in the same layout as the sample rate card. Every figure can be edited in the Catalogue. */
export const samplePriceSections = [
  {order: 1, name: 'End-of-tenancy & deep cleaning', columns: 'Property | End-of-tenancy | Deep cleaning | Base scope',
    rows: 'Studio | £100 | £100 | 1 bath\n1 bedroom | £150 | £140 | 1 bath\n2 bedrooms | £195 | £180 | 1 bath\n3 bedrooms | £245 | £225 | 1 bath\n4 bedrooms | £315 | £290 | 2 baths\n5 bedrooms | £390 | £360 | 2 baths\n6+ bedrooms | From £465 + £60/extra bedroom | From £435 + £60/extra bedroom | Survey / photos required',
    footnote: 'Base prices assume normal condition, one kitchen, one lounge, accessible rooms, standard internal surfaces and floors. End-of-tenancy includes inside empty cupboards and standard kitchen/bathroom degreasing; **specialist oven interior, carpet shampooing, upholstery, curtains, balcony and external areas are extras**. Deep cleaning is a thorough occupied-home clean; confirm whether cupboards can be emptied.'},
  {order: 2, name: 'Extras when added to a full-property clean', columns: 'Service / unit | Add-on price | Notes',
    rows: 'Extra bathroom / shower room | £30 | Extra WC only £15\nExtra kitchen | £45 | Additional kitchen area\nSingle oven deep clean | £35 | Double oven £50; range from £75\nFridge / freezer interior | £25 | Empty and defrosted\nWashing machine / dishwasher | £15 each | Accessible interior / seals\nMicrowave / extractor | £12 / £20 | Heavy grease extra\nBedroom carpet wash | £35 / room | Subject to fabric suitability\nLounge carpet / hallway / stairs | £40 / £20 / £30 | Stairs: one flight\n2-3 seat sofa / armchair | £30 / £18 | Fabric check required\nCurtains | From £25 / pair | Material, size and method assessed\nBalcony | From £45 | Small, accessible, light soiling\nDriveway / patio | From £65 | Up to 15 m² light pressure wash\nInternal windows | Included standard | External windows by survey', footnote: ''},
  {order: 3, name: 'Standalone specialist services (no full clean)', columns: 'Standalone service | Starting rate | Scope / minimum',
    rows: 'Carpet washing | £55 bedroom; £45 lounge | Minimum visit £75; hallway £25, stairs £35\nSofa upholstery | £50 for 2-3 seats | Armchair £30; minimum visit £65\nSingle / double oven | £50 / £65 | Range cooker from £100\nFridge / freezer | £40 | Minimum visit £60\nWashing machine / dishwasher | £30 each | Minimum visit £60\nMicrowave / extractor | £25 / £35 | Minimum visit £60\nCurtains | From £45 / pair | Minimum visit £75; assessment first\nBalcony | From £65 | Small balcony; photos required\nDriveway / patio | From £80 up to 15 m² | Additional area £4-£6/m²; site check\nOne-off general clean | £130 fixed starting price | Scope and duration agreed in advance',
    footnote: '**Minimum charge:** Apply the minimum visit charge to small standalone requests; do not add each minimum repeatedly for combined services. Discounts on bundles require manager approval.'},
  {order: 4, name: 'Regular domestic cleaning', columns: 'Frequency | Customer supplies materials | We supply materials',
    rows: 'Weekly / fortnightly | £18 / cleaner-hour | £20.50 / cleaner-hour\nOne-off hourly general clean | £20 / cleaner-hour | £25 / cleaner-hour\nMinimum regular visit | 3 hours (£54) | 3 hours (£61.50)',
    footnote: 'Regular cleaning: confirm kitchen, bathrooms, bedrooms, living room, internal windows, ironing, laundry, dishes and any special tasks. Specialist oven/carpet/sofa work is separately priced.'},
  {order: 5, name: 'Office and commercial cleaning', columns: 'Service | Suggested rate | Quotation rule',
    rows: 'Office recurring, customer supplies materials | £18 / cleaner-hour | Minimum 3 hours per visit\nOffice recurring, we supply materials | £20 / cleaner-hour | Minimum 3 hours per visit\nCommercial recurring, customer supplies materials | £20 / cleaner-hour | Minimum 3 hours per visit\nCommercial recurring, we supply materials | £23 / cleaner-hour | Minimum 3 hours per visit\nOffice / commercial one-off deep clean | £26-£32 / cleaner-hour | Survey, minimum £135\nCommunal blocks / lobby / corridors | £20-£23 / cleaner-hour | Minimum 3 hours\nIndicative recurring office m² rate | £1.80-£3.50 / m² / month | Only for 5 visits/week, subject to survey\nIndicative commercial m² rate | £2.50-£5.00 / m² / month | Only for 5 visits/week, subject to survey',
    footnote: '**Area-based quotations:** Record total floor area (m²), rooms, desks, toilets, kitchens, reception/lobby, corridors, staircases, lifts, meeting rooms, floor types, bins, consumables, cleaning frequency and preferred time. Use **estimated cleaner-hours × hourly rate × visits per month** as the primary calculation; m² figures are rough cross-checks, not guaranteed prices.'},
  {order: 6, name: 'Quotation rules for the booking team', columns: '',
    rows: '**Confirm scope:** property size, bathrooms, condition, furnished/unfurnished, exact specialist items and photographs if needed.\n**Price accurately:** base clean + itemised extras + authorised adjustments + VAT if applicable. Check the minimum call-out charge.\n**Protect margin:** heavy grease, mould, biohazards, excessive clutter, high ceilings, large windows and unusual equipment require manager review.\n**Check logistics:** postcode, parking, lifts, stairs, access, water/electricity, keys, preferred date and arrival window.\n**Confirm in writing:** read the total over the phone, then send the itemised quote by WhatsApp and email. Record customer acceptance before booking.\n**Log the booking:** lead source, customer name, mobile, email, full address, service breakdown, quoted ex-VAT and inc-VAT totals, approved discount, date/time, access notes, assigned team and payment status.', footnote: ''},
  {order: 7, name: 'Sample customer quote', columns: 'Item | Price',
    rows: '2-bedroom end-of-tenancy clean | £195\n2 bedroom carpets (add-on £40 each) | £80\nSingle oven specialist clean | £35\nSubtotal excluding VAT | £310\nVAT (if applicable, at 20%) | £62\n**Total including VAT (if applicable)** | **£372**', footnote: ''},
  {order: 8, name: 'Pricing notes', columns: '',
    rows: '**Review:** check this price list after the first 15-20 jobs against actual cleaner wages, materials, travel, duration, callbacks and gross margin.\n**No guarantees:** do not promise deposit returns, stain removal or specialist treatment without approval.', footnote: '', numbered: false},
].map(s => ({...s, active: true}));

/** The whole printable document (A4). The header band and footer repeat on every printed page. */
export function priceListHtml(sections, opts = {}) {
  const o = {...priceListDefaults, ...opts}, logo = o.logo || '/brand/coreserve-logo-light.png';
  const date = new Date().toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
  const live = sortSections(sections.filter(s => s.active !== false));
  const body = live.map((s, i) => {
    const head = cells(s.columns || '').filter(Boolean), rows = sectionLines(s.rows);
    const block = head.length
      ? `<table class="grid"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => { const c = cells(r); return `<tr>${head.map((_, k) => `<td>${rich(c[k] ?? '')}</td>`).join('')}</tr>`; }).join('')}</tbody></table>`
      : `<div class="points">${rows.map((r, k) => `<p>${s.numbered === false ? '' : `<strong>${k + 1}.</strong> `}${rich(r)}</p>`).join('')}</div>`;
    return `<section><h2>${i + 1} | ${esc(s.name)}</h2>${block}${s.footnote ? `<p class="foot">${rich(s.footnote)}</p>` : ''}</section>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(company.name)} – ${esc(o.title)}</title><style>
@page{size:A4;margin:0 0 14mm}
@page{@bottom-left{content:"${esc(o.footer).replace(/"/g, '')}";font:9pt Helvetica,Arial,sans-serif;color:#6b7280;padding-left:16mm}@bottom-right{content:"Page " counter(page);font:9pt Helvetica,Arial,sans-serif;color:#6b7280;padding-right:16mm}}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0;background:#fff;color:#1a2033;font:10pt/1.45 'Helvetica Neue',Helvetica,Arial,sans-serif}
.page{width:100%;border-collapse:collapse}.page>thead td{padding:0}.page>tbody>tr>td{padding:0 16mm 6mm}
.band{background:#0f1d33;color:#fff;display:flex;justify-content:space-between;align-items:center;padding:7mm 16mm 6mm;border-bottom:1.2mm solid #c9a24b;margin-bottom:9mm}
.band b{display:block;font-size:14pt;letter-spacing:.4px}.band span{font-size:8.5pt;letter-spacing:.6px;opacity:.85;text-transform:uppercase}
.band img{height:15mm;width:auto}
h1{font-size:25pt;margin:0 0 2mm;letter-spacing:-.3px}.sub{color:#5b6475;font-size:11pt;margin:0 0 6mm}
.note{margin:0 0 7mm;padding:3.5mm 4.5mm;background:#f6f3ea;border-left:1.2mm solid #c9a24b;border-radius:1.5mm}
section{margin-bottom:7mm}h2{font-size:15pt;margin:0 0 3mm;color:#0f1d33;break-after:avoid}
.grid{width:100%;border-collapse:collapse;font-size:9.5pt}.grid thead{display:table-header-group}
.grid th{background:#0f1d33;color:#fff;text-align:left;font-weight:600;padding:3mm 3.5mm}
.grid td{padding:2.6mm 3.5mm;vertical-align:top;border-bottom:.2mm solid #eceef2}.grid tbody tr:nth-child(even) td{background:#f5f6f9}
.grid tr{break-inside:avoid}.foot{margin:2mm 0 0;font-size:9pt;color:#374151}
.points p{margin:0 0 2.4mm}
</style></head><body><table class="page"><thead><tr><td><div class="band"><div><b>${esc(company.name.toUpperCase())}</b><span>${esc(o.title)} | ${esc(new Date().getFullYear())}</span></div><img src="${esc(logo)}" alt=""></div></td></tr></thead><tbody><tr><td>
<h1>${esc(o.title)}</h1><p class="sub">${esc(o.subtitle)} | ${esc(date)}</p>${o.note ? `<p class="note">${rich(o.note)}</p>` : ''}${body || '<p>No active price list sections yet.</p>'}
</td></tr></tbody></table></body></html>`;
}
