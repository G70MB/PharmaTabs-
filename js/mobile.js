'use strict';
const phoneWidth=matchMedia('(max-width:720px)');
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)');
const shades=['#176959','#514398','#923f58','#225e86','#865121','#594781','#266e78'];
let layout=localStorage.getItem('pharmatabs_people_view')==='cards'?'cards':'list';
let frontId='',lastMarkup='',animating=false;
const host=$('#phonePeople');
function matches(){
  const q=$('#peopleSearch').value.trim().toLocaleLowerCase();
  return state.tabs.filter(p=>[p.name,...p.tablets.map(m=>m.name)].some(value=>value.toLocaleLowerCase().includes(q)));
}
function initials(name){return esc(name.trim().split(/\s+/u).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase())}
function shade(p){return shades[state.tabs.indexOf(p)%shades.length]}
function countMeds(p){return p.tablets.length+' medicine'+(p.tablets.length===1?'':'s')}
function peopleRow(p){
  const preview=p.tablets.slice(0,2).map(m=>m.name).join(' · ')||'Empty medicine list';
  return '<button class="person-row" data-person="'+p.id+'"><span class="initials" style="--tone:'+shade(p)+'">'+initials(p.name)+'</span><span class="who"><strong>'+esc(p.name)+'</strong><small>'+esc(preview)+'</small></span><span class="qty" aria-label="'+countMeds(p)+'">'+p.tablets.length+'</span></button>';
}
function deck(people){
  const start=Math.max(0,people.findIndex(p=>p.id===frontId));frontId=people[start].id;
  const visible=Math.min(3,people.length);
  let cards='';
  for(let depth=visible-1;depth>=0;depth--){
    const p=people[(start+depth)%people.length];
    cards+='<button class="identity" style="--depth:'+depth+';--tone:'+shade(p)+'" '+(depth?'disabled aria-hidden="true"':'data-front="'+p.id+'" aria-label="Open '+esc(p.name)+'’s medicine list"')+'><span class="card-brand">PharmaTabs <b>✚</b></span><span class="id-initials">'+initials(p.name)+'</span><strong>'+esc(p.name)+'</strong><span class="card-count">'+countMeds(p)+'</span></button>';
  }
  const disabled=people.length<2?' disabled':'';
  return '<div class="stack">'+cards+'</div><div class="deck-controls"><button aria-label="Previous card" data-step="-1"'+disabled+'>‹</button><span aria-live="polite">'+(start+1)+' of '+people.length+'</span><button aria-label="Next card" data-step="1"'+disabled+'>›</button></div><p class="deck-hint">'+(people.length>1?'Swipe to browse · ':'')+'Tap a card to open</p>';
}
function paintPhone(){
  if(!phoneWidth.matches)return;
  const screen=document.body.dataset.screen;
  $('#quickAdd').setAttribute('aria-label',screen==='people'?'Add person':'Add medicine');
  $('.float-send').disabled=!person()?.tablets.length;
  $('.dock').querySelectorAll('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',String(screen==='people'&&b.dataset.layout===layout)));
  if(screen!=='people')return;
  const people=matches();$('#directoryTitle').textContent=layout==='cards'?'People cards':'People';
  $('#directoryCount').textContent=people.length+(people.length===1?' person':' people');
  const markup=people.length?(layout==='cards'?deck(people):people.map(peopleRow).join('')):'<p class="empty">'+(state.tabs.length?'No matching people. Try another name or medicine.':'Use + to add your first person.')+'</p>';
  if(markup!==lastMarkup){host.innerHTML=markup;lastMarkup=markup}
}
function swap(step){
  const people=matches(),card=host.querySelector('[data-front]');
  if(animating||!card||people.length<2)return;
  const start=people.findIndex(p=>p.id===frontId);
  const next=people[(start+step+people.length)%people.length];
  animating=true;
  const finish=()=>{frontId=next.id;animating=false;paintPhone()};
  if(reduceMotion.matches){finish();return}
  card.animate([{transform:card.style.transform||'none'},{transform:'translateX('+(-step*85)+'%) rotate('+(-step*12)+'deg)',opacity:0}],{duration:210,easing:'ease-in',fill:'forwards'}).finished.then(finish,finish);
}
function openCard(card){
  if(animating)return;
  const open=()=>{animating=false;if(!state.tabs.some(p=>p.id===card.dataset.front))return;current=card.dataset.front;selected='';$('#search').value='';go('list')};
  if(reduceMotion.matches){open();return}
  animating=true;card.animate([{transform:'none'},{transform:'scale(1.06)',opacity:.5}],{duration:160}).finished.then(open,open);
}
let drag=null,suppress=false;
host.onpointerdown=e=>{
  const card=e.target.closest('[data-front]');if(!card||animating||!e.isPrimary||e.button!==0)return;
  suppress=false;drag={id:e.pointerId,x:e.clientX,card};card.setPointerCapture(e.pointerId);
};
host.onpointermove=e=>{if(drag?.id!==e.pointerId||matches().length<2)return;const dx=e.clientX-drag.x;drag.card.style.transform='translateX('+dx*.55+'px) rotate('+dx*.035+'deg)'};
host.onpointerup=e=>{if(drag?.id!==e.pointerId)return;const dx=e.clientX-drag.x,card=drag.card;drag=null;
  if(Math.abs(dx)>32&&matches().length>1){suppress=true;swap(dx<0?1:-1)}else card.style.transform='';
};
host.onpointercancel=()=>{if(drag)drag.card.style.transform='';drag=null};
host.onclick=e=>{const card=e.target.closest('[data-front]'),step=e.target.closest('[data-step]');
  if(step)swap(Number(step.dataset.step));
  else if(card){if(!suppress||e.detail===0)openCard(card);suppress=false}
};
host.onkeydown=e=>{if(layout==='cards'&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();swap(e.key==='ArrowRight'?1:-1)}};
$('#peopleSearch').oninput=paintPhone;
$('.dock').addEventListener('click',e=>{const b=e.target.closest('[data-layout]');if(!b)return;
  layout=b.dataset.layout;localStorage.setItem('pharmatabs_people_view',layout);go('people');
});
$('#quickAdd').onclick=()=>actions[document.body.dataset.screen==='people'?'newPerson':'newMed']();
actions.more=()=>dialog('More','<p class="meta">'+esc($('#status').textContent)+'</p><div class="tools">'+action('settings','Devices & backups')+action('mobileAdmin',adminPass?'Lock admin':'Admin mode')+action('swapTheme','Switch theme')+action('about','About PharmaTabs')+action('support','Contact')+'</div>');
actions.mobileAdmin=()=>{dismiss();actions.admin()};actions.swapTheme=()=>{$('#theme').click();dismiss()};
actions.about=()=>dialog('About PharmaTabs','<p>PharmaTabs keeps a separate medicine list for each person in your family. Open a profile to see saved directions, pack photos and notes, or share selected medicines.</p><p class="contact">Admin mode controls editing. Devices paired with the same cabinet share changes. On an unpaired browser, records stay on that device.</p><div class="tools">'+action('support','Contact')+'</div>');
actions.support=()=>dialog('Contact','<p>For help with this family cabinet, send a message to the person who shared it with you.</p>'+field('message','Support message','Hi, I need help with PharmaTabs. ','area'),'Copy message',async d=>{await navigator.clipboard.writeText(d.message);dismiss();notice('Support message copied')});
phoneWidth.addEventListener('change',paintPhone);document.addEventListener('cabinet-render',paintPhone);paintPhone();
