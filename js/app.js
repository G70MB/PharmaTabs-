'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localKey='pharmatabs_v2', configKey='pharmatabs_connection';
const proof='3e974936e184f34e6538f392e12d990a003d76fbf27fe1235478f2db3eac2ced';
let config=JSON.parse(localStorage.getItem(configKey)||'null'), remoteRev=0, ready=false, writing=false, checking=false;
let adminPass='', current='', selected='', cacheRaw='', state, failedLoad=false, syncLabel='';
const person=()=>state.tabs.find(x=>x.id===current);
const medicine=()=>person()?.tablets.find(x=>x.id===selected);
const contacts=()=>state.contacts;
const notice=msg=>{ $('#toast').textContent=msg;clearTimeout(notice.timer);notice.timer=setTimeout(()=>$('#toast').textContent='',3500); };
function localLoad(){
  cacheRaw=localStorage.getItem(localKey)||'';
  return Model.clean(JSON.parse(cacheRaw||localStorage.getItem('pharmatabs_v1')||JSON.stringify(Model.seed())));
}
try {state=config?{version:2,tabs:[],contacts:[]}:localLoad()}catch{state=Model.seed();failedLoad=true}
function tidy(){current=person()?.id||state.tabs[0]?.id||'';selected=medicine()?.id||person()?.tablets[0]?.id||''}
function go(screen, push=true){
  if(push && document.body.dataset.screen!==screen)history.pushState({screen,current,selected},'','#'+screen);
  document.body.dataset.screen=screen;draw();window.scrollTo(0,0);
}
window.onpopstate=e=>{if(e.state){current=e.state.current;selected=e.state.selected}go(e.state?.screen||'people',false)};
function action(id,label,cls=''){return '<button type="button" data-action="'+id+'" class="'+cls+'">'+label+'</button>'}
function draw(){
  tidy();const p=person(),m=medicine();
  if(!p)document.body.dataset.screen='people';
  else if(!m && document.body.dataset.screen==='detail')document.body.dataset.screen='list';
  $('#admin').textContent=adminPass?'Lock admin':'Admin mode';$('#admin').setAttribute('aria-pressed',String(!!adminPass));
  $('#status').textContent=config?(syncLabel||'Connecting…'):'This device';
  $('#tabs').innerHTML=state.tabs.map(t=>'<button class="profile '+(t.id===current?'active':'')+'" data-person="'+t.id+'"><span class="avatar">'+esc([...t.name.trim()][0]?.toUpperCase())+'</span><span>'+esc(t.name)+'<span class="mobilemeta">'+t.tablets.length+' medicines</span></span></button>').join('')+action('newPerson','＋ Add person');
  $('#person').textContent=p?.name||'No people yet';
  $('#profileActions').innerHTML=adminPass && p?'<div class="row">'+action('rename','Rename person')+action('removePerson','Delete person','danger')+'</div>':'';
  $('#send').disabled=!p?.tablets.length;renderList();
  $('#record').innerHTML=action('list','‹ Medicine list','back')+(m?
    '<div class="recordtop"><div class="section-label">Medicine record</div>'+(adminPass?'<div class="row">'+action('editMed','Edit medicine')+action('removeMed','Delete','danger')+'</div>':'')+'</div>'+
    '<div class="hero"><div class="herotext"><div class="section-label">'+esc(p.name)+'’s cabinet</div><h2>'+esc(m.name)+'</h2></div><div class="art">'+(m.img?'<img alt="Saved medicine photo" src="'+esc(m.img)+'">':'<div class="blister" aria-hidden="true">'+('<i></i>'.repeat(6))+'</div><small>Illustration</small>')+'</div></div>'+
    '<div class="notes">'+[['✚','What it’s for',m.why,'No purpose recorded.'],['◷','How to use',m.how,'Add the directions from the prescription or pack.'],['≡','Personal notes',m.note,'No notes added.']].map(([icon,title,value,fallback])=>'<div class="note"><span class="tile" aria-hidden="true">'+icon+'</span><div><h3>'+title+'</h3><p>'+esc(value||fallback)+'</p></div></div>').join('')+'</div>':
    '<h2>'+ (p?'An empty cabinet':'Your medicine cabinet')+'</h2><p class="empty">'+ (p?'Add the first medicine for '+esc(p.name)+'.':'Add a person to get started.')+'</p>'+action(p?'newMed':'newPerson',p?'Add medicine':'Add person','primary'));
  document.dispatchEvent(new Event('cabinet-render'));
}
function renderList(){
  const q=$('#search').value.toLowerCase().trim(),list=person()?.tablets||[];
  $('#meds').innerHTML=list.filter(m=>m.name.toLowerCase().includes(q)).map(m=>'<button class="med '+(m.id===selected?'active':'')+'" data-med="'+m.id+'"><i class="medicon" aria-hidden="true"></i>'+esc(m.name)+'<span aria-hidden="true">›</span></button>').join('')||'<p class="empty">'+(q?'No matching medicines.':'No medicines yet.')+'</p>';
}
const dlg=$('#dlg'),form=$('#form');
function dismiss(){dlg.close()}
$('#close').onclick=dismiss;
function dialog(title,html,submit,run){
  $('#fields').oninput=null;
  $('#dialogTitle').textContent=title;$('#fields').innerHTML=html;$('#error').textContent='';
  $('#buttons').innerHTML=submit?'<button type="button" id="cancel">Cancel</button><button class="primary" type="submit">'+esc(submit)+'</button>':'';
  if(submit)$('#cancel').onclick=dismiss;
  form.onsubmit=async e=>{e.preventDefault();if(!run || form.dataset.busy)return;
    form.dataset.busy='1';try{await run(Object.fromEntries(new FormData(form)));}catch(err){$('#error').textContent=err.message}finally{delete form.dataset.busy}};
  if(!dlg.open)dlg.showModal();(form.querySelector('#fields input:not([type=checkbox]),#fields textarea')||$('#close')).focus();
}
function field(key,label,value='',type='text',req=false){
  const attrs=' name="'+key+'" '+(req?'required ':'');
  return '<label>'+esc(label)+(type==='area'?'<textarea rows="3" maxlength="20000"'+attrs+'>'+esc(value)+'</textarea>':'<input type="'+type+'"'+attrs+' value="'+esc(value)+'" '+(type==='file'?'accept="image/jpeg,image/png,image/webp"':'')+'>')+'</label>';
}
async function sha(s){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(h),b=>b.toString(16).padStart(2,'0')).join('')}
function auth(next){
  if(adminPass){next?.();return}
  dialog('Unlock admin mode',field('password','Admin password','','password',true),'Unlock',async d=>{
    if(!crypto.subtle)throw Error('Open the HTTPS site to unlock editing.');
    if(config){await api('POST',undefined,d.password)}
    else if(await sha(d.password)!==proof)throw Error('Incorrect admin password.');
    adminPass=d.password;dismiss();draw();next?.();
  });
}
async function api(method,body,password='',connection=config){
  const r=await fetch(connection.url,{method,headers:{Authorization:'Bearer '+connection.key,...(password?{'X-Admin':password}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!r.ok)throw Error(r.status===409?'Another device saved a change. Close this dialog, refresh, and try again.':r.status===403?'Access denied. Check the pairing key and admin password.':r.status===413?'Cabinet exceeds the sync size limit. Use smaller photos.':'Could not reach this cabinet ('+r.status+').');
  return r.json();
}
async function refresh(){
  if(!config||writing||checking||dlg.open)return;checking=true;const c=config;
  try{const payload=await api('GET');if(c!==config||writing||dlg.open)return;
    if(payload.rev>=remoteRev){if(payload.data)state=Model.clean(payload.data);remoteRev=payload.rev;ready=true;syncLabel='Synced';draw()}
  }catch{syncLabel='Sync unavailable';draw()}finally{checking=false}
}
async function commit(change,after){
  if(!adminPass||writing)throw Error('Unlock admin mode before editing.');
  if(failedLoad)throw Error('Local records could not be read. Export the original data before trying to edit.');
  writing=true;
  try{
    const next=structuredClone(state);change(next);const data=Model.clean(next);
    if(config){if(!ready)throw Error('Connect to the cabinet before editing.');
      const result=await api('PUT',{rev:remoteRev,data},adminPass);remoteRev=result.rev;syncLabel='Synced';
    }else{
      const save=()=>{if((localStorage.getItem(localKey)||'')!==cacheRaw)throw Error('Another tab changed this cabinet. Refresh before editing.');
        const json=JSON.stringify(data);localStorage.setItem(localKey,json);cacheRaw=json;};
      if(navigator.locks)await navigator.locks.request(localKey,save);else save();
    }
    state=data;dismiss();after?.();draw();notice('Changes saved');
  }finally{writing=false}
}
function pname(id){const old=state.tabs.find(t=>t.id===id);dialog(old?'Rename person':'Add a person',field('name','Person name',old?.name,'text',true),old?'Save name':'Create person',async d=>{
  const name=d.name.trim(),key=id||Model.uid();await commit(n=>{if(old)n.tabs.find(t=>t.id===id).name=name;else n.tabs.push({id:key,name,tablets:[]})},()=>{current=key;$('#search').value='';go('list')});
})}
function confirmDelete(title,explanation,change,after){dialog(title,'<p>'+esc(explanation)+'</p>','Delete',()=>commit(change,after))}
async function photo(file){
  if(!file.size)return '';
  if(file.size>12000000 || !['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP photo under 12 MB.');
  const bmp=await createImageBitmap(file);const scale=Math.min(1,540/Math.max(bmp.width,bmp.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();return canvas.toDataURL('image/jpeg',.76);
}
function medForm(edit){
  const p=person();if(!p)return pname();const m=edit?medicine():null;
  dialog(m?'Edit medicine':'Add medicine for '+p.name,field('name','Medicine name',m?.name,'text',true)+field('why','What it’s for',m?.why,'area')+field('how','Prescription directions',m?.how,'area')+field('note','Personal notes',m?.note,'area')+field('photo','Pack photo (optional)','','file')+(m?.img?'<label><input type="checkbox" name="clear"> Remove existing photo</label>':''),'Save medicine',async d=>{
    const entry={id:m?.id||Model.uid(),name:d.name.trim(),why:d.why.trim(),how:d.how.trim(),note:d.note.trim(),img:await photo(d.photo)||(d.clear?'':m?.img||'')};
    await commit(n=>{const list=n.tabs.find(t=>t.id===p.id).tablets;if(m)list[list.findIndex(i=>i.id===m.id)]=entry;else list.push(entry)},()=>{selected=entry.id;$('#search').value='';go('detail')});
  });
}
function addressBook(){
  dialog('Contacts',contacts().map(c=>'<div class="contact"><strong>'+esc(c.name)+'</strong><p class="meta">'+esc([c.email,c.phone].filter(Boolean).join(' · '))+'</p>'+(adminPass?'<div class="row"><button type="button" data-contact="'+c.id+'">Edit</button><button type="button" class="danger" data-remove="'+c.id+'">Delete</button></div>':'')+'</div>').join('')+(!contacts().length?'<p class="muted">Save a recipient here to reuse their email or number when sharing.</p>':'')+'<div class="tools">'+action('newContact',adminPass?'Add contact':'Unlock to add contacts')+'</div>');
}
const phonePattern=/^\+[1-9]\d{6,14}$/;
const emailPattern=/^[^\s@?&#,;]+@[^\s@?&#,;]+\.[^\s@?&#,;]+$/;
const cleanPhone=s=>s.replace(/[\s()-]/g,'');
function contactForm(id){
  const c=contacts().find(x=>x.id===id);
  dialog(c?'Edit contact':'Add contact',field('name','Recipient name',c?.name,'text',true)+field('email','Email address',c?.email,'email')+field('phone','Mobile number with country code',c?.phone,'tel'),'Save contact',async d=>{
    const phone=cleanPhone(d.phone), email=d.email.trim();if(!phone&&!email)throw Error('Add an email address or mobile number.');
    if(phone&&!phonePattern.test(phone))throw Error('Use an international number, for example +91 followed by 10 digits.');
    if(email&&!emailPattern.test(email))throw Error('Enter one valid email address.');
    const row={id:id||Model.uid(),name:d.name.trim(),phone,email};
    await commit(n=>{if(c)n.contacts[n.contacts.findIndex(x=>x.id===id)]=row;else n.contacts.push(row)});addressBook();
  });
}
function share(){
  const p=person();if(!p?.tablets.length)return;
  dialog('Send medicines', '<p class="muted">Choose medicines from '+esc(p.name)+'’s cabinet.</p><div class="chk">'+p.tablets.map(m=>'<label><input type="checkbox" name="pick" value="'+m.id+'">'+esc(m.name)+'</label>').join('')+'</div><label>Send via<select name="channel"><option>WhatsApp</option><option>SMS</option><option>Email</option></select></label><label>Saved recipient<select name="recipient"></select></label>'+field('to','Receiver address or number','','text',true)+'<label><input type="checkbox" name="instructions"> Include saved directions</label><p class="section-label">Message preview</p><p class="preview" id="preview"></p><p class="meta">Review the draft and press Send in your messaging app.</p>','Open draft',d=>{
    const msg=message();if(!msg)throw Error('Choose at least one medicine.');
    const email=d.channel==='Email',to=email?d.to.trim():cleanPhone(d.to);
    if(!(email?emailPattern:phonePattern).test(to))throw Error(email?'Enter a valid email address.':'Include the country code, starting with +.');
    const body=encodeURIComponent(msg);
    const url=email?'mailto:'+encodeURIComponent(to)+'?subject='+encodeURIComponent('Medicines for '+p.name)+'&body='+body:d.channel==='SMS'?'sms:'+to+(/iPhone|iPad|iPod/.test(navigator.userAgent)?'&':'?')+'body='+body:'https://wa.me/'+to.slice(1)+'?text='+body;
    if(d.channel==='WhatsApp')window.open(url,'_blank','noopener,noreferrer');else location.href=url;
  });
  const f=form.elements;
  function message(){const ids=new Set(new FormData(form).getAll('pick'));return ids.size?'Medicines for '+p.name+'\n\n'+p.tablets.filter(m=>ids.has(m.id)).map((m,i)=>(i+1)+'. '+m.name+(f.instructions.checked&&m.how?'\n'+m.how:'')).join('\n'):''}
  function recipients(){const key=f.channel.value==='Email'?'email':'phone';f.to.type=key==='email'?'email':'tel';f.to.placeholder=key==='email'?'name@example.com':'+91…';f.to.value='';
    f.recipient.innerHTML='<option value="">Enter a custom recipient</option>'+contacts().filter(c=>c[key]).map(c=>'<option value="'+esc(c[key])+'">'+esc(c.name)+' · '+esc(c[key])+'</option>').join('');}
  recipients();f.channel.onchange=recipients;f.recipient.onchange=()=>{f.to.value=f.recipient.value};f.to.oninput=()=>{f.recipient.value=''};
  $('#fields').oninput=()=>{if($('#preview'))$('#preview').textContent=message()||'Choose a medicine to preview your message.'};$('#fields').oninput();
}
function backup(){
  const json=failedLoad?(cacheRaw||localStorage.getItem('pharmatabs_v1')):JSON.stringify(state,null,2);
  const a=document.createElement('a');const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.href=url;a.download='PharmaTabs-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function restore(){dialog('Restore backup','<p>The selected backup replaces the people, medicines and contacts in this cabinet. Export the current cabinet first if you want to keep it.</p><label>Backup file<input name="file" type="file" accept=".json,application/json" required></label>','Replace cabinet',async d=>{
  if(d.file.size>8000000)throw Error('Backup is too large.');const clean=Model.clean(JSON.parse(await d.file.text()));await commit(n=>Object.assign(n,clean),()=>go('people'));
})}
function devices(){
  dialog('Devices & backups','<h3>'+ (config?'Shared cabinet':'Saved on this device')+'</h3><p class="muted">'+(config?'Connected devices check for updates every 15 seconds while the cabinet is open.':'For a one-time transfer, export a backup and restore it on the other device. For automatic updates, connect both devices to the same sync service. See README.md for setup.')+'</p><div class="tools">'+action('export','Export backup')+action('restore','Restore backup')+(config?action('disconnect','Disconnect this device'):action('connect','Connect a device'))+'</div>');
}
function connect(){
  dialog('Connect a device','<p class="muted">Use your own deployed service. An existing shared cabinet opens here. If the service is empty, this device’s cabinet becomes the starting copy. Your local cabinet is kept separately.</p>'+field('url','Your sync service HTTPS URL','','url',true)+field('key','Private device pairing key','','password',true)+field('pass','Sync admin password','','password',true),'Connect',async d=>{
    const url=new URL(d.url);if(url.protocol!=='https:'||url.search||url.hash||url.username||url.password)throw Error('Enter the HTTPS address of your own service.');
    const c={url:url.origin+'/cabinet',key:d.key};await api('POST',undefined,d.pass,c);
    let payload=await api('GET',undefined,'',c);
    if(!payload.rev){const result=await api('PUT',{rev:0,data:state},d.pass,c);payload={rev:result.rev,data:state}}
    const next=Model.clean(payload.data);localStorage.setItem(configKey,JSON.stringify(c));config=c;ready=true;state=next;remoteRev=payload.rev;syncLabel='Synced';adminPass='';dismiss();go('people');notice('Device connected');
  });
}
const actions={
  people:()=>go('people'),list:()=>go('list'),contacts:addressBook,settings:devices,share,
  admin:()=>{if(adminPass){adminPass='';draw();notice('Admin mode locked')}else auth()},
  newPerson:()=>auth(()=>pname()),rename:()=>auth(()=>pname(current)),
  removePerson:()=>auth(()=>{const p=person();confirmDelete('Delete '+p.name+'?','This removes this person and their '+p.tablets.length+' medicine records.',n=>{n.tabs=n.tabs.filter(t=>t.id!==p.id)},()=>go('people'))}),
  newMed:()=>auth(()=>medForm(false)),editMed:()=>auth(()=>medForm(true)),
  removeMed:()=>auth(()=>{const p=person(),m=medicine();confirmDelete('Delete '+m.name+'?','Remove this medicine from '+p.name+'’s cabinet.',n=>{const t=n.tabs.find(t=>t.id===p.id);t.tablets=t.tablets.filter(x=>x.id!==m.id)},()=>go('list'))}),
  newContact:()=>auth(()=>contactForm()),export:backup,restore:()=>auth(restore),connect:()=>auth(connect),
  disconnect:()=>{dialog('Disconnect this device?','<p>The shared cabinet stays on the server. This device returns to its separate local cabinet.</p>','Disconnect',()=>{const previous=localLoad();localStorage.removeItem(configKey);config=null;ready=false;remoteRev=0;state=previous;adminPass='';dismiss();go('people')})}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.person){current=d.person;selected='';$('#search').value='';go('list')}
  else if(d.med){selected=d.med;go('detail')}
  else if(d.contact)auth(()=>contactForm(d.contact));
  else if(d.remove)auth(()=>confirmDelete('Delete contact?','Remove this saved recipient?',n=>{n.contacts=n.contacts.filter(c=>c.id!==d.remove)}));
  else if(d.action)actions[d.action]?.();
});
$('#home').onclick=e=>{e.preventDefault();go('people')};$('#search').oninput=renderList;
function theme(val){document.documentElement.dataset.theme=val;$('#theme').textContent=val==='dark'?'☀':'☾';$('#theme').setAttribute('aria-pressed',String(val==='dark'))}
theme(localStorage.getItem('pharmatabs_theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
$('#theme').onclick=()=>{const val=document.documentElement.dataset.theme==='dark'?'light':'dark';theme(val);localStorage.setItem('pharmatabs_theme',val)};
window.addEventListener('storage',e=>{if(e.key===configKey){location.reload();return}if(!config&&e.key===localKey&&!dlg.open){try{state=localLoad();draw()}catch{notice('Could not load local records.')}}});
dlg.addEventListener('close',()=>{if(!config&&!writing&&(localStorage.getItem(localKey)||'')!==cacheRaw){state=localLoad();draw()}});
draw();refresh();setInterval(()=>{if(!document.hidden)refresh()},15000);window.addEventListener('focus',refresh);
if(failedLoad)notice('Unreadable local records. Export the original in Devices.');
