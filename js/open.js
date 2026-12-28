// النسخة المستقلة: تعطي الصفحة ما كانت تأخذه من Claude (نموذج، حفظ، تنزيل، إملاء) من نماذج وأدوات مفتوحة المصدر.
// تُحمَّل خارج claude.ai فقط. الواجهة نفسها لا تعرف الفرق: كلاهما window.claude.use(اسم).
import{CFG,MODELS,TEAM,FREE}from'./config.js';
import{idb,vault}from'./vault.js';
const wait=(ms,s)=>new Promise((r,j)=>{const t=setTimeout(r,ms);s?.addEventListener('abort',()=>{clearTimeout(t);j(err('cancelled'))},{once:true})});
const err=(code,text,cause)=>Object.assign(new Error(code),{code,text,cause});
const clip=(t,n)=>t.length>n?t.slice(0,n)+' …':t;
const mem=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('mantouq:'+k)||'null');localStorage.setItem('mantouq:'+k,JSON.stringify(v))}catch{}return null};
const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(9)),b=>'abcdefghijklmnopqrstuvwxyz0123456789'[b%36]).join('');

/* ——— اختيار النموذج وحدوده ——— */
const used={},rest=mem('rest')||{},plain=mem('plain')||{};
let road=mem('road')||'direct';
const own=()=>{const c=mem('engine');return c?.base&&c?.model?c:null};
const freeAt=m=>{const now=Date.now(),L=(used[m]=(used[m]||[]).filter(t=>now-t<61000));return Math.max(rest[m]||0,L.length<CFG.rpm?0:L[0]+61000)};
/** أول نموذج متاح في قائمة الوكيل، أو انتظار الأقرب. */
async function pick(role,{signal,step,skip=new Set}={}){
  const L=TEAM[role].filter(m=>!skip.has(m));if(!L.length)throw err('upstream_error');
  for(;;){const now=Date.now(),m=L.find(m=>freeAt(m)<=now);if(m)return m;
    const t=Math.min(...L.map(freeAt))-now;if(t>95000)throw err('need_engine');step?.('أنتظر دور النموذج',`${Math.ceil(t/1000)} ثانية`);await wait(t+150,signal)}
}
/** يدمج الرسائل المتتالية من الطرف نفسه، فبعض النماذج يرفضها. */
const fold=ms=>{const o=[];for(const m of ms){const l=o.at(-1);if(l&&l.role===m.role&&typeof l.content==='string'&&typeof m.content==='string'&&!l.tool_calls&&!m.tool_calls&&m.role!=='tool')l.content+='\n\n'+m.content;else o.push({...m})}return o};
const bare=t=>t.replace(/<think>[\s\S]*?(<\/think>|$)/g,'').replace(/^[\s\S]*?<\/think>/,'').trimStart();

