// النسخة المستقلة: تعطي الصفحة ما كانت تأخذه من Claude (نموذج، حفظ، تنزيل، إملاء) من نماذج وأدوات مفتوحة المصدر.
// تُحمَّل خارج claude.ai فقط. الواجهة نفسها لا تعرف الفرق: كلاهما window.claude.use(اسم).
import{passHeaders}from'./share.js';import{CFG,MODELS,TEAM,FREE,VIA,MEMBERS}from'./config.js';
import*as C from'./council.js';
import{idb,vault}from'./vault.js';
const wait=(ms,s)=>new Promise((r,j)=>{const t=setTimeout(r,ms);s?.addEventListener('abort',()=>{clearTimeout(t);j(err('cancelled'))},{once:true})});
const err=(code,text,cause)=>Object.assign(new Error(code),{code,text,cause});
const clip=(t,n)=>t.length>n?t.slice(0,n)+' …':t;
const mem=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('mantouq:'+k)||'null');localStorage.setItem('mantouq:'+k,JSON.stringify(v))}catch{}return null};
const rid=()=>Array.from(crypto.getRandomValues(new Uint8Array(9)),b=>'abcdefghijklmnopqrstuvwxyz0123456789'[b%36]).join('');

/* ——— اختيار النموذج وحدوده ——— */
const used={},rest=mem('rest')||{},plain=mem('plain')||{};
let road=mem('road')||'direct';
const google=c=>c.hub&&(!c.via||c.via==='google')||/generativelanguage\.googleapis/.test(c.base||'');
// إعداد النسخ السابقة: مفتاح Google كان محفوظًا وحده، فيصير حسابًا بين الحسابات
{const e=mem('engine');if(e?.key&&google(e)){C.addAccount('google',e.key);if(e.model&&e.model!=='gemini-helium')C.setSeat('gemini',{via:'google',model:e.model});localStorage.removeItem('mantouq:engine')}}
/** النموذج الذي يبحث ويكتب: خدمة خاصة إن وُجدت، ثم Gemini بحساب المستخدم، ثم محرك المنصة، ثم أول نموذج شغّله. */
const own=()=>{const c=mem('engine');if(c?.base&&c?.model)return c;const g=C.seat(MEMBERS[0],null);return g.at==='on'&&g.via==='google'?{name:'Google',label:g.label,base:VIA.google.base,model:g.model,fast:g.model!=='gemini-helium'?'gemini-helium':undefined,key:g.key,eye:1,effort:g.effort}:null};
const lead=()=>{const m=C.active(null)[0];return m?{...m,name:VIA[m.via].n,eye:/gemini|chatgpt|claude/.test(m.id)}:null};
/** محرك المنصة: يفعّله المالك مرة واحدة بمفتاحه، فيعمل لكل زائر. المفتاح عند الخادم وحده. */
let hub=null;const THINK=CFG.api+'/functions/v1/think',hubOf=s=>s?.on?{name:'محرك المنصة',label:FREE.models[s.model]?.n||s.model,base:THINK,model:s.model,key:CFG.key,eye:1,hub:1,vias:s.vias||['google']}:null;
hub=hubOf(mem('hub'));
// العودة من صفحة دخول OpenRouter
export const back=/[?&]code=/.test(location.search)?C.signedIn().then(a=>{if(a){C.catalog('openrouter').catch(()=>{});setTimeout(()=>{dispatchEvent(new CustomEvent('note',{detail:'دخلت بحساب OpenRouter. اختار النماذج اللي تشتغل'}));sample.redraw?.()},400)}}).catch(()=>setTimeout(()=>dispatchEvent(new CustomEvent('note',{detail:'الدخول ما اكتملش. جرّب تاني'})),400)):null;
export const asked=fetch(THINK,{headers:{apikey:CFG.key},signal:AbortSignal.timeout?.(7000)}).then(r=>r.json()).then(s=>{mem('hub',s);hub=hubOf(s);if(hub?.vias?.includes('google'))C.lively(THINK,CFG.key);sample.claimed=!!s.claimed;sample.redraw?.();dispatchEvent(new Event('hub'))}).catch(()=>{});
const strong=()=>own()||(C.seats().gemini?.on!==false?hub:null)||lead()||hub;
/** مقدار التفكير لكل وكيل عند نماذج Gemini. */
const EFFORT={research:'medium',reverse:'high',write:'high',review:'high',quick:'high',chat:'low',terms:'minimal',see:'medium'};
let pace='high';
const tune=(c,role,body)=>{const b={...body};
  if(google(c)){const fast=['chat','terms','see','research'].includes(role)&&c.fast||c.model;let e=role==='think'?c.effort||'medium':role==='vote'?'low':EFFORT[role]||'high';if(e==='high'&&pace!=='high'&&role!=='think')e=pace;if(c.hub&&e==='xhigh')e='high';delete b.temperature;return{...b,_model:fast,max_tokens:role==='chat'||role==='terms'?6000:32000,reasoning_effort:e==='minimal'&&fast!=='gemini-helium'?'low':e}}
  if(!c.via)return{...b,max_tokens:Math.max(b.max_tokens||0,8000)};
  delete b.temperature;const E=C.effortsOf(c.via,c.model),want=role==='vote'||role==='chat'||role==='terms'?'low':c.effort||'medium',e=E.includes(want)?want:E.includes('medium')?'medium':E[0];b.max_tokens=c.room?2300:role==='vote'?3000:role==='write'?16000:8000;
  if(c.via==='groq')return{...b,reasoning_effort:e||'medium',...(/gpt-oss/.test(c.model)?{include_reasoning:false}:{reasoning_format:'hidden'})};
  if(c.via==='openrouter')return{...b,...(e?{reasoning:{effort:e,exclude:true}}:{})};
  if(c.via==='plan'){delete b.max_tokens;return{...b,reasoning_effort:e}}
  if(c.via==='openai'){b.max_completion_tokens=b.max_tokens;delete b.max_tokens;return{...b,reasoning_effort:e}}
  if(c.via==='zai')return{...b,thinking:{type:e==='low'?'disabled':'enabled'}};return b};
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
  const mine=typeof m==='object',cfg=mine?m:null,id=mine?body._model||m.model:MODELS[m].id;if(mine){body={...body};delete body._model}
  const send=async(extra)=>{
    const url=mine?m.base.replace(/\/$/,'')+'/chat/completions':(road==='direct'?CFG.ai:CFG.proxy)+'/chat/completions';
      if(mine&&m.via&&!m.hub&&C.isPaid(m.via,id)&&C.full())throw err('cap');
  if(!mine)(used[m]=used[m]||[]).push(Date.now());
    const ctl=new AbortController,stop=()=>ctl.abort();signal?.addEventListener('abort',stop,{once:true});const slow=setTimeout(stop,mine?290000:120000);
    try{return[await fetch(url,{method:'POST',signal:ctl.signal,headers:{'content-type':'application/json',...(cfg?.key?{authorization:'Bearer '+cfg.key}:{}),...(cfg?.hub?passHeaders():{})},body:JSON.stringify({model:id,stream:true,...(mine&&(google(cfg)||cfg.via)?{}:{temperature:.2}),...(cfg?.hub&&cfg.via?{via:cfg.via}:{}),max_tokens:4000,...body,...extra})}),()=>{clearTimeout(slow);signal?.removeEventListener('abort',stop)}]}
    catch(e){clearTimeout(slow);if(signal?.aborted)throw err('cancelled');throw e}};
  const soft=mine||plain[m]||body.reasoning_effort?{}:{reasoning_effort:'low'};
  let r,done;
  try{[r,done]=await send(soft)}
  catch(e){if(e.code==='cancelled')throw e;if(!mine&&road==='direct'&&e instanceof TypeError){road='proxy';mem('road','proxy');[r,done]=await send(soft)}else throw err('upstream_error',null,e)}
  if((r.status===400||r.status===422)&&soft.reasoning_effort){done();plain[m]=1;mem('plain',plain);[r,done]=await send({})}
  const named=mine&&m.via==='google'?id:'';if(named&&(r.ok||r.status===429))C.quota(named,r.ok);
  if(!r.ok){done();const t=await r.text().catch(()=>'');if(!mine){const s=+r.headers.get('retry-after')||0;rest[m]=Date.now()+(r.status===429?(s||35)*1000:r.status>=500?120000:r.status===404?36e5:0);if(s>3600)mem('rest',Object.fromEntries(Object.entries(rest).filter(([,t])=>t>Date.now()+36e5)))}
    throw Object.assign(err(/guests off/.test(t)?'guests_off':r.status===429?/daily|platform limit/.test(t)?'day_limit':'rate_limited':r.status===413||/too long/i.test(t)&&mine?'prompt_too_large':r.status===401||r.status===403||/api key/i.test(t)?'bad_key':'upstream_error',clip(t,300)),{status:r.status,after:+r.headers.get('retry-after')||0})}
  const rd=r.body.getReader(),dec=new TextDecoder;let buf='',text='',fin=null,seen='';const calls=[];
  let use=null;const eat=j=>{if(j.usage)use=j.usage;if(j.model)seen=String(j.model).replace(/^models\//,'');const c=j.choices?.[0];if(!c)return;const d=c.delta||c.message||{};if(d.content){text+=d.content;const v=bare(text);if(v)onText?.({text:v,delta:d.content})}
    for(const[i,t]of(d.tool_calls||[]).entries()){const k=t.index??i,x=calls[k]=calls[k]||{name:'',args:''};if(t.id)x.id=t.id;if(t.extra_content)x.extra=t.extra_content;if(t.function?.name)x.name=t.function.name;if(t.function?.arguments)x.args+=typeof t.function.arguments==='string'?t.function.arguments:JSON.stringify(t.function.arguments)}if(c.finish_reason)fin=c.finish_reason};
  try{for(;;){const{done:end,value}=await rd.read();if(value)buf+=dec.decode(value,{stream:true});let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);if(l.startsWith('data:')){const s=l.slice(5).trim();if(s&&s!=='[DONE]'){let j;try{j=JSON.parse(s)}catch{continue}if(j.error)throw err('upstream_error',j.error.message);eat(j)}}}if(end)break}if(buf.trim().startsWith('{'))try{eat(JSON.parse(buf))}catch{}}
  catch(e){if(signal?.aborted)throw err('cancelled',bare(text));if(e.code)throw e;if(!text)throw err('upstream_error',null,e);fin='length'}finally{done()}
  if(mine&&m.via&&!m.hub)C.spend(m.via,id,use?.prompt_tokens??Math.round(JSON.stringify(body.messages||'').length/2.6),use?.completion_tokens??Math.round(text.length/2.6)*2);
  return{text:bare(text),calls:calls.filter(c=>c?.name),fin,model:mine?(m.via?m.n:m.hub&&seen?FREE.models[seen]?.n||C.nameOf('google',seen):FREE.models[id]?.n||m.label||id):MODELS[m].n};
}
/** يجرب نماذج الوكيل بالترتيب حتى ينجح واحد. */
async function run(role,body,o={}){
  const skip=new Set(o.other?Object.keys(MODELS).filter(k=>MODELS[k].n===o.other):[]),c=strong(),mine=c&&!(o.other&&c.eye)&&(role!=='see'||c.eye)?c:null;let last,own1;
  // كاتب الرد: لا ينتظر نموذجًا معلقًا، بل يتسلم الكتابة غيره
  if(role==='write'&&mine&&google(mine)&&!o.short){const pick1=mine.hub?null:mine.model,F=[...(pick1?[{c:mine,model:pick1}]:[]),...field(PENS).filter(x=>x.model!==pick1),...C.active(hub).filter(m=>m.via!=='google').map(m=>({c:m,model:m.model}))];if(F.length>1)try{return await race(F,body,o.signal,{role,gap:14000,cap:110000,onText:o.onText||(()=>{})})}
    catch(e){if(['cancelled','prompt_too_large','day_limit','guests_off'].includes(e.code))throw e;throw Object.assign(err(e.code==='bad_key'?'bad_key':'strong_busy',e.text),{status:e.status})}}
  // نموذج قوي: يحاول به، ثم ببدائله عند الخدمة نفسها إن بلغ حده أو تعطل
  if(mine){const b=tune(mine,role,body),alts=[b._model,...(google(mine)&&!mine.hub?FREE.alt.filter(x=>x!==(b._model||mine.model)):[undefined])];
    for(const[i,alt]of alts.entries())for(let k=0;k<2;k++){try{const r=await once(mine,alt?{...b,_model:alt,...(b.reasoning_effort==='minimal'&&alt!=='gemini-helium'?{reasoning_effort:'low'}:{})}:b,o);if(r.text||r.calls.length)return r;own1=err('empty_completion')}
      catch(e){if(e.code==='cancelled'||e.code==='prompt_too_large')throw e;own1=e;if(['bad_key','day_limit','guests_off'].includes(e.code)||e.status===400)break;if(e.code==='rate_limited'&&!k){const s=Math.min(40,Math.max(8,e.after||20));o.step?.('أنتظر دوري عند الخدمة',s+' ثانية');await wait(s*1000,o.signal);continue}}
      break}
    // لا يُستبدل النموذج القوي بنموذج صغير في الرأي القانوني: خطأ صريح أصدق من رأي ضعيف
    if(own1&&!o.short&&role!=='see')throw ['day_limit','guests_off'].includes(own1.code)?own1:Object.assign(err(own1.code==='bad_key'?'bad_key':'strong_busy',own1.text),{status:own1.status})}
  for(let i=0;i<9;i++){let m;try{m=await pick(role,{...o,skip})}catch(e){if(e.code==='cancelled')throw e;throw own1||(last&&last.code!=='rate_limited'&&skip.size>=TEAM[role].length?last:err('need_engine'))}
    try{const r=await once(m,body,o);if(r.text||r.calls.length)return r;last=err('empty_completion');if(o.short&&body.reasoning_effort!=='none'){body={...body,reasoning_effort:'none'};continue}}
    catch(e){if(e.code==='cancelled')throw e;last=e;if(e.code==='prompt_too_large')throw e;if(e.code==='rate_limited'&&o.short&&i<2)continue}
    skip.add(m)}
  throw own1||last||err('upstream_error');
}
/** إكمال الرد إن انقطع لبلوغ حد الطول. */
async function full(role,messages,o={}){
  let text='',r;for(let i=0;i<5;i++){const base=text;r=await run(role,{messages:i?fold([...messages,{role:'assistant',content:text},{role:'user',content:'أكمل من آخر حرف كتبته مباشرة، بلا إعادة ولا مقدمة.'}]):messages,...(o.short?{max_tokens:strong()?3000:500,temperature:role==='chat'?.5:role==='quick'?.2:.1,...(strong()?{}:{reasoning_effort:'none'})}:{})},{...o,onText:o.onText&&(x=>o.onText({text:base+x.text,delta:x.delta}))});text=base+r.text;if(r.fin!=='length'||o.short)break}
  return{text,truncated:r.fin==='length',model:r.model}}

