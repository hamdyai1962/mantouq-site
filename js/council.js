// مجلس النماذج: حسابات كل نموذج وإصداره وعمق تفكيره، ثم التشاور والتصويت حتى يخرج رد واحد وافقوا عليه.
import{VIA,MEMBERS,CFG}from'./config.js';
const mem=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('mantouq:'+k)||'null');localStorage.setItem('mantouq:'+k,JSON.stringify(v))}catch{}return null};
const err=(code,text)=>Object.assign(new Error(code),{code,text}),clip=(t,n)=>t.length>n?t.slice(0,n)+' …':t;
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>b.toString(36)).join('').slice(0,9);

/* ——— الحسابات: مفتاح لكل حساب، على هذا الجهاز وحده ——— */
export const accounts=()=>mem('accounts')||[];
export const baseOf=v=>VIA[v].relay?'/api/relay/'+v:VIA[v].base;
export function addAccount(via,key,label){const L=accounts(),old=L.find(a=>a.via===via&&a.key===key);if(old)return old;const n=L.filter(a=>a.via===via).length,a={id:uid(),via,key,label:label||VIA[via].n+(n?` ${n+1}`:'')};mem('accounts',[...L,a]);dispatchEvent(new Event('accounts'));return a}
export function dropAccount(id){const a=accounts().find(x=>x.id===id);if(a?.via==='plan')fetch(VIA.plan.local+'/logout',{method:'POST'}).catch(()=>{});mem('accounts',accounts().filter(a=>a.id!==id));dispatchEvent(new Event('accounts'));const S=seats();for(const k in S)if(S[k].acct===id){delete S[k].acct;delete S[k].via;delete S[k].model}mem('seats',S)}
export const nameAccount=(id,label)=>mem('accounts',accounts().map(a=>a.id===id?{...a,label}:a))&0||dispatchEvent(new Event('accounts'));
/** الخدمة من شكل المفتاح. null إن كان الشكل مشتركًا بين أكثر من خدمة. */
export const guess=k=>Object.keys(VIA).find(v=>VIA[v].pre?.test(k))||null;

/* ——— الأعضاء واختيارات المستخدم ——— */
export const seats=()=>mem('seats')||{};
export const setSeat=(id,x)=>{const S=seats();S[id]={...S[id],...x};mem('seats',S)};
/** إعداد عضو كما يعمل الآن: حسابه وخدمته وإصداره وعمقه. */
export function seat(m,hub){const s=seats()[m.id]||{},A=accounts(),ways=Object.keys(m.ways);
  let a=A.find(x=>x.id===s.acct&&m.ways[x.via]);if(!a)for(const w of ways){if(mem('owner')&&hub?.vias?.includes(w))break;a=A.find(x=>x.via===w);if(a)break}
  const via=a?.via||(hub?.vias?.find(v=>m.ways[v])),shared=!a&&!!via;if(!via)return{...m,at:'need'};
  const model=s.via===via&&s.model||resolve(m,via),paid=isPaid(via,model),on=s.on??!paid;
  return{...m,at:on?paid&&!shared&&full()?'cap':'on':'off',via,model,paid,effort:s.effort||'medium',acct:a?.id||null,shared,label:nameOf(via,model),base:shared?CFG.api+'/functions/v1/think':baseOf(via),key:shared?CFG.key:a.key,hub:shared?1:0,room:via==='groq'?5200:0}}
export function table(hub){let L=MEMBERS.map(m=>seat(m,hub));
  // مفتاح Google وحده يكفي لمجلس: تُكمل نماذجه الأخرى العدد
  const on=L.filter(x=>x.at==='on'),g=on.find(x=>x.id==='gemini'&&x.via==='google');if(on.length<3&&g)for(const[id,model]of[['g2','gemini-4-hydrogen'],['g3','gemini-3.6-flash']])if(on.length<3&&model!==g.model&&seats()[id]?.on!==false){const x={...g,id,model,label:nameOf('google',model),n:nameOf('google',model),fill:1};on.push(x);L.push(x)}
  return L}
