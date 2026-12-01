'use strict';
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
