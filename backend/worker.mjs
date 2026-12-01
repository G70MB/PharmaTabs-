// One private cabinet per deployment. Writes use compare-and-swap inside SQLite.
const headers = {
  'Access-Control-Allow-Origin':'*',
  'Access-Control-Allow-Methods':'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers':'Authorization, Content-Type, X-Admin',
  'Cache-Control':'no-store'
};
function reply(value,status=200){return Response.json(value,{status,headers})}
async function equal(a,b){
  if(!a||!b)return false;
  const hash=s=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
  const [left,right]=await Promise.all([hash(a),hash(b)]);
  const x=new Uint8Array(left),y=new Uint8Array(right);let diff=0;
  for(let i=0;i<x.length;i++)diff|=x[i]^y[i];
  return diff===0;
}
export default {async fetch(req,env){
  if(new URL(req.url).pathname!=='/cabinet')return reply({},404);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(!env.PAIRING_KEY || !env.ADMIN_PASSWORD)return reply({},503);
  if(!await equal(req.headers.get('Authorization'),'Bearer '+env.PAIRING_KEY))return reply({},403);
  if(req.method==='GET')return env.CABINET.getByName('family').fetch(req);
  if(!['PUT','POST'].includes(req.method))return reply({},405);
  if(!await equal(req.headers.get('X-Admin'),env.ADMIN_PASSWORD))return reply({},403);
  if(req.method==='POST')return reply({ok:true});
  return env.CABINET.getByName('family').fetch(req);
}};
export class Cabinet{
  constructor(ctx){this.sql=ctx.storage.sql;this.sql.exec('CREATE TABLE IF NOT EXISTS cabinet (id INTEGER PRIMARY KEY, rev INTEGER, data TEXT)');}
  async fetch(req){
    if(req.method==='GET'){const [row]=this.sql.exec('SELECT rev,data FROM cabinet WHERE id=1').toArray();return reply(row?{rev:row.rev,data:JSON.parse(row.data)}:{rev:0,data:null})}
    const raw=await req.text();if(new TextEncoder().encode(raw).length>1600000)return reply({},413);
    let body;try{body=JSON.parse(raw)}catch{return reply({},400)}
    if(!Number.isSafeInteger(body?.rev)||body.rev<0||body.data?.version!==2||!Array.isArray(body.data.tabs)||!Array.isArray(body.data.contacts))return reply({},400);
    const data=JSON.stringify(body.data);
    const update=body.rev===0?this.sql.exec('INSERT OR IGNORE INTO cabinet VALUES(1,1,?)',data):this.sql.exec('UPDATE cabinet SET rev=rev+1,data=? WHERE id=1 AND rev=?',data,body.rev);
    return update.rowsWritten===1?reply({rev:body.rev+1}):reply({},409);
  }
}