/** بديل من نماذج Google المجانية المتاحة فعلًا لعضو تعطل نموذجه. لا يتكرر نموذج في المجلس مرتين. */
let LIVE=mem('live')||[],BUSY=[];
export const lively=(base,key)=>fetch(base+'/models',{headers:{apikey:key},signal:AbortSignal.timeout?.(9000)}).then(r=>r.json()).then(j=>{if(Array.isArray(j.google)&&j.google.length){LIVE=j.google;BUSY=[...new Set([...BUSY,...j.busy||[]])];mem('live',LIVE)}}).catch(()=>{});
const TIER=['gemini-3.6-flash','gemini-2.5-flash','gemini-3.5-flash-lite','gemini-3.5-flash','gemini-3.8-flash','gemini-3.1-flash-lite','gemini-3.7-flash','gemini-4-hydrogen','gemini-helium','gemma-4-26b-a4b-it'];
export const tired=(x,ms=120000)=>{if(!BUSY.includes(x)){BUSY.push(x);setTimeout(()=>BUSY=BUSY.filter(y=>y!==x),ms)}};
/** نموذج رفض لتجاوز الحصة مرتين بينهما نصف دقيقة أو أكثر بلا نجاح: حصته اليومية انتهت غالبًا، فلا نضيع وقت السائل عليه ساعة. يُحفظ بين الزيارات. */
const SPENT=mem('spent')||{};for(const[x,t]of Object.entries(SPENT))if(t.till>Date.now())tired(x,t.till-Date.now());
export const quota=(x,ok)=>{if(ok){if(SPENT[x]){delete SPENT[x];mem('spent',SPENT)}return}const s=SPENT[x]=SPENT[x]||{at:Date.now()};if(Date.now()-s.at>30000&&!(s.till>Date.now())){s.till=Date.now()+36e5;BUSY=BUSY.filter(y=>y!==x);tired(x,36e5)}mem('spent',SPENT)};
export const spare=taken=>{const have=LIVE.length?LIVE:(CAT.google||[]).map(x=>x.i),L=TIER.filter(x=>!taken.has(x)&&(!have.length||have.includes(x)));return L.find(x=>!BUSY.includes(x))||null};
/** يرتب النماذج: المتاح فعلًا أولًا، والمزحوم الآن آخرًا. */
export const calm=L=>{const have=LIVE.length?LIVE:null,x=L.filter(m=>!have||have.includes(m));return[...x.filter(m=>!BUSY.includes(m)),...x.filter(m=>BUSY.includes(m))]};
/** قبل السؤال: عضو نموذجه مزحوم الآن يبدأ بغيره، إلا إن اختاره المستخدم بنفسه. */
export const ready=L=>{const taken=new Set(L.filter(m=>m.via==='google').map(m=>m.model));for(const m of L)if(m.via==='google'&&BUSY.includes(m.model)&&!seats()[m.id]?.model){const x=spare(taken);if(x){taken.add(x);Object.assign(m,{model:x,label:nameOf('google',x),n:nameOf('google',x)})}}return L};
export const active=hub=>table(hub).filter(x=>x.at==='on');