/** طلب واحد لنموذج واحد مع قراءة الرد متدفقًا. */
async function once(m,body,{signal,onText}={}){
  const mine=typeof m==='object',cfg=mine?m:null,id=mine?m.model:MODELS[m].id;
  const send=async(extra)=>{
    const url=mine?m.base.replace(/\/$/,'')+'/chat/completions':(road==='direct'?CFG.ai:CFG.proxy)+'/chat/completions';
    if(!mine)(used[m]=used[m]||[]).push(Date.now());
    const ctl=new AbortController,stop=()=>ctl.abort();signal?.addEventListener('abort',stop,{once:true});const slow=setTimeout(stop,120000);
    try{return[await fetch(url,{method:'POST',signal:ctl.signal,headers:{'content-type':'application/json',...(cfg?.key?{authorization:'Bearer '+cfg.key}:{})},body:JSON.stringify({model:id,stream:true,temperature:.2,max_tokens:4000,...body,...extra})}),()=>{clearTimeout(slow);signal?.removeEventListener('abort',stop)}]}
    catch(e){clearTimeout(slow);if(signal?.aborted)throw err('cancelled');throw e}};
  const soft=mine||plain[m]||body.reasoning_effort?{}:{reasoning_effort:'low'};
  let r,done;
  try{[r,done]=await send(soft)}
  catch(e){if(e.code==='cancelled')throw e;if(!mine&&road==='direct'&&e instanceof TypeError){road='proxy';mem('road','proxy');[r,done]=await send(soft)}else throw err('upstream_error',null,e)}
  if((r.status===400||r.status===422)&&soft.reasoning_effort){done();plain[m]=1;mem('plain',plain);[r,done]=await send({})}
  if(!r.ok){done();const t=await r.text().catch(()=>'');if(!mine){const s=+r.headers.get('retry-after')||0;rest[m]=Date.now()+(r.status===429?(s||35)*1000:r.status>=500?120000:r.status===404?36e5:0);if(s>3600)mem('rest',Object.fromEntries(Object.entries(rest).filter(([,t])=>t>Date.now()+36e5)))}
    throw Object.assign(err(r.status===429?'rate_limited':r.status===413||/too long/i.test(t)&&mine?'prompt_too_large':r.status===401||r.status===403?'bad_key':'upstream_error',clip(t,300)),{status:r.status})}
  const rd=r.body.getReader(),dec=new TextDecoder;let buf='',text='',fin=null;const calls=[];
  const eat=j=>{const c=j.choices?.[0];if(!c)return;const d=c.delta||c.message||{};if(d.content){text+=d.content;const v=bare(text);if(v)onText?.({text:v,delta:d.content})}
    for(const[i,t]of(d.tool_calls||[]).entries()){const k=t.index??i,x=calls[k]=calls[k]||{name:'',args:''};if(t.function?.name)x.name=t.function.name;if(t.function?.arguments)x.args+=typeof t.function.arguments==='string'?t.function.arguments:JSON.stringify(t.function.arguments)}if(c.finish_reason)fin=c.finish_reason};
  try{for(;;){const{done:end,value}=await rd.read();if(value)buf+=dec.decode(value,{stream:true});let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);if(l.startsWith('data:')){const s=l.slice(5).trim();if(s&&s!=='[DONE]'){let j;try{j=JSON.parse(s)}catch{continue}if(j.error)throw err('upstream_error',j.error.message);eat(j)}}}if(end)break}if(buf.trim().startsWith('{'))try{eat(JSON.parse(buf))}catch{}}
  catch(e){if(signal?.aborted)throw err('cancelled',bare(text));if(e.code)throw e;if(!text)throw err('upstream_error',null,e);fin='length'}finally{done()}
  return{text:bare(text),calls:calls.filter(c=>c?.name),fin,model:mine?(m.name||m.model):MODELS[m].n};
}
/** يجرب نماذج الوكيل بالترتيب حتى ينجح واحد. */
async function run(role,body,o={}){
  const skip=new Set,c=own(),mine=c&&(role!=='see'||c.eye)?c:null;let last,own1;
  if(mine)for(let i=0;i<2;i++)try{const r=await once(mine,body,o);if(r.text||r.calls.length)return r;own1=err('empty_completion');break}
    catch(e){if(e.code==='cancelled')throw e;own1=e;if(e.code!=='rate_limited'||i)break;o.step?.('أنتظر دوري عند الخدمة','20 ثانية');await wait(20000,o.signal)}
  if(own1)o.step?.('النموذج الخاص لم يرد','أجرب غيره');
  for(let i=0;i<9;i++){let m;try{m=await pick(role,{...o,skip})}catch(e){if(e.code==='cancelled')throw e;throw own1||(last&&last.code!=='rate_limited'&&skip.size>=TEAM[role].length?last:err('need_engine'))}
    try{const r=await once(m,body,o);if(r.text||r.calls.length)return r;last=err('empty_completion');if(o.short&&body.reasoning_effort!=='none'){body={...body,reasoning_effort:'none'};continue}}
    catch(e){if(e.code==='cancelled')throw e;last=e;if(e.code==='prompt_too_large')throw e;if(e.code==='rate_limited'&&o.short&&i<2)continue}
    skip.add(m)}
  throw own1||last||err('upstream_error');
}
/** إكمال الرد إن انقطع لبلوغ حد الطول. */
async function full(role,messages,o={}){
  let text='',r;for(let i=0;i<5;i++){const base=text;r=await run(role,{messages:i?fold([...messages,{role:'assistant',content:text},{role:'user',content:'أكمل من آخر حرف كتبته مباشرة، بلا إعادة ولا مقدمة.'}]):messages,...(o.short?{max_tokens:own()?3000:500,temperature:role==='chat'?.5:role==='quick'?.2:.1,...(own()?{}:{reasoning_effort:'none'})}:{})},{...o,onText:o.onText&&(x=>o.onText({text:base+x.text,delta:x.delta}))});text=base+r.text;if(r.fin!=='length'||o.short)break}
  return{text,truncated:r.fin==='length',model:r.model}}

