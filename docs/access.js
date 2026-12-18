'use strict';
(() => {
const host='https://kyujzqmborsjdrtjoruq.supabase.co';
const apikey='sb_publishable_zJQGidM1FyeLv1N0uC00ow_FI6fwJp5';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{
 const n=document.createElement(tag);
 if(text!=null)n.textContent=text;
 if(cls)n.className=cls;
 return n;
};
function button(label,fn){
 const b=el('button',label,'prc-btn'); b.type='button';
 b.onclick=async()=>{b.disabled=true;try{await fn()}catch{notice('Aktion fehlgeschlagen. Bitte neu laden und erneut prüfen.')}finally{b.disabled=false}};
 return b;
}
const notice=t=>{if($('info'))$('info').textContent=t};
const key='prc.session.v1';
let token='',factor,level,tab='Anmeldungen',state,filter='',generation=0;
try{token=sessionStorage.getItem(key)||''}catch{}
async function request(path,data,bearer=''){
 const headers={apikey,'Content-Type':'application/json'};
 if(bearer)headers.Authorization='Bearer '+bearer;
 const r=await fetch(host+path,{method:data===undefined?'GET':'POST',headers,
  body:JSON.stringify(data),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error(String(r.status));
 return r.status===204?null:r.json();
}
const api=(op,p={})=>request('/rest/v1/rpc/prc_api',{op,p},token);
const auth=(path,data)=>request('/auth/v1/'+path,data,token);
function clear(keep=false){
 generation++;token='';state=null;level=null;factor=null;
 try{if(!keep)sessionStorage.removeItem(key)}catch{}
 document.body.classList.remove('vip');
 $('vip-note')?.remove();$('logout')?.remove();
 $('access').textContent='Zugang';
 if($('desk')){
  $('desk').replaceChildren();$('desk').hidden=true;$('login').hidden=false;
  $('heading').textContent='Zugang.';$('intro').textContent='Für eingeladene Mitglieder und die Projektleitung.';
  $('setup').textContent='';$('verify').hidden=true;$('signin').hidden=false;
 }
}
async function logout(){
 const pending=auth('logout?scope=local',{});clear();
 try{await pending;location.replace('index.html')}catch{location.replace('zugang.html?abgemeldet')}
}
function leave(){
 if(!$('logout')){
  const b=button(level==='vip'?'VIP verlassen':'Abmelden',logout);
  b.id='logout';$('access').after(b);
 }
}
async function session(){
 const id=generation;
 const s=await api('session');
 if(id!==generation)return;
 level=s.access;
 if(!['vip','owner','admin','mfa'].includes(level))throw Error('access');
 leave();
 if(level==='mfa'){
  if(!$('verify'))throw Error('mfa');
  $('signin').hidden=true;$('verify').hidden=false;
  const user=await auth('user');
  const verified=user.factors?.find(f=>f.factor_type==='totp'&&f.status==='verified');
  if(id!==generation)return;
  if(verified)factor=verified.id;
  else{
   const f=await auth('factors',{factor_type:'totp',friendly_name:'Pingu Racing '+Date.now()});
   if(id!==generation)return;
   factor=f.id;
   $('setup').textContent='Füge in deiner Authenticator-App ein zeitbasiertes Konto hinzu. Bewahre diesen persönlichen Schlüssel geheim und gib unten den sechsstelligen Code aus der App ein.';
   $('setup').append(el('code',f.totp.secret));
  }
  $('otp').focus();return;
 }
 sessionStorage.setItem(key,token);
 if($('login')){$('login').hidden=true;$('setup').textContent=''}
 if(level==='vip'){
  document.body.classList.add('vip');$('access').textContent='VIP-Website';
  if($('heading')){$('heading').textContent='VIP-Website';$('intro').textContent=s.note}
  const hero=document.querySelector('.hero-content');
  if(hero){const n=el('p',s.note,'hero-copy');n.id='vip-note';hero.append(n)}
 }else{
  $('access').textContent='Race Office';
  if($('desk')){ $('heading').textContent='Race Office.';await refresh() }
 }
}
async function refresh(){
 const id=generation;
 try{
  const fresh=await api('office');
  if(id!==generation)return;
  state=fresh;render();
 }catch{clear();notice('Sitzung oder Verbindung unterbrochen. Bitte neu anmelden.')}
}
async function action(op,p){
 try{await api(op,p);notice('Gespeichert.')}finally{await refresh()}
}
const statuses={pending:'Offen',accepted:'Angenommen',rejected:'Abgelehnt'};
const date=t=>new Date(t).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'});
function personEditor(entry,kind){
 const person=entry.people.find(x=>x.kind===kind);
 const title=kind==='driver'?'Fahrer':'Begleitperson';
 const details=el('details'), form=el('form',null,'contact');
 details.append(el('summary',title+(person?' bearbeiten':' hinzufügen')),form);
 const name=el('input'),drink=el('input');
 for(const [input,key,label,max] of [[name,'name','Name',80],[drink,'drink','Getränk',50]]){
  input.value=person?.[key]||'';input.required=true;input.maxLength=max;
  const l=el('label',label);l.append(input);form.append(l);
 }
 const save=el('button','Speichern');form.append(save);
 form.onsubmit=async e=>{
  e.preventDefault();save.disabled=true;
  try{await action('person',{id:entry.id,kind,value:'save',name:name.value.trim(),drink:drink.value.trim()})}
  catch{notice('Änderung nicht bestätigt. Bitte erneut prüfen.')}finally{save.disabled=false}
 };
 if(person&&kind==='guest')form.append(button('Gast entfernen',()=>{
  if(confirm('Begleitperson entfernen?'))return action('person',{id:entry.id,kind,value:'remove'})
 }));
 return details;
}
function ownerEvent(d,s){
 const note=el('textarea'),label=el('label','Hinweis für VIP-Mitglieder');
 note.value=s.note||'';note.maxLength=600;label.append(note);
 d.append(el('h3','VIP-Bereich'),label,button('Hinweis speichern',()=>action('note',{value:note.value.trim()})));
 d.append(el('h3','Einladungen'),el('p','Ein Code gilt 30 Tage für ein Fahrzeug mit optionalem Gast. Die Registrierung bleibt bis zur Freigabe geschlossen.'));
 d.append(button('Einladung erstellen',async()=>{
  const code=crypto.randomUUID();
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));
  const digest=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  await action('invite',{value:'issue',digest});
  if(level==='owner'){
   const output=el('p','Jetzt kopieren. Der Code wird nur einmal angezeigt. '+code);
   d.prepend(output);output.tabIndex=-1;output.focus();
  }
 }));
 for(const i of s.invites||[]){
  const line=el('div',null,'line');line.append(el('span',i.digest.slice(0,12)+' · bis '+date(i.expires)),
   button('Widerrufen',()=>{if(confirm('Einladung widerrufen?'))return action('invite',{value:'revoke',digest:i.digest})}));
  d.append(line);
 }
}
function render(){
 const d=$('desk'),s=state;
 d.hidden=false;d.replaceChildren();
 $('intro').textContent=s.title+' · Anmeldung '+(s.open?'geöffnet':'geschlossen');
 const stats=el('dl',null,'stats');
 for(const [name,count] of Object.entries({'Offen':s.entries.filter(e=>e.status==='pending').length,'Fahrzeuge':s.materials.kits,'Pässe':s.materials.passes,'Welcome Kits':s.materials.kits})){
  const cell=el('div');cell.append(el('dt',name),el('dd',count));stats.append(cell);
 }
 const nav=el('nav',null,'desk-nav'),unread=s.messages.filter(m=>!m.read_at).length;
 nav.setAttribute('aria-label','Race Office');
 for(const name of ['Anmeldungen','Posteingang','Event',...(level==='owner'?['Zugänge','Protokoll']:[])]){
  const b=button(name+(name==='Posteingang'?' ('+unread+')':''),()=>{tab=name;render();$('deskTitle').focus()});
  b.setAttribute('aria-pressed',String(tab===name));nav.append(b);
 }
 nav.append(button('Aktualisieren',refresh));
 const h=el('h2',tab+'.');h.id='deskTitle';h.tabIndex=-1;
 d.append(stats,nav,h);
 if(tab==='Anmeldungen'){
  const menu=el('div',null,'desk-nav');
  for(const [v,label] of Object.entries({'':'Alle',...statuses})){
   const b=button(label,()=>{filter=v;render()});b.setAttribute('aria-pressed',String(filter===v));menu.append(b);
  }
  d.append(menu);
  const items=s.entries.filter(x=>!filter||x.status===filter);
  if(!items.length)d.append(el('p','Keine Anmeldungen in dieser Auswahl.'));
  for(const x of items){
   const row=el('details');
   row.append(el('summary',x.people[0].name+' · '+statuses[x.status]),el('p',date(x.created_at)+' · '+x.email));
   for(const a of x.people)row.append(el('p',(a.kind==='driver'?'Fahrer':'Gast')+' · '+a.name+' · '+a.drink));
   if(x.vehicle)row.append(el('p',x.vehicle));
   const controls=el('div',null,'desk-nav');
   for(const v of ['accepted','rejected'])if(v!==x.status){
    const label=v==='accepted'?'Annehmen':'Ablehnen';
    controls.append(button(label,()=>{if(confirm(label+' – '+x.people[0].name+'?'))return action('decision',{id:x.id,previous:x.status,value:v})}));
   }
   row.append(controls,personEditor(x,'driver'),personEditor(x,'guest'));d.append(row);
  }
 }else if(tab==='Posteingang'){
  if(!s.messages.length)d.append(el('p','Keine Nachrichten.'));
  for(const m of s.messages){
   const row=el('details');
   row.append(el('summary',(m.read_at?'':'● Ungelesen · ')+m.topic+' · '+date(m.created_at)),
    el('p',[m.name,m.email].filter(Boolean).join(' · ')),el('p',m.message,'letter'),
    button(m.read_at?'Als ungelesen markieren':'Als gelesen markieren',()=>action('read',{id:m.id,value:m.read_at?'unread':'read'})));
   d.append(row);
  }
 }else if(tab==='Event'){
  d.append(el('p',s.title+' · Kontaktversand '+(s.contact?'aktiv':'gesperrt')),el('h3','Bestellmengen'));
  const drinks=new Map();
  for(const e of s.entries.filter(x=>x.status==='accepted'))for(const x of e.people)drinks.set(x.drink,(drinks.get(x.drink)||0)+1);
  for(const [k,v] of [['Eventpässe',s.materials.passes],['Welcome Kits',s.materials.kits],...drinks])d.append(el('div',v+' × '+k,'line'));
  if(level==='owner')ownerEvent(d,s);
 }else if(level==='owner'&&tab==='Zugänge'){
  const uid=el('input');uid.placeholder='Supabase User-UUID';uid.setAttribute('aria-label',uid.placeholder);
  const controls=el('div',null,'desk-nav');
  const assign=(id,value)=>{if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))return notice('Bitte eine gültige User-UUID eingeben.');if(confirm(id+' → '+value+'?'))return action('role',{id,value})};
  controls.append(uid,...['vip','admin'].map(v=>button(v.toUpperCase()+' zuweisen',()=>assign(uid.value.trim(),v))));
  d.append(controls);
  for(const a of s.members){
   const line=el('div',null,'line');line.append(el('span',a.access+' · '+a.id));
   if(a.access!=='owner')line.append(button('Entziehen',()=>assign(a.id,'remove')));d.append(line);
  }
 }else if(level==='owner'&&tab==='Protokoll'){
  for(const a of s.audit||[])d.append(el('p',[date(a.occurred_at),a.actor,a.action,a.target,a.previous,'→',a.outcome].join(' · '),'line'));
  if(!s.audit?.length)d.append(el('p','Noch keine Änderungen.'));
 }
}
if($('signin')){
 if(location.search==='?abgemeldet')notice('Lokal abgemeldet. Die serverseitige Abmeldung konnte nicht bestätigt werden.');
 const login=$('signin'),verify=$('verify');
 login.querySelector('button').disabled=false;
 login.onsubmit=async e=>{
  e.preventDefault();const b=login.querySelector('button');b.disabled=true;notice('Anmeldung wird geprüft …');
  try{
   const r=await auth('token?grant_type=password',{email:$('account').value.trim(),password:$('password').value});
   token=r.access_token;notice('');await session();
  }catch{if(token)auth('logout?scope=local',{}).catch(()=>{});clear();notice('Anmeldung nicht möglich. Prüfe Zugangsdaten, Berechtigung und Verbindung.')}
  finally{login.reset();b.disabled=false}
 };
 verify.onsubmit=async e=>{
  e.preventDefault();const b=verify.querySelector('button');b.disabled=true;const id=generation;
  try{
   const path='factors/'+factor;
   const challenge=await auth(path+'/challenge',{});
   if(id!==generation)return;
   const result=await auth(path+'/verify',{challenge_id:challenge.id,code:$('otp').value});
   if(id!==generation)return;
   token=result.access_token;notice('');await session();
  }catch{notice('Bestätigung fehlgeschlagen. Prüfe den aktuellen Code.')}
  finally{verify.reset();b.disabled=false}
 };
}
function enableForm(form,op,fields,info){
 const b=form.querySelector('button');b.disabled=false;b.type='submit';b.textContent=op==='contact'?'Nachricht senden →':'Anmeldung einreichen →';
 let id=crypto.randomUUID();
 form.oninput=()=>{id=crypto.randomUUID()};
 form.onsubmit=async e=>{
  e.preventDefault();if(b.disabled)return;
  b.disabled=true;const data={id};
  for(const field of fields)data[field==='contact-name'?'name':field]=$(field).value.trim();
  try{
   if(await api(op,data)!==true)throw Error();
   form.reset();form.hidden=true;
   info.textContent=op==='contact'?'Deine Nachricht ist eingegangen.':'Deine Anmeldung ist eingegangen. Das ist noch keine Teilnahmebestätigung.';
  }catch{info.textContent='Eingang nicht bestätigt. Bitte prüfe deine Angaben und versuche es später erneut.';b.disabled=false}
 };
}
async function availability(){
 if(!$('contact')&&!$('registration')&&!$('policy'))return;
 const flags=await api('availability');
 if(flags.contact){
  const copy='Deine Nachricht und Kontaktdaten gehen an das Race Office. Wir antworten persönlich per E-Mail.';
  if($('policy'))$('policy').textContent=copy;
  if($('contact')){
   $('availability').textContent=copy;
   enableForm($('contact'),'contact',['topic','contact-name','email','message','website'],$('availability'));
  }
 }
 if(flags.registration&&$('registration')){
  const box=$('registration'),form=el('form'),info=el('p','Nur auf Einladung. Deine Teilnahme wird separat bestätigt.');
  box.className='contact';info.setAttribute('role','status');
  const fields={invite:'Einladungscode',name:'Fahrername',email:'E-Mail',vehicle:'Fahrzeug (optional)',drink:'Getränk',guest:'Begleitperson (optional)',guestDrink:'Getränk der Begleitperson'};
  for(const [id,title] of Object.entries(fields)){
   const input=el('input'),label=el('label',title);label.htmlFor=id;input.id=id;
   input.type=id==='email'?'email':'text';input.required=!['vehicle','guest','guestDrink'].includes(id);
   input.maxLength=({email:254,vehicle:100,drink:50,guestDrink:50,invite:128})[id]||80;
   form.append(label,input);
  }
  form.append(el('button'));box.replaceChildren(el('h2','Anmeldung.'),info,form);
  $('guest').oninput=()=>{$('guestDrink').required=!!$('guest').value.trim()};
  enableForm(form,'register',Object.keys(fields),info);
 }
}
availability().catch(()=>{if($('availability'))$('availability').textContent='Der Versand ist derzeit nicht verfügbar.'});
if(token)session().catch(()=>{clear();notice('Sitzung nicht verfügbar. Bitte erneut anmelden.')});
async function check(){
 if(!token||!level||level==='mfa')return;
 try{if((await api('session')).access===level)return}catch{}
 clear();notice('Bitte erneut anmelden.');
}
setInterval(check,30000);
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
addEventListener('pagehide',()=>{if(token)clear(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
})();