/* ——— أسماء النماذج وإصداراتها كما تعلنها الخدمات اليوم ——— */
const CAT={};
const BAD=/batch|image|audio|codex|coder|embed|tts|whisper|veo|lyria|banana|guard|:tee|omni|realtime|transcribe|robotics|live|vision-exp|cyber|dall|sora|moderation|search|native|imagen|learnlm|aqa|computer-use/i;
const nice=id=>id.replace(/^~/,'').replace(/^.*\//,'').replace(/:free$/,'').split('-').map(w=>/^(gpt|glm)$/i.test(w)?w.toUpperCase():/^(\d|k\d|v\d)/.test(w)?w.toUpperCase():w[0]?.toUpperCase()+w.slice(1)).join(' ').replace(/^(GPT|GLM) /,'$1-');
export const nameOf=(via,id)=>(CAT[via]||mem('cat:'+via)?.L||[]).find(x=>x.i===id)?.n||nice(id||'');
const row=(via,id)=>(CAT[via]||mem('cat:'+via)?.L||[]).find(x=>x.i===id);
/* سقف الصرف الشهري للنماذج المدفوعة: يُحسب من عدد الكلمات الفعلي وسعر الخدمة، ويقف المدفوع وحده عند بلوغه */
const month=()=>new Date().toISOString().slice(0,7);
export const cap=v=>{if(v!==undefined)mem('cap',v);return mem('cap')??500};
export const spent=()=>{const s=mem('spend');return s?.m===month()?s.c:0};
export const spend=(via,id,inn,outt)=>{if(!isPaid(via,id))return;const p=row(via,id)?.p||[3,15];mem('spend',{m:month(),c:spent()+(inn*p[0]+outt*p[1])/1e4})};
export const full=()=>spent()>=cap();
export const isPaid=(via,id)=>via==='openrouter'?!/:free$/.test(id):!!VIA[via].paid||via==='google'&&/neon|carbon/.test(id);
export const effortsOf=(via,id)=>{const e=row(via,id)?.e;return e?.length?e.filter(x=>x!=='none'):via==='groq'?['low','medium','high']:via==='plan'?['low','medium','high','xhigh']:['deepseek','moonshot','dashscope','nvidia','anthropic','xai'].includes(via)?[]:via==='google'?['low','medium','high',...(/helium|neon|hydrogen/.test(id)?['xhigh']:[])]:['low','medium','high']};
/** تكلفة تقريبية للسؤال الواحد بالسنت: رأي ثم تصويتان. */
export const cents=(via,id)=>{const p=row(via,id)?.p;return p?Math.max(.1,(14000*p[0]+2600*p[1])/1e4):null};
function resolve(m,via){const w=m.ways[via],L=CAT[via]||mem('cat:'+via)?.L;if(!L?.length||typeof w==='string'&&L.some(x=>x.i===w))return w;const f=L.filter(x=>via==='openrouter'?x.i.replace('~','').startsWith(m.c+'/'):true),k=String(w).replace(/^.*\//,'').split(/[-:]/)[0];return f.find(x=>x.i.includes(k))?.i||f[0]?.i||w}
export async function catalog(via,key){if(CAT[via])return CAT[via];const c=mem('cat:'+via);if(c&&Date.now()-c.at<864e5)return CAT[via]=c.L;
  const r=await fetch(baseOf(via)+'/models',{headers:key?{authorization:'Bearer '+key}:{},signal:AbortSignal.timeout?.(15000)});if(!r.ok)throw err(r.status===401||r.status===403||r.status===400?'bad_key':'upstream_error');const j=await r.json();
  let L=(j.data||j.models||[]).map(x=>({i:String(x.id||x.name).replace(/^models\//,''),n:x.name&&via==='openrouter'?x.name.replace(/^[^:]+: /,''):'',d:x.created||0,...(x.pricing?{p:[x.pricing.prompt*1e6,x.pricing.completion*1e6]}:{}),...(x.reasoning?.supported_efforts?{e:x.reasoning.supported_efforts.slice().reverse()}:{})})).filter(x=>!BAD.test(x.i));
  if(via==='google')L=L.filter(x=>/^gem(ini|ma)/.test(x.i));if(via==='openai')L=L.filter(x=>/^(gpt|o\d)/.test(x.i));L.forEach(x=>{if(!x.n)x.n=nice(x.i)});L.sort((a,b)=>b.d-a.d||b.i.localeCompare(a.i,'en',{numeric:true}));L=L.slice(0,420);mem('cat:'+via,{at:Date.now(),L});return CAT[via]=L}
/** ما يصلح لهذا العضو من قائمة خدمته. */
export const optionsFor=(m,via)=>{const L=CAT[via]||mem('cat:'+via)?.L||[];return via==='openrouter'?m.c?L.filter(x=>x.i.replace('~','').startsWith(m.c+'/')).slice(0,40):L:m.id==='chatgpt'&&via==='groq'?L.filter(x=>/gpt-oss/.test(x.i)):m.id==='qwen'&&via==='groq'?L.filter(x=>/qwen/.test(x.i)):m.c&&via==='nvidia'?L.filter(x=>x.i.startsWith(m.c+'/')):L.slice(0,60)};

/* ——— الدخول بحساب OpenRouter: يفتح صفحتهم، والموافقة هناك، ثم يعود المفتاح إلى هذا الجهاز ——— */
const b64=a=>btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export async function signIn(){const v=b64(crypto.getRandomValues(new Uint8Array(32)));mem('pkce',{v,at:Date.now()});const c=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))));location.assign(`https://openrouter.ai/auth?callback_url=${encodeURIComponent(location.origin+'/')}&code_challenge=${c}&code_challenge_method=S256`)}
export async function signedIn(){const code=new URLSearchParams(location.search).get('code'),p=mem('pkce');if(!code||!p||Date.now()-p.at>9e5)return null;mem('pkce',null);history.replaceState(null,'',location.pathname+'#prefs');
  const r=await fetch('https://openrouter.ai/api/v1/auth/keys',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code,code_verifier:p.v,code_challenge_method:'S256'})}),j=await r.json().catch(()=>({}));if(!j.key)throw err('sign_in');return addAccount('openrouter',j.key)}

/* ——— التشاور ——— */
/** يشغّل الكل معًا، ولا ينتظر المتأخر: بعد soft يكفي نصفهم على الأقل واثنان. */
function together(L,fn,{soft,hard,signal,skip=[]}){return new Promise((ok,no)=>{const R=L.map(()=>null),ctl=L.map(()=>new AbortController);let left=L.filter((_,i)=>!skip[i]).length,late=false,end=false;
  const stop=()=>{if(end)return;end=true;clearTimeout(a);clearTimeout(b);ctl.forEach((c,i)=>R[i]==null&&c.abort());ok(R)},enough=()=>R.filter(Boolean).length>=Math.max(2,Math.ceil(L.length/2)),a=setTimeout(()=>{late=true;if(enough())stop()},soft),b=setTimeout(stop,hard);
  signal?.addEventListener('abort',()=>{if(!end){end=true;clearTimeout(a);clearTimeout(b);ctl.forEach(c=>c.abort());no(err('cancelled'))}},{once:true});
  L.forEach((m,i)=>fn(m,ctl[i].signal,i).then(x=>{R[i]=x||''},()=>{R[i]=''}).finally(()=>{if(!skip[i])left--;if(left<=0&&!end){R.some(x=>x==null)?setTimeout(stop,1500):stop()}else if(late&&enough())stop()}))})}
