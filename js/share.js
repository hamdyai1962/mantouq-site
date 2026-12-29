// المشاركة برابط للقراءة، والدعوات. المحتوى يتشفّر على الجهاز، والمفتاح في جزء ‎#‎ من الرابط فلا يصل للخادم.
import{CFG}from'./config.js';
import{h,fill,add,dialog,toast,confirm,copy,prose,day,many}from'./ui.js';
/** لا تظهر المشاركة والدعوات قبل تحديث قاعدة البيانات وخادم التفكير. */
export const sharing=()=>{try{return!!CFG.share||localStorage.getItem('mantouq:shareon')==='1'}catch{return!!CFG.share}};
const APP='حكيم القانون',THINK=CFG.api+'/functions/v1/think',MAX=409600,enc=new TextEncoder,dec=new TextDecoder;
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('mantouq:'+k)||'null');localStorage.setItem('mantouq:'+k,JSON.stringify(v))}catch{}return null};
const rpc=async(f,b)=>{const r=await fetch(`${CFG.api}/rest/v1/rpc/${f}`,{method:'POST',headers:{apikey:CFG.key,'content-type':'application/json'},body:JSON.stringify(b)});if(!r.ok)throw new Error(f+' '+r.status);return r.json()};
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const un=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),rnd=n=>b64(crypto.getRandomValues(new Uint8Array(n)));
const base=()=>location.origin+location.pathname;
const mine=()=>{let o=LS('shareown');if(!o){o=rnd(32);LS('shareown',o)}return o};

