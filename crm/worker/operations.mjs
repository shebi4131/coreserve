import {has,need,deny,hydrate} from './access.mjs';
import {days,slots,financialFields,sensitiveCleanerFields,leadSources,leadStatuses,bookingStatuses,paymentStatuses,cleanerStatuses,outreachStatuses,lostReasons,paymentMethods,paymentsTotal,paymentStatusFor} from '../lib/operations.mjs';
import {offerStatus} from './portal.mjs';
import {cleanDoc,docTotals,standardPurposes} from '../lib/documents.mjs';
import {notify,staff,jobChanged} from './notifications.mjs';
import {visitStatuses,regularTotals,weekOf} from '../lib/regular.mjs';
import {visitPatterns,weekDays} from '../lib/documents.mjs';
const t=(value,max=1000)=>typeof value==='string'?value.trim().slice(0,max):'';
function date(v){const value=t(v,10),stamp=Date.parse(value+'T12:00:00Z');if(value&&(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==value))deny('Enter a valid date.',400);return value;}
function choice(v,options,fallback){const value=t(v);if(!value)return fallback;if(!options.includes(value))deny('Choose a valid option: '+value,400);return value;}
function amount(v){if(v===''||v===null||v===undefined)return null;if(typeof v!=='number'||!Number.isSafeInteger(v)||v<0||v>1000000000)deny('Enter a non-negative amount with no more than two decimal places.',400);return v;}
function number(v,max=10000){if(v===''||v===null||v===undefined)return null;const n=Number(v);if(!Number.isFinite(n)||n<0||n>max)deny('Enter a valid non-negative number.',400);return n;}
function financeFields(u,b,existing,data,keys=financialFields){for(const key of keys){if(!(key in b))continue;if(!has(u,'finance.view'))need(u,'finance.edit');const value=amount(b[key]);if(value!==(existing?.[key]??null))need(u,'finance.edit');data[key]=value;}}
export function redact(u,record,kind){const result={...record},quoteOk=has(u,'finance.view')||has(u,'quotes.view');if(!has(u,'finance.view')){if(kind==='jobs'&&has(u,'portal.subcontract')&&record.cleaner===u.id&&record.cleanerPayPence!=null)result.yourPayPence=record.cleanerPayPence;for(const field of [...financialFields,'hourlyRatePence','paymentStatus','invoice','payments'])if(!(field==='quotePence'&&quoteOk))delete result[field];}if(kind==='cleaners'&&!has(u,'cleaners.sensitive'))for(const field of sensitiveCleanerFields)delete result[field];if(!quoteOk){delete result.quoteDoc;delete result.invoiceDoc;}if(result.regular&&!has(u,'finance.view')){result.regular={...result.regular};delete result.regular.pricePence;delete result.regular.payPence;}if(!has(u,'jobs.view_all')&&!has(u,'enquiries.view'))delete result.internalNotes;return result;}
export function normalizeOperation(kind,b,existing={},u={owner:true}){
 const data={...existing};delete data.id;delete data.version;
 const set=(keys,max=1000)=>{for(const key of keys)if(key in b)data[key]=t(b[key],max);};
 if(kind==='templates'){set(['name','category','key'],120);set(['body'],6000);if(!data.name||!data.body)deny('Template name and message are required.',400);return data;}
 if(kind==='priceSections'){set(['name'],120);set(['columns'],400);set(['rows'],8000);set(['footnote'],2000);data.order=number(b.order??data.order,999)??0;data.numbered=b.numbered===undefined?data.numbered!==false:b.numbered!==false&&b.numbered!=='false';data.active=b.active===undefined?data.active!==false:b.active===true;if(!data.name||!data.rows)deny('Section title and rows are required.',400);return data;}
 if(kind==='standards'){set(['name'],120);set(['notes'],1000);set(['items'],6000);data.purpose=choice(b.purpose??data.purpose,standardPurposes.map(p=>p[0]),'included');data.active=b.active===undefined?data.active!==false:b.active===true;if(!data.name||!data.items)deny('Name and text are required.',400);return data;}
 if(['services','propertyTypes','areas'].includes(kind)){
  set(['name','notes','website','postcodes']);if(!data.name)deny('Name is required.',400);data.active=b.active===undefined?data.active!==false:b.active===true;
  if(kind==='services'&&'startingPricePence' in b)data.startingPricePence=amount(b.startingPricePence);
  if(data.website&&!/^https:\/\//.test(data.website))deny('Use a full HTTPS website address.',400);
 }else if(kind==='agents'){
  set(['name','area','phone','email','contactPerson','notes']);if(!data.name)deny('Agency / branch name is required.',400);
  data.outreachStatus=choice(b.outreachStatus??data.outreachStatus,outreachStatuses,'Pending');for(const key of ['contactedDate','followupDate'])if(key in b)data[key]=date(b[key]);if('jobsReferred' in b)data.jobsReferred=number(b.jobsReferred);
 }else if(kind==='cleaners'){
  set(['name','phone','email','coverage','travel','skills']);if(!data.name)deny('Cleaner name is required.',400);
  // Base postcode and travel range place the cleaner on the Cleaner map.
  if('basePostcode' in b){const pc=t(b.basePostcode,10).toUpperCase().replace(/\s+/g,'');if(pc&&!/^[A-Z]{1,2}\d[A-Z\d]?(\d[A-Z]{2})?$/.test(pc))deny('Enter a UK postcode, for example PR1 5NS or PR1.',400);data.basePostcode=pc.length>4&&/\d[A-Z]{2}$/.test(pc)?pc.slice(0,-3)+' '+pc.slice(-3):pc;}
  if('travelMiles' in b)data.travelMiles=number(b.travelMiles,100);
  for(const key of sensitiveCleanerFields)if(key in b){need(u,'cleaners.sensitive');data[key]=t(b[key],2000);}
  if('availability' in b){data.availability={};for(const day of days){const values=b.availability?.[day]||[];if(!Array.isArray(values)||values.some(s=>!slots.includes(s)))deny('Choose valid availability slots.',400);data.availability[day]=[...new Set(values)];}}
  if('appliedDate' in b)data.appliedDate=date(b.appliedDate);data.cleanerStatus=choice(b.cleanerStatus??data.cleanerStatus,cleanerStatuses,'Available');if('jobsCompleted' in b)data.jobsCompleted=number(b.jobsCompleted);financeFields(u,b,existing,data,['hourlyRatePence']);
 }else if(kind==='enquiries'||kind==='jobs'){
  const fields=['name','phone','email','postcode','area','address','service','propertyType','details','preferredTime','photosSent','summarySent','reviewRequested','internalNotes','quoteNotes','lostNotes'];
  if(kind==='jobs'&&!has(u,'jobs.edit')){for(const key of [...fields,'receivedAt','source','leadStatus','bookingStatus','bedrooms','bathrooms','preferredDate','completionDate','followupDate','rating'])if(key in b&&String(b[key]??'')!==String(existing[key]??''))deny('Job editing permission is required.');}else{
   set(fields,4000);if(!data.name)data.name=data.customer||(kind==='jobs'?data.title:'')||'';if(!data.name)deny('Customer name is required.',400);
   // Lead source and lost reason accept values added through "Other"; new ones are remembered for next time.
   if('source' in b)data.source=t(b.source,100)||'Other';data.source=data.source||'Other';if('lostReason' in b)data.lostReason=t(b.lostReason,120);
   data.leadStatus=choice(b.leadStatus??data.leadStatus,leadStatuses,kind==='jobs'?'Booked':'New');if(kind==='enquiries'&&data.leadStatus==='Booked'&&existing.leadStatus!=='Booked'){need(u,'bookings.manage');data.stageBeforeBooking=existing.leadStatus||'New';}data.bookingStatus=choice(b.bookingStatus??data.bookingStatus,bookingStatuses,kind==='jobs'?'Booked':'Not booked');
   if(kind==='enquiries'&&'cleanerProfileId' in b){if(t(b.cleanerProfileId)!==t(existing.cleanerProfileId))need(u,'jobs.assign');data.cleanerProfileId=t(b.cleanerProfileId,200);}
   for(const key of ['receivedAt','preferredDate','completionDate','followupDate','quoteSentAt','bookedAt'])if(key in b)data[key]=date(b[key]);
   if(kind==='enquiries'&&['quoteSentAt'].some(key=>key in b&&String(b[key]??'')!==String(existing[key]??'')))if(!has(u,'quotes.manage'))deny('Quote permission is required.');
   for(const key of ['bedrooms','bathrooms','rating'])if(key in b)data[key]=number(b[key],key==='rating'?5:100);
   // Lead ID: typed (for example the Meta or website lead number) or created automatically when left blank.
   if('ref' in b){const ref=t(b.ref,40);if(ref&&!/^[\w ./#-]+$/.test(ref))deny('Lead ID can use letters, numbers, spaces and - / . # only.',400);if(ref)data.ref=ref;}
  }
  for(const key of ['paymentStatus','invoice'])if(key in b){if(!has(u,'finance.view'))need(u,'finance.edit');const value=key==='paymentStatus'?choice(b[key],paymentStatuses,'Unpaid'):t(b[key]);if(value!==(existing[key]|| (key==='paymentStatus'?'Unpaid':'')))need(u,'finance.edit');data[key]=value;}
  // A lead's quote is sales work (quotes.manage); a job's price, costs and payments are finance.
  if(kind==='enquiries'){if('quotePence' in b){const value=amount(b.quotePence);if(value!==(existing.quotePence??null)&&!has(u,'quotes.manage')&&!has(u,'finance.edit'))deny('Quote permission is required.');data.quotePence=value;}financeFields(u,b,existing,data,financialFields.filter(k=>k!=='quotePence'));}
  else{financeFields(u,b,existing,data,financialFields.filter(k=>k!=='amountPaidPence'||!Array.isArray(data.payments)&&!('payments' in b)));
   if('payments' in b){if(!Array.isArray(b.payments)||b.payments.length>200)deny('Invalid payment list.',400);const today=new Date().toISOString().slice(0,10);const list=b.payments.map(p=>({id:t(p?.id,60)||crypto.randomUUID(),date:date(p?.date)||today,amountPence:amount(p?.amountPence),method:t(p?.method,60)||'Other',note:t(p?.note,300),...(p?.week?{week:weekOf(date(p.week))}:{})}));if(list.some(p=>!p.amountPence))deny('Each payment needs an amount above zero.',400);if(JSON.stringify(list)!==JSON.stringify(existing.payments||[]))need(u,'finance.edit');data.payments=list;data.amountPaidPence=paymentsTotal(list);}
   data.paymentStatus=paymentStatusFor(Number(data.quotePence)||0,Number(data.amountPaidPence)||0,data.paymentStatus);}
  // Quote and invoice documents. Saving a lead's quote sets its quoted amount to the quote total.
  for(const [key,type] of [['quoteDoc','quote'],['invoiceDoc','invoice']])if(key in b){
   if(!has(u,'quotes.manage')&&!(key==='invoiceDoc'&&has(u,'finance.edit')))deny('Quote permission is required.');
   const doc=cleanDoc(b[key],type);data[key]=doc&&doc.items.length?doc:null;
   if(key==='quoteDoc'&&kind==='enquiries'&&data.quoteDoc)data.quotePence=docTotals(data.quoteDoc).total;
  }
  data.ref=data.ref||'CS-'+crypto.randomUUID().slice(0,8).toUpperCase();data.receivedAt=data.receivedAt||new Date().toISOString().slice(0,10);if(kind==='enquiries')data.stage=data.leadStatus;
  if(kind==='jobs')data.bookingStatus=({'In progress':'In Progress','Awaiting review':'In Progress',Completed:'Completed',Cancelled:'Cancelled','Re-clean requested':'Re-clean Requested',Assigned:'Cleaner Assigned',Unassigned:'Booked'})[data.status]||'Booked';
 }
 for(const key of ['email'])if(data[key]&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data[key]))deny('Enter a valid email address.',400);
 return data;
}
export async function directoryAssignment(env,u,b,existing,one){
 let cleaner=b.cleaner===undefined?existing?.cleaner||'':t(b.cleaner,200),profileId=existing?.cleanerProfileId||'';
 if(b.cleaner===undefined)return {cleaner,cleanerProfileId:profileId};
 if(cleaner.startsWith('directory:')){
  profileId=cleaner.slice(10);const profile=await one(env,profileId,'cleaners');if(!profile||['Paused','Left','Applicant'].includes(profile.cleanerStatus))deny('Choose an available cleaner profile.',400);
  need(u,'jobs.assign');const account=profile.email?await hydrate(env,await env.DB.prepare("SELECT * FROM users WHERE lower(email)=? AND status='Active'").bind(profile.email.toLowerCase()).first()):null;cleaner=account&&has(account,'jobs.view')&&has(account,'jobs.work')?account.id:'';
 }else{if(cleaner!==existing?.cleaner)profileId='';if(cleaner){const target=await hydrate(env,await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(cleaner).first());if(!target||target.status!=='Active'||!has(target,'jobs.view')||!has(target,'jobs.work'))deny('Choose an active account with job work permission.',400);}}
 return {cleaner,cleanerProfileId:profileId};
}
export async function operations(req,env,u,context){
 const {path,method,body,all,one,save,audit,json,cors,canJob}=context;
 const book=path.match(/^\/api\/enquiries\/([^/]+)\/book$/);
 if(book&&method==='POST'){
  need(u,'enquiries.view');need(u,'bookings.manage');need(u,'jobs.view');need(u,'jobs.create');const b=await body(req),record=await one(env,book[1],'enquiries');if(!record)deny('Lead not found.',404);
  const jobDate=date(b.date||record.preferredDate),address=t(b.address)||record.address||'',postcode=t(b.postcode,20)||record.postcode||'';if(!jobDate||!address)deny('Set a property address and job date before booking.',400);
  let quotePence=record.quotePence??null;if('quotePence' in b){quotePence=amount(b.quotePence);if(quotePence!==(record.quotePence??null)&&!has(u,'quotes.manage')&&!has(u,'finance.edit'))deny('Quote permission is required to change the agreed price.');}
  const assignment=await directoryAssignment(env,u,b,record,one);if(b.cleaner&& !has(u,'jobs.assign'))deny();
  const data={...record,...assignment,address,postcode,quotePence,bookedAt:record.bookedAt||new Date().toISOString().slice(0,10),assignmentStatus:await offerStatus(env,assignment.cleaner),title:t(b.title)||(record.service||'Clean')+' · '+record.name,customer:record.name,notes:t(b.notes,2000)||record.details||'',date:jobDate,time:t(b.time,5)||'09:00',end:t(b.end,5)||'11:00',status:assignment.cleaner||assignment.cleanerProfileId?'Assigned':'Unassigned',leadStatus:'Booked',bookingStatus:'Booked',stageBeforeBooking:record.leadStatus==='Booked'?record.stageBeforeBooking||'':record.leadStatus||'New',checklist:Array(6).fill(false),...('followupDate' in b?{followupDate:date(b.followupDate)}:{})};delete data.id;delete data.version;
  const result=await env.DB.prepare("UPDATE records SET kind='jobs',data=?,version=version+1,updated=? WHERE id=? AND kind='enquiries' AND version=?").bind(JSON.stringify(data),new Date().toISOString(),record.id,Number(b.version)||0).run();if(!result.meta.changes)deny('This lead changed. Refresh before booking.',409);
  await rememberOptions(env,data,context);await ensureCustomer(env,data,context);await audit(env,u,'Booked lead into a job',record.id);const job=await one(env,record.id,'jobs');await jobChanged(env,u,null,job);return json(redact(u,job,'jobs'),200,cors);
 }
 const unbook=path.match(/^\/api\/leads\/([^/]+)\/remove-(booking|job)$/);
 if(unbook&&method==='POST')return removeStage(req,env,u,context,unbook[1],unbook[2]);
 const reg=path.match(/^\/api\/jobs\/([^/]+)\/regular$/);
 if(reg&&method==='POST')return regularJob(req,env,u,context,reg[1]);
 const jobOps=path.match(/^\/api\/operations\/jobs\/([^/]+)$/);
 if(jobOps&&method==='PATCH'){
  need(u,'jobs.view');if(!has(u,'jobs.edit')&&!has(u,'finance.edit'))deny();const existing=await one(env,jobOps[1],'jobs');if(!existing||!canJob(u,existing))deny('Job not found.',404);const b=await body(req),data=normalizeOperation('jobs',b,existing,u);if(has(u,'jobs.edit')){data.customer=data.name;data.notes=data.details||data.notes;}
  const record=await save(env,'jobs',data,existing.id,Number(b.version)||0);await rememberOptions(env,record,context);await audit(env,u,'Updated job commercial details',record.id);return json(redact(u,record,'jobs'),200,cors);
 }
 if(path==='/api/customers/sync'&&method==='POST'){need(u,'customers.view');need(u,'customers.create');const added=await syncCustomers(env,context);await audit(env,u,'Added '+added+' customers from leads');return json({added},200,cors);}
 const match=path.match(/^\/api\/records\/(cleaners|agents|services|propertyTypes|areas|standards|priceSections|enquiries|templates)(?:\/([^/]+))?$/);
 if(!match||!['POST','PATCH','DELETE'].includes(method))return null;
 const [,kind,key]=match,group=['services','propertyTypes','areas','standards','priceSections'].includes(kind)?'catalog':kind;
 if(kind==='templates'){need(u,'enquiries.view');need(u,'enquiries.edit');}else{need(u,group+'.view');need(u,kind==='enquiries'?'enquiries.'+(method==='POST'?'create':method==='DELETE'?'delete':'edit'):group+'.manage');}
 if(method==='POST'&&key||method!=='POST'&&!key)deny('Invalid record URL.',400);
 const existing=key?await one(env,key,kind):null;if(key&&!existing)deny('Record not found.',404);
 if(method==='DELETE'){
  const jobs=await all(env,'jobs');if(kind==='cleaners'&&jobs.some(j=>j.cleanerProfileId===key))deny('This cleaner has linked jobs. Set their status to Paused or Left instead.',409);
  if(['services','propertyTypes','areas'].includes(kind)){const field={services:'service',propertyTypes:'propertyType',areas:'area'}[kind];if([...jobs,...await all(env,'enquiries'),...(kind==='areas'?await all(env,'agents'):[])].some(j=>j[field]===existing.name||field==='service'&&String(j.service||'').split(',').map(v=>v.trim()).includes(existing.name)))deny('This entry is used by existing records. Deactivate it instead.',409);}
  await env.DB.prepare('DELETE FROM records WHERE id=? AND kind=?').bind(key,kind).run();await audit(env,u,'Deleted '+kind,key);return json({ok:true},200,cors);
 }
 const b=await body(req),data=normalizeOperation(kind,b,existing||{},u);
 if(kind==='enquiries'&&data.ref!==existing?.ref&&[...await all(env,'enquiries'),...await all(env,'jobs')].some(r=>r.id!==key&&String(r.ref||'').toLowerCase()===String(data.ref).toLowerCase()))deny('Another lead already uses this Lead ID.',409);
 if(['services','propertyTypes','areas'].includes(kind)&&(await all(env,kind)).some(r=>r.id!==key&&r.name.toLowerCase()===data.name.toLowerCase()))deny('This name already exists.',409);
 const record=await save(env,kind,data,key,Number(b.version)||0);await rememberOptions(env,record,context);if(kind==='enquiries')await ensureCustomer(env,record,context);
 if(kind==='enquiries'&&!key)await notify(env,await staff(env,'enquiries.view'),{kind:'lead',title:`New lead: ${record.name}`,body:`${record.service||'Service to confirm'}${record.area||record.postcode?' · '+[record.area,record.postcode].filter(Boolean).join(' '):''}\nAdded by ${u.name}${record.source?' · '+record.source:''}`,link:'/all-leads/?open='+record.id,recordId:record.id},u.id);await audit(env,u,(key?'Updated ':'Created ')+kind,record.id);return json(redact(u,record,kind),key?200:201,cors);
}
/** Save values people typed after choosing "Other" so the dropdown offers them next time. */
export async function rememberOptions(env,record,{all,save}){
 const wanted=[['leadSources',record.source,leadSources],['lostReasons',record.lostReason,lostReasons],...(record.payments||[]).map(p=>['paymentMethods',p.method,paymentMethods])].filter(([,value,builtIn])=>value&&!builtIn.includes(value));
 if(!wanted.length)return;const known=await all(env,'options');
 for(const [list,value] of wanted)if(!known.some(o=>o.list===list&&o.value.toLowerCase()===value.toLowerCase())){known.push(await save(env,'options',{list,value}));}
}

/** Customers are added automatically from leads and jobs. A phone number or email already on file means the customer exists. */
const digits=v=>String(v||'').replace(/\D/g,'').slice(-10);
const sameCustomer=(c,r)=>{const p=digits(r.phone),e=t(r.email,254).toLowerCase();return !!(p.length>=9&&digits(c.phone)===p||e&&String(c.email||'').toLowerCase()===e);};
function customerFrom(r){const e=t(r.email,254).toLowerCase();return {name:t(r.name||r.customer,200),phone:t(r.phone,40),email:/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)?e:'',address:[r.address,r.postcode].filter(Boolean).join(', ').slice(0,500),details:`Added automatically from lead ${r.ref||''}${r.source?' · '+r.source:''}.`,stage:'New enquiry'};}
export async function ensureCustomer(env,record,{all,save},known=null){
 try{const c=customerFrom(record);if(!c.name||digits(c.phone).length<9&&!c.email)return null;const list=known||await all(env,'customers');if(list.some(x=>sameCustomer(x,c)))return null;const saved=await save(env,'customers',c);list.push(saved);return saved;}
 catch(e){console.error('Customer auto-add failed',e.message);return null;}
}
export async function syncCustomers(env,context){
 const list=await context.all(env,'customers');let added=0;
 const rows=[...await context.all(env,'enquiries'),...await context.all(env,'jobs')].sort((a,b)=>String(a.receivedAt||'').localeCompare(String(b.receivedAt||'')));
 for(const r of rows)if(await ensureCustomer(env,r,context,list))added++;
 return added;
}

/** The lead stage to go back to when a booking is removed. */
const backStage=r=>{const s=r.stageBeforeBooking;return s&&!['Booked','Lost','Not Interested'].includes(s)?s:r.quoteDoc||r.quoteSentAt?'Quote Sent':'Contacted';};
// Job-only details dropped when a job goes back to being a booking.
const jobOnly=['regular','visits','title','customer','notes','date','time','end','status','checklist','checklistItems','cleaner','supervisor','assignmentStatus','cleanerProfileId','completionDate','reviewCycleAt','declinedBy','declineNote'];
/**
 * Step back one stage. A job goes back to Bookings (its customer, quote and price are kept; date, cleaner and checklist go).
 * A booking goes back to the lead stage it had before it was booked. A lead can then be deleted for good.
 */
async function removeStage(req,env,u,{body,one,save,audit,json,cors},key,what){
 const b=await body(req);
 if(what==='job'){
  need(u,'jobs.view');need(u,'bookings.manage');if(!has(u,'jobs.delete')&&!has(u,'jobs.edit'))deny();
  const job=await one(env,key,'jobs');if(!job)deny('Job not found.',404);
  const started=['In progress','Awaiting review','Completed','Re-clean requested'].includes(job.status),isSuper=!!u.owner||u.roleId==='superadmin';
  if(started&&!isSuper)deny('This job has already started. Only a Superadmin can remove it; otherwise cancel it.',409);
  const ids=(await env.DB.prepare("SELECT id FROM records WHERE kind IN ('evidence','issues','locations') AND json_extract(data,'$.jobId')=?").bind(job.id).all()).results;
  if(ids.length&&!isSuper)deny('This job has photos, check-ins or issues. Only a Superadmin can remove it.',409);
  const data={...job,leadStatus:'Booked',bookingStatus:'Booked',preferredDate:job.preferredDate||job.date||'',details:job.details||job.notes||''};for(const k of jobOnly)delete data[k];delete data.id;delete data.version;
  const result=await env.DB.prepare("UPDATE records SET kind='enquiries',data=?,version=version+1,updated=? WHERE id=? AND kind='jobs' AND version=?").bind(JSON.stringify(data),new Date().toISOString(),job.id,Number(b.version)||0).run();
  if(!result.meta.changes)deny('This job changed. Refresh and try again.',409);
  await env.DB.prepare('UPDATE tracking_sessions SET stopped=? WHERE job_id=? AND stopped IS NULL').bind(new Date().toISOString(),job.id).run();
  await audit(env,u,'Removed job, back to bookings',job.id);
  if(job.cleaner)await notify(env,[job.cleaner],{kind:'unassigned',title:`Job removed: ${job.service||job.title||'Clean'} on ${job.date||''}`,body:`${u.name} removed this job from the schedule. You no longer need to attend ${[job.address,job.postcode].filter(Boolean).join(', ')}.`,link:'/jobs',recordId:job.id},u.id);
  return json({ok:true,stage:'Booked'},200,cors);
 }
 need(u,'enquiries.view');need(u,'enquiries.edit');need(u,'bookings.manage');
 const lead=await one(env,key,'enquiries');if(!lead)deny('Booking not found.',404);if(lead.leadStatus!=='Booked')deny('This lead is not booked.',409);
 const stage=backStage(lead),data={...lead,leadStatus:stage,stage,bookingStatus:'Not booked'};delete data.bookedAt;delete data.stageBeforeBooking;
 const record=await save(env,'enquiries',data,lead.id,Number(b.version)||0);await audit(env,u,'Removed booking, back to '+stage,record.id);
 return json({ok:true,stage},200,cors);
}

/**
 * Regular jobs: set up or change the schedule, mark a visit, pause, end or resume, and record a week's payment.
 * The job's price and cleaner pay follow the visits done, so reports and the dashboard stay right.
 */
async function regularJob(req,env,u,{body,one,save,audit,json,cors,canJob},id){
 need(u,'jobs.view');const b=await body(req),job=await one(env,id,'jobs');if(!job||!canJob(u,job))deny('Job not found.',404);
 const data={...job};delete data.id;delete data.version;const r={...(job.regular||{})},action=t(b.action,20);let note='';
 const hhmm=v=>{const x=t(v,5);if(x&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(x))deny('Enter a valid time.',400);return x;};
 if(action==='setup'){
  need(u,'jobs.edit');r.pattern=choice(b.pattern,visitPatterns,'Weekly');r.days=Array.isArray(b.days)?weekDays.filter(d=>b.days.includes(d)):[];
  if(['Weekly','Fortnightly','Specific days'].includes(r.pattern)&&!r.days.length)deny('Choose the days of the week.',400);
  r.hours=number(b.hours,24);r.start=hhmm(b.start);r.from=date(b.from)||job.date;if(!r.from)deny('Choose the first visit date.',400);r.until=date(b.until);if(r.until&&r.until<r.from)deny('The end date is before the first visit.',400);
  for(const k of ['pricePence','payPence'])if(k in b){const v=amount(b[k]);if(v!==(job.regular?.[k]??null))need(u,'finance.edit');r[k]=v;}
  r.status=r.until&&r.until<new Date().toISOString().slice(0,10)?'Ended':r.status==='Paused'?'Paused':'Active';r.pauses=r.pauses||[];data.regular=r;
  if(!job.regular)data.date=r.from;if(r.start)data.time=r.start;note=job.regular?'Changed regular schedule':'Made job regular';
 }else{
  if(!job.regular)deny('This is not a regular job.',400);
  if(action==='visit'){
   if(!has(u,'jobs.edit')&&!(has(u,'jobs.work')&&[job.cleaner,job.supervisor].includes(u.id)))deny();
   const day=date(b.date);if(!day)deny('Choose the visit date.',400);const status=t(b.status,20);if(status&&!visitStatuses.includes(status))deny('Choose Done, Missed or Skipped.',400);
   const list=(job.visits||[]).filter(v=>v.date!==day);if(status)list.push({date:day,status,note:t(b.note,300),by:u.name,at:new Date().toISOString()});
   data.visits=list.sort((a,c)=>a.date.localeCompare(c.date)).slice(-1000);note=`Visit ${day}: ${status||'cleared'}`;
  }else if(action==='pause'){need(u,'jobs.edit');const from=date(b.from),to=date(b.to);if(!from)deny('Choose when the pause starts.',400);if(to&&to<from)deny('The pause ends before it starts.',400);r.pauses=[...(r.pauses||[]),{from,to,note:t(b.note,200)}].slice(-50);data.regular=r;note='Paused regular visits from '+from;}
  else if(action==='unpause'){need(u,'jobs.edit');const i=Number(b.index);r.pauses=(r.pauses||[]).filter((_,k)=>k!==i);data.regular=r;note='Removed a pause';}
  else if(action==='end'){need(u,'jobs.edit');r.until=date(b.until)||new Date().toISOString().slice(0,10);r.status='Ended';data.regular=r;note='Ended regular cleaning on '+r.until;}
  else if(action==='resume'){need(u,'jobs.edit');r.until='';r.status='Active';data.regular=r;note='Resumed regular cleaning';}
  else if(action==='remove'){need(u,'jobs.edit');delete data.regular;delete data.visits;note='Made job one-off';}
  else if(action==='pay'){
   need(u,'finance.edit');const week=weekOf(date(b.week)||new Date().toISOString().slice(0,10)),value=amount(b.amountPence);if(!value)deny('Enter an amount above zero.',400);
   data.payments=[...(job.payments||[]),{id:crypto.randomUUID(),date:date(b.date)||new Date().toISOString().slice(0,10),amountPence:value,method:t(b.method,60)||'Bank transfer',note:t(b.note,300)||'Week of '+week,week}];note='Recorded payment for week of '+week;
  }else deny('Unknown action.',400);
 }
 if(data.regular){const tot=regularTotals(data);data.quotePence=tot.quotePence;data.cleanerPayPence=tot.cleanerPayPence;}
 data.amountPaidPence=paymentsTotal(data.payments||[]);data.paymentStatus=paymentStatusFor(Number(data.quotePence)||0,data.amountPaidPence,data.paymentStatus);
 const record=await save(env,'jobs',data,id,Number(b.version)||0);await audit(env,u,note,id);return json(redact(u,record,'jobs'),200,cors);
}
