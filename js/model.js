'use strict';
const Model = (() => {
  const names = ['Creon 25000','Creon 10000','Panlipase 25000','Panlipase','Enzar Forte','Finax','Antoxipan','Antoxid','Dobisil 500 mg','Me 12'];
  const uses = [
    ...Array(4).fill('Helps digest food when the pancreas makes too few digestive enzymes.'),
    'Contains digestive enzymes used for certain digestion problems.',
    'If your pack says finasteride 1 mg, this medicine is used for male pattern hair loss.',
    'A supplement containing antioxidants and methionine. Record the reason your clinician recommended it.',
    'An antioxidant nutritional supplement. Record the reason your clinician recommended it.',
    'Confirm the exact brand spelling and ingredients on the pack before adding its purpose.',
    'Several products have similar names. Check the full name and ingredients on your pack.'
  ];
  const uid = () => crypto.randomUUID();
  const seed = () => ({version:2,tabs:[{id:'mahesh',name:'Mahesh',tablets:names.map((name,i) => ({
    id:'sample-'+i,name,img:'',note:'',
    why:uses[i],
    how:i<2?'Take with a meal or snack as directed on your prescription.':''
  }))}],contacts:[]});
  function clean(raw) {
    function check(ok){if(!ok)throw Error('This file contains invalid or unsupported records.');}
    function string(v,limit,required=false){
      check(typeof v==='string' && v.length<=limit && (!required || v.trim()));
      return v;
    }
    function rows(items,convert){
      check(Array.isArray(items));const ids=new Set();
      return items.map(item=>{
        check(item && typeof item==='object' && /^[\w-]{1,100}$/.test(string(item.id,100,true)) && !ids.has(item.id));
        ids.add(item.id);return {id:item.id,name:string(item.name,500,true),...convert(item)};
      });
    }
    check(raw && (!raw.version || raw.version===2));
    const tabs=rows(raw.tabs,p=>({tablets:rows(p.tablets,m=>{
      const img=string(m.img??'',1300000);
      check(!img || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img));
      return {why:string(m.why??'',20000),how:string(m.how??'',20000),note:string(m.note??'',20000),img};
    })}));
    if(!raw.version && tabs[0]?.name==='Home')tabs[0].name='Mahesh';
    return {version:2,tabs,contacts:rows(raw.contacts??[],c=>({email:string(c.email??'',320),phone:string(c.phone??'',50)}))};
  }
  return {uid,seed,clean};
})();