/* ——— الوكلاء ——— */
const toolDefs=T=>T.map(t=>({type:'function',function:{name:t.name,description:t.description,parameters:t.inputSchema}}));
async function gather(role,msgs,tools,rounds,note,o){
  const T=Object.fromEntries(tools.map(t=>[t.name,t])),got=[],did=new Set;let ms=fold([...msgs,{role:'user',content:note}]);
  for(let i=0;i<rounds;i++){
    let r;try{r=await run(role,{messages:ms,tools:toolDefs(tools),tool_choice:'auto',max_tokens:1500},o)}catch(e){if(e.code==='cancelled'||!i&&!got.length&&e.code==='prompt_too_large')throw e;break}
    o.step?.(role==='reverse'?'الباحث العكسي':'الباحث',r.model);
    if(!r.calls.length)break;const calls=r.calls.slice(0,6).map(c=>({...c,id:rid()}));
    ms.push({role:'assistant',content:r.text||'',tool_calls:calls.map(c=>({id:c.id,type:'function',function:{name:c.name,arguments:c.args||'{}'}}))});
    const out=await Promise.all(calls.map(async c=>{const k=c.name+c.args;if(did.has(k))return{note:'طلبت هذا من قبل.'};did.add(k);let a;try{a=JSON.parse(c.args||'{}')}catch{return{note:'صيغة الطلب غير صحيحة.'}}if(!T[c.name])return{note:'أداة غير معروفة.'};try{const x=await T[c.name].execute(a);got.push(x);return x}catch(e){return{note:'تعذر التنفيذ.'}}}));
    out.forEach((x,j)=>ms.push({role:'tool',tool_call_id:calls[j].id,content:clip(JSON.stringify(x),14000)}));
  }
  return got}
