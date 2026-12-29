#!/usr/bin/env node
// موصّل الحكيم: يشغّل اشتراك ChatGPT بتاعك من داخل منصة «حكيم القانون» على نفس الكمبيوتر.
// يستعمل الدخول الرسمي Sign in with ChatGPT للبرامج مفتوحة المصدر التي تعمل على جهاز المستخدم:
//   https://developers.openai.com/siwc/token-sharing-open-source
// كلمة السر لا تمر من هنا أبدًا، والدخول يتم في صفحة OpenAI. بيانات الدخول تبقى في ملف على جهازك وحده.
// التشغيل: node omda-connect.mjs        الرخصة: MIT
import http from'node:http';import{randomBytes,createHash,randomUUID,createPublicKey,verify}from'node:crypto';import{readFile,writeFile,mkdir,rm}from'node:fs/promises';import{homedir}from'node:os';import{join}from'node:path';
const AUTH=process.env.OMDA_AUTH||'https://auth.openai.com',API=process.env.OMDA_API||'https://api.openai.com/v1',PORT=+process.env.OMDA_PORT||8765,BACK=+process.env.OMDA_BACK||1455;
const SITES=new Set((process.env.OMDA_SITES||'https://hakimalqanoon.vercel.app,https://omdaqanoon.vercel.app').split(',')),SCOPE='openid profile email offline_access resource.invoke chatgpt.tokens.use.direct',NAME='Hakim Alqanoon Connect';
const DIR=process.env.OMDA_DIR||join(homedir(),'.omda'),FILE=join(DIR,'chatgpt.json'),b64=b=>Buffer.from(b).toString('base64url');
let S={};try{S=JSON.parse(await readFile(FILE,'utf8'))}catch{}S.host=S.host||'urn:uuid:'+randomUUID();
const keep=async()=>{await mkdir(DIR,{recursive:true,mode:0o700});await writeFile(FILE,JSON.stringify(S),{mode:0o600})};await keep();
const form=o=>new URLSearchParams(Object.entries(o).filter(x=>x[1]!=null)),token=async o=>{const r=await fetch(AUTH+'/api/accounts/oauth/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:form(o)}),j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||'token'),{status:r.status});return j};
/** يتأكد أن بطاقة الهوية من OpenAI فعلًا ولهذا الدخول بعينه. */
async function identity(t,aud,nonce){const[h,p,s]=t.split('.'),H=JSON.parse(Buffer.from(h,'base64url')),P=JSON.parse(Buffer.from(p,'base64url')),k=(await(await fetch(AUTH+'/.well-known/jwks.json')).json()).keys.find(k=>k.kid===H.kid);
  const ok=k&&verify(H.alg==='ES256'?'sha256':'RSA-SHA256',Buffer.from(h+'.'+p),{key:createPublicKey({key:k,format:'jwk'}),...(H.alg==='ES256'?{dsaEncoding:'ieee-p1363'}:{})},Buffer.from(s,'base64url'));
  if(!ok||P.iss!==AUTH||![].concat(P.aud).includes(aud)||P.exp*1000<Date.now()||nonce&&P.nonce!==nonce)throw new Error('id_token');return P}
let trip=null,door=null;
/** يجهز رابط الدخول ويفتح مستمعًا محليًا للعودة. */
async function start(fresh){const v=b64(randomBytes(48)),st=b64(randomBytes(24)),n=b64(randomBytes(24)),back=`http://127.0.0.1:${BACK}/auth/callback`,first=fresh||!S.client;trip={v,st,n,back,client:first?null:S.client};
  door?.close();door=http.createServer(async(q,r)=>{const u=new URL(q.url,back);if(u.pathname!=='/auth/callback'){r.writeHead(404).end();return}const say=(t,c=200)=>r.writeHead(c,{'content-type':'text/html; charset=utf-8'}).end(`<!doctype html><html lang="ar" dir="rtl"><meta name="viewport" content="width=device-width"><body style="font:20px system-ui;padding:12vh 8vw;background:#063B36;color:#fff">${t}`);
    try{const g=k=>u.searchParams.get(k);if(!trip||g('state')!==trip.st)throw new Error('state');if(g('error'))throw new Error(g('error'));const id=g('client_id')||trip.client;if(!id||trip.client&&id!==trip.client)throw new Error('client');
      const j=await token({grant_type:'authorization_code',client_id:id,code:g('code'),code_verifier:trip.v,redirect_uri:trip.back,resource:API}),P=await identity(j.id_token,id,trip.n),sc=(j.scope||g('scope')||'').split(' ');
      S={host:S.host,client:id,who:P.email||P.name||'ChatGPT',sub:P.sub,access:j.access_token,refresh:j.refresh_token,until:Date.now()+(j.expires_in||3600)*1000,plan:sc.includes('chatgpt.tokens.use.direct')};await keep();trip=null;say(S.plan?'تم الدخول. ارجع لصفحة الحكيم.':'تم الدخول، لكن لازم توافق على «Use your ChatGPT plan» عشان المنصة تستعمل اشتراكك. جرّب تاني.')}
    catch(e){say('الدخول ما اكتملش. ارجع لصفحة الحكيم وجرّب تاني.',400)}setTimeout(()=>{door?.close();door=null},500)});
  await new Promise((ok,no)=>door.once('error',no).listen(BACK,'127.0.0.1',ok));
  return AUTH+'/api/accounts/authorize?'+form({client_id:first?'dynamic_agent_client':S.client,agent_name_hint:first?NAME:null,ext_agent_host_id:S.host,response_type:'code',redirect_uri:back,scope:SCOPE,resource:API,state:st,nonce:n,code_challenge_method:'S256',code_challenge:b64(createHash('sha256').update(v).digest())})}
let turning=null;
async function access(){if(!S.access)throw Object.assign(new Error('سجّل الدخول الأول'),{status:401});if(S.until-Date.now()>60000)return S.access;
  turning=turning||(async()=>{try{const j=await token({grant_type:'refresh_token',client_id:S.client,refresh_token:S.refresh,resource:API});S.access=j.access_token;S.refresh=j.refresh_token||S.refresh;S.until=Date.now()+(j.expires_in||3600)*1000;await keep()}catch(e){delete S.access;await keep();throw Object.assign(e,{status:401})}finally{turning=null}})();await turning;return S.access}
/** يحوّل صيغة المنصة إلى صيغة Responses ثم يعيد الرد متدفقًا كما تنتظره المنصة. */
async function chat(b,q,r,H){const part=c=>typeof c==='string'?c:(c||[]).map(x=>x.text||'').join('\n'),sys=b.messages.filter(m=>m.role==='system').map(m=>part(m.content)).join('\n\n');
  const input=[];for(const m of b.messages){if(m.role==='system')continue;if(m.role==='tool'){input.push({type:'function_call_output',call_id:m.tool_call_id,output:part(m.content)});continue}if(part(m.content))input.push({role:m.role,content:part(m.content)});for(const t of m.tool_calls||[])input.push({type:'function_call',call_id:t.id,name:t.function.name,arguments:t.function.arguments})}
  const ctl=new AbortController;r.on('close',()=>ctl.abort());
  const x=await fetch(API+'/responses',{method:'POST',signal:ctl.signal,headers:{'content-type':'application/json',authorization:'Bearer '+await access()},body:JSON.stringify({model:b.model,instructions:sys||'أجب بالعربية.',input,store:false,stream:true,...(b.reasoning_effort?{reasoning:{effort:b.reasoning_effort}}:{}),...(b.tools?{tools:b.tools.map(t=>({type:'function',...t.function})),tool_choice:b.tool_choice||'auto'}:{})})});
  if(!x.ok){r.writeHead(x.status,{...H,'content-type':'application/json',...(x.headers.get('retry-after')?{'retry-after':x.headers.get('retry-after')}:{})}).end((await x.text()).slice(0,600));return}
  r.writeHead(200,{...H,'content-type':'text/event-stream','cache-control':'no-store'});const out=(d,f=null)=>r.write('data: '+JSON.stringify({model:b.model,choices:[{index:0,delta:d,finish_reason:f}]})+'\n\n');let buf='',n=0,end=false;const dec=new TextDecoder;
  for await(const c of x.body){buf+=dec.decode(c,{stream:true});let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!l.startsWith('data:'))continue;let e;try{e=JSON.parse(l.slice(5))}catch{continue}
    if(e.type==='response.output_text.delta')out({content:e.delta});else if(e.type==='response.output_item.done'&&e.item?.type==='function_call')out({tool_calls:[{index:n++,id:e.item.call_id,type:'function',function:{name:e.item.name,arguments:e.item.arguments}}]});
    else if(e.type==='response.completed'){out({},n?'tool_calls':'stop');end=true}else if(e.type==='response.failed'||e.type==='error'){r.write('data: '+JSON.stringify({error:{message:e.response?.error?.message||e.message||'failed'}})+'\n\n');end=true}}}
  if(!end)out({},'length');r.end('data: [DONE]\n\n')}