/* ——— الإخفاء ——— */
const D='[0-9٠-٩۰-۹]',ONE='[1١۱]',ZERO='[0٠۰]',SEP='[ \\-]?';
const NID=new RegExp(`(?<!${D})(?:${D}${SEP}){13}${D}(?!${D})`,'g');
const PHONE=new RegExp(`(?<!${D})(?:(?:\\+|${ZERO}${ZERO})${SEP}[2٢۲]${SEP}${ZERO}?${SEP}${ONE}(?:${SEP}${D}){9}|${ZERO}${SEP}${ONE}(?:${SEP}${D}){9}|${ZERO}[2-9٢-٩۲-۹](?:${SEP}${D}){7,8})(?!${D})`,'g');
const nameRe=n=>new RegExp([...n.trim().replace(/[\u064B-\u0652\u0640]/g,'').replace(/\s+/g,' ')].map(c=>/[اأإآٱ]/.test(c)?'[اأإآٱ]':/[هة]/.test(c)?'[هة]':/[يى]/.test(c)?'[يى]':c===' '?'\\s+':c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('[\\u064B-\\u0652\\u0640]*'),'gi');
export function mask(t,names=[]){let s=String(t).replace(NID,'«رقم قومي محجوب»').replace(PHONE,'«رقم تليفون محجوب»');for(const n of[...names].filter(n=>n.trim().length>1).sort((a,b)=>b.length-a.length))s=s.replace(nameRe(n),'«اسم محجوب»');return s}
// يُحذف دائمًا: أسماء الملفات المرفقة وأي مفاتيح أو رموز
const KEYS=/\b(?:sk-[\w-]{16,}|AIza[\w-]{20,}|AQ\.[\w-]{20,}|gsk_\w{16,}|nvapi-[\w-]{16,}|xai-\w{16,}|sb_(?:secret|publishable)_[\w-]{10,}|eyJ[\w-]{10,}\.[\w-]+\.[\w-]+)|#(?:pass|owner|key|s)-[\w.-]+|\b(?:[A-HJKMNP-TV-Z2-9]{5}-){4}[A-HJKMNP-TV-Z2-9]{5}\b/g;
function scrub(t,files){let s=String(t||'').replace(KEYS,'«محذوف»');for(const f of files)s=s.split(f).join('ملف مرفق');return s.replace(/[^\s«»()"'،:]+\.(?:pdf|docx?|xlsx?|txt|rtf|odt|jpe?g|png|webp|heic)(?![\w])/gi,'ملف مرفق')}

/* ——— إنشاء رابط ——— */
export function shareDialog(X,{kind,title,turns,text,files:extra=[]}){
  const files=[...new Set([...extra,...(turns||[]).flatMap(t=>t.files||[])].map(f=>String(f?.name||f)).filter(f=>f.length>3))].sort((a,b)=>b.length-a.length);
  const hide=h('input',{type:'checkbox'}),names=h('textarea',{rows:2,placeholder:'اكتب الأسماء اللي عايز تخفيها، اسم في كل سطر'}),days=h('select',{},[[1,'يوم'],[7,'أسبوع'],[30,'شهر']].map(([v,t])=>h('option',{value:v},t)));days.value='7';
  const view=h('div',{class:'share-view',style:'max-height:38dvh;overflow:auto;border:1.5px dashed var(--line);border-radius:14px;padding:8px 14px;margin-top:12px;overflow-wrap:anywhere'});
  const build=()=>{const N=hide.checked?names.value.split(/[\n,،]+/):null,c=s=>{const x=scrub(s,files);return N?mask(x,N):x};
    return{v:1,kind:kind==='doc'?'doc':'conv',title:c(title||(kind==='doc'?'مستند':'محادثة')),...(turns?{turns:turns.map(t=>({q:c(t.q),a:c(t.a)}))}:{text:c(text)}),at:Date.now()}};
  const show=()=>{names.hidden=!hide.checked;fill(view,body(build()))};hide.addEventListener('change',show);names.addEventListener('input',show);
  const go=h('button',{class:'btn first',onclick:async()=>{go.disabled=true;try{
    const P=build(),raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);
    const e=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode(JSON.stringify(P)))),u=new Uint8Array(12+e.length);u.set(iv);u.set(e,12);const data=b64(u);
    if(data.length>MAX)return toast('ده كبير أوي على رابط واحد. شارك جزء أصغر.');
    const id=rnd(16),r=await rpc('share_put',{p_id:id,p_own:mine(),p_data:data,p_days:+days.value});
    if(r!=='ok')return toast(r==='full'?'مساحة الروابط مليانة. وقّف رابط قديم أو جرّب بعدين.':'ما قدرتش أعمل الرابط.');
    const url=base()+'#s-'+id+'.'+b64(raw);LS('shares',[{id,title:P.title,url},...(LS('shares')||[])].slice(0,200));
    dialog(h('h2',{},'الرابط جاهز'),h('p',{},'أي حد معاه الرابط يقدر يقرأ. وتقدر توقّفه في أي وقت.'),h('input',{class:'share-url',readonly:true,value:url,dir:'ltr',style:'width:100%'}),h('div',{class:'next'},h('button',{class:'btn first',onclick:()=>copy(url,'الرابط اتنسخ')},'انسخ الرابط')))
  }catch(e){console.warn(e);toast('ما قدرتش أعمل الرابط. راجع النت وجرّب تاني.')}finally{go.disabled=false}}},'اعمل الرابط');
  show();
  dialog(h('h2',{},kind==='doc'?'شارك المستند':'شارك المحادثة'),h('p',{},'ده اللي هيتشاف بالظبط. راجعه قبل ما تعمل الرابط.'),view,
    h('label',{style:'display:flex;gap:8px;align-items:center'},hide,'امسح الأسماء والأرقام القومية'),names,h('p',{class:'hint'},'لما تعلّم، الأرقام القومية والتليفونات بتتخفي لوحدها. الأسماء لازم تكتبها.'),
    h('label',{},'الرابط يفضل شغال',days),h('div',{class:'next'},go,h('button',{class:'btn',onclick:()=>document.getElementById('dlg').close()},'إلغاء')))
}
const body=P=>[h('h3',{},String(P.title||'')),...(Array.isArray(P.turns)?P.turns.slice(0,200).flatMap(t=>[h('p',{style:'font-weight:600;margin-top:18px;white-space:pre-wrap'},String(t?.q||'')),...prose(String(t?.a||''))]):prose(String(P.text||'')))];

/* ——— الروابط اللي شاركتها ——— */
export function sharesBox(X){const box=h('div',{class:'sub'});
  const draw=async()=>{const head=h('h2',{},'الروابط اللي شاركتها');if(!LS('shareown'))return fill(box,head,h('p',{class:'src'},'لسه ما شاركتش حاجة.'));fill(box,head,h('p',{class:'src'},'بحمّل…'));
    let R;try{R=await rpc('share_mine',{p_own:mine()})}catch{return fill(box,head,h('p',{class:'warn'},'مش قادر أوصل دلوقتي.'),h('button',{class:'btn',onclick:draw},'جرّب تاني'))}
    const L=LS('shares')||[];
    fill(box,head,R.length?h('ul',{class:'mates'},R.map(r=>{const s=L.find(x=>x.id===r.id);return h('li',{},h('span',{},h('b',{},s?.title||'رابط من جهاز تاني'),h('small',{class:'src'},`ينتهي ${day(r.till)} · اتفتح ${many(r.opens,'مرة','مرتين','مرات')}`)),
      s?.url?h('button',{class:'cite',onclick:()=>copy(s.url,'الرابط اتنسخ')},'انسخ'):null,h('button',{class:'cite',onclick:()=>confirm('توقّف الرابط؟','مش هيفتح عند أي حد تاني.','وقّف',async()=>{try{await rpc('share_drop',{p_id:r.id,p_own:mine()});LS('shares',L.filter(x=>x.id!==r.id));toast('الرابط اتوقف');draw()}catch{toast('ما اتوقفش. جرّب تاني.')}})},'وقّف الرابط'))})):h('p',{class:'src'},'مافيش روابط شغالة.'))};
  draw();return box}

/* ——— صفحة القراءة ——— */
let page=null;
const shut=()=>{page?.remove();page=null};
export async function openShared(X,hash){
  shut();document.getElementById('dlg')?.close();
  const box=h('div',{style:'max-width:760px;margin:0 auto;padding:20px 18px 60px;overflow-wrap:anywhere'},h('p',{class:'src'},'بفتح الرابط…'));
  page=h('div',{id:'shared',role:'main',style:'position:fixed;inset:0;z-index:40;overflow:auto;background:var(--paper,#fff);color:var(--ink,#000)'},box);document.body.append(page);
  const mineHash=location.hash;addEventListener('hashchange',function f(){if(location.hash!==mineHash){removeEventListener('hashchange',f);shut()}});
  const home=h('button',{class:'btn',onclick:()=>{shut();location.hash='home'}},'ارجع لـ'+APP);
  const say=t=>fill(box,h('h2',{},t),h('div',{class:'next'},home));
  const m=String(hash).match(/^#?s-([\w-]{16,40})\.([\w-]{43})$/);if(!m)return say('الرابط ناقص أو مكتوب غلط.');
  let data;try{data=await rpc('share_get',{p_id:m[1]})}catch{return say('مش قادر أوصل دلوقتي. جرّب تاني بعد شوية.')}
  if(!data)return say('الرابط ده خلص أو صاحبه وقّفه.');
  try{const u=un(data),k=await crypto.subtle.importKey('raw',un(m[2]),'AES-GCM',false,['decrypt']),P=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},k,u.subarray(12))));
    fill(box,h('p',{class:'warn soft'},`نسخة للقراءة بس اتشاركت من «${APP}». مين اللي عملها مش معروف، وهي مش رأي قانوني. راجع محامي قبل ما تعتمد عليها.`),body(P),h('div',{class:'next'},home))}
  catch{say('مفتاح الرابط غلط. اطلب الرابط كامل تاني.')}
}