/** نصوص بلا تكرار، حسب رمزها. */
const evidence=(got,cap=52000)=>{const M=new Map;const walk=x=>{if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object'){if(x.id&&x.text)(!M.has(x.id)||M.get(x.id).text.length<x.text.length)&&M.set(x.id,x);else if(x.results)walk(x.results);else M.set('_'+M.size,x)}};got.forEach(walk);let s='';for(const v of M.values()){const j=JSON.stringify(v);if(s.length+j.length>cap)break;s+=j+'\n'}return s};
async function ask(input,{tools,modelTier,signal,onText}={}){
  const step=sample.step,o={signal,step},deep=modelTier==='complex';
  let msgs=typeof input==='string'?[{role:'user',content:input}]:input.map(m=>({role:m.role,content:m.content}));
  if(msgs.length>1&&msgs[0].role==='user')msgs[0].role='system';msgs=fold(msgs);
  if(!tools?.length)return full('write',msgs,{...o,onText});
  const got=await gather('research',msgs,tools,deep?4:2,'أنت الآن «الباحث». لا تكتب الإجابة. استدعِ الأدوات لتجمع كل نص يلزم للسؤال: المادة نفسها كاملة، وما عدّلها أو ألغاها، وأقرب الأحكام التي طبقتها. وإن كان السؤال عن دعوى أو طعن فاقرأ المادة التي تحدد المحكمة المختصة (في مجلس الدولة: المواد 10 و13 و14 و15 من القانون 47/1972). اطلب عدة أدوات معًا. حين تكتفي اكتب كلمة: كفى.',o);
  if(deep)got.push(...await gather('reverse',msgs,tools,2,'أنت الآن «الباحث العكسي». افترض أن الرأي المتوقع خطأ، وابحث بالأدوات عما يهدمه: نص خاص يقيّد العام، استثناء، تعديل أو إلغاء لاحق، حكم مخالف، ميعاد سقوط، أو عدم اختصاص.\nما وُجد حتى الآن:\n'+clip(evidence(got,9000),9000),o));
  const ev=evidence(got,deep?90000:46000),last=msgs.at(-1),body=[...msgs.slice(0,-1),{role:'user',content:last.content+(ev?'\n\nنصوص إضافية جمعها الباحث من القاعدة:\n'+ev:'')+'\n\nاكتب الإجابة الآن بالصيغة المحددة في أول الرسالة وحدها، سطرًا سطرًا، دون أي مقدمة. كل سطر «سند» ينتهي برمز نص من النصوص المعروضة عليك مثل [u123]، ولا تستعمل رمزًا لم يُعرض عليك.'}];
  let r=await full('write',body,{...o,onText});step?.('الكاتب',r.model);
  if(deep&&!/^\s*مستند\s*:/m.test(r.text)){
    try{const c=await run('review',{messages:fold([...msgs.slice(0,1),{role:'user',content:`أنت «المراجع». هذه إجابة كتبها زميلك عن السؤال:\n${clip(last.content,3000)}\n\nالنصوص المتاحة:\n${clip(ev,30000)}\n\nالإجابة:\n${r.text}\n\nافحصها جملة جملة: هل النص المشار إليه يقول ذلك فعلًا؟ هل أُغفل استثناء أو تعديل ظاهر في النصوص؟ هل الخلاصة أقوى من سندها؟ إن كانت سليمة فاكتب كلمة واحدة: سليم. وإلا فاكتب الأخطاء فقط، كل خطأ في سطر مع تصحيحه.`}]),max_tokens:1500},o);step?.('المراجع',c.model);
      if(!/^\W*سليم/.test(c.text)&&c.text.length>12){const v=await full('write',fold([...body,{role:'assistant',content:r.text},{role:'user',content:'راجع زميلك الإجابة وكتب:\n'+clip(c.text,4000)+'\n\nأعد كتابة الإجابة كاملة بالصيغة نفسها بعد تصحيح ما يصح من ملاحظاته. لا تذكر المراجعة.'}]),{...o,onText});if(/رأي\s*:/.test(v.text))r=v}
    }catch(e){if(e.code==='cancelled')throw e}}
  return r}
async function see(input,{images,signal}){
  const url=b=>new Promise((r,j)=>{const f=new FileReader;f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(b)});
  return full('see',[{role:'user',content:[{type:'text',text:String(input)},...await Promise.all(Array.from(images,async b=>({type:'image_url',image_url:{url:await url(b)}})))]}],{signal,step:sample.step})}

/* ——— البحث خارج القاعدة: ما جمعه البرنامج اليومي، ثم مواقع التشريعات مباشرة ——— */
const head={apikey:CFG.key};
export const rest_=(p,o={})=>fetch(CFG.api+'/rest/v1/'+p,{...o,headers:{...head,'content-type':'application/json',...o.headers}}).then(async r=>{if(!r.ok)throw err('upstream_error',await r.text());return r.status===204?null:r.json()});
export async function find(q,signal){
  const a=rest_('rpc/search_texts',{method:'POST',signal,body:JSON.stringify({q,n:5})}).catch(()=>[]);
  const b=fetch(CFG.api+'/functions/v1/find?q='+encodeURIComponent(q),{signal,headers:head}).then(r=>r.ok?r.json():[]).catch(()=>[]);
  const s=new Set;return(await Promise.all([a,b])).flat().filter(x=>x?.url&&!s.has(x.url)&&s.add(x.url))}
async function web(input,{signal}){
  const t=String(input),L=[...new Set([...t.matchAll(/(?:رقم )?(\d{1,4}) لسنة (\d{4})/g)].map(m=>`القانون رقم ${m[1]} لسنة ${m[2]}`))].slice(0,4),Q=t.match(/«([\s\S]+?)»/);
  const q=Q?[Q[1].replace(/\s+/g,' ').split(' ').slice(0,12).join(' ')]:L.length?L:[...t.matchAll(/^- (.+)$/gm)].slice(0,3).map(m=>clip(m[1],70));
  sample.step?.('أبحث في مواقع التشريعات',`${q.length} عمليات`);
  const seen=new Set,R=(await Promise.all(q.map(x=>find(x,signal)))).flat().filter(x=>!seen.has(x.url)&&seen.add(x.url)).slice(0,14);
  if(!R.length)return{text:'لم أجد جديدًا موثقًا في المواقع التي أستطيع البحث فيها.',sources:[]};
  const r=await full('research',[{role:'user',content:t.replace('ابحث في الويب الآن.','').replace('ابحث في الويب بحثًا عكسيًا','حدد')+`\n\nهذه نتائج البحث، وهي المصدر الوحيد. لا تستعمل ما عداها، ولا تنسب إليها ما ليس فيها:\n${R.map((x,i)=>`[${i+1}] ${x.title} | ${x.date||''} | ${clip(String(x.snippet||x.text||''),600)}`).join('\n')}\n\nفي آخر كل سطر اكتب رقم النتيجة بين قوسين مربعين.`}],{signal,step:sample.step});
  const n=new Set([...r.text.matchAll(/\[(\d+)\]/g)].map(m=>+m[1]));return{text:r.text.replace(/\s*\[\d+(?:[،,]\s*\d+)*\]/g,''),sources:R.filter((_,i)=>n.has(i+1)).map(x=>({url:x.url,title:x.title}))}}

export const sample=(input,o={})=>o.role?full(o.role,fold(input.map((m,i)=>({role:!i&&input.length>1?'system':m.role,content:m.content}))),{signal:o.signal,onText:o.onText,step:sample.step,short:1}):o.images?see(input,o):o.webSearch?web(input,o):ask(input,o);
sample.limits=async()=>({tools:{maxCount:16},webSearch:{maxSearches:4},images:{maxCount:2,mediaTypes:['image/jpeg','image/png']},maxPromptBytes:1500000});
sample.open=true;sample.step=null;
/** يفحص نموذجًا خاصًا قبل حفظه. */
sample.test=async c=>{const r=await once(c,{messages:[{role:'user',content:'اكتب كلمة واحدة: جاهز'}],max_tokens:300});if(!r.text)throw err('empty_completion');return r.text};
sample.own=own;sample.setOwn=c=>{try{c?localStorage.setItem('mantouq:engine',JSON.stringify(c)):localStorage.removeItem('mantouq:engine')}catch{}};
sample.free=FREE;sample.team=TEAM;sample.models=MODELS;

/* ——— الإملاء: تسجيل ثم Whisper ——— */
const dictation=()=>{if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return null;let F=()=>{},S=()=>{},rec=null;
  return{onFinal:f=>F=f,onPartial(){},onState:f=>S=f,stop(){rec?.state==='recording'&&rec.stop()},
    async start(){const st=await navigator.mediaDevices.getUserMedia({audio:true}).catch(e=>{throw err(e.name==='NotAllowedError'?'not_granted':'upstream_error')});const bits=[];rec=new MediaRecorder(st);rec.ondataavailable=e=>e.data.size&&bits.push(e.data);
      rec.onstop=async()=>{st.getTracks().forEach(t=>t.stop());S({state:'idle'});const b=new Blob(bits,{type:rec.mimeType}),f=new FormData;f.append('file',b,'voice.'+(/mp4/.test(b.type)?'mp4':/ogg/.test(b.type)?'ogg':'webm'));f.append('model',TEAM.hear);f.append('language','ar');f.append('response_format','json');dispatchEvent(new CustomEvent('note',{detail:'أكتب ما قلته…'}));
        try{const r=await fetch((road==='direct'?CFG.ai:CFG.proxy)+'/audio/transcriptions',{method:'POST',body:f});if(!r.ok)throw 0;const t=(await r.json()).text?.trim();t?F({text:t}):0}catch{dispatchEvent(new CustomEvent('note',{detail:'تعذرت كتابة التسجيل. أعد المحاولة بعد نصف دقيقة'}))}};
      rec.start();S({state:'listening'});setTimeout(()=>rec?.state==='recording'&&rec.stop(),120000)}}};
const downloads={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}};
/* ——— ما رُصد حديثًا: من قاعدة Supabase، ومعه الدفعة المحفوظة مع الموقع ——— */
async function remote(c){
  if(c==='runs')return(await rest_('runs?select=at,source,checked,added,note&order=at.desc&limit=12').catch(()=>[])).map((x,i)=>({id:'r'+i,at:x.at,added:x.added,checked:[x.source],note:x.note}));
  const[a,b]=await Promise.all([rest_('feed?select=*&order=date.desc.nullslast&limit=160').catch(()=>[]),fetch('data/updates.json').then(r=>r.json()).catch(()=>[])]);const s=new Set(b.map(x=>x.url));return[...b,...a.filter(x=>!s.has(x.url))]}
const db={doc:p=>({get:async()=>{const v=await idb.get(p);return snap(p.split('/').pop(),v)},set:v=>idb.set(p,v),delete:()=>idb.del(p)}),
  collection:p=>{const Q=(f,d,n)=>({orderBy:(a,b)=>Q(a,b,n),limit:a=>Q(f,d,a),get:async()=>{let L=['updates','runs'].includes(p)?(await remote(p)).map(({id,...v})=>[id,v]):(await idb.under(p+'/')).map(([k,v])=>[k.slice(p.length+1),v]);if(f)L.sort((a,b)=>String(a[1][f]||'').localeCompare(String(b[1][f]||''))*(d==='desc'?-1:1));if(n)L=L.slice(0,n);return{docs:L.map(([k,v])=>snap(k,v)),metadata:{fromCache:false}}}});return Q()}};
const snap=(id,v)=>({id,exists:v!==undefined,data:()=>v,metadata:{fromCache:false}});db.local=true;
const caps={sample:async()=>sample,db:async()=>{await vault.pull(5000).catch(()=>{});return db},user:async()=>({id:async()=>'me'}),downloads:async()=>downloads,dictation:async()=>dictation()};
window.claude={open:true,engine:sample,vault,use:async n=>caps[n]?caps[n]():null};
// تثبيت الموقع على الشاشة الرئيسية للموبايل
for(const[r,u]of[['manifest','app.webmanifest'],['icon','icon.svg']]){const l=document.createElement('link');l.rel=r;l.href=u;document.head.append(l)}
