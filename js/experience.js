'use strict';
const scenes={
  forest:[['#d9eee4','#165747','#c6e3d5'],['#daeafa','#204f83','#c5dcf4'],['#f8e4d1','#834b23','#f1d2b3']],
  ocean:[['#d7eafa','#174f82','#bddaf2'],['#e5def5','#59418a','#d4c7eb'],['#d5eee8','#1d665c','#bde0d6']],
  plum:[['#ebddf5','#653d85','#ddc6ed'],['#dcecf7','#285b80','#c6deef'],['#f7dfeb','#8b375c','#edc7d8']],
  rose:[['#f7dfe8','#8b3654','#edc3d3'],['#e4e0f7','#51438c','#d1c9ec'],['#f7e8cf','#79571f','#ecdbb8']],
  amber:[['#f6e7c8','#77501d','#edd9a7'],['#d8ece5','#245f4e','#bfe0d2'],['#e7def5','#5f4487','#d3c4e9']],
  indigo:[['#e0e2fb','#404895','#cbd0ef'],['#d6eeec','#1c6462','#bbe2de'],['#f5dfda','#864938','#ebc8bf']]
};
const palettes={
  forest:{label:'Forest',accent:'#006b5c',light:'#e4f2eb',dark:'#203e36',hero:'#d5eadc',deep:'#26483d',bright:'#8fe4bc'},
  ocean:{label:'Ocean',accent:'#1259a1',light:'#e1efff',dark:'#1a3552',hero:'#cce5fc',deep:'#23445d',bright:'#9bcfff'},
  plum:{label:'Plum',accent:'#78418f',light:'#f1e5f7',dark:'#402c4c',hero:'#e8d4f0',deep:'#463151',bright:'#e4b7fa'},
  rose:{label:'Rose',accent:'#a53559',light:'#fbe5ec',dark:'#492b38',hero:'#f3d2de',deep:'#50333f',bright:'#ffb4cd'},
  amber:{label:'Amber',accent:'#8b5518',light:'#fbefd9',dark:'#423723',hero:'#f4dfb9',deep:'#4b3e29',bright:'#f4ce91'},
  indigo:{label:'Indigo',accent:'#494cb0',light:'#e8e9fd',dark:'#2e3054',hero:'#d8dcfa',deep:'#333659',bright:'#c1c4ff'}
};
function applyPalette(key){
  if(!palettes[key])key='forest';const p=palettes[key],root=document.documentElement;
  root.dataset.palette=key;
  for(const [name,value] of Object.entries(p))root.style.setProperty('--palette-'+name,value);
  scenes[key].forEach(([background,ink,hero],i)=>{
    const stage=['people','list','detail'][i];
    root.style.setProperty('--'+stage+'-bg',background);
    root.style.setProperty('--'+stage+'-ink',ink);
    root.style.setProperty('--'+stage+'-hero',hero);
  });
  localStorage.setItem('pharmatabs_palette',key);
}
applyPalette(localStorage.getItem('pharmatabs_palette')||'forest');
actions.appearance=()=>{
  dialog('Colors & appearance','<p class="muted">Choose a palette for this browser.</p><div class="palettes">'+Object.entries(palettes).map(([key,p])=>'<button type="button" data-palette="'+key+'" aria-pressed="'+(document.documentElement.dataset.palette===key)+'"><span style="background:'+p.hero+';border-color:'+p.accent+'"></span>'+p.label+'</button>').join('')+'</div><div class="tools">'+action('swapTheme','Toggle light / dark')+'</div>');
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-palette]');if(!b)return;applyPalette(b.dataset.palette);
  document.querySelectorAll('[data-palette]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
});
const appearanceButton=document.createElement('button');appearanceButton.textContent='Colors';appearanceButton.dataset.action='appearance';document.querySelector('header nav').prepend(appearanceButton);
const oldMore=actions.more;actions.more=()=>{oldMore();$('#fields .tools').insertAdjacentHTML('beforeend',action('appearance','Colors & appearance'))};
actions.support=()=>dialog('Contact Mahesh Babu','<div class="owner-avatar" aria-hidden="true">MB</div><h3>Mahesh Babu</h3><p class="muted">PharmaTabs contact</p><p class="contact"><a href="mailto:maheshbabu.gudala07@gmail.com">maheshbabu.gudala07@gmail.com</a></p>'+field('message','Your message','Hi Mahesh, I need help with PharmaTabs. ','area'),'Open email',d=>{
  location.href='mailto:maheshbabu.gudala07@gmail.com?subject=PharmaTabs%20support&body='+encodeURIComponent(d.message);
});
function openShareWizard(){
  const p=person();if(!p?.tablets.length)return;
  const draft={personName:p.name,meds:structuredClone(p.tablets),ids:new Set(),channel:'WhatsApp',recipient:'',to:'',instructions:false};
  let step=0;
  const stageNames=['Medicines','Recipient','Preview'];
  function message(){return 'Medicines for '+draft.personName+'\n\n'+draft.meds.filter(m=>draft.ids.has(m.id)).map((m,i)=>(i+1)+'. '+m.name+(draft.instructions&&m.how?'\n'+m.how:'')).join('\n\n')}
  function capture(){
    const data=new FormData(form);
    if(step===0){draft.ids=new Set(data.getAll('pick'));draft.instructions=data.has('instructions')}
    if(step===1){draft.channel=data.get('channel');draft.recipient=data.get('recipient');draft.to=data.get('to').trim()}
  }
  function render(direction=1){
    let content='';
    if(step===0)content='<p class="muted">Choose medicines for '+esc(draft.personName)+'.</p><div class="tools">'+action('selectAll','Select all')+action('clearSelection','Clear')+'</div><div class="chk wizard-meds">'+draft.meds.map(m=>'<label><input type="checkbox" name="pick" value="'+m.id+'" '+(draft.ids.has(m.id)?'checked':'')+'>'+esc(m.name)+'</label>').join('')+'</div><label><input type="checkbox" name="instructions" '+(draft.instructions?'checked':'')+'> Include saved directions</label>';
    if(step===1){
      const key=draft.channel==='Email'?'email':'phone';
      content='<label>Send via<select name="channel">'+['WhatsApp','SMS','Email'].map(c=>'<option '+(c===draft.channel?'selected':'')+'>'+c+'</option>').join('')+'</select></label><label>Saved recipient<select name="recipient"><option value="">Enter a custom recipient</option>'+contacts().filter(c=>c[key]).map(c=>'<option value="'+c.id+'" '+(c.id===draft.recipient?'selected':'')+'>'+esc(c.name)+' · '+esc(c[key])+'</option>').join('')+'</select></label>'+field('to',key==='email'?'Email address':'Phone with country code',draft.to,key==='email'?'email':'tel',true);
    }
    if(step===2){
      const contact=contacts().find(c=>c.id===draft.recipient);
      content='<div class="recipient-summary"><span>To '+esc(contact?.name||draft.to)+'</span><small>'+esc(draft.to)+'</small></div><h3 class="preview-title">Your message</h3><p class="preview wizard-preview">'+esc(message())+'</p><p class="meta">Review this draft, then press Send in '+esc(draft.channel)+'.</p>';
    }
    const progress='<ol class="share-progress" aria-label="Sharing progress">'+stageNames.map((name,i)=>'<li '+(i===step?'aria-current="step"':'')+' class="'+(i<=step?'reached':'')+'">'+name+'</li>').join('')+'</ol><p class="via">'+(step===0?'Send medicines': 'Send via '+esc(draft.channel))+'</p>';
    dialog('Send medicines',progress+'<div class="wizard-panel">'+content+'</div>',step===2?'Send via '+draft.channel:'Next',()=>{
      capture();
      if(step===0&&!draft.ids.size)throw Error('Choose at least one medicine.');
      if(step===1){
        draft.to=draft.channel==='Email'?draft.to:cleanPhone(draft.to);
        if(!(draft.channel==='Email'?emailPattern:phonePattern).test(draft.to))throw Error(draft.channel==='Email'?'Enter a valid email address.':'Include a country code, starting with +.');
      }
      if(step<2){step++;render(1);return}
      const body=encodeURIComponent(message()),to=draft.to;
      const url=draft.channel==='Email'?'mailto:'+encodeURIComponent(to)+'?subject='+encodeURIComponent('Medicines for '+draft.personName)+'&body='+body:draft.channel==='SMS'?'sms:'+to+(/iPhone|iPad|iPod/.test(navigator.userAgent)?'&':'?')+'body='+body:'https://wa.me/'+to.slice(1)+'?text='+body;
      if(draft.channel==='WhatsApp')window.open(url,'_blank','noopener,noreferrer');else location.href=url;
    });
    if(step){
      const previous=document.createElement('button');previous.type='button';previous.textContent='Previous';
      previous.onclick=()=>{capture();step--;render(-1)};$('#buttons').prepend(previous);
    }
    if(step===0){
      $('#fields [data-action=selectAll]').onclick=()=>form.querySelectorAll('[name=pick]').forEach(c=>c.checked=true);
      $('#fields [data-action=clearSelection]').onclick=()=>form.querySelectorAll('[name=pick]').forEach(c=>c.checked=false);
    }
    if(step===1){
      form.elements.channel.onchange=()=>{capture();draft.recipient='';draft.to='';render(0)};
      form.elements.recipient.onchange=()=>{const c=contacts().find(c=>c.id===form.elements.recipient.value);form.elements.to.value=c?.[form.elements.channel.value==='Email'?'email':'phone']||''};
      form.elements.to.oninput=()=>form.elements.recipient.value='';
    }
    if(direction&&!reduceMotion.matches)$('#fields .wizard-panel').animate([{opacity:0,transform:'translateX('+direction*32+'px)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'});
  }
  render();
}
actions.share=openShareWizard;

// View preferences belong to this browser. Cabinet records retain their saved order.
const listTools=document.createElement('div');
listTools.className='list-tools';
listTools.innerHTML='<label>Sort medicines<select id="medicineSort"><option value="saved">Saved order</option><option value="az">Name A–Z</option></select></label><span id="medicineCount" role="status"></span>';
$('#meds').before(listTools);
$('#medicineSort').value=localStorage.getItem('pharmatabs_medicine_sort')==='az'?'az':'saved';
$('#medicineSort').onchange=e=>{localStorage.setItem('pharmatabs_medicine_sort',e.target.value);renderList();updateCount()};
function updateCount(){
  const total=person()?.tablets.length||0,shown=$('#meds').querySelectorAll('.med').length;
  $('#medicineCount').textContent=shown===total?total+' medicines':shown+' of '+total+' medicines';
}
$('#search').addEventListener('input',updateCount);
function detailTools(){
  updateCount();
  const m=medicine(),p=person();if(!m||!p)return;
  const index=orderedMedicines().findIndex(x=>x.id===m.id);
  const toolbar=document.createElement('div');toolbar.className='detail-tools';
  toolbar.innerHTML='<div class="medicine-pager"><button type="button" data-action="previousMedicine" '+(index===0?'disabled':'')+'>Previous</button><span>'+(index+1)+' of '+p.tablets.length+'</span><button type="button" data-action="nextMedicine" '+(index===p.tablets.length-1?'disabled':'')+'>Next</button></div><div class="tools">'+action('copyMedicine','Copy details')+action('shareMedicine','Send this medicine')+'</div>';
  $('#record').append(toolbar);
}
function browseMedicine(offset){
  const list=orderedMedicines(),index=list.findIndex(m=>m.id===selected);
  if(!list[index+offset])return;
  selected=list[index+offset].id;go('detail');
}
actions.previousMedicine=()=>browseMedicine(-1);actions.nextMedicine=()=>browseMedicine(1);
actions.copyMedicine=async()=>{
  const m=medicine();if(!m)return;
  const text=[m.name,...[['Purpose',m.why],['Directions',m.how],['Notes',m.note]].filter(([,value])=>value).map(([label,value])=>label+'\n'+value)].join('\n\n');
  try{await navigator.clipboard.writeText(text);notice('Medicine details copied')}
  catch{dialog('Copy medicine details','<label>Copy this text<textarea readonly rows="9">'+esc(text)+'</textarea></label>')}
};
actions.shareMedicine=()=>{
  const m=medicine();if(!m)return;openShareWizard();
  const checkbox=Array.from(form.querySelectorAll('[name=pick]')).find(x=>x.value===m.id);
  if(checkbox)checkbox.checked=true;
};
document.addEventListener('cabinet-render',detailTools);
renderList();detailTools();