/** عضو في المجلس يتكلم. ينتظر دوره مرة واحدة قصيرة، وإن رفضت الخدمة درجة التفكير أعاد الطلب من دونها. */
const speaker=max=>{const taken=new Set;return async(m,text,signal,kind)=>{
  const say=async(c,sig)=>{let b=tune(c,kind==='vote'&&!max?'vote':'think',{messages:[{role:'user',content:text}]}),waited=0;
    for(let i=0;i<4;i++)try{return(await once(c,b,{signal:sig})).text.replace(/\*\*|^#+ /gm,'').trim()}
      catch(e){if(sig.aborted)return'';if(e.status===400&&(b.reasoning||b.reasoning_effort||b.thinking)){b={...b};delete b.reasoning;delete b.reasoning_effort;delete b.thinking;continue}
        const s=e.after||6;if(e.code!=='rate_limited'||waited||s>(max?40:9)||c.via==='google')return'';waited=1;await wait(s*1000+300,sig).catch(()=>{});if(sig.aborted)return''}return''};
  taken.add(m.model);if(m.via!=='google')return say(m,signal);
  // Google تزدحم كثيرًا: إن فشل النموذج أو تأخر دخل معه نموذج مجاني آخر، وأول رد كامل يُعتمد ويظهر باسم صاحبه
  return new Promise(ok=>{let done=0,starts=0;const open=new Map,end=(t,c)=>{if(done)return;done=1;clearInterval(k);for(const[x,o]of open){if(Date.now()-o.at>8500)C.tired(x);o.a.abort()}if(c&&c!==m)Object.assign(m,{model:c.model,label:c.label,n:c.n});ok(t)};
    const go=c=>{starts++;const a=new AbortController;open.set(c.model,{a,at:Date.now()});say(c,a.signal).then(t=>{open.delete(c.model);if(done)return;if(t)return end(t,c);C.tired(c.model);if(!more()&&!open.size)end('')})};
    const more=()=>{if(starts>=5)return false;const x=C.spare(taken);if(!x)return false;taken.add(x);go({...m,model:x,label:C.nameOf('google',x),n:C.nameOf('google',x),fast:null});return true};
    const k=setInterval(()=>{if(open.size<3)more()},max?18000:8000);signal.addEventListener('abort',()=>end(''),{once:true});go(m)})}};
const within=(p,ms,x)=>Promise.race([p.catch(e=>{if(e.code==='cancelled')throw e;return x}),new Promise(r=>setTimeout(()=>r(x),ms))]);
/* ——— الوكلاء ——— */
const toolDefs=T=>T.map(t=>({type:'function',function:{name:t.name,description:t.description,parameters:t.inputSchema}}));
async function gather(role,msgs,tools,rounds,note,o){
  const T=Object.fromEntries(tools.map(t=>[t.name,t])),got=[],did=new Set;let ms=fold([...msgs,{role:'user',content:note}]);
  for(let i=0;i<rounds;i++){
    let r;try{r=await run(role,{messages:ms,tools:toolDefs(tools),tool_choice:'auto',max_tokens:1500},o)}catch(e){if(e.code==='cancelled'||!i&&!got.length&&e.code==='prompt_too_large')throw e;break}
    o.step?.(role==='reverse'?'الباحث العكسي':'الباحث',r.model);
    if(!r.calls.length)break;const calls=r.calls.slice(0,8).map(c=>({...c,id:c.id||rid()}));
    ms.push({role:'assistant',content:r.text||'',tool_calls:calls.map(c=>({id:c.id,type:'function',function:{name:c.name,arguments:c.args||'{}'},...(c.extra?{extra_content:c.extra}:{})}))});
    const out=await Promise.all(calls.map(async c=>{const k=c.name+c.args;if(did.has(k))return{note:'طلبت هذا من قبل.'};did.add(k);let a;try{a=JSON.parse(c.args||'{}')}catch{return{note:'صيغة الطلب غير صحيحة.'}}if(!T[c.name])return{note:'أداة غير معروفة.'};try{const x=await T[c.name].execute(a);got.push(x);return x}catch(e){return{note:'تعذر التنفيذ.'}}}));
    out.forEach((x,j)=>ms.push({role:'tool',tool_call_id:calls[j].id,name:calls[j].name,content:clip(JSON.stringify(x),14000)}));
  }
  return got}
/** نصوص بلا تكرار، حسب رمزها. */
const evidence=(got,cap=52000)=>{const M=new Map;const walk=x=>{if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object'){if(x.id&&x.text)(!M.has(x.id)||M.get(x.id).text.length<x.text.length)&&M.set(x.id,x);else if(x.results)walk(x.results);else M.set('_'+M.size,x)}};got.forEach(walk);let s='';for(const v of M.values()){const j=JSON.stringify(v);if(s.length+j.length>cap)break;s+=j+'\n'}return s};
const DIG='أنت الآن «الباحث». لا تكتب الإجابة. استدعِ الأدوات لتجمع كل نص يلزم للسؤال: المادة نفسها كاملة، وما عدّلها أو ألغاها، وأقرب الأحكام التي طبقتها. وإن كان السؤال عن دعوى أو طعن فاقرأ المادة التي تحدد المحكمة المختصة (في مجلس الدولة: المواد 10 و13 و14 و15 من القانون 47/1972). اطلب عدة أدوات معًا. حين تكتفي اكتب كلمة: كفى.',
  FLIP='أنت الآن «الباحث العكسي». افترض أن الرأي المتوقع خطأ، وابحث بالأدوات عما يهدمه: نص خاص يقيّد العام، استثناء، تعديل أو إلغاء لاحق، حكم مخالف، ميعاد سقوط، أو عدم اختصاص.\nما وُجد حتى الآن:\n',
  FORM='اكتب الإجابة الآن بالصيغة المحددة في أول الرسالة وحدها، سطرًا سطرًا، دون أي مقدمة. كل سطر «سند» ينتهي برمز نص من النصوص المعروضة عليك مثل [u123]، ولا تستعمل رمزًا لم يُعرض عليك.';
/** نقاط لا يكتمل الرد بدونها، تُستخرج من كلام السائل نفسه بلا نموذج. */
export const musts=q=>{const f=String(q).slice(0,6000).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي'),o=[];
  if(/(?:اعمل|يعمل|تعمل|نعمل|اتصرف|يتصرف|يفعل|افعل) ?(?:ايه|اي|ماذا)|ماذا (?:افعل|يفعل)|التصرف|موقف[يه]/.test(f))o.push('الخطوات العملية مرتبة، ومع كل خطوة ميعادها إن كان لها ميعاد في النصوص');
  if(/انذار/.test(f))o.push('هل يلزم الرد على الإنذار، وبأي وسيلة، وما أثر السكوت عنه');
  if(/تعويض/.test(f)&&/(?:رافع|رفع|بتطلب|يطلب|تطلب|بيطالب|يطالب|تطالب|ادعاء|انذار|بيقول|بتقول|عليا|ضدي)/.test(f))o.push('الرد على طلب التعويض نفسه: متى يُستحق، ومن عليه إثبات الخطأ والضرر وعلاقة السببية، وبماذا يدفعه المدعى عليه');
  if(/(?:رافع|رفع|مرفوع|رفعت).{0,30}(?:دعو|قضي)/.test(f))o.push('أثر الدعوى القائمة على موقف السائل، وما يطلبه فيها أو يدفع به');
  if((String(q).match(/[؟?]/g)||[]).length>1)o.push('كل سؤال من أسئلته على حدة');return o};
const toWrite=(msgs,ev,talk)=>[...msgs.slice(0,-1),{role:'user',content:msgs.at(-1).content+(ev?'\n\nنصوص إضافية جمعها الباحث من القاعدة:\n'+ev:'')+talk+(M=>M.length?'\n\nلا يكتمل الرد إلا بهذه النقاط، كل نقطة في سطر مستقل بسندها، وما لا سند له في النصوص فاذكره في «فجوة»:\n'+M.map(x=>'- '+x).join('\n'):'')(musts(msgs.at(-1).content.split('\n\nنصوص')[0]))+'\n\n'+FORM}];
/** رد واحد يتفق عليه المجلس: آراء في الوقت نفسه، ثم مسودة، ثم تصويت، ثم تعديل بما صح من الاعتراضات وتصويت ثانٍ. */
async function agree(L,msgs,tools,{signal,step,max,onText}){
  C.ready(L);
  const t0=Date.now(),o={signal,step,max,speak:speaker(max)},quiet={signal},last=msgs.at(-1);pace=max?'high':'medium';
  const seen=(String(msgs[0].role==='system'?msgs[0].content:'').match(/نصوص وجدها البحث الأولي[^\n]*\n(\[[^\n]*\])/)||[])[1],base=(()=>{try{return evidence([JSON.parse(seen)],30000)}catch{return''}})();
  const prev=msgs.slice(1,-1).slice(-2).map(m=>`${m.role==='user'?'قال السائل قبلها':'وكان الرد'}: ${clip(String(m.content),500)}`).join('\n'),q=`${prev?prev+'\n\n':''}المسألة: ${clip(String(last.content),5000)}`;
  let A,B=[],got=[];
  if(max){got=await gather('research',msgs,tools,4,DIG,o);got.push(...await gather('reverse',msgs,tools,2,FLIP+clip(evidence(got,9000),9000),o));const e=base+evidence(got,60000);A=await C.opinions(L,q,e,o);B=await C.debate(L,A,q,e,o)}
  else[A,got]=await Promise.all([C.opinions(L,q,base,o),within(gather('research',msgs,tools,1,DIG,quiet),15000,[])]);
  o.skip=A.map(a=>!a);const add=evidence(got,max?90000:30000),ev=base+add,said=A.map((a,i)=>[a,B[i]]).filter(x=>x[0]);
  const talk=said.length?'\n\nمحضر مجلس من نماذج مختلفة درس كل منها المسألة وحده:\n'+said.map(([a,b],i)=>`— العضو ${i+1}\n${clip(a,2200)}${b?`\nبعد النقاش:\n${clip(b,1500)}`:''}`).join('\n\n')+'\n\nأنت رئيس المجلس. أجب عن كل ما سأل عنه السائل، فإن سأل ماذا يفعل فاذكر الخطوات العملية مرتبة بمواعيدها. وإن طالبه خصمه بشيء فقل كيف يرد عليه وعلى من يقع الإثبات. اكتب الرد الذي يمكن أن يوافق عليه الجميع لأنه ثابت بالنصوص، لا لأنه وسط بين الآراء. خذ من كل عضو ما ثبت، واترك ما لا سند له. ما بقي محل خلاف حقيقي فاذكره في «خصم» أو «لو» أو «فجوة». لا تذكر المجلس ولا الأعضاء في الإجابة.':'';
  const body=toWrite(msgs,add,talk);step?.('الكاتب','');let how='first';let r=await full('write',body,{signal,step,onText}),V=await C.vote(L,q,r.text,ev,o),n=1;
  while(C.tally(V).no&&n<(max?3:2)&&Date.now()-t0<(max?420000:60000)){step?.('المجلس يعدّل','');
    const v=await full('write',fold([...body,{role:'assistant',content:r.text},{role:'user',content:'عُرض الرد على المجلس، وهذه الاعتراضات:\n'+V.filter(x=>x.at==='no').map((x,i)=>`${i+1}. ${x.why||'اعتراض بلا سبب مكتوب'}`).join('\n')+'\n\nافحص كل اعتراض على النصوص. إن صح فعدّل الرد به. وإن لم يصح فأبقِ رأيك واذكر النقطة بأمانة في «خصم» أو «فجوة». أعد كتابة الإجابة كاملة بالصيغة نفسها، ولا تذكر المجلس ولا المراجعة.'}]),{signal,step,onText}).catch(e=>{if(e.code==='cancelled')throw e;return null});
    if(!v||!/(?:رأي|رد|مستند)\s*:/.test(v.text))break;r=v;V=await C.vote(L,q,r.text,ev,o);n++}
  // ما زال الخلاف قائمًا: لا يُفرض اتفاق على حكم واحد، بل يُكتب الخلاف نفسه بأمانة، وهذا ما يصح أن يوافق عليه الجميع
  if(n>1)how='edited';if(C.tally(V).no&&Date.now()-t0<(max?540000:75000)){step?.('المجلس يحرر الخلاف','');
    const v=await full('write',fold([...body,{role:'assistant',content:r.text},{role:'user',content:'بقي في المجلس خلاف حقيقي:\n'+V.filter(x=>x.at==='no').map((x,i)=>`${i+1}. ${x.why||'اعتراض بلا سبب مكتوب'}`).join('\n')+'\n\nأعد كتابة الإجابة كاملة بالصيغة نفسها، وأبقِ كل ما أجاب عن أسئلة السائل من خطوات ومواعيد، على أن تصف الخلاف بدل أن تحسمه: ابدأ «رأي» بما هو متفق عليه، ثم قل إن المسألة تحتمل رأيين. اجعل لكل رأي سطر «سند» بنصه، وقل أيهما أقوى في النصوص ولماذا إن كان ذلك ظاهرًا. ثم سطر «سند» أخير يبدأ بعبارة «الأضمن لك»: التصرف الذي يحمي السائل على الرأيين معًا. لا تذكر المجلس.'}]),{signal,step,onText}).catch(e=>{if(e.code==='cancelled')throw e;return null});
    if(v&&/رأي\s*:/.test(v.text)){const W=await C.vote(L,q,r.text===v.text?r.text:v.text,ev,{...o,dispute:1});if(C.tally(W).no<=C.tally(V).no){r=v;V=W;how='dispute'}}}
  return{...r,how,council:L.map((m,i)=>({n:m.label,by:m.by,a:clip(A[i]||'',1500),b:clip(B[i]||'',1100),at:V[i].at,why:V[i].why})),ms:Date.now()-t0}}
async function ask(input,{tools,modelTier,signal,onText,council:sit}={}){
  const step=sample.step,o={signal,step},deep=modelTier==='complex';pace='high';
  let msgs=typeof input==='string'?[{role:'user',content:input}]:input.map(m=>({role:m.role,content:m.content}));
  if(msgs.length>1&&msgs[0].role==='user')msgs[0].role='system';msgs=fold(msgs);
  if(!tools?.length)return full('write',msgs,{...o,onText});
  const L=sit&&strong()?C.active(hub):[];if(L.length>1)return agree(L,msgs,tools,{...o,max:sit==='max',onText});
  const got=await gather('research',msgs,tools,deep?4:2,DIG,o);
  if(deep)got.push(...await gather('reverse',msgs,tools,2,FLIP+clip(evidence(got,9000),9000),o));
  const ev=evidence(got,deep?90000:46000),last=msgs.at(-1),body=toWrite(msgs,ev,'');
  let r=await full('write',body,{...o,onText});step?.('الكاتب',r.model);
  if(deep&&!/^\s*مستند\s*:/m.test(r.text)){
    try{const c=await run('review',{messages:fold([...msgs.slice(0,1),{role:'user',content:`أنت «المراجع». هذه إجابة كتبها زميلك عن السؤال:\n${clip(last.content,3000)}\n\nالنصوص المتاحة:\n${clip(ev,30000)}\n\nالإجابة:\n${r.text}\n\nافحصها جملة جملة: هل النص المشار إليه يقول ذلك فعلًا؟ هل أُغفل استثناء أو تعديل ظاهر في النصوص؟ هل الخلاصة أقوى من سندها؟ إن كانت سليمة فاكتب كلمة واحدة: سليم. وإلا فاكتب الأخطاء فقط، كل خطأ في سطر مع تصحيحه.`}]),max_tokens:1500},o);step?.('المراجع',c.model);
      if(!/^\W*سليم/.test(c.text)&&c.text.length>12){const v=await full('write',fold([...body,{role:'assistant',content:r.text},{role:'user',content:'راجع زميلك الإجابة وكتب:\n'+clip(c.text,4000)+'\n\nأعد كتابة الإجابة كاملة بالصيغة نفسها بعد تصحيح ما يصح من ملاحظاته. لا تذكر المراجعة.'}]),{...o,onText});if(/رأي\s*:/.test(v.text))r=v}
    }catch(e){if(e.code==='cancelled')throw e}}
  return r}
/** قراءة صورة: سباق بين نماذج الصور. إن فشل نموذج أو سكت 7 ثوان دخل غيره، وأول قراءة كاملة تُعتمد. lane يجعل القراءتين بنموذجين مختلفين دائمًا. */
const SEES=[['gemini-helium','gemini-3.6-flash','gemini-2.5-flash','gemini-3.5-flash-lite'],['gemini-3.8-flash','gemini-4-hydrogen','gemini-3.5-flash','gemma-4-31b-it']];
/** سباق بين نماذج Google بأسمائها. من يفشل أو يسكت مدة gap يدخل غيره، ومن رفضته الخدمة للزحمة يعود بعد مهلتها مرة واحدة.
    مع onText: أول من يبدأ الكتابة يُكمل وحده، فإن توقف في وسطها بدأ غيره. */
const race=(list,body,signal,{cap=70000,gap=7000,role='see',onText}={})=>new Promise((ok,no)=>{let done=0,last,win=null,mark=0;const Q=list.map(x=>({...x,at:0})),live=new Set,end=(f,v)=>{if(done)return;done=1;clearInterval(k);clearTimeout(z);for(const a of live)a.abort();f(v)},
  drop=a=>{a.off=1;live.delete(a);a.abort()},
  go=()=>{const i=Q.findIndex(x=>x.at<=Date.now());if(done||i<0)return;const[x]=Q.splice(i,1),a=new AbortController,b={...tune(x.c,role,body),_model:x.model};if(/^gemma/.test(x.model))delete b.reasoning_effort;live.add(a);mark=Date.now();
    once(x.c.via?x.c:{...x.c,via:'google',n:C.nameOf('google',x.model)},b,{signal:a.signal,onText:t=>{if(a.off||done)return;mark=Date.now();if(!onText)return;if(!win){win=a;for(const o of[...live])if(o!==a)drop(o)}if(win===a)onText(t)}})
      .then(r=>{if(a.off||done)return;if(!r.text&&!r.calls.length)throw err('empty_completion');end(ok,r)})
      .catch(e=>{if(a.off||done)return;live.delete(a);if(win===a)win=null;last=e;if(e.code==='prompt_too_large'&&google(x.c))return end(no,e);
        if(e.code==='rate_limited'&&!x.again)Q.push({...x,again:1,at:Date.now()+Math.min(20,Math.max(6,e.after||8))*1000});else if(e.code!=='bad_key')C.tired(x.model);
        if(!Q.length&&!live.size)return end(no,last);if(!win)go()})},
  k=setInterval(()=>{const quiet=Date.now()-mark;if(win){if(quiet>gap*1.5){drop(win);win=null;go()}}else if(!live.size||live.size<3&&quiet>gap)go()},1000),z=setTimeout(()=>end(no,last||err('strong_busy')),cap);
  if(signal?.aborted)return end(no,err('cancelled'));signal?.addEventListener('abort',()=>end(no,err('cancelled')),{once:true});go()});
const PENS=['gemini-helium','gemini-4-hydrogen','gemini-3.8-flash','gemini-3.6-flash','gemini-2.5-flash'];
const roads=()=>{const mine=own();return[mine&&google(mine)?mine:null,hub?.vias?.includes('google')?hub:null].filter(Boolean)};
const field=M=>{const R=roads();return R.length?C.calm(M).map((model,i)=>({c:R[i%R.length],model})):[]};
async function see(input,{images,signal,lane=0}){
  const url=b=>new Promise((r,j)=>{const f=new FileReader;f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(b)});
  const messages=[{role:'user',content:[{type:'text',text:String(input)},...await Promise.all(Array.from(images,async b=>({type:'image_url',image_url:{url:await url(b)}})))]}];
  const F=field(SEES[lane?1:0]);
  if(F.length)try{return await race(F,{messages},signal)}catch(e){if(e.code==='cancelled'||e.code==='prompt_too_large')throw e}
  // بلا محرك قوي، أو تعذر كله: نماذج الصور المفتوحة
  return within(full('see',messages,{signal,step:sample.step,other:lane?MODELS[TEAM.see[0]].n:'-'}),F.length?30000:90000,null).then(r=>{if(!r?.text)throw err('strong_busy');return r})}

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
sample.test=async c=>{const r=await once(c,tune(c,'chat',{messages:[{role:'user',content:'اكتب كلمة واحدة: جاهز'}],max_tokens:300}));if(!r.text)throw err('empty_completion');return r.text};
sample.own=own;sample.strong=strong;sample.hub=()=>hub;
sample.council=C;sample.vias=VIA;sample.table=()=>C.table(hub);
/** يجرب مفتاحًا قبل حفظه، ثم يجلب قائمة نماذج خدمته. */
sample.join=async(via,key)=>{const one=()=>once({via,base:C.baseOf(via),model:Object.values(MEMBERS.find(m=>m.ways[via])?.ways||{})[0]&&MEMBERS.find(m=>m.ways[via]).ways[via],key,label:via},{messages:[{role:'user',content:'قل: تمام'}],max_tokens:400});
  if(via==='openrouter'){const r=await fetch(VIA.openrouter.base+'/key',{headers:{authorization:'Bearer '+key}});if(!r.ok)throw err('bad_key');await C.catalog(via).catch(()=>{})}
  else if(via==='nvidia'){await one();await C.catalog(via,key).catch(()=>{})}
  else{const fresh=mem('cat:'+via);if(fresh)mem('cat:'+via,null);try{await C.catalog(via,key)}catch(e){if(e.code==='bad_key')throw e;await one()}}
  return C.addAccount(via,key)};
/** يحفظ مفتاح المالك عند الخادم فيعمل لكل زائر. الرمز لمرة واحدة، وبعدها رمز سري على جهاز المالك. */
sample.owner=()=>mem('owner');
sample.share=async({code,key,model,via='google',on=true})=>{const o=mem('owner')||Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');const r=await fetch(THINK+'/owner',{method:'POST',headers:{'content-type':'application/json',apikey:CFG.key},body:JSON.stringify({code,key,model,via,on,owner:o})}),j=await r.json().catch(()=>({}));if(!j.ok)throw err(j.why||'net',j.text);mem('owner',o);const s={on,model:j.model,claimed:true,vias:j.vias||hub?.vias||['google']};mem('hub',s);hub=hubOf(s);return{...s,good:j.good}};
sample.setOwn=c=>{try{c?localStorage.setItem('mantouq:engine',JSON.stringify(c)):localStorage.removeItem('mantouq:engine')}catch{}};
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
  const[a,b]=await Promise.all([rest_('feed?select=*&order=date.desc.nullslast&limit=160').catch(()=>[]),fetch((document.documentElement.dataset.d||'')+'data/updates.json').then(r=>r.json()).catch(()=>[])]);const s=new Set(b.map(x=>x.url));return[...b,...a.filter(x=>!s.has(x.url))]}
const db={doc:p=>({get:async()=>{const v=await idb.get(p);return snap(p.split('/').pop(),v)},set:v=>idb.set(p,v),delete:()=>idb.del(p)}),
  collection:p=>{const Q=(f,d,n)=>({orderBy:(a,b)=>Q(a,b,n),limit:a=>Q(f,d,a),get:async()=>{let L=['updates','runs'].includes(p)?(await remote(p)).map(({id,...v})=>[id,v]):(await idb.under(p+'/')).map(([k,v])=>[k.slice(p.length+1),v]);if(f)L.sort((a,b)=>String(a[1][f]||'').localeCompare(String(b[1][f]||''))*(d==='desc'?-1:1));if(n)L=L.slice(0,n);return{docs:L.map(([k,v])=>snap(k,v)),metadata:{fromCache:false}}}});return Q()}};
const snap=(id,v)=>({id,exists:v!==undefined,data:()=>v,metadata:{fromCache:false}});db.local=true;
const caps={sample:async()=>sample,db:async()=>{await vault.pull(5000).catch(()=>{});return db},user:async()=>({id:async()=>'me'}),downloads:async()=>downloads,dictation:async()=>dictation()};
window.claude={open:true,engine:sample,vault,use:async n=>caps[n]?caps[n]():null};
// تثبيت الموقع على الشاشة الرئيسية للموبايل
for(const[r,u]of[['manifest','app.webmanifest'],['icon','icon.svg']]){const l=document.createElement('link');l.rel=r;l.href=u;document.head.append(l)}
// إن لم تكتمل الصفحة خلال 12 ثانية (نسخة قديمة مع جديدة أثناء التحديث) تُفتح مرة ثانية ويبقى ما كتبه المستخدم
setTimeout(()=>{try{if(window.__omda||sessionStorage.getItem('omda:again'))return;sessionStorage.setItem('omda:again','1');const q=document.querySelector('#q')?.value;if(q)sessionStorage.setItem('omda:q',q);location.reload()}catch{}},12000);
