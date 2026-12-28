// واجهة عمدة القانون: مربع واحد يتحكم في كل شيء، وكل جملة قانونية مربوطة بنصها.
import{Engine,KIND,GROUPS,place,refKey}from'./engine.js';
import{Brain}from'./brain.js';
import{store,cap,uid}from'./store.js';
import{Drive}from'./drive.js';
import{pages}from'./pages.js';
import{read}from'./files.js';
import{marks,tokens,norm}from'./ar.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
/** ينشئ عنصرًا، والنصوص كلها تدخل كنص لا كشفرة. */
export function h(tag,a,...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(a||{})){if(v==null||v===false)continue;if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='class')e.className=v;else if(k in e&&typeof v!=='string')e[k]=v;else e.setAttribute(k,v===true?'':v)}for(const c of kids.flat(3))if(c!=null&&c!==false)e.append(c);return e}
/** يضع العناصر بعد حذف الفارغ منها. */
export const fill=(e,...k)=>{e.replaceChildren(...k.flat(3).filter(c=>c!=null&&c!==false));return e},add=(e,...k)=>{e.append(...k.flat(3).filter(c=>c!=null&&c!==false));return e};
const icon=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','i');const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#'+n);s.append(u);return s};
const link=(u,t)=>/^https?:\/\//.test(u||'')?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},t):h('span',{},t);
const clip=(t,n)=>t.length>n?t.slice(0,n).replace(/\s\S*$/,'')+'…':t;
const day=d=>new Date(d).toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const iso=d=>{const x=new Date(d);return`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
const num=n=>Number(n).toLocaleString('en-US');
const engine=new Engine(async p=>{const go=()=>fetch('data/'+p).then(r=>{if(!r.ok)throw new Error(p+' '+r.status);return r.json()});try{return await go()}catch{await new Promise(r=>setTimeout(r,500));return go()}});
const brain=new Brain(engine);
let conv=null,busy=null,pending=[],scope='both',view='home',updates=[],runs=[],downloads=null,mic=null;
const SCOPES={both:['قاعدتي ثم الويب','يبحث في النصوص المحفوظة، ثم يراجع الويب بحثًا عن تعديل أو إلغاء'],own:['قاعدتي فقط','أسرع، ومن النصوص المحفوظة وحدها'],deep:['بحث عميق','نموذج أقوى ووقت أطول، للمسائل المركبة والمذكرات'],reverse:['بحث عكسي','الصق نصًا أو إحالة، ونبحث عن أصلها وهل هي صحيحة']};
const ERR={rate_limited:'بلغ النموذج حد الاستخدام الآن. أعد المحاولة بعد دقيقة',session_expired:'انتهت جلستك في Claude. سجّل الدخول ثم أعد المحاولة',refused:'لم يقبل النموذج هذه الصياغة. غيّر السؤال وأعد المحاولة',empty_completion:'لم يصل رد. أعد صياغة السؤال أو قسّمه',prompt_too_large:'المادة المرفقة أكبر من المتاح في مرة واحدة. قلّل الملفات أو قسّم السؤال',upstream_error:'انقطع الاتصال بالنموذج قبل اكتمال الرد. أعد المحاولة'};
const NOAI=new Set(['need_engine','not_granted','sampling_disabled','not_declared','capability_disabled','capability_removed']);

/* ——— رسائل ونوافذ ——— */
let tt;function toast(t,act,fn){const e=$('#toast');e.replaceChildren(t);if(act)e.append(h('button',{onclick:()=>{e.classList.remove('on');fn()}},act));e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),act?7000:3200)}
function dialog(...kids){const d=$('#dlg');fill(d,h('button',{class:'close',type:'button','aria-label':'إغلاق',onclick:()=>d.close()},icon('x')),...kids);if(!d.open)d.showModal();return d}
async function copy(t){try{await navigator.clipboard.writeText(t)}catch{const a=h('textarea',{style:'position:fixed;opacity:0'});a.value=t;document.body.append(a);a.select();try{document.execCommand('copy')}catch{}a.remove()}toast('نُسخ')}
async function save(name,blob){if(!downloads){toast('التنزيل متاح لصاحب الحساب داخل Claude. انسخ النص بدلًا منه');return}try{await downloads.save({filename:name.replace(/[\u064b-\u0652\u0640]/g,'').replace(/[^\u0621-\u064a\w .-]+/g,' ').replace(/[ .]+(\.\w+)$/,'$1').replace(/\s+/g,' ').trim().slice(0,80),data:blob})}catch(e){if(!/declin|dismiss|cancel/i.test(e?.code||''))toast('لم يُحفظ الملف. أعد المحاولة')}}

/* ——— عرض النصوص ——— */
const marked=(t,terms)=>terms?.size?marks(t,terms).map(([x,m])=>m?h('mark',{},x):x):[t];
const stateOf=d=>{const s=engine.state(d);return s?h('span',{class:'st '+s.s},s.t):null};
const origin=d=>[KIND[d.k],['law','const'].includes(d.k)?null:d.d].filter(Boolean).join('، ');
function hitRow(x,terms,onpick){const t=x.u?x.u.t:(x.d.b||'');return h('li',{},h('button',{onclick:()=>onpick(x)},h('b',{},place(x.d,x.u)),h('p',{},marked(clip(t,420),terms)),h('span',{class:'src'},x.u&&!['law','const'].includes(x.d.k)?clip(x.d.t,110):origin(x.d),x.d.k==='law'?' — ':'',stateOf(x.d))))}
/** ورقة السند: النص الكامل، وحالته، وما عدّله، والأحكام التي طبقته. */
async function sheet(d,u,terms,q){
  const art=(u.l.match(/مادة (\d+)/)||[])[1],st=engine.state(d),un=art&&d.un?.find(x=>x[0]===art),box=h('div',{});
  const cite=`${place(d,u)}${['law','const'].includes(d.k)?'':'، '+d.t}`;
  const facts=h('dl',{class:'facts'},st?[h('dt',{},'النفاذ'),h('dd',{},h('span',{class:'st '+st.s},st.t),st.n?h('span',{class:'warnless'},' '+st.n):null)]:null,d.d?[h('dt',{},'التاريخ'),h('dd',{},d.d)]:null,h('dt',{},'المصدر'),h('dd',{},link(d.u,d.s||'المستودع المفتوح للتشريعات')));
  add(box,h('h2',{},place(d,u)),h('p',{class:'where'},d.t,u.p?h('br'):null,u.p||null),un?h('p',{class:'warn'},'للمحكمة الدستورية العليا حكم يذكر هذه المادة في منطوق بعدم الدستورية. اقرأه قبل الاستناد إليها.'):null,h('p',{class:'lawtext'},marked(u.t,terms)),facts);
  const start=engine.core.start[d.i],go=n=>async()=>{const v=await engine.unit(u.u+n);show(d,v,null,q)};
  add(box,h('div',{class:'next'},h('button',{class:'btn first',onclick:()=>copy(`${u.t}\n(${cite})`)},'انسخ النص بإسناده'),h('button',{class:'btn',onclick:()=>{location.hash=`doc-${d.i}-${u.u-start}`;closeSheet()}},'افتحه في القارئ'),u.u>start?h('button',{class:'btn',onclick:go(-1)},'السابق'):null,u.u+1<start+engine.end(d.i)?h('button',{class:'btn',onclick:go(1)},'التالي'):null,q?h('button',{class:'btn',onclick:()=>{brain.skip(q,u.u);toast('لن يظهر مع الأسئلة المشابهة')}},'لا يناسب سؤالي'):null));
  const more=h('div',{});box.append(more);
  (async()=>{const L=art?await engine.cites(d.i,art):[],un2=un?un[1]:[],ids=[...new Set([...un2,...L])];if(ids.length){const ds=await Promise.all(ids.slice(0,8).map(i=>engine.doc(i)));more.append(h('div',{class:'sub'},h('h2',{},ids.length>1?`أحكام ذكرت هذه المادة: ${ids.length}`:'حكم ذكر هذه المادة'),h('ul',{class:'mini'},ds.map(x=>h('li',{},h('button',{onclick:async()=>{const h1=(await engine.search(`المادة ${art} ${q||''}`,{law:x.i,k:1,rerank:false})).hits[0];show(x,h1?.u||(await engine.units(x.i,0,1))[0],null)}},un2.includes(x.i)?h('b',{class:'st dead'},'عدم دستورية: '):null,clip(x.t,110),x.b?h('span',{class:'src'},' '+clip(x.b,120)):null))))))}
    if(d.am?.length){const ds=await Promise.all(d.am.slice(-6).reverse().map(i=>engine.doc(i)));more.append(h('div',{class:'sub'},h('h2',{},`تعديلات لاحقة على القانون: ${d.am.length}`),h('p',{class:'src'},'قد لا يشمل النص المعروض آخرها.'),h('ul',{class:'mini'},ds.map(x=>h('li',{},h('button',{onclick:()=>{closeSheet();location.hash=`doc-${x.i}`}},clip(x.t,120)))))))}})().catch(()=>{});
  return box;
}
const closeSheet=()=>{$('#source').classList.remove('up');if($('#dlg').open)$('#dlg').close();$$('.knot[aria-current]').forEach(k=>k.removeAttribute('aria-current'))};
async function show(d,u,terms,q){const b=await sheet(d,u,terms,q);if(view==='work'){const s=$('#source');s.replaceChildren(h('button',{class:'close','aria-label':'إغلاق',onclick:closeSheet},icon('x')),b);s.scrollTop=0;s.classList.add('up')}else dialog(b)}
async function showRef(law,art){const r=(await engine.byRef(law,art)).filter(x=>x.u)[0];if(r)show(r.d,r.u);else toast('النص غير موجود في القاعدة')}

/* ——— التنقل ——— */
function nav(v,el){view=v;document.body.dataset.view=v;for(const s of $$('main>section'))s.hidden=s.id!==(el||v);$$('.rail [data-go]').forEach(b=>b.dataset.go===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));$('#rail').classList.remove('open');$('[data-do=rail].brand').setAttribute('aria-expanded','false');closeSheet();if(v!=='work')scrollTo(0,0)}
let P;const VIEWS={home(){conv=null;pending=[];chips();nav('home');if(matchMedia('(min-width:921px)').matches)$('#q').focus()},lib:()=>P.lib(),cases:()=>P.cases(),time:()=>P.time(),dates:()=>P.dates(),pulse:()=>P.pulse(),prefs:()=>P.prefs()};
async function route(){const r=location.hash.slice(1),[a,b,c]=r.split('-');if(a==='chat'&&b){const v=store.get('conv',b);if(!v)return VIEWS.home();if(!conv||conv.id!==b){conv={id:b,...structuredClone(v)};openWork()}else nav('work');return}if(a==='doc'&&b)return P.doc(+b,c?+c:null);if(a==='case'&&b)return P.oneCase(b);(VIEWS[a]||VIEWS.home)()}
addEventListener('hashchange',route);

/* ——— القائمة ——— */
function past(){const L=store.list('conv').slice(0,60),box=$('#past');box.replaceChildren(L.length?h('h3',{},'المحادثات'):h('p',{class:'src',style:'color:#A9B8F2'},'محادثاتك تظهر هنا'),h('ul',{},L.map(c=>h('li',{},h('button',{onclick:()=>location.hash='chat-'+c.id},c.title||'محادثة'),h('button',{class:'del','aria-label':'حذف المحادثة '+(c.title||''),onclick:()=>{const v=store.get('conv',c.id);store.del('conv',c.id);past();if(conv?.id===c.id)location.hash='home';toast('حُذفت المحادثة','تراجع',()=>{store.put('conv',c.id,v);past()})}},icon('x'))))))}

/* ——— المربع والملفات ——— */
function chips(){for(const ul of $$('.composer .files')){ul.hidden=!pending.length;ul.replaceChildren(...pending.map((p,i)=>h('li',{class:p.error?'bad':''},p.error?`${p.name}: ${p.error}`:p.busy?`${p.name}: ${p.note||'أقرأ الملف'}`:`${p.name}${p.pages?`، عدد الصفحات ${p.pages}`:''}${p.uncertain?`، كلمات غير مؤكدة: ${p.uncertain}`:''}`,p.text?h('button',{type:'button',onclick:()=>preview(p)},'اعرض النص'):null,h('button',{type:'button','aria-label':'إزالة '+p.name,onclick:()=>{pending.splice(i,1);chips()}},'×'))))}sync()}
function preview(f){const ta=h('textarea',{class:'big','aria-label':'النص المستخرج'});ta.value=f.text;dialog(h('h2',{},f.name),h('p',{class:'src'},f.uncertain?'الكلمات بين ⟦ ⟧ غير مؤكدة. صححها هنا قبل الاعتماد عليها.':'هذا ما قرأناه من الملف. عدّل ما تراه.'),ta,h('div',{class:'next'},h('button',{class:'btn first',onclick:()=>{f.text=ta.value;f.uncertain=(f.text.match(/⟦[^⟧]*⟧/g)||[]).length;if(f.gid){store.delFile(f.gid);store.putFile({...f,gid:undefined})}$('#dlg').close();chips();toast('حُفظ التصحيح')}},'احفظ التصحيح'),h('button',{class:'btn',onclick:()=>copy(f.text)},'انسخ')))}
async function take(list,into=pending,draw=chips){await Promise.all([...list].map(async file=>{const p={name:file.name||'صورة ملصقة',busy:true};into.push(p);draw();const r=await read(file,{sample:brain.sample,note:m=>{p.note=m;draw()}});const i=into.indexOf(p);if(i<0)return;into.splice(i,1,...r);draw()}))}
const picker=$('#picker');let pickTo=null;picker.onchange=()=>{const f=[...picker.files];picker.value='';(pickTo||take)(f)};
function attach(to=take){pickTo=to;if(!brain.drive)return picker.click();const list=h('ul',{class:'mini'}),inp=h('input',{placeholder:'اسم الملف أو كلمة بداخله','aria-label':'ابحث في Google Drive'});
  const go=async e=>{e?.preventDefault();list.replaceChildren(h('li',{},'أبحث في Google Drive…'));try{const r=await brain.drive.search(inp.value,12);list.replaceChildren(...(r.length?r.map(f=>h('li',{},h('button',{onclick:async ev=>{ev.currentTarget.disabled=true;try{const x=await brain.drive.read(f.id);if(!x.text)throw 0;const it={name:f.name,text:x.text,kind:'drive',uncertain:0};to===take?(pending.push(it),chips()):to([],[it]);$('#dlg').close()}catch(er){toast(er?Drive.say(er):'لا نص مقروء في هذا الملف. نزّله وارفعه من جهازك');ev.target.disabled=false}}},h('b',{},f.name),h('span',{class:'src'},' '+f.date)))):[h('li',{},'لا نتائج. جرّب كلمة أخرى')]))}catch(er){list.replaceChildren(h('li',{},Drive.say(er)))}};
  dialog(h('h2',{},'إرفاق'),h('div',{class:'next'},h('button',{class:'btn first',onclick:()=>{$('#dlg').close();picker.click()}},'من الجهاز')),h('div',{class:'sub'},h('h2',{},'من Google Drive'),h('form',{class:'find',onsubmit:go},inp,h('button',{class:'btn'},'ابحث')),list))}
function sync(){for(const f of $$('.composer')){const b=$('.send',f),t=$('textarea',f);b.classList.toggle('stop',!!busy);b.textContent=busy?'أوقف':'اسأل';b.type=busy?'button':'submit';b.disabled=busy?false:!(t.value.trim()||pending.some(p=>p.text))||pending.some(p=>p.busy)}$$('[data-scope]').forEach(e=>e.textContent=SCOPES[scope][0]);$$('[data-do=scope]').forEach(b=>b.setAttribute('aria-pressed',scope!=='both'))}
for(const f of $$('.composer')){const t=$('textarea',f);f.addEventListener('submit',e=>{e.preventDefault();if(!busy&&!$('.send',f).disabled)ask(t.value.trim())});$('.send',f).addEventListener('click',()=>{if(busy)busy.abort()});
  t.addEventListener('input',()=>{sync();if(t.id==='q')listen(t.value)});t.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();f.requestSubmit()}});
  t.addEventListener('paste',e=>{const x=[...(e.clipboardData?.files||[])];if(x.length){e.preventDefault();take(x)}});
  f.addEventListener('dragover',e=>{e.preventDefault();f.classList.add('drop')});f.addEventListener('dragleave',()=>f.classList.remove('drop'));f.addEventListener('drop',e=>{e.preventDefault();f.classList.remove('drop');if(e.dataTransfer.files.length)take(e.dataTransfer.files)})}

/* ——— الجدار الذي يسمع ——— */
let wall=[],lt,ln=0;
function buildWall(){const L=Math.max(7,Math.min(10,Math.round(innerHeight/98))),w=$('#wall');w.replaceChildren(...Array.from({length:L},(_,i)=>{const it=wall.filter((_,j)=>j%L===i),row=[...it,...it.slice().reverse()].slice(0,5),lane=h('div',{class:'lane',style:`--t:${130+i*17%70}s`});for(let k=0;k<2;k++)for(const[t]of row)lane.append(h('span',{},t));return lane}))}
function listen(q){clearTimeout(lt);const n=++ln;if(q.trim().length<4){$('.home').classList.remove('listening');$('#heard').replaceChildren();$$('.lane span.hit').forEach(s=>{s.classList.remove('hit');if(s.dataset.o)s.textContent=s.dataset.o});return}
  lt=setTimeout(async()=>{let r,H;try{const[a,b]=await Promise.all([engine.search(q,{k:3,perDoc:1,kinds:GROUPS.laws}),engine.search(q,{k:4,perDoc:1})]);r=a;const s=new Set;H=[a.hits[0],b.hits.find(x=>GROUPS.rulings.includes(x.d.k)),...a.hits,...b.hits].filter(x=>x?.u&&!s.has(x.u.u)&&s.add(x.u.u)).slice(0,5)}catch{return}if(n!==ln)return;if(!H.length)return;$('.home').classList.add('listening');
    const e=2,spans=$$('.lane').filter((_,i,a)=>i<e||i>=a.length-e).map(l=>[...l.children].map(s=>{const b=s.getBoundingClientRect();return[Math.min(b.right,innerWidth)-Math.max(b.left,0)-Math.abs((b.left+b.right-innerWidth)/2)*.2,s]}).sort((x,y)=>y[0]-x[0])[0]?.[1]).filter(Boolean);$$('.lane span.hit').forEach(s=>s.classList.remove('hit'));
    const order=[0,3,1,2];H.slice(0,spans.length).forEach((x,i)=>{const s=spans[order[i]]||spans[i];if(!s)return;s.dataset.o??=s.textContent;const m=marks(x.u.t.replace(/\s+/g,' '),r.terms),at=m.findIndex(y=>y[1]),from=Math.max(0,m.slice(0,at).map(y=>y[0]).join('').length-24);s.textContent=clip(x.u.t.replace(/\s+/g,' ').slice(from).replace(/^[-–.،: ]+/,''),84);s.classList.add('hit')});
    $('#heard').replaceChildren('الأقرب حتى الآن: ',...H.slice(0,2).flatMap((x,i)=>[i?'، و':'',h('button',{onclick:()=>show(x.d,x.u,r.terms)},clip(place(x.d,x.u),52))]))},260)}

/* ——— المحادثة ——— */
function openWork(){nav('work');const s=$('#matterSel');s.replaceChildren(h('option',{value:''},'بلا قضية'),...store.list('matters').map(m=>h('option',{value:m.id},m.name)));s.value=conv.matter||'';s.onchange=()=>{conv.matter=s.value;keep()};$('#turns').replaceChildren();$('#source').replaceChildren(h('p',{class:'src'},'اضغط أي سند في الإجابة ليظهر نصه الكامل هنا.'));conv.turns.forEach(t=>drawTurn(t));pending=[];chips();requestAnimationFrame(()=>{const l=$('#turns').lastElementChild;if(l)l.scrollIntoView({block:'start'})})}
function keep(){if(!conv?.turns.length)return;const{id,...v}=conv;while(JSON.stringify(v).length>110000&&v.turns.length>1)v.turns.shift();store.put('conv',id,{...v,at:Date.now()});past()}
async function ask(q,o={}){
  if(busy)return;if(!q)q='راجع الملفات المرفقة: ما موضوعها، وما موقفي القانوني، وما الذي ينبغي عمله الآن؟';
  if(!conv){conv={id:uid(),title:clip(q,60),matter:'',turns:[]};openWorkSoon()}
  const files=pending.filter(p=>p.text);pending=[];$$('.composer textarea').forEach(t=>t.value='');clearTimeout(lt);
  const t={q,at:Date.now(),scope:o.scope||scope,mode:o.mode||'answer',facts:o.facts||[],files:files.map(f=>f.name),steps:[],lines:null,v:engine.core?.v};
  const before=conv.turns.slice();conv.turns.push(t);busy=new AbortController;const sig=busy.signal,el=drawTurn(t);chips();el.scrollIntoView({behavior:'smooth',block:'start'});
  try{
    await engine.init();t.v=engine.core.v;await store.loadFiles();for(const f of files)await store.putFile({name:f.name,text:f.text,pages:f.pages||0,kind:f.kind||'',uncertain:f.uncertain||0,conv:conv.id,matter:conv.matter||''});
    const mine=store.files(f=>f.conv===conv.id||conv.matter&&f.matter===conv.matter),step=(a,b)=>{t.steps.push([a,b||'']);el.update()};
    if(t.scope==='reverse'){const r=await engine.search(q,{k:8});t.near=r.hits.filter(x=>x.u).map(x=>x.u.u);el.near=r;step('قارنت بالنصوص المحفوظة',`${t.near.length} الأقرب`);if(brain.sample){step('أبحث عن الأصل في الويب');t.web=await brain.reverse(q,sig);t.webTitle='نتيجة البحث العكسي'}}
    else{
      const m=conv.matter&&store.get('matters',conv.matter);
      const r=await brain.ask(q,{history:before.filter(x=>x.raw),files:mine,matter:m,facts:t.facts,scope:t.scope,deep:t.scope==='deep',mode:t.mode,updates,signal:sig,onStep:step,onNear:n=>{el.near=n},onUpdate:p=>{t.lines=p.lines;t.doc=p.doc;el.update()}});
      el.near=r.near;t.near=r.near.hits.filter(x=>x.u).map(x=>x.u.u);el.ctx=r.ctx;
      if(r.parsed){t.lines=r.parsed.lines.filter(l=>!['ذاكرة'].includes(l.k));t.doc=r.parsed.doc;t.raw=r.raw.slice(0,14000);t.truncated=r.parsed.truncated;
        const used=[...new Set([...t.lines.flatMap(l=>l.ids||[]),...(t.doc?.cites||[])])];t.cites={};for(const i of used){const x=r.ctx.seen.get(i);if(x)t.cites[i]={p:place(x.d,x.u),r:refKey(x.d),t:x.d.t,x:x.u.t.slice(0,900),...(x.d.upd?{n:x.d.upd}:{})}}
        for(const l of r.parsed.lines.filter(l=>l.k==='ذاكرة'&&l.t.length>6)){if(store.list('memory').some(m=>norm(m.text)===norm(l.t)))continue;const id=uid();store.put('memory',id,{text:l.t,conv:conv.id});(t.mem=t.mem||[]).push([id,l.t])}
        el.update();keep();
        if(t.scope!=='own'&&used.length){el.webbing=true;el.update();try{t.web=await brain.web(r.ctx,used,sig)}catch(e){if(e.code!=='cancelled')t.webErr=true}el.webbing=false}}
      else t.noai=true}
  }catch(e){console.warn(e);if(NOAI.has(e?.code))t.noai=true;else if(e?.code==='cancelled')t.err='أوقفت الإجابة';else t.err=ERR[e?.code]||'تعذر إكمال الإجابة. تأكد من الاتصال وأعد المحاولة';if(e?.code==='refused'){t.lines=null;t.doc=null}}
  busy=null;el.done=true;el.update();keep();sync();if(location.hash!=='#chat-'+conv.id)history.replaceState(null,'','#chat-'+conv.id);
}
function openWorkSoon(){const p=pending;openWork();pending=p}
async function cited(t,i){const c=t.cites?.[i],u=+i.slice(1);if(t.v===engine.core?.v||!c){await engine.init();const un=await engine.unit(u);return{d:await engine.doc(engine.docOf(u)),u:un}}const a=(c.p.match(/مادة (\d+)/)||[])[1];const r=(await engine.byRef(c.r,a)).filter(x=>x.u)[0];return r||{d:{i:0,k:'dec',t:c.t,d:''},u:{u,l:c.p,t:c.x,p:''}}}
function drawTurn(t){
  const el=h('article',{class:'turn'}),steps=h('div',{class:'steps'}),body=h('div',{}),panel=h('div',{});let mode='op',sig='',on=new Set;
  add(el,h('p',{class:'asked'},t.q,t.facts?.length?h('span',{class:'src'},'\nبافتراض: '+t.facts.join('؛ ')):null,t.files?.length?h('span',{class:'src'},'\n'+t.files.join('، ')):null),steps,body);
  const terms=new Set(tokens(t.q)),open=async i=>{const n=t.cites?.[i]?.n||el.ctx?.seen.get(i)?.d.upd;if(n){const x=updates.find(y=>y.id===n);return x?P.openNew(x):toast('هذا الخبر لم يعد في قائمة الرصد')}const{d,u}=await cited(t,i);show(d,u,terms,t.q);};
  const citeBtn=i=>h('button',{class:'cite',onclick:()=>open(i)},t.cites?.[i]?.p||(el.ctx?.seen.get(i)?place(el.ctx.seen.get(i).d,el.ctx.seen.get(i).u):seenPlace(i)));
  const seenPlace=i=>'النص';
  const warn=l=>l.bad?.length?h('span',{class:'warn'},`غير مسند: ${l.bad.join('، ')}. لم نجده في النصوص التي قرأناها، فلا تعتمد عليه قبل مراجعته.`):l.k==='سند'&&!l.ids?.length&&el.done?h('span',{class:'warn'},'استنتاج بلا نص مباشر يسنده.'):null;
  const liSet=(li,l)=>{const s=l.t+'|'+(l.ids||[]).join()+'|'+(l.bad||[]).join()+(el.done?'d':'');if(li._s===s)return;li._s=s;li.className=l.k==='فجوة'?'gap':'';fill(li,h('button',{class:'knot','aria-label':l.ids?.length?'اعرض السند':'بلا سند',disabled:!l.ids?.length,onclick:e=>{open(l.ids[0]);$$('.knot[aria-current]').forEach(k=>k.removeAttribute('aria-current'));e.currentTarget.setAttribute('aria-current','true')}}),l.t,...(l.ids||[]).map(citeBtn),warn(l))};
  let verdict,thread;
  const text=()=>{const L=t.lines||[],f=l=>l.t+(l.ids?.length?` (${l.ids.map(i=>t.cites?.[i]?.p).filter(Boolean).join('، ')})`:'');return[...L.filter(l=>l.k==='رأي'||l.k==='رد').map(l=>l.t),L.some(l=>l.k==='سند')?'\nالأسانيد':'',...L.filter(l=>l.k==='سند').map(f),L.some(l=>l.k==='فجوة')?'\nما يلزم استكماله':'',...L.filter(l=>l.k==='فجوة').map(f),L.some(l=>l.k==='خصم')?'\nالاعتراض المتوقع والرد عليه':'',...L.filter(l=>l.k==='خصم').map(l=>f({...l,t:l.t.replace(/\s*\|\|\s*/,'. والرد: ')}))].filter(Boolean).join('\n')};
  const exports=(title,get)=>[h('button',{class:'btn',onclick:async()=>{toast('أجهّز ملف Word');save(title+'.docx',await(await import('./out.js')).word(title,get()))}},'Word'),h('button',{class:'btn',onclick:async()=>{toast('أجهّز ملف PDF');save(title+'.pdf',await(await import('./out.js')).pdf(title,get()))}},'PDF'),h('button',{class:'btn',onclick:()=>copy(get())},'انسخ')];
  function opinion(){
    const L=t.lines||[],V=L.filter(l=>l.k==='رأي').map(l=>l.t).join(' '),R=L.filter(l=>l.k==='رد');if(!verdict){verdict=h('h2',{class:'verdict'});thread=h('ol',{class:'thread'});panel.append(verdict,thread)}
    if(verdict.textContent!==V)verdict.textContent=V;verdict.hidden=!V;const S=L.filter(l=>l.k==='سند'||l.k==='فجوة');S.forEach((l,i)=>{let li=thread.children[i];if(!li){li=h('li',{});thread.append(li)}liSet(li,l)});while(thread.children.length>S.length)thread.lastElementChild.remove();
    $('.rest',panel)?.remove();const rest=h('div',{class:'rest'});panel.append(rest);
    if(R.length)rest.append(h('p',{class:'reply'},R.map(l=>l.t).join('\n')));
    if(t.doc){const d=h('div',{class:'doc',contenteditable:el.done?'true':'false',spellcheck:'false','aria-label':'نص المستند، قابل للتعديل'});d.append(h('h3',{},t.doc.title),t.doc.body);d.addEventListener('blur',()=>{const x=d.innerText.split('\n');t.doc.title=x.shift().trim()||t.doc.title;t.doc.body=x.join('\n').trim();keep()});rest.append(h('div',{class:'paperwrap'},d));
      if(el.done){if(t.doc.bad?.length)rest.append(h('p',{class:'warn'},`راجع قبل التقديم. إحالات لم نجد نصها: ${t.doc.bad.join('، ')}`));if(t.doc.cites?.length)rest.append(h('p',{class:'src'},'أسانيد المستند: ',t.doc.cites.map(citeBtn)));rest.append(h('div',{class:'next'},exports(t.doc.title,()=>t.doc.body)))}}
    if(!el.done)return;
    const A=L.filter(l=>l.k==='لو');if(A.length&&!t.doc)rest.append(h('div',{class:'sub'},h('h2',{},'ماذا لو؟'),A.map(l=>{const b=h('button',{class:'sw',role:'switch','aria-checked':String(on.has(l.t)),onclick:()=>{on.has(l.t)?on.delete(l.t):on.add(l.t);b.setAttribute('aria-checked',on.has(l.t));go.hidden=!on.size}},h('i',{}),l.t);return b})));
    const go=h('button',{class:'btn first',hidden:!on.size,onclick:()=>ask(t.q,{facts:[...(t.facts||[]),...on]})},'أعد الرأي بهذه الوقائع');if(A.length&&!t.doc)rest.lastElementChild.append(go);
    const M=L.filter(l=>l.k==='ميعاد');if(M.length)rest.append(h('div',{class:'sub'},h('h2',{},'مواعيد'),M.map(l=>{const[w,n]=l.t.split(/\s*\|\|\s*/);return h('p',{},w,n?`: ${n} `:' ',l.ids.map(citeBtn),' ',h('button',{class:'cite',onclick:()=>{P.pre={name:w,n,cite:l.ids[0]&&t.cites?.[l.ids[0]]?.p};location.hash='dates'}},'احسب آخر يوم'))})));
    if(t.mem?.length)rest.append(h('p',{class:'src'},'حفظت في ذاكرتك: ',t.mem.map(([id,x])=>store.get('memory',id)?h('span',{},x,' ',h('button',{class:'cite',onclick:e=>{store.del('memory',id);e.currentTarget.parentElement.remove();toast('أزلتها من الذاكرة')}},'انس'),' '):null)));
    if(!t.doc&&V)rest.append(h('div',{class:'next'},exports('رأي قانوني - '+clip(t.q,40).replace('…',''),text)));
    const N=L.filter(l=>l.k==='تالي');if(N.length)rest.append(h('div',{class:'next'},N.map(l=>h('button',{class:'btn first',onclick:()=>ask(l.t)},l.t))));
  }
  function foe(){const F=(t.lines||[]).filter(l=>l.k==='خصم');return h('div',{class:'foe'},F.length?F.map(l=>{const[a,b]=l.t.split(/\s*\|\|\s*/);return h('div',{class:'obj'},h('q',{},a),b?h('p',{},'الرد: '+b,l.ids.map(citeBtn)):null,warn(l))}):h('p',{class:'src'},'لا اعتراضات في هذه الإجابة.'),el.done&&brain.sample?h('div',{class:'next'},h('button',{class:'btn first',onclick:()=>ask('هاجم هذا الرأي كما يفعل محامي الخصم: '+clip(t.q,160),{mode:'attack'})},'هجوم أعمق على موقفي')):null)}
  const nearBox=h('ul',{class:'near'});async function near(){let H=el.near?.hits;if(!H&&t.near){await engine.init();H=t.v===engine.core?.v?await Promise.all(t.near.map(async u=>({u:await engine.unit(u),d:await engine.doc(engine.docOf(u))}))):[];el.near={hits:H,terms}}nearBox.replaceChildren(...(H||[]).filter(x=>x.u).map(x=>hitRow(x,el.near?.terms||terms,y=>show(y.d,y.u,el.near?.terms||terms,t.q))));if(!nearBox.children.length)nearBox.append(h('li',{class:'src'},'لا نصوص قريبة محفوظة.'))}
  const web=()=>t.web?h('div',{class:'sub web'},h('h2',{},t.webTitle||'مراجعة الويب'),h('p',{},t.web.text.replace(/\*\*|^#+ /gm,'')),t.web.sources?.length?h('ul',{},t.web.sources.slice(0,8).map(s=>h('li',{},link(s.url,s.title||s.url)))):null):el.webbing?h('p',{class:'src sub'},'أراجع الويب بحثًا عن تعديل أو إلغاء…'):t.webErr?h('p',{class:'src sub'},'تعذرت مراجعة الويب هذه المرة. راجع آخر التعديلات بنفسك.'):null;
  let built=null;
  el.update=()=>{
    const live=!el.done&&t===conv?.turns.at(-1)&&busy;steps.replaceChildren(live?h('ol',{},t.steps.slice(-5).map(([a,b],i,A)=>h('li',{class:i===A.length-1?'now':''},a,b?h('span',{},` (${b})`):null)),t.steps.length?null:h('li',{class:'now'},'أبحث في النصوص')):t.steps.length?h('details',{},h('summary',{},`${t.steps.length} خطوات بحث`),h('ol',{},t.steps.map(([a,b])=>h('li',{},a,b?` (${b})`:'')))):'');
    const has=t.lines?.length||t.doc,opin=has&&(t.lines||[]).some(l=>l.k==='رأي'),key=[has?1:0,opin?1:0,mode].join();
    if(built!==key){built=key;verdict=null;panel.replaceChildren();body.replaceChildren(opin?h('div',{class:'modes'},[['op','الرأي'],['foe','محامي الخصم'],['near','النصوص']].map(([k,x])=>h('button',{'aria-pressed':String(mode===k),onclick:()=>{mode=k;el.update()}},x))):'',panel)}
    if(!has||mode==='near'){const why=!has&&(t.err||t.noai)?'1':'';if(!panel.contains(nearBox)||(panel.dataset.why||'')!==why){panel.dataset.why=why;panel.replaceChildren(!has&&(t.noai||t.err)?h('p',{class:t.err?'warn':'reply'},t.err||(window.claude?.open?['هذه أقرب النصوص إلى سؤالك من القاعدة. لكتابة الرأي والمذكرات شغّل النموذج المجاني، وهي خطوة واحدة تأخذ دقيقة. ',h('button',{class:'btn first',onclick:()=>{P.prefs().then(()=>document.getElementById('engine')?.scrollIntoView({behavior:'smooth'}))}},'شغّل النموذج المجاني')]:'هذه أقرب النصوص إلى سؤالك من القاعدة. لكتابة الرأي والمذكرات، افتح الصفحة وأنت مسجل الدخول في Claude ووافق على طلب استخدامه.')):'',nearBox)}if(el.near||t.near)near()}
    else if(mode==='foe')panel.replaceChildren(foe());else opinion();
    $('.tail',el)?.remove();const w=web(),tail=h('div',{class:'tail'},has&&t.err?h('p',{class:'warn'},t.err):null,t.truncated?h('p',{class:'warn'},'توقف النص قبل نهايته. اكتب «أكمل» لمتابعته.'):null,w,(t.err||t.noai)&&el.done&&brain.sample?h('div',{class:'next'},h('button',{class:'btn',onclick:()=>{conv.turns=conv.turns.filter(x=>x!==t);el.remove();ask(t.q,{facts:t.facts})}},'أعد المحاولة')):null);el.append(tail)};
  if(t!==conv?.turns.at(-1)||!busy)el.done=true;el.update();$('#turns').append(el);return el;
}
/* ——— أوامر عامة ——— */
const dark=()=>document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
function theme(v){document.documentElement.dataset.theme=v;try{localStorage.setItem('mantouq:theme',v)}catch{}}
const DO={rail(){const r=$('#rail').classList.toggle('open');$('.rail .brand').setAttribute('aria-expanded',r)},theme(){theme(dark()?'light':'dark')},attach(){attach()},
  scope(){dialog(h('h2',{},'أين أبحث؟'),h('div',{},Object.entries(SCOPES).map(([k,[a,b]])=>h('button',{class:'pick','aria-pressed':String(scope===k),onclick:()=>{scope=k;store.pref('scope',k==='reverse'?'both':k);sync();$('#dlg').close();if(k==='reverse')$(view==='work'?'#q2':'#q').placeholder='الصق النص أو الإحالة التي تريد أصلها'}},h('b',{},a),h('span',{class:'src'},b)))))},
  mic(){if(!mic)return;const t=$(view==='work'?'#q2':'#q');if(mic.on){mic.d.stop();return}mic.base=t.value;mic.t=t;mic.d.start().catch(e=>{if(e?.code==='not_granted')$$('[data-do=mic]').forEach(b=>b.hidden=true);else toast('لم يبدأ الإملاء. اضغط مرة أخرى')})}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do],[data-go],[data-fill]');if(!b)return;if(b.dataset.do)DO[b.dataset.do]?.();else if(b.dataset.go){const g=b.dataset.go;if(location.hash==='#'+g||g==='home'&&!location.hash)VIEWS[g]();else location.hash=g}else{const q=$('#q');q.value=b.dataset.fill;q.focus();sync();listen(q.value)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
$('#dlg').addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
P=pages({$,$$,h,fill,add,icon,link,clip,day,iso,num,engine,brain,store,uid,toast,dialog,copy,save,hitRow,show,showRef,nav,ask,attach,take,preview,past,stateOf,origin,marked,tokens,norm,place,KIND,GROUPS,refKey,get updates(){return updates},get runs(){return runs},startWith(q,m){conv={id:uid(),title:clip(q||'محادثة',60),matter:m||'',turns:[]};openWork();const t=$('#q2');t.value=q||'';sync();t.focus()}});

/* ——— الإقلاع ——— */
// خارج claude.ai تعمل الصفحة بنماذج مفتوحة المصدر (open.js) وبالواجهة نفسها
if(!window.claude?.use&&!/(^|\.)(claude\.ai|claudeusercontent\.com|anthropic\.com)$/.test(location.hostname))await import('./open.js').catch(e=>console.warn('open',e));
try{const t=localStorage.getItem('mantouq:theme');if(t)document.documentElement.dataset.theme=t}catch{}
store.on=e=>toast(e?.code==='quota_exceeded'?'امتلأت مساحة الحفظ. احذف ملفات قديمة':'لم يُحفظ آخر تغيير في حسابك، وهو محفوظ على هذا الجهاز');
sync();route();
engine.get('wall.json').then(w=>{wall=w;buildWall();let r;addEventListener('resize',()=>{clearTimeout(r);r=setTimeout(buildWall,250)})}).catch(()=>{});
engine.init().catch(()=>toast('تعذر تحميل النصوص. تأكد من الاتصال ثم أعد تحميل الصفحة'));
addEventListener('note',e=>toast(String(e.detail)));
cap('sample',20000).then(s=>{brain.sample=s});
cap('downloads',20000).then(d=>{downloads=d});
cap('mcp',20000).then(m=>{if(m)brain.drive=new Drive(m)});
cap('dictation',20000).then(d=>{if(!d)return;mic={d,on:false};$$('[data-do=mic]').forEach(b=>b.hidden=false);d.onFinal(({text})=>{mic.base=(mic.base?mic.base.trimEnd()+' ':'')+text;mic.t.value=mic.base;mic.t.dispatchEvent(new Event('input'))});d.onPartial(({text})=>{mic.t.value=(mic.base?mic.base.trimEnd()+' ':'')+text});d.onState(({state})=>{mic.on=state==='listening';$$('[data-do=mic]').forEach(b=>b.setAttribute('aria-pressed',mic.on))})});
store.init().then(async()=>{const s=store.pref('scope');if(s&&SCOPES[s])scope=s;past();sync();if(view!=='home'&&view!=='work')route();else if(location.hash.startsWith('#chat-')&&!conv)route();
  const u=await store.updates();updates=u.items.sort((a,b)=>String(b.date).localeCompare(a.date));runs=u.runs.sort((a,b)=>String(b.at).localeCompare(a.at));
  // الرصد اليومي يحدّث حالة نفاذ القوانين المتأثرة، والأحدث يغلب
  engine.init().then(()=>{for(const x of[...updates].reverse())for(const y of Array.isArray(x.affects)?x.affects:[])if(/^\d+\/\d{4}$/.test(y?.law)&&['live','dead','future','maybe'].includes(y.s))engine.status[y.law]={s:y.s,t:String(y.t||''),n:String(y.n||'')}}).catch(()=>{});const seen=store.pref('seen')||'',n=updates.filter(x=>String(x.found||x.date)>seen).length,b=$('#newCount');b.hidden=!n;b.textContent=n;if(view==='pulse')P.pulse()});
// إن صدرت نسخة جديدة والصفحة مفتوحة، يعود ما كتبته ولم ترسله.
try{const hot=window.claude?.hot;hot?.snapshot?.(()=>({q:$('#q').value,q2:$('#q2').value}));hot?.ready?.(d=>{for(const k of['q','q2'])if(d?.[k]&&!$('#'+k).value)$('#'+k).value=d[k];sync()})}catch{}