/* ——— الدعوات ——— */
export function passHeaders(){if(!sharing())return{};const p=LS('pass'),o=LS('owner');return{...(p?{'x-pass':p}:{}),...(o?{'x-owner':o}:{})}}
export function usePass(X,code){
  code=String(code||'').toUpperCase();history.replaceState(null,'',base()+'#home');
  if(!/^[A-HJKMNP-TV-Z2-9]{16}$/.test(code))return void dialog(h('h2',{},'الدعوة دي ناقصة'),h('p',{},'اطلب رابط الدعوة كامل تاني.'));
  LS('pass',code);dialog(h('h2',{},'أهلًا بيك في '+APP),h('p',{},'دعوتك اتسجلت على الجهاز ده. اسأل الحكيم على طول.'),h('div',{class:'next'},h('button',{class:'btn first',onclick:()=>document.getElementById('dlg').close()},'يلا نبدأ')))
}
const owner=async(action,x={})=>{const r=await fetch(THINK+'/owner',{method:'POST',headers:{'content-type':'application/json',apikey:CFG.key},body:JSON.stringify({...x,action,owner:LS('owner')})}),j=await r.json().catch(()=>({}));if(!j.ok)throw new Error(j.why||'net');return j};
/** للمالك وحده؛ غيره يرجع null. */
export function invitesBox(X){
  if(!LS('owner'))return null;const box=h('div',{class:'sub'},h('h2',{},'الدعوات'));
  const sel=(L,v,t)=>{const s=h('select',{'aria-label':t[0]},[...new Set([...L,v])].sort((a,b)=>a-b).map(n=>h('option',{value:n},t[1](n))));s.value=String(v);return s};
  const q=n=>n+' سؤال في اليوم';
  const msg=(label,code,each,till)=>`أهلًا ${label}، دي دعوة تدخل بيها «${APP}»:\n${base()}#pass-${code}\nليك ${q(each)} لحد ${day(till)}.`;
  const draw=async made=>{let j;try{j=await owner('pass_list')}catch{return fill(box,h('h2',{},'الدعوات'),h('p',{class:'warn'},'مش قادر أجيب الدعوات دلوقتي.'),h('button',{class:'btn',onclick:()=>draw()},'جرّب تاني'))}
    const{guest=10,def=30}=j.limits||{},run=async(a,x,ok)=>{try{const r=await owner(a,x);if(ok)toast(ok);return r}catch{toast('ما اتنفذش. جرّب تاني.');return null}};
    const gs=sel([0,5,10,20,30,50],guest,['حد الضيف',n=>n?q(n):'الضيوف متوقفين']),ds=sel([10,20,30,50,100],def,['المعتاد للدعوة',q]);
    const save=async()=>{if(await run('limits_set',{guest:+gs.value,def:+ds.value},'اتحفظ'))draw()};gs.addEventListener('change',save);ds.addEventListener('change',save);
    const label=h('input',{'aria-label':'اسم المدعو',placeholder:'الدعوة لمين؟',maxlength:60}),each=sel([10,20,30,50,100],def,['أسئلة في اليوم',q]),dur=sel([7,30,90,365],30,['المدة',n=>({7:'أسبوع',30:'شهر',90:'3 شهور',365:'سنة'})[n]]);
    const make=h('button',{class:'btn first',onclick:async()=>{if(!label.value.trim())return label.focus();make.disabled=true;const r=await run('pass_new',{label:label.value.trim(),each:+each.value,days:+dur.value});make.disabled=false;if(r)draw(msg(label.value.trim(),r.code,+each.value,r.till))}},'اعمل دعوة');
    fill(box,h('h2',{},'الدعوات'),h('div',{class:'form'},h('label',{},'اللي من غير دعوة',gs),h('label',{},'المعتاد للدعوة الجديدة',ds),h('label',{},'دعوة جديدة',label),h('label',{},'أسئلة في اليوم',each),h('label',{},'المدة',dur)),h('div',{class:'next'},make),
      made?h('div',{},h('p',{class:'share-msg',style:'white-space:pre-wrap;overflow-wrap:anywhere'},made),h('p',{class:'hint'},'الكود بيظهر مرة واحدة بس، انسخه دلوقتي.'),h('button',{class:'btn',onclick:()=>copy(made,'رسالة الدعوة اتنسخت')},'انسخ رسالة الدعوة')):null,
      h('ul',{class:'mates'},(j.list||[]).map(p=>h('li',{},h('span',{},h('b',{},p.label),h('small',{class:'src'},p.off?'متوقفة':new Date(p.till)<new Date?'خلصت':`${q(p.each)} · لحد ${day(p.till)}`)),
        p.off?null:h('button',{class:'cite',onclick:()=>confirm('توقّف الدعوة؟',p.label+' مش هيقدر يستعملها تاني.','وقّف',async()=>{if(await run('pass_stop',{hash:p.hash},'الدعوة اتوقفت'))draw()})},'وقّف')))))};
  draw();return box}
