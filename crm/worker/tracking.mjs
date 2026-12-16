import {has,need,deny} from './access.mjs';
import {notify,staff,jobText} from './notifications.mjs';
const clock=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'});
export function coordinates(b){
 const {lat,lng,accuracy}=b;
 if(typeof lat!=='number'||!Number.isFinite(lat)||lat < -90||lat > 90||typeof lng!=='number'||!Number.isFinite(lng)||lng < -180||lng > 180||typeof accuracy!=='number'||!Number.isFinite(accuracy)||accuracy<0||accuracy>100000)deny('Invalid device location.',400);
 const timestamp=Date.parse(b.captured);
 if(!Number.isFinite(timestamp)||Math.abs(Date.now()-timestamp)>120000)deny('Location is stale. Request a fresh position.',400);
 return {lat,lng,accuracy,captured:new Date(timestamp).toISOString()};
}
/** Distance in metres between two positions. */
function metres(a,b){const r=6371000,rad=Math.PI/180,dLat=(b.lat-a.lat)*rad,dLng=(b.lng-a.lng)*rad,x=Math.sin(dLat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLng/2)**2;return 2*r*Math.asin(Math.sqrt(x));}
const keepDays=90,maxPoints=1000;
const parsePath=row=>{try{const list=JSON.parse(row.path||'[]');return Array.isArray(list)?list:[];}catch{return [];}};
const view=(row,withPath)=>{const {path,...rest}=row;return withPath?{...rest,path:parsePath(row)}:rest;};
async function visible(env,u,one,rows){
 const accessible=[];
 for(const row of rows){
  if(row.user_id===u.id){accessible.push(row);continue;}
  if(!has(u,'locations.view'))continue;
  const job=await one(env,row.job_id,'jobs');
  if(job&&(has(u,'locations.view_all')||job.cleaner===u.id||job.supervisor===u.id))accessible.push(row);
 }
 return accessible;
}
export async function tracking(req,env,u,{path,method,body,one,json,cors,audit}){
 if(!path.startsWith('/api/tracking'))return null;
 const now=()=>new Date().toISOString();
 if(path==='/api/tracking'&&method==='GET'){
  // The live map: the last 24 hours, minus sessions someone cleared from the map. The route itself stays in the history.
  const rows=(await env.DB.prepare('SELECT t.*,users.name FROM tracking_sessions t JOIN users ON users.id=t.user_id WHERE t.started>? AND (t.cleared IS NULL OR t.stopped IS NULL) ORDER BY t.updated DESC LIMIT 300').bind(new Date(Date.now()-86400000).toISOString()).all()).results;
  return json({sessions:(await visible(env,u,one,rows)).map(r=>view(r,true)),serverTime:now()},200,cors);
 }
 if(path==='/api/tracking/history'&&method==='GET'){
  // Every sharing session for the last 90 days, with its route, duration and distance.
  const rows=(await env.DB.prepare('SELECT t.*,users.name FROM tracking_sessions t JOIN users ON users.id=t.user_id WHERE t.started>? ORDER BY t.started DESC LIMIT 500').bind(new Date(Date.now()-keepDays*86400000).toISOString()).all()).results;
  return json({sessions:(await visible(env,u,one,rows)).map(r=>view(r,true)),serverTime:now()},200,cors);
 }
 const b=await body(req);
 if(path==='/api/tracking/start'&&method==='POST'){
  need(u,'locations.track');need(u,'jobs.view');
  const job=await one(env,b.jobId,'jobs');
  if(!job||![job.cleaner,job.supervisor].includes(u.id))deny('Location sharing is only available on your assigned jobs.');
  if(job.status!=='In progress')deny('Start the job before sharing your location.',400);
  const c=coordinates(b),date=now(),key=crypto.randomUUID();
  await env.DB.batch([
   env.DB.prepare('UPDATE tracking_sessions SET stopped=? WHERE user_id=? AND stopped IS NULL').bind(date,u.id),
   env.DB.prepare('INSERT INTO tracking_sessions(id,user_id,job_id,started,updated,lat,lng,accuracy,captured,path,points,distance) VALUES(?,?,?,?,?,?,?,?,?,?,1,0)').bind(key,u.id,job.id,date,date,c.lat,c.lng,c.accuracy,c.captured,JSON.stringify([[c.lat,c.lng,Math.round(c.accuracy),c.captured]])),
   env.DB.prepare('DELETE FROM tracking_sessions WHERE updated<?').bind(new Date(Date.now()-keepDays*86400000).toISOString()),
  ]);
  await audit(env,u,'Started location sharing',job.id);
  await notify(env,[...await staff(env,'locations.view_all'),job.supervisor],{kind:'location-on',title:`📍 ${u.name} is sharing live location`,body:`${jobText.jobName(job)} · ${job.customer||job.name||''}\n${jobText.place(job)}\nStarted ${clock()}. Open Team locations to follow on the map.`,link:'/locations',recordId:job.id,tag:'location:'+u.id},u.id);
  await notify(env,[u.id],{kind:'location-on',title:'Location sharing is on',body:`The office can see your location for ${jobText.jobName(job)} at ${jobText.place(job)}. It stops when you check out, finish the job or tap Stop sharing.`,link:jobText.jobLink(job),recordId:job.id,tag:'location:'+u.id});
  return json({sessionId:key,jobId:job.id,started:date},201,cors);
 }
 if(path==='/api/tracking/ping'&&method==='POST'){
  need(u,'locations.track');need(u,'jobs.view');
  const session=await env.DB.prepare('SELECT * FROM tracking_sessions WHERE id=? AND user_id=? AND stopped IS NULL').bind(String(b.sessionId||''),u.id).first();
  if(!session)deny('Location sharing has ended. Start it again to continue.',409);
  const job=await one(env,session.job_id,'jobs');
  if(!job||![job.cleaner,job.supervisor].includes(u.id)||job.status!=='In progress'||Date.now()-Date.parse(session.started)>8*3600000){await env.DB.prepare('UPDATE tracking_sessions SET stopped=? WHERE id=?').bind(now(),session.id).run();deny('Sharing ended because the job or assignment changed.',409);}
  const c=coordinates(b);
  if(Date.parse(c.captured)<Date.parse(session.captured))deny('An older position was ignored.',409);
  // Keep the route: every position is added to the session's path; distance counts only real movement, not GPS jitter.
  const route=parsePath(session),last=route.at(-1),moved=last?metres({lat:last[0],lng:last[1]},c):0;
  const counts=last&&moved>Math.max(15,Math.min(c.accuracy,last[2]||c.accuracy));
  if(route.length<maxPoints)route.push([c.lat,c.lng,Math.round(c.accuracy),c.captured]);else route[route.length-1]=[c.lat,c.lng,Math.round(c.accuracy),c.captured];
  await env.DB.prepare('UPDATE tracking_sessions SET updated=?,lat=?,lng=?,accuracy=?,captured=?,path=?,points=COALESCE(points,0)+1,distance=COALESCE(distance,0)+? WHERE id=? AND stopped IS NULL').bind(now(),c.lat,c.lng,c.accuracy,c.captured,JSON.stringify(route),counts?moved:0,session.id).run();
  return json({ok:true},200,cors);
 }
 if(path==='/api/tracking/stop'&&method==='POST'){
  const ended=await env.DB.prepare('UPDATE tracking_sessions SET stopped=? WHERE id=? AND user_id=? AND stopped IS NULL').bind(now(),String(b.sessionId||''),u.id).run();
  await audit(env,u,'Stopped location sharing');
  if(ended.meta.changes){const s=await env.DB.prepare('SELECT * FROM tracking_sessions WHERE id=?').bind(String(b.sessionId||'')).first(),job=s?await one(env,s.job_id,'jobs'):null,mins=s?Math.max(1,Math.round((Date.now()-Date.parse(s.started))/60000)):0,km=s?(Number(s.distance||0)/1000).toFixed(1):'0';
   await notify(env,[...await staff(env,'locations.view_all'),job?.supervisor],{kind:'location-off',title:`${u.name} stopped sharing location`,body:`${job?jobText.jobName(job)+' · '+jobText.place(job)+'\n':''}Shared for ${mins} min, about ${km} km. The route stays in the location history.`,link:'/locations',recordId:job?.id||'',tag:'location:'+u.id},u.id);
   await notify(env,[u.id],{kind:'location-off',title:'Location sharing stopped',body:`You shared your location for ${mins} min. Nothing more is sent until you start sharing again.`,link:job?jobText.jobLink(job):'/jobs',recordId:job?.id||'',tag:'location:'+u.id});}return json({ok:true},200,cors);
 }
 if(path==='/api/tracking/clear'&&method==='POST'){
  // Reset the live map: hide stopped sessions from it. Their route and times stay in the location history.
  if(!has(u,'locations.view_all'))need(u,'locations.view');
  const rows=(await env.DB.prepare('SELECT t.*,users.name FROM tracking_sessions t JOIN users ON users.id=t.user_id WHERE t.stopped IS NOT NULL AND t.cleared IS NULL AND t.started>?').bind(new Date(Date.now()-86400000).toISOString()).all()).results;
  const ids=(await visible(env,u,one,rows)).map(r=>r.id).filter(id=>!b.sessionId||id===String(b.sessionId));
  if(ids.length)await env.DB.batch(ids.map(id=>env.DB.prepare('UPDATE tracking_sessions SET cleared=? WHERE id=?').bind(now(),id)));
  await audit(env,u,'Cleared the location map');return json({cleared:ids.length},200,cors);
 }
 deny('Tracking endpoint not found.',404);
}
