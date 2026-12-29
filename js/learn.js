// التعلم بموافقة المالك: إشارات على الجهاز، سطر مفهوم واحد يُقترح، يُقاس قبل وبعد، ولا يُطبق إلا بضغطة، ويُلغى بضغطة.
import{flat}from'./talk.js';
import{GROUPS}from'./engine.js';
import{h,fill,clip}from'./ui.js';
import{uid}from'./store.js';
import{measure,clean,keyOf,label,box,keep,table}from'./measure.js';

const rx=t=>new RegExp(' (?:و|ف)?(?:ب|ل|ك)?(?:ال|ل)?(?:'+t.replace(/وو/g,'و')+')');
const STOP=new Set('بتاع بتاعه بتاعت بتاعتي بتاعي انا انت هو هي احنا هم ده دي دا كده اللي الي علي عليا عليه عليها في فيه فيها من عن مع ان او ثم لو لما يا ما مش مافيش عايز عايزه عاوز عاوزه محتاج ازاي ايه ليه فين امتي مين كام هل ممكن ينفع يعني بس كمان قبل بعد عند عندي عنده لي له لها ليا كان كانت يكون واحد حد حاجه اعمل يعمل راح جه قال بقي طيب خالص اوي جدا كل غير حق قانون قانونا القانون ماده موقفي الحل ولا ومش وانا وهو وهي تاني التاني'.split(' '));
/** كلمات السؤال المميزة كما ستطابقها الخريطة: بلا أداة تعريف ولا كلمات الحشو. */
export const words=q=>[...new Set(flat(q).replace(/\//g,' ').split(' ').filter(w=>!STOP.has(w)).map(w=>w.replace(/^(?:وال|بال|فال|كال|لل|ال)(?=..)/,'')).filter(w=>w.length>2&&!STOP.has(w)))];
export const lineFor=(q,ref,w)=>{w=w||words(q).sort((a,b)=>b.length-a.length).slice(0,3);return w.length?`${w.join(' + ')} => ${ref}`:''};

export function signal(store,{kind,q,refs=[]}){q=clip(String(q||'').replace(/\s+/g,' ').trim(),200);if(!q||!['none','wrong','fix'].includes(kind))return;
  const B=box(store);B.sig=B.sig.filter(x=>!(x.kind===kind&&x.q===q));B.sig.push({kind,q,refs:refs.slice(0,5),at:Date.now()});B.sig=B.sig.slice(-200);keep(store)}

/** يقرأ سطرًا بصيغة pipeline/concepts.txt: كلمات => قانون:مواد. */
export function parse(line){const[a,b,more]=String(line).split('=>');if(!b||more!==undefined)throw new Error('الصيغة: كلمات => قانون:مادة');
  const neg=[],groups=[],targets=[],alt=x=>x.split('|').map(y=>({not:y.trim().startsWith('-'),w:flat(y)})).filter(y=>y.w);
  for(const part of a.trim().split(/\s\+\s/)){const w=part.split(' -');for(const x of w.slice(1))neg.push(...alt(x).map(y=>y.w));const H=alt(w[0]);neg.push(...H.filter(y=>y.not).map(y=>y.w));const g=H.filter(y=>!y.not).map(y=>y.w);if(g.length)groups.push(g.join('|'))}
  let law='';for(let t of b.split(',')){t=t.trim();if(t.includes(':')){const p=t.split(':');law=p[0].trim();t=p[1].trim()}if(!law||!t)throw new Error('حدد القانون والمادة، مثل 131/1948:157');targets.push([law,t])}
  if(!groups.length||groups.some(g=>g.split('|').some(w=>w.length<2)))throw new Error('لازم كلمة واضحة على الأقل');
  return{groups,neg:neg.join('|'),targets}}
/** يحوّل السطر إلى مدخل خريطة مثل ما يبنيه concepts.py ويحمّله brain.js. */
export async function compile(brain,line){const e=brain.e,p=parse(line),us=[];await e.init();
  for(const[law,art]of p.targets){let u=null;for(const i of law==='0/2014'?[0]:e.core.ref[law]||[]){const d=await e.doc(i);if(law!=='0/2014'&&d.k!=='law')continue;
      const L=await e.article(i,art.split(' ')[0]),x=L.find(z=>z.l==='مادة '+art)||L.find(z=>z.l===`مادة ${art} (نص 2)`)||(await e.units(i,0,art.includes(' ')?e.end(i):0)).find(z=>z.l==='مادة '+art);if(x){u=x.u;break}}
    if(u===null)throw new Error(`${label(law+':'+art)} مش موجودة في القاعدة`);if(!us.includes(u))us.push(u)}
  return[p.groups.map(rx),us,p.neg&&rx(p.neg)]}

export const active=store=>box(store).rules;
/** يركّب المعتمد فوق خريطة المفاهيم (وينزع ما أُلغي). يُنادى عند فتح المنصة. */
export async function applyAll(brain,store){await brain.e.init();await brain.map('');if(!brain.M)return 0;const M=await brain.M,add=[];
  for(const r of active(store))try{const x=await compile(brain,r.line);x.lid=r.id;add.push(x)}catch(e){console.warn('learn',r.line,e.message)}
  for(let i=M.length;i--;)if(M[i].lid)M.splice(i,1);M.push(...add);return add.length}

/** يقترح تعديلًا واحدًا من تصحيحات المستخدم: الأكثر تكرارًا أولًا. */
export async function propose(brain,store){const B=box(store),G={},done=new Set([...B.rules.map(r=>r.line),...B.rejected]);
  for(const s of B.sig)if(s.kind==='fix'&&s.refs[0])(G[s.refs[0]]||=[]).push(s);
  for(const[ref,S]of Object.entries(G).sort((a,b)=>b[1].length-a[1].length||b[1].at(-1).at-a[1].at(-1).at)){
    const W=S.map(s=>words(s.q)),common=W.length>1?W[0].filter(w=>W.every(x=>x.includes(w))).slice(0,3):[];
    for(const s of[...S].reverse()){const line=lineFor(s.q,ref,common.length>1?common:null);if(!line||done.has(line))continue;
      try{const[,us]=await compile(brain,line),near=await(await clean(brain)).near(s.q);if(near.hits.some(x=>us.includes(x.u?.u))&&brain.best(near,2).some(x=>us.includes(x.u.u)))continue}catch{continue}
      return{line,ref,qs:S.map(x=>x.q),problem:`السؤال «${s.q}» ما كانش بيطلّع ${label(ref)} في الأول.`}}}
  return null}

let cache=null;
const state=(brain,store)=>brain.e.v+'|'+active(store).map(r=>r.id).join();
/** يجرب السطر في الذاكرة فقط ويقيس قبل وبعد. أي نقص في أي مجموعة يرفضه. */
export async function trial(brain,line,{store,sets,onStep,signal,qs=[]}={}){
  const x=await compile(brain,line),key=(store?state(brain,store):'')+'|'+(sets||'');
  if(!store||cache?.key!==key)cache={key,r:await measure(brain,{sets,signal,onStep:s=>onStep?.({...s,phase:'قبل'})})};
  const before=cache.r,after=await measure(brain,{sets,signal,extra:[x],onStep:s=>onStep?.({...s,phase:'بعد'})}),lost=[];
  const diff=before.sets.map((a,i)=>{const b=after.sets[i];if(b.read<a.read)lost.push(`«${a.name}»: وصول المادة قل من ${a.read} لـ ${b.read}`);if(b.top2<a.top2)lost.push(`«${a.name}»: أول نصين قلوا من ${a.top2} لـ ${b.top2}`);if(b.mrr<a.mrr-1e-9)lost.push(`«${a.name}»: متوسط الترتيب قل من ${a.mrr.toFixed(3)} لـ ${b.mrr.toFixed(3)}`);
    return{id:a.id,name:a.name,n:a.n,read:[a.read,b.read],top2:[a.top2,b.top2],mrr:[a.mrr,b.mrr]}});
  const B=await clean(brain),C=await clean(brain,[x]),fix=[];
  for(const q of qs){const has=async b=>b.best(await b.near(q),2).some(h=>x[1].includes(h.u.u));fix.push({q,before:await has(B),after:await has(C)})}
  return{line,ok:!lost.length,reason:lost.join('، '),diff,fix,total:{before:before.total,after:after.total},key}}

const note=(B,what,line,t)=>{B.log.unshift({id:uid(),at:Date.now(),what,line,total:t?.total||null,reason:t?.reason||''});B.log=B.log.slice(0,100)};
/** الاعتماد لا يقبل إلا تجربة ناجحة على الحالة الحالية، وإلا يعيدها. */
export async function approve(brain,store,line,t){if(!t||t.line!==line||!t.key.startsWith(state(brain,store)+'|'))t=await trial(brain,line,{store});
  const B=box(store);if(!t.ok){note(B,'refused',line,t);keep(store);return{ok:false,reason:t.reason,trial:t}}
  if(!B.rules.some(r=>r.line===line))B.rules.push({id:uid(),line,at:Date.now(),total:t.total});note(B,'approve',line,t);keep(store);await applyAll(brain,store);return{ok:true,trial:t}}
export function reject(store,line,t){const B=box(store);if(!B.rejected.includes(line))B.rejected.push(line);note(B,'reject',line,t);keep(store)}
export async function rollback(brain,store,id){const B=box(store),r=B.rules.find(x=>x.id===id);if(!r)return;B.rules=B.rules.filter(x=>x.id!==id);note(B,'rollback',r.line);keep(store);await applyAll(brain,store)}

const plain=line=>{try{const p=parse(line);return`لو السؤال فيه ${p.groups.map(g=>'«'+g.split('|').join('» أو «')+'»').join(' ومعاه ')} يبقى اعرض ${p.targets.map(t=>label(t.join(':'))).join('، ')}`}catch{return line}};
const nums=t=>t?.before?`المادة وصلت: ${t.before.read} ← ${t.after.read} من ${t.after.n}. من أول نصين: ${t.before.top2} ← ${t.after.top2}.`:'';
const WHAT={approve:'اعتمدت',reject:'رفضت',rollback:'رجّعت',refused:'اترفض لوحده'};

export function learnPage(X){
  const{brain,store}=X,B=()=>box(store),cards=h('div',{}),log=h('div',{}),probs=h('div',{}),found=h('div',{}),status=h('p',{class:'src',role:'status'});
  const q=h('textarea',{rows:2,id:'teachQ','aria-label':'السؤال',placeholder:'اكتب السؤال زي ما الناس بتقوله'}),find=h('input',{type:'search',id:'teachFind','aria-label':'دوّر على المادة',placeholder:'«مادة 157 مدني» أو كلمات من المادة'});
  let busy=false;
  const fail=e=>status.textContent='ما نفعش: '+e.message;
  function card(c){const res=h('div',{}),inp=h('input',{class:'line','aria-label':'سطر التعديل',value:c.line,dir:'rtl',oninput:()=>{t=null;ok.disabled=true;fill(res);edit.textContent=plain(inp.value)}}),edit=h('p',{},plain(c.line));let t=null;
    const ok=h('button',{class:'btn first ok',type:'button',disabled:true,onclick:async()=>{try{const r=await approve(brain,store,t.line,t);if(r.ok){box_.remove();status.textContent='اتعتمد واشتغل على جهازك.';paint()}else status.textContent='اترفض: '+r.reason}catch(e){fail(e)}}},'اعتمد');
    const run=h('button',{class:'btn try',type:'button',onclick:async()=>{if(busy)return;busy=true;run.disabled=true;ok.disabled=true;
      try{t=await trial(brain,inp.value.trim(),{store,qs:c.qs,onStep:s=>status.textContent=`بقيس ${s.phase} التعديل: ${s.done} من ${s.n}`});status.textContent='';
        fill(res,table(['المجموعة','وصلت (قبل ← بعد)','أول نصين','الترتيب'],t.diff.map(d=>[d.name,`${d.read[0]} ← ${d.read[1]}`,`${d.top2[0]} ← ${d.top2[1]}`,`${d.mrr[0].toFixed(2)} ← ${d.mrr[1].toFixed(2)}`])),
          t.fix.map(f=>h('p',{class:'src'},`«${f.q}»: ${f.after?(f.before?'كانت بتطلع ولسه بتطلع':'بقت تطلع من أول نصين'):'لسه ما بتطلعش من أول نصين'}`)),
          t.ok?h('p',{class:'st live'},'ما قللش أي مجموعة. القرار ليك.'):h('p',{class:'warn'},'اترفض لوحده لأنه بيأذي القياس: '+t.reason));
        ok.disabled=!t.ok;if(!t.ok){note(B(),'refused',t.line,t);keep(store);paintLog()}}catch(e){fail(e)}
      busy=false;run.disabled=false}},'جرّب وقيس');
    const box_=h('div',{class:'card'},h('h3',{},'المشكلة'),h('p',{},c.problem),h('h3',{},'التعديل'),edit,inp,h('h3',{},'الفرق في القياس'),res,
      h('div',{class:'next'},run,ok,h('button',{class:'btn no',type:'button',onclick:()=>{reject(store,inp.value.trim(),t);box_.remove();paint()}},'ارفض')));
    return box_}
  function paintLog(){const R=active(store);fill(log,h('h3',{},`التعديلات الشغالة (${R.length})`),R.length?R.map(r=>h('div',{class:'tile rule'},h('b',{},plain(r.line)),h('p',{class:'src'},nums(r.total)),h('button',{class:'btn back',type:'button',onclick:async()=>{await rollback(brain,store,r.id);paint()}},'رجّعه'))):h('p',{class:'src'},'لسه مافيش.'),
    h('h3',{},'السجل'),B().log.map(l=>h('div',{class:'tile'},h('b',{},`${WHAT[l.what]}: ${plain(l.line)}`),h('p',{class:'src'},[new Date(l.at).toLocaleDateString('ar-EG-u-nu-latn'),nums(l.total),l.reason].filter(Boolean).join(' · ')))))}
  async function paint(){paintLog();const P=B().sig.filter(s=>s.kind!=='fix'&&!B().sig.some(f=>f.kind==='fix'&&f.q===s.q)).slice(-5).reverse();
    fill(probs,P.map(s=>h('div',{class:'tile'},h('b',{},s.q),h('p',{class:'src'},s.kind==='none'?'بحث ما طلّعش حاجة':'إجابة علّمت إنها غلط'),h('button',{class:'btn',type:'button',onclick:()=>{q.value=s.q;find.focus()}},'اختار المادة الصح'))));
    try{const c=await propose(brain,store);if(c&&![...cards.children].some(x=>x.querySelector('input').value===c.line))fill(cards,card(c));else if(!cards.children.length)fill(cards,h('p',{class:'src'},'مافيش اقتراح دلوقتي.'))}catch(e){fail(e)}
    for(const x of[...cards.children])if(cards.children.length>1&&x.tagName==='P')x.remove()}
  const search=async ev=>{ev.preventDefault();if(!q.value.trim())return status.textContent='اكتب السؤال الأول.';try{const r=await brain.e.search(find.value.trim()||q.value,{kinds:GROUPS.laws,k:8});
    const L=r.hits.filter(x=>x.u&&!keyOf(x).endsWith(':'));
    fill(found,L.length?L.map(x=>h('div',{class:'tile hit'},h('b',{},label(keyOf(x))),h('p',{class:'src'},clip(x.u.t,160)),h('button',{class:'btn pick',type:'button',onclick:()=>{const ref=keyOf(x),line=lineFor(q.value,ref);if(!line)return status.textContent='السؤال محتاج كلمات أوضح.';
      signal(store,{kind:'fix',q:q.value,refs:[ref]});fill(found);fill(cards,card({line,qs:[q.value.trim()],problem:`علّمني: «${q.value.trim()}» المفروض يطلّع ${label(ref)}.`}));cards.scrollIntoView({block:'nearest'})}},'دي المادة الصح'))):h('p',{class:'src'},'ما لقيتش مادة. جرّب كلمات تانية.'))}catch(e){fail(e)}};
  applyAll(brain,store).then(paint,fail);
  return h('div',{},h('header',{},h('h1',{},'ماذا تعلمت'),h('p',{},'الحكيم بيقترح، وإنت اللي تقرر. مافيش تعديل بيشتغل من غير «اعتمد»، وكله على جهازك.')),status,cards,probs,
    h('h2',{},'علّم الحكيم بنفسك'),h('form',{class:'form',onsubmit:search},h('label',{},'السؤال',q),h('label',{},'المادة',find),h('button',{class:'btn',type:'submit',id:'teachGo'},'دوّر على المادة')),found,log)}