const HEAD='أنت عضو في مجلس من المتخصصين في القانون المصري.';
export const opinions=(L,q,ev,o)=>{let n=0;o.step?.('المجلس يدرس',`${L.length} نماذج`);return together(L,(m,s)=>o.speak(m,`${HEAD} ادرس المسألة وحدك، بلا مقدمة، في 120 كلمة على الأكثر:
الرأي: في جملة أو جملتين.
السند: القاعدة وشروطها، وهل تحقق كل شرط في الواقعة. بعد كل قاعدة رمز نصها كما ورد مثل [u123].
العكس: أقوى ما يهدم رأيك.
الناقص: واقعة قد تغيّر الحكم.
لا تذكر رقم مادة أو قانون أو ميعاد ليس في النصوص، ولا تفترض من السائل.

${q}

النصوص:
${clip(ev,m.room||(o.max?26000:15000))}`,s,'think').then(x=>{if(x)o.step?.('المجلس كتب',`${++n} من ${L.length}`);return x}),{soft:o.max?60000:20000,hard:o.max?110000:42000,signal:o.signal})};
/** جولة النقاش، في أعمق تفكير فقط. */
export const debate=(L,A,q,ev,o)=>{o.step?.('المجلس يتشاور','');return together(L,(m,s,i)=>{if(!A[i])return Promise.resolve('');const others=A.filter((x,j)=>x&&j!==i);return o.speak(m,`${HEAD} كتبت رأيًا، ثم وصلتك آراء زملائك. اقرأها بعين الناقد: قد يكون أحدهم أصاب وأخطأت أنت، والعكس.

${clip(q,m.room?700:4000)}

رأيك:
${clip(A[i],m.room?900:3000)}

${others.map((x,j)=>`رأي الزميل ${j+1}:\n${clip(x,m.room?Math.floor(2700/others.length):3000)}`).join('\n\n')}

النصوص:
${clip(ev,m.room?1800:18000)}

اكتب ثلاثة أسطر فقط:
أوافق على: ما أقنعك من كلامهم، ولماذا.
أعترض على: ما تراه خطأ، مع سببه من النصوص ورمز النص. إن لم يوجد فاكتب «لا شيء».
رأيي بعد التشاور: في جملتين.`,s,'think')},{soft:45000,hard:80000,signal:o.signal})};
/** يعرض الرد على كل الأعضاء. كل صوت: ok موافق، no معترض بسببه، late لم يصل. */
export async function vote(L,q,text,ev,o){o.step?.('المجلس يصوّت',`${L.length} نماذج`);
  const R=await together(L,(m,s)=>o.speak(m,`${HEAD} هذا رد مقترح على المسألة. افحصه: هل حكمه صحيح بحسب النصوص؟ هل كل نص مشار إليه يقول ما نُسب إليه؟ هل أُغفل شرط أو استثناء أو تعديل يغيّر النتيجة؟

${clip(q,m.room?900:3500)}

الرد المقترح:
${clip(text,m.room?2600:9000)}

النصوص:
${clip(ev,m.room?3000:15000)}

السطر الأول كلمة واحدة: موافق، أو: معترض.
إن اعترضت فاكتب في السطر الثاني الخطأ وتصحيحه وسنده من النصوص، في جملتين على الأكثر. لا تعترض على الأسلوب ولا على الاختصار.${o.dispute?' الرد يعرض رأيين عمدًا لأن المسألة خلافية: وافق إن كان عرض الرأيين وسندهما أمينًا والتصرف المقترح آمنًا، حتى لو كنت ترجّح أحدهما.':''}`,s,'vote'),{soft:14000,hard:32000,signal:o.signal,skip:o.skip});
  return L.map((m,i)=>{const x=(R[i]||'').trim(),h=x.slice(0,60);return!x?{at:'late',why:''}:/معترض|غير موافق|لا أوافق|أعترض/.test(h)?{at:'no',why:clip(x.replace(/^[\s\S]{0,12}?معترض\s*[.:،-]*\s*/,'').trim(),700)}:/موافق|أوافق/.test(h)?{at:'ok',why:''}:{at:'late',why:''}})}
export const tally=V=>({ok:V.filter(v=>v.at==='ok').length,no:V.filter(v=>v.at==='no').length,late:V.filter(v=>v.at==='late').length});