http.createServer(async(q,r)=>{const o=q.headers.origin||'',good=SITES.has(o),H=good?{'access-control-allow-origin':o,'access-control-allow-headers':'authorization, content-type','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-private-network':'true',vary:'origin'}:{};
  const send=(c,j)=>r.writeHead(c,{...H,'content-type':'application/json'}).end(JSON.stringify(j));if(!good)return send(403,{error:{message:'origin'}});if(q.method==='OPTIONS')return r.writeHead(204,H).end();
  try{const p=new URL(q.url,'http://x').pathname,post=q.method==='POST';if(p==='/state')return send(200,{ok:true,in:!!(S.access&&S.plan),who:S.who||null,noPlan:!!(S.access&&!S.plan)});
    if(p==='/login'&&post)return send(200,{url:await start(new URL(q.url,'http://x').searchParams.has('new'))});if(p==='/logout'&&post){S={host:S.host,client:S.client};await keep();return send(200,{ok:true})}
    if(p==='/v1/models'){const x=await fetch(API+'/models',{headers:{authorization:'Bearer '+await access()}}),j=await x.json();return send(x.status,{data:(j.data||j.models||[]).filter(m=>!m.visibility||m.visibility==='list').map(m=>({id:m.id||m.slug,created:m.created||0}))})}
    if(p==='/v1/chat/completions'&&post){let t='';for await(const c of q){t+=c;if(t.length>4e6)return send(413,{error:{message:'too large'}})}return await chat(JSON.parse(t),q,r,H)}send(404,{error:{message:'not found'}})}
  catch(e){if(!r.headersSent)send(e.status||502,{error:{message:String(e.message||e)}});else r.end()}}).listen(PORT,'127.0.0.1',()=>console.log(`موصّل الحكيم شغال. سيب الشاشة دي مفتوحة، وافتح ${[...SITES][0]} على نفس الكمبيوتر، ومن الإعدادات اختار ChatGPT.`)).on('error',e=>{console.error(e.code==='EADDRINUSE'?'الموصّل شغال بالفعل في شاشة تانية.':e.message);process.exit(1)});
