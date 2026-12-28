// واجهة عمدة القانون: محادثة طبيعية تتحكم في كل شيء، وكل جملة قانونية مربوطة بنصها.
import{Engine,KIND,GROUPS,place,refKey}from'./engine.js';
import{Brain}from'./brain.js';
import{store,cap,uid}from'./store.js';
import{Drive}from'./drive.js';
import{pages}from'./pages.js';
import{read}from'./files.js';
import{marks,tokens,norm}from'./ar.js';
import{refs}from'./refs.js';
import{plan,lawful,commands,flat}from'./talk.js';
import{drawTurn as draw,plain}from'./turn.js';
import{rose,mood}from'./rose.js';
import{$,$$,h,fill,add,icon,link,clip,day,iso,num,left,leftText,prose,toast,dialog,confirm,copy,voice}from'./ui.js';
// رقم نسخة القاعدة في كل عنوان، حتى لا يجتمع فهرس جديد مع نص قديم محفوظ في المتصفح
const engine=new Engine(async p=>{const open=window.claude?.open,u='data/'+p+(open&&engine.v&&p!=='core.json'?'?v='+encodeURIComponent(engine.v):''),go=()=>fetch(u,p==='core.json'&&open?{cache:'no-cache'}:{}).then(r=>{if(!r.ok)throw new Error(p+' '+r.status);return r.json()});try{return await go()}catch{await new Promise(r=>setTimeout(r,500));return go()}});
const brain=new Brain(engine);
let on_;const ready=new Promise(r=>on_=r);
let conv=null,busy=null,pending=[],scope='both',view='home',updates=[],runs=[],downloads=null,mic=null,P;
const SCOPES={both:['توافق النماذج','النماذج اللي شغّلتها بتدرس سؤالك في نفس الوقت، وتوافق على رد واحد'],deep:['أعمق تفكير','بحث أطول، وبحث عكسي، ونقاش بين النماذج، وتصويت لحد 3 مرات. بياخد وقت'],fast:['رد سريع','نموذج واحد من غير تشاور'],own:['من المكتبة بس','من النصوص المحفوظة وحدها، من غير ما يدوّر بره'],reverse:['بحث عكسي','الصق نص أو رقم مادة، وأقول لك أصله وهل هو صحيح']};
const ERR={rate_limited:'النموذج وصل لحد الاستخدام دلوقتي. استنى دقيقة.',session_expired:'جلستك في Claude انتهت. سجّل الدخول تاني.',refused:'النموذج ما قبلش الصياغة دي. غيّرها شوية.',empty_completion:'ما وصلنيش رد.',prompt_too_large:'الورق كتير على مرة واحدة. قلّل الملفات أو قسّم السؤال.',upstream_error:'الاتصال بالنموذج اتقطع قبل ما يخلص.',bad_key:'Google ما قبلتش المفتاح. راجعه من الإعدادات.',strong_busy:'Gemini عليه ضغط أو وصل لحده دلوقتي، ومش هديك رأي من نموذج أضعف مكانه. جرّب كمان دقيقة.',day_limit:'خلص عدد الأسئلة المسموح للنهارده على محرك المنصة. تقدر تكمّل بمفتاحك المجاني من الإعدادات.'};
const NOAI=new Set(['need_engine','not_granted','sampling_disabled','not_declared','capability_disabled','capability_removed']);
const save_=async(name,blob)=>{if(!downloads){toast('التنزيل متاح لصاحب الحساب داخل Claude. انسخ النص بدلًا منه');return}try{await downloads.save({filename:name.replace(/[\u064b-\u0652\u0640]/g,'').replace(/[^\u0621-\u064a\w .-]+/g,' ').replace(/[ .]+(\.\w+)$/,'$1').replace(/\s+/g,' ').trim().slice(0,80),data:blob})}catch(e){if(!/declin|dismiss|cancel/i.test(e?.code||''))toast('الملف ما اتحفظش. جرّب تاني')}},save=save_;
const go=v=>{if(location.hash==='#'+v||v==='home'&&!location.hash)route();else location.hash=v};

/* ——— المظهر ——— */
const root=document.documentElement,LS={get:k=>{try{return localStorage.getItem('mantouq:'+k)}catch{return null}},set:(k,v)=>{try{v?localStorage.setItem('mantouq:'+k,v):localStorage.removeItem('mantouq:'+k)}catch{}}};
const dark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
function theme(v){v?root.dataset.theme=v:delete root.dataset.theme;LS.set('theme',v)}
const SIZES=['sm','','lg','xl'];function size(step,at){const i=at??Math.max(0,Math.min(3,SIZES.indexOf(root.dataset.size||'')+step));SIZES[i]?root.dataset.size=SIZES[i]:delete root.dataset.size;LS.set('size',SIZES[i]);return i}
{const t=LS.get('theme'),z=LS.get('size');if(t)root.dataset.theme=t;if(z)root.dataset.size=z}
for(const e of $$('[data-face]'))e.append(rose(false));$('#sky').append(rose(true));const big=$('#sky svg');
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
  add(box,h('div',{class:'next'},h('button',{class:'btn first',onclick:()=>copy(`${u.t}\n(${cite})`)},'انسخ النص بإسناده'),h('button',{class:'btn',onclick:()=>{location.hash=`doc-${d.i}-${u.u-start}`;closeSheet()}},'افتحه في القارئ'),u.u>start?h('button',{class:'btn',onclick:go(-1)},'السابق'):null,u.u+1<start+engine.end(d.i)?h('button',{class:'btn',onclick:go(1)},'التالي'):null,q&&view==='work'&&brain.power()==='full'?h('button',{class:'btn',onclick:()=>{closeSheet();ask(`هاجم الاعتماد على ${place(d,u)} في موقفي: هل ينطبق فعلًا؟ وهل له استثناء أو تعديل أو حكم يخالفه؟`,{mode:'attack'})}},'هاجم السند ده'):null,q?h('button',{class:'btn',onclick:()=>{brain.skip(q,u.u);toast('مش هيظهر مع الأسئلة المشابهة')}},'لا يناسب سؤالي'):null));
  const more=h('div',{});box.append(more);
  (async()=>{const L=art?await engine.cites(d.i,art):[],un2=un?un[1]:[],ids=[...new Set([...un2,...L])];if(ids.length>3)more.append(await rulingMap(ids,art,un2));if(ids.length){const ds=await Promise.all(ids.slice(0,8).map(i=>engine.doc(i)));more.append(h('div',{class:'sub'},h('h2',{},ids.length>1?`أحكام ذكرت هذه المادة: ${ids.length}`:'حكم ذكر هذه المادة'),h('ul',{class:'mini'},ds.map(x=>h('li',{},h('button',{onclick:async()=>{const h1=(await engine.search(`المادة ${art} ${q||''}`,{law:x.i,k:1,rerank:false})).hits[0];show(x,h1?.u||(await engine.units(x.i,0,1))[0],null)}},un2.includes(x.i)?h('b',{class:'st dead'},'عدم دستورية: '):null,clip(x.t,110),x.b?h('span',{class:'src'},' '+clip(x.b,120)):null))))))}
    if(d.am?.length){const ds=await Promise.all(d.am.slice(-6).reverse().map(i=>engine.doc(i)));more.append(h('div',{class:'sub'},h('h2',{},`تعديلات لاحقة على القانون: ${d.am.length}`),h('p',{class:'src'},'قد لا يشمل النص المعروض آخرها.'),h('ul',{class:'mini'},ds.map(x=>h('li',{},h('button',{onclick:()=>{closeSheet();location.hash=`doc-${x.i}`}},clip(x.t,120)))))))}})().catch(()=>{});
  return box;
}
/** خريطة الأحكام: كل حكم ذكر المادة في سنته ومحكمته، ليظهر اتجاه القضاء واختلافه. */
async function rulingMap(ids,art,un){const D=(await Promise.all(ids.slice(0,60).map(i=>engine.doc(i)))).map(d=>({...d,yr:+(String(d.d||'').match(/(19|20)\d\d/)||[])[0]||d.y||0})).filter(d=>d.yr>1930);if(D.length<4)return h('span',{});const a=Math.min(...D.map(d=>d.yr)),b=Math.max(...D.map(d=>d.yr)),w=Math.max(1,b-a),rows={scc:['الدستورية العليا',0],cass:['النقض',1],adm:['مجلس الدولة',2]},stack={};
  return h('div',{class:'sub map'},h('h2',{},'خريطة الأحكام على المادة'),h('div',{class:'dots',role:'group','aria-label':'الأحكام مرتبة بالسنة'},Object.entries(rows).map(([k,[t]])=>{const L=D.filter(d=>d.k===k);return L.length?h('div',{class:'lane '+k},h('span',{},t),h('div',{},L.map(d=>{const key=k+d.yr,n=stack[key]=(stack[key]||0)+1;return h('button',{class:un.includes(d.i)?'dot un':'dot',style:`inset-inline-start:${((d.yr-a)/w*94).toFixed(1)}%;top:${(n-1)*5}px`,title:`${d.yr}: ${clip(d.t,90)}`,'aria-label':`${d.yr}: ${clip(d.t,70)}`,onclick:async()=>{const h1=(await engine.search(`المادة ${art}`,{law:d.i,k:1,rerank:false})).hits[0];show(d,h1?.u||(await engine.units(d.i,0,1))[0],null)}})}))):null}),h('div',{class:'years'},h('span',{},String(a)),h('span',{},String(b)))))}
const closeSheet=()=>{$('#source').classList.remove('up');if($('#dlg').open)$('#dlg').close();$$('.knot[aria-current]').forEach(k=>k.removeAttribute('aria-current'))};
async function show(d,u,terms,q){const b=await sheet(d,u,terms,q);if(view==='work'){const s=$('#source');s.replaceChildren(h('button',{class:'close','aria-label':'إغلاق',onclick:closeSheet},icon('x')),b);s.scrollTop=0;s.classList.add('up');document.body.classList.add('sheet')}else dialog(b)}
async function showRef(law,art){const r=(await engine.byRef(law,art)).filter(x=>x.u)[0];if(r)show(r.d,r.u);else toast('النص غير موجود في القاعدة')}

/* ——— التنقل ——— */
const NAMES={lib:'مكتبة القوانين',cases:'القضايا والملفات',time:'آلة الزمن',dates:'المواعيد',pulse:'الجديد في القانون',court:'غرفة المرافعة',open:'محتاج مراجعة',prefs:'الإعدادات',home:'عمدة القانون'};
function drawer(on){$('#rail').classList.toggle('open',on);const o=$('#rail').classList.contains('open');$('.menu').setAttribute('aria-expanded',o)}
function nav(v,el){view=v;document.body.dataset.view=v;for(const s of $$('main>section'))s.hidden=s.id!==(el||v);$$('.rail [data-go]').forEach(b=>b.dataset.go===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));drawer(false);closeSheet();voice.stop();$('#topName').textContent=v==='work'?conv?.title||'محادثة':NAMES[v]||NAMES.home;if(v!=='work')scrollTo(0,0)}
const VIEWS={home(){conv=null;pending=[];chips();nav('home');past();hello();if(matchMedia('(min-width:1000px) and (pointer:fine)').matches)$('#q').focus()},...Object.fromEntries(['lib','cases','time','dates','pulse','court','open','prefs'].map(k=>[k,()=>P[k==='open'?'unknown':k]()]))};
async function route(){const r=location.hash.slice(1),[a,b,c]=r.split('-');if(a==='owner'){P.code=r.slice(6);history.replaceState(null,'','#prefs');await P.prefs();return X.setup()}if(a==='chat'&&b){const v=store.get('conv',b);if(!v)return VIEWS.home();if(!conv||conv.id!==b){conv={id:b,...structuredClone(v)};openWork()}else nav('work');return}if(a==='doc'&&b)return P.doc(+b,c?+c:null);if(a==='case'&&b)return P.oneCase(b);(VIEWS[a]||VIEWS.home)()}
addEventListener('hashchange',route);

/* ——— القائمة: المحادثات بأيامها ——— */
function past(){const box=$('#past'),A=store.list('conv'),shut=A.filter(c=>c.arch),L=A.filter(c=>!c.arch).slice(0,90),t0=+new Date(iso(new Date())+'T00:00'),g=c=>c.pin?'مثبّتة':c.at>=t0?'النهارده':c.at>=t0-864e5?'امبارح':c.at>=t0-6*864e5?'الأسبوع ده':'أقدم',G=new Map([['مثبّتة',[]],['النهارده',[]],['امبارح',[]],['الأسبوع ده',[]],['أقدم',[]]]);for(const c of L)G.get(g(c)).push(c);
  const row=c=>h('li',{'aria-current':conv?.id===c.id&&view==='work'?'true':null},h('button',{class:'t',onclick:()=>go('chat-'+c.id)},c.title||'محادثة'),h('button',{class:'del','aria-label':'خيارات المحادثة '+(c.title||''),onclick:()=>convMenu(c.id)},icon('more')));
  fill(box,L.length?[...G].filter(x=>x[1].length).map(([n,l])=>[h('h3',{},n),h('ul',{},l.map(row))]):h('p',{class:'none'},'محادثاتك هتظهر هنا.'),shut.length?h('details',{},h('summary',{},`الأرشيف (${shut.length})`),h('ul',{},shut.map(row))):null)}
const setConv=(id,x)=>{const v=store.get('conv',id);if(!v)return;const o=v.at;store.put('conv',id,{...v,...x,at:o});if(conv?.id===id)Object.assign(conv,x);past();if(view==='work'&&conv?.id===id)$('#topName').textContent=conv.title};
function delConv(id){const v=store.get('conv',id);if(!v)return;store.del('conv',id);past();if(conv?.id===id){conv=null;go('home')}toast('المحادثة اتحذفت','تراجع',()=>{store.put('conv',id,v);past()})}
function convMenu(id){const c=store.get('conv',id);if(!c)return;const inp=h('input',{'aria-label':'اسم المحادثة'});inp.value=c.title||'';const done=f=>()=>{$('#dlg').close();f()};
  dialog(h('h2',{},'المحادثة'),h('form',{class:'find',onsubmit:e=>{e.preventDefault();if(inp.value.trim())setConv(id,{title:inp.value.trim(),named:1});$('#dlg').close()}},inp,h('button',{class:'btn first'},'احفظ الاسم')),h('div',{class:'next'},h('button',{class:'btn',onclick:done(()=>setConv(id,{pin:!c.pin}))},c.pin?'شيل التثبيت':'ثبّتها فوق'),h('button',{class:'btn',onclick:done(()=>setConv(id,{arch:!c.arch}))},c.arch?'رجّعها من الأرشيف':'أرشفها'),h('button',{class:'btn danger',onclick:done(()=>delConv(id))},'احذفها')))}
/** البحث في كل شيء: المحادثات والقضايا والملفات والذاكرة والقوانين. */
async function find(q0=''){const inp=h('input',{type:'search',placeholder:'كلمة من محادثة أو قضية أو ملف أو قانون','aria-label':'ابحث في كل شيء'}),out=h('div',{class:'found'});inp.value=q0;let n=0,tm;const Hit=(t,s,f)=>h('li',{},h('button',{onclick:()=>{$('#dlg').close();f()}},h('b',{},t),s?h('span',{class:'src'},' '+s):null));
  const run=async()=>{const q=inp.value.trim(),f=flat(q),my=++n;if(f.length<2)return fill(out,h('p',{class:'src'},'اكتب كلمتين وأنا أدوّر.'));const has=t=>flat(t||'').includes(f),near=(t)=>{const i=norm(t).indexOf(norm(q));return i<0?'':'…'+t.slice(Math.max(0,i-30),i+60).replace(/\s+/g,' ')+'…'};
    const C=store.list('conv').map(c=>{const t=(c.turns||[]).find(t=>has(t.q)||has(t.say||t.raw||t.quick?.text));return has(c.title)||t?[c,t]:null}).filter(Boolean).slice(0,8),M=store.list('matters').filter(m=>has(m.name)||has(m.notes)||has(m.parties)).slice(0,6);await store.loadFiles();const F=store.files(x=>has(x.name)||has(x.text)).slice(0,6),R=store.list('memory').filter(m=>has(m.text)).slice(0,4);
    const S=(t,l)=>l.length?[h('h3',{},t),h('ul',{class:'near'},l)]:null;const mine=[S('محادثات',C.map(([c,t])=>Hit(c.title,t?near(t.q+' '+(t.say||t.raw||'')):'',()=>go('chat-'+c.id)))),S('قضايا',M.map(m=>Hit(m.name,m.no||'',()=>go('case-'+m.id)))),S('ملفات',F.map(x=>Hit(x.name,near(x.text),()=>preview(x)))),S('الذاكرة',R.map(m=>Hit(m.text,'',()=>go('prefs'))))];
    if(my!==n)return;fill(out,mine,h('p',{class:'src'},'بدوّر في القوانين…'));try{const r=await engine.search(q,{k:6,perDoc:2});if(my!==n)return;fill(out,mine,S('قوانين وأحكام',r.hits.filter(x=>x.u).map(x=>hitRow(x,r.terms,y=>{$('#dlg').close();setTimeout(()=>show(y.d,y.u,r.terms),0)}))),!C.length&&!M.length&&!F.length&&!r.hits.length?h('p',{},'مالقيتش حاجة. جرّب كلمة تانية.'):null)}catch{fill(out,mine)}};
  inp.oninput=()=>{clearTimeout(tm);tm=setTimeout(run,260)};dialog(h('h2',{},'دوّر في كل حاجة'),h('form',{class:'find',onsubmit:e=>{e.preventDefault();run()}},inp),out);inp.focus();run()}

/* ——— المربع والملفات ——— */
function chips(){for(const ul of $$('.composer .files')){ul.hidden=!pending.length;ul.replaceChildren(...pending.map((p,i)=>h('li',{class:p.error?'bad':''},p.error?`${p.name}: ${p.error}`:p.busy?`${p.name}: ${p.note||'أقرأ الملف'}`:`${p.name}${p.pages?`، عدد الصفحات ${p.pages}`:''}${p.uncertain?`، كلمات غير مؤكدة: ${p.uncertain}`:''}`,p.text?h('button',{type:'button',onclick:()=>preview(p)},'اعرض النص'):null,h('button',{type:'button','aria-label':'إزالة '+p.name,onclick:()=>{pending.splice(i,1);chips()}},'×'))))}sync()}
function preview(f){const ta=h('textarea',{class:'big','aria-label':'النص المستخرج'});ta.value=f.text;dialog(h('h2',{},f.name),h('p',{class:'src'},f.uncertain?'الكلمات بين ⟦ ⟧ غير مؤكدة. صححها هنا قبل الاعتماد عليها.':'هذا ما قرأناه من الملف. عدّل ما تراه.'),ta,h('div',{class:'next'},h('button',{class:'btn first',onclick:()=>{f.text=ta.value;f.uncertain=(f.text.match(/⟦[^⟧]*⟧/g)||[]).length;if(f.gid){store.delFile(f.gid);store.putFile({...f,gid:undefined})}$('#dlg').close();chips();toast('حُفظ التصحيح')}},'احفظ التصحيح'),h('button',{class:'btn',onclick:()=>copy(f.text)},'انسخ')))}
async function take(list,into=pending,draw=chips){await Promise.all([...list].map(async file=>{const p={name:file.name||'صورة ملصقة',busy:true};into.push(p);draw();const r=await read(file,{sample:brain.sample,note:m=>{p.note=m;draw()}});const i=into.indexOf(p);if(i<0)return;into.splice(i,1,...r);draw()}))}
const picker=$('#picker');let pickTo=null;picker.onchange=()=>{const f=[...picker.files];picker.value='';(pickTo||take)(f)};
const touch=matchMedia('(pointer:coarse)').matches,camera=$('#camera');camera.onchange=async()=>{const f=[...camera.files];camera.value='';const{scan}=await import('./scan.js');for(const x of f)scan(x,{done:y=>(pickTo||take)([y]),h,dialog,icon})};const snap=()=>touch?h('button',{class:'btn',onclick:()=>{$('#dlg').close();camera.click()}},'صوّر ورقة'):null;
function attach(to=take){pickTo=to;if(!brain.drive){if(!touch)return picker.click();return dialog(h('h2',{},'ارفع ورقك'),h('p',{class:'src'},'PDF أو Word أو صور أو ملف مضغوط. وخط اليد مقروء كمان.'),h('div',{class:'next'},h('button',{class:'btn first',onclick:()=>{$('#dlg').close();picker.click()}},'من الموبايل'),snap()))}const list=h('ul',{class:'mini'}),inp=h('input',{placeholder:'اسم الملف أو كلمة بداخله','aria-label':'ابحث في Google Drive'});
  const go=async e=>{e?.preventDefault();list.replaceChildren(h('li',{},'أبحث في Google Drive…'));try{const r=await brain.drive.search(inp.value,12);list.replaceChildren(...(r.length?r.map(f=>h('li',{},h('button',{onclick:async ev=>{ev.currentTarget.disabled=true;try{const x=await brain.drive.read(f.id);if(!x.text)throw 0;const it={name:f.name,text:x.text,kind:'drive',uncertain:0};to===take?(pending.push(it),chips()):to([],[it]);$('#dlg').close()}catch(er){toast(er?Drive.say(er):'لا نص مقروء في هذا الملف. نزّله وارفعه من جهازك');ev.target.disabled=false}}},h('b',{},f.name),h('span',{class:'src'},' '+f.date)))):[h('li',{},'لا نتائج. جرّب كلمة أخرى')]))}catch(er){list.replaceChildren(h('li',{},Drive.say(er)))}};
  dialog(h('h2',{},'ارفع ورقك'),h('div',{class:'next'},h('button',{class:'btn first',onclick:()=>{$('#dlg').close();picker.click()}},'من الجهاز'),snap()),h('div',{class:'sub'},h('h2',{},'من Google Drive'),h('form',{class:'find',onsubmit:go},inp,h('button',{class:'btn'},'ابحث')),list))}
function sync(){for(const f of $$('.composer')){const b=$('.send',f),t=$('textarea',f);b.classList.toggle('stop',!!busy);if(b.dataset.s!==(busy?'1':'0')){b.dataset.s=busy?'1':'0';fill(b,icon(busy?'stop':'up'));b.setAttribute('aria-label',busy?'أوقف':'إرسال')}b.type=busy?'button':'submit';b.disabled=busy?false:!(t.value.trim()||pending.some(p=>p.text))||pending.some(p=>p.busy)}$$('[data-scope]').forEach(e=>{e.textContent=scope==='both'?'':SCOPES[scope][0]});$$('[data-do=scope]').forEach(b=>b.setAttribute('aria-pressed',String(scope!=='both')))}
for(const f of $$('.composer')){const t=$('textarea',f);f.addEventListener('submit',e=>{e.preventDefault();if(!busy&&!$('.send',f).disabled)ask(t.value.trim())});$('.send',f).addEventListener('click',()=>{if(busy)busy.abort()});
  t.addEventListener('input',()=>{sync();turnRose();if(t.id==='q')listen(t.value)});t.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();f.requestSubmit()}});
  t.addEventListener('paste',e=>{const x=[...(e.clipboardData?.files||[])];if(x.length){e.preventDefault();take(x)}});
  f.addEventListener('dragover',e=>{e.preventDefault();f.classList.add('drop')});f.addEventListener('dragleave',()=>f.classList.remove('drop'));f.addEventListener('drop',e=>{e.preventDefault();f.classList.remove('drop');if(e.dataTransfer.files.length)take(e.dataTransfer.files)})}

/* ——— الوردة تسمع ——— */
let lt,ln=0,spin=0;
function turnRose(){spin+=7.5;big.style.setProperty('--spin',spin+'deg');mood(big,'listen');clearTimeout(turnRose.t);turnRose.t=setTimeout(()=>mood(big,'idle'),1400)}
/** أثناء الكتابة: إن كان الكلام مسألة قانونية يظهر أقرب نص، وإلا لا يظهر شيء. */
function listen(q){clearTimeout(lt);const n=++ln,out=$('#heard');if(q.trim().length<8||!lawful(q))return out.replaceChildren();
  lt=setTimeout(async()=>{try{const[M,r]=await Promise.all([brain.map(q),engine.search(q,{k:2,perDoc:1,kinds:GROUPS.laws})]),x=M[0]||r.hits.find(x=>x.u);if(n!==ln)return;fill(out,x?['أقرب نص: ',h('button',{onclick:()=>show(x.d,x.u,r.terms)},clip(place(x.d,x.u),54))]:'')}catch{}},420)}
const HOUR=()=>+new Date().toLocaleString('en-US',{hour:'numeric',hour12:false,timeZone:'Africa/Cairo'})%24;
/** الرئيسية: تحية حسب الوقت، وأقرب ميعاد، واقتراحات من شغله. */
function hello(){const k=HOUR(),last=store.list('conv').filter(c=>!c.arch)[0];$('#hi').textContent=!last?'أهلًا، أنا العمدة':k<5?'لسه صاحي؟ أنا معاك':k<12?'صباح الخير':k<17?'أهلًا بيك':'مساء الخير';
  const T=[...(last?[['كمّل: '+clip(last.title||'محادثة',26),()=>go('chat-'+last.id)]]:[['إنت مين وبتعمل إيه؟']]),['عندي مشكلة وعايز أعرف موقفي'],['راجع لي عقد',()=>{attach(async l=>{await take(l);setTimeout(()=>ask('راجع العقد ده بند بند',{mode:'contract'}),0)})}],['اكتب لي شكوى'],['إيه الجديد في القانون؟']];fill($('#tries'),T.map(([t,f])=>h('button',{onclick:f||(()=>ask(t))},t)));due()}
function due(){const L=store.list('dates').map(x=>({...x,n:left(x.date)})).filter(x=>x.n>=0&&x.n<=14).sort((a,b)=>a.n-b.n),b=$('#dueCount'),soon=L.filter(x=>x.n<=7).length;b.hidden=!soon;b.textContent=soon;const e=$('#due'),x=L[0];e.hidden=!x;if(x)fill(e,h('button',{onclick:()=>go('dates')},icon('cal'),h('span',{},`${leftText(x.n)} على «${clip(x.name,40)}»`)));
  if(x&&store.pref('notify')&&'Notification'in window&&Notification.permission==='granted'){const k=iso(new Date());if(LS.get('told')!==k&&[14,7,3,1,0].some(d=>L.some(y=>y.n===d))){LS.set('told',k);try{new Notification('عمدة القانون',{body:`${leftText(x.n)} على ${x.name}`,icon:'icon.svg',lang:'ar',dir:'rtl'})}catch{}}}}

/* ——— المحادثة ——— */
const X={engine,brain,store,P:()=>P,updates:()=>updates,cited:(...a)=>cited(...a),show:(...a)=>show(...a),hitRow:(...a)=>hitRow(...a),keep:()=>keep(),ask:(...a)=>ask(...a),live:t=>!!busy&&t===conv?.turns.at(-1),face:()=>big,
  title:t=>t.doc?.title||'رأي قانوني - '+clip(t.q,40).replace('…',''),
  chip:x=>{const m={'افتح الإعدادات':'prefs','افتح المواعيد':'dates'}[x];if(m)return go(m);if(x==='افتح صفحة القضية')return go('case-'+conv.matter);ask(x)},
  redo(t,o={}){if(busy||!conv)return;const i=conv.turns.indexOf(t);if(i<0)return;const el=$('#turns').children[i];conv.turns.splice(i,1);el?.remove();ask(t.q,{facts:t.facts,mode:t.mode==='answer'?undefined:t.mode,force:!!(t.lines||t.quick||t.noai),...o})},
  /** نسخة Word من العقد المرفوع وفيها التعديلات المقترحة متعقبة. */
  async track(t,B){await store.loadFiles();const F=store.files(f=>t.files?.includes(f.name)&&(f.conv===conv.id||conv.matter&&f.matter===conv.matter))[0];if(!F)return toast('مش لاقي نص العقد. ارفعه تاني في المحادثة دي');const o=await import('./out.js'),r=await o.tracked(F.name,F.text,B.map(l=>{const[name,,put,,find]=l.t.split(/\s*\|\|\s*/);return{name,put,find:/^جديد/.test(find||'')?'':find||''}}).filter(e=>e.put));save(F.name.replace(/\.\w+$/,'')+' - تعديلات متتبعة.docx',r.blob);toast(`${num(r.hit)} بند اتعدّل في مكانه${r.rest?`، و${num(r.rest)} في آخر الملف`:''}`)},
  setup:()=>{const s=()=>$('#engine')?.scrollIntoView({behavior:'smooth'});go('prefs');setTimeout(s,250)},
  vote(t){if(t.vote===1&&t.cites)brain.learn(t.q,Object.keys(t.cites).map(x=>+x.slice(1)).filter(u=>u<9e6));if(t.vote)toast(t.vote>0?'تمام، هفتكر إن ده فادك':'شكرًا. قول لي إيه اللي ناقص')},
  async export(t,kind,title,get){toast(kind==='word'?'بجهّز ملف Word':'بجهّز ملف PDF');try{const o=await import('./out.js'),x={head:store.pref('head')?.on?store.pref('head'):null,cites:t.doc?null:store.pref('passport')===false?null:await passport(t)};save(title+(kind==='word'?'.docx':'.pdf'),await o[kind](title,get(),x))}catch(e){console.warn(e);toast('الملف ما اتعملش. جرّب تاني')}}};
/** جواز السند: كل نص اعتمد عليه الرد، ورابطه الذي يُفتح من الموبايل. */
async function passport(t){const o=[];for(const[i,c]of Object.entries(t.cites||{})){if(c.n){const x=updates.find(y=>y.id===c.n);o.push({p:c.p,t:x?.url?'من الرصد اليومي':'',url:x?.url||''});continue}try{const{d,u}=await cited(t,i),s=engine.state(d);o.push({p:c.p,t:['law','const'].includes(d.k)?'':clip(d.t,90),s:s?.t||'',x:clip(c.x||u.t,190),url:`https://omdaqanoon.vercel.app/#doc-${d.i}-${u.u-engine.core.start[d.i]}`,src:d.u||''})}catch{}}return o.length?o:null}
const drawTurn=t=>{const e=draw(t,X);$('#turns').append(e);return e};
function openWork(){nav('work');const s=$('#matterSel'),M=store.list('matters');$('.bar').hidden=!M.length;s.replaceChildren(h('option',{value:''},'من غير قضية'),...M.map(m=>h('option',{value:m.id},m.name)));s.value=conv.matter||'';s.onchange=()=>{conv.matter=s.value;keep()};$('#turns').replaceChildren();$('#source').replaceChildren();conv.turns.forEach(drawTurn);pending=[];chips();past();requestAnimationFrame(()=>{const l=$('#turns').lastElementChild;if(l)l.scrollIntoView({block:'start'})})}
function keep(){if(!conv?.turns.length)return;const{id,...v}=conv;v.turns=v.turns.slice();while(JSON.stringify(v).length>110000&&v.turns.length>1)v.turns.shift();store.put('conv',id,{...v,at:Date.now()});past()}
function openWorkSoon(){const p=pending;openWork();pending=p}
async function ask(q,o={}){
  if(busy)return;const files=pending.filter(p=>p.text);q=(q||'').trim();if(!q){if(!files.length)return;q=files.length>1?'راجع الملفات دي: موضوعها إيه، وموقفي إيه، وأعمل إيه دلوقتي؟':'راجع الملف ده: موضوعه إيه، وموقفي إيه، وأعمل إيه دلوقتي؟'}
  if(!conv)conv={id:uid(),title:clip(q,60),matter:'',turns:[]};if(view!=='work')openWorkSoon();
  pending=[];$$('.composer textarea').forEach(t=>t.value='');clearTimeout(lt);ln++;$('#heard').replaceChildren();voice.stop();
  const before=conv.turns.slice(),last=before.at(-1),hit=!files.length&&!o.mode&&!o.force&&!o.facts&&cmds.match(q);
  const t={q,at:Date.now(),scope,mode:o.mode||'answer',facts:o.facts||[],files:files.map(f=>f.name),steps:[],lines:null,v:engine.core?.v};
  if(/^راجع .{0,12}(?:العقد|عقد)/.test(q)&&files.length&&!o.mode)t.mode='contract';
  conv.turns.push(t);busy=new AbortController;const sig=busy.signal,el=drawTurn(t);chips();el.scrollIntoView({behavior:'smooth',block:'start'});
  const step=(a,b)=>{t.steps.push([a,b||'']);el.update()},m=conv.matter&&store.get('matters',conv.matter)||null,past_=before.filter(x=>x.raw||x.say||x.quick).filter(x=>!x.cmd),low=brain.power()==='lite';
  let p=hit?{k:'cmd'}:conv.court&&!o.mode?{k:'court'}:o.force||o.facts?.length||scope==='reverse'?{k:'law'}:plan(q,{files:files.length,last,mode:t.mode,matter:!!m});
  // العنوان يتبع أهم ما في المحادثة: السؤال القانوني يغلب الدردشة، والدردشة تغلب التحية
  const rank={cmd:0,say:0,chat:1,court:1,law:2}[p.k];if(!conv.named&&before.length&&rank>(conv.rank||0)){conv.title=clip(q,60);$('#topName').textContent=conv.title}conv.rank=Math.max(conv.rank||0,rank);
  if(brain.sample?.open)brain.sample.step=step;
  try{
    if(p.k==='cmd'){const r=await hit.c.run(hit.m,q);t.cmd=hit.c.id;if(r===null||!conv){busy=null;if(conv){conv.turns=conv.turns.filter(x=>x!==t);el.remove()}sync();return}t.say=r.text;t.chips=r.chips;t.refs=r.refs;if(r.undo){const end=setTimeout(()=>{el.undo=null;if(!busy)el.update()},30000);el.undo=()=>{clearTimeout(end);r.undo();t.say='رجعت في الأمر ده.';t.chips=null;el.update();keep()}}}
    else if(p.k==='say'){t.say=p.text;t.chips=p.chips;t.want=p.want}
    else if(p.k==='chat'||p.k==='court'){
      if(!brain.sample)await Promise.race([ready,new Promise(r=>setTimeout(r,6000))]);
      if(!brain.sample)t.say=window.claude?.open?'مش قادر أوصل للنموذج دلوقتي. تأكد من الإنترنت وجرّب تاني.':'أنا سامعك، بس عشان أتكلم براحتي لازم تفتح الصفحة وإنت مسجل في Claude وتوافق على استخدامه.';
      else{const r=await brain.chat(q,{history:past_,signal:sig,matter:m,court:conv.court,onText:v=>{t.say=v;el.update()}});if(r.law){t.say=undefined;p={k:'law'}}else{t.say=r.text;t.by=r.model||'';if(conv.court&&conv.aloud)voice.say(r.text)}}}
    if(p.k==='law'){const full=p.q||q;
      await engine.init();t.v=engine.core.v;await store.loadFiles();for(const f of files)await store.putFile({name:f.name,text:f.text,pages:f.pages||0,kind:f.kind||'',uncertain:f.uncertain||0,conv:conv.id,matter:conv.matter||''});
      if(!brain.sample)await Promise.race([ready,new Promise(r=>setTimeout(r,6000))]);
      const mine=store.files(f=>f.conv===conv.id||conv.matter&&f.matter===conv.matter);
      if(t.scope==='reverse'){const r=await engine.search(q,{k:8});t.near=r.hits.filter(x=>x.u).map(x=>x.u.u);el.near=r;step('قارنت بالنصوص المحفوظة',`${t.near.length} الأقرب`);const f=r.hits.find(x=>x.u);t.lines=[{k:'رأي',t:f?`أقرب نص محفوظ عندي هو ${place(f.d,f.u)}. افتحه وقارن لفظه باللي معاك.`:'مالقيتش النص ده في المكتبة المحفوظة.',ids:[],bad:[]}];el.update();if(brain.sample){step('أبحث عن الأصل في الويب');el.webbing=true;el.update();try{t.web=await brain.reverse(q,sig);t.webTitle='أصل النص'}catch(e){if(e.code==='cancelled')throw e;t.webErr=true}el.webbing=false}}
      else{
        const lastLaw=before.filter(x=>x.lines||x.quick).at(-1),opt={history:past_,files:mine,matter:m,facts:t.facts,scope:t.scope,deep:t.scope!=='fast',max:t.scope==='deep',mode:t.mode,updates,signal:sig,follow:p.follow&&lastLaw?lastLaw.q:'',prior:p.follow&&lastLaw?.v===engine.core?.v?(lastLaw.quick?.ids||Object.keys(lastLaw.cites||{})).map(i=>+i.slice(1)).filter(u=>u<9e6):[],onStep:step,onCtx:c=>{el.ctx=c},onNear:n=>{el.near=n},onUpdate:p=>{if(p.quick)t.quick=p.quick;else{t.lines=p.lines;t.doc=p.doc}el.update()}};
        const draft=/^(?:اكتب|صيغ|صغ|حرر|جهز|اعمل)/.test(flat(full))&&lawful(full)>1,want=low&&!o.full&&!mine.length&&t.mode==='answer'&&!draft;let r;
        try{r=await brain.ask(full,{...opt,lite:want})}catch(e){if(want||!low||!NOAI.has(e?.code)||t.mode!=='answer'||draft){if(e.near)el.near=e.near;throw e}t.lines=null;t.doc=null;t.weak=1;r=await brain.ask(full,{...opt,lite:true})}
        el.near=r.near;t.near=r.near.hits.filter(x=>x.u).map(x=>x.u.u);el.ctx=r.ctx;t.by=r.model||r.quick?.model||'';
        const put=used=>{t.cites={};for(const i of used){const x=r.ctx.seen.get(i);if(x)t.cites[i]={p:place(x.d,x.u),r:refKey(x.d),t:x.d.t,x:x.u.t.slice(0,900),...(x.d.upd?{n:x.d.upd}:{})}}};
        if(r.quick){t.quick=r.quick;put(r.quick.ids)}
        else if(r.parsed){if(r.council){const nm=x=>x.replace(/\s*[\[(]?\s*\bu\d+\b(?:\s*[،,]\s*u\d+\b)*\s*[\])]?/g,m=>{const P=[...new Set([...m.matchAll(/u\d+/g)].map(y=>r.ctx.seen.get(y[0])).filter(Boolean).map(y=>place(y.d,y.u)))];return P.length?` (${P.join('، ')})`:''});t.council=r.council.map(x=>({...x,a:nm(x.a),b:nm(x.b),why:nm(x.why||'')}));t.ms=r.ms;t.how=r.how}t.lines=r.parsed.lines.filter(l=>l.k!=='ذاكرة');t.doc=r.parsed.doc;t.raw=r.raw.slice(0,14000);t.truncated=r.parsed.truncated;const used=[...new Set([...t.lines.flatMap(l=>l.ids||[]),...(t.doc?.cites||[])])];put(used);
          if(t.mode==='facts'&&m)store.put('matters',conv.matter,{...store.get('matters',conv.matter),facts:t.lines.filter(l=>l.k==='واقعة').map(l=>l.t).slice(0,60)});
          for(const l of r.parsed.lines.filter(l=>l.k==='ذاكرة'&&l.t.length>6)){if(store.pref('remember')===false||store.list('memory').some(m=>norm(m.text)===norm(l.t)))continue;const id=uid();store.put('memory',id,{text:l.t,conv:conv.id});(t.mem=t.mem||[]).push([id,l.t])}
          el.update();keep();
          if(t.scope!=='own'&&used.length&&!conv.court){el.webbing=true;el.update();try{t.web=await brain.web(r.ctx,used,sig)}catch(e){if(e.code!=='cancelled')t.webErr=true}el.webbing=false}}
        else t.noai=true}}
  }catch(e){console.warn(e);if(e?.code==='secret'){t.secret=true;if(!el.near&&p.k==='law')el.near=e.near||{hits:[]}}else if(NOAI.has(e?.code)||low&&p.k!=='law'&&!t.say){if(p.k==='law')t.noai=true;else{t.say='النموذج المجاني عليه زحمة دلوقتي. استنى دقيقة وابعتها تاني، أو شغّل Gemini من الإعدادات ومش هتستنى دور.';t.chips=['افتح الإعدادات']}}else if(e?.code==='cancelled')t.err='وقفت زي ما طلبت.';else t.err=ERR[e?.code]||'ما قدرتش أكمّل الرد. تأكد من الإنترنت.';if(e?.code==='refused'){t.lines=null;t.doc=null}}
  busy=null;el.done=true;delete t.steps_;el.update();keep();sync();if(conv&&location.hash!=='#chat-'+conv.id)history.replaceState(null,'','#chat-'+conv.id);
}
async function cited(t,i){const c=t.cites?.[i],u=+i.slice(1);if(t.v===engine.core?.v||!c){await engine.init();const un=await engine.unit(u);return{d:await engine.doc(engine.docOf(u)),u:un}}const a=(c.p.match(/مادة (\d+)/)||[])[1];const r=(await engine.byRef(c.r,a)).filter(x=>x.u)[0];return r||{d:{i:0,k:'dec',t:c.t,d:''},u:{u,l:c.p,t:c.x,p:''}}}
/* ——— أوامر المنصة من المحادثة ——— */
const lastTurn=f=>(conv?.turns||[]).slice(0,-1).filter(f).at(-1);
const cmds=commands({store,uid,iso,day,leftText:d=>leftText(left(d)),theme,size,go,confirmDelete(){const id=conv?.id;confirm('تحذف المحادثة دي؟','هتتشال من القائمة. تقدر ترجع فيها خلال نص دقيقة.','احذفها',()=>delConv(id));return null},
  matter:()=>conv?.matter||'',setMatter:id=>{if(!conv)return;conv.matter=id;keep();const v=conv;setTimeout(()=>{if(conv===v&&view==='work'){const s=$('#matterSel');$('.bar').hidden=!store.list('matters').length;s.replaceChildren(h('option',{value:''},'من غير قضية'),...store.list('matters').map(m=>h('option',{value:m.id},m.name)));s.value=id}},0)},
  rename:v=>{const o=conv.title;conv.title=clip(v,80);conv.named=1;keep();$('#topName').textContent=conv.title;return o},pin:v=>{conv.pin=v;keep()},search:x=>setTimeout(()=>find(x),350),
  foe(){const t=lastTurn(t=>t.lines||t.quick);if(!t)return{text:'احكي لي موقفك الأول، وبعدها أقف لك مكان محامي الخصم.'};setTimeout(()=>ask('هاجم موقفي كما يفعل محامي الخصم: '+clip(t.q,160),{mode:'attack'}),0);return null},
  newsText(){if(!updates.length)return{text:'لسه ما وصلنيش جديد النهارده. الرصد بيشتغل أربع مرات في اليوم.'};const L=updates.slice(0,5),mine=updates.slice(0,60).filter(x=>impact(x).length);store.pref('seen',new Date().toISOString());$('#newCount').hidden=true;return{text:`آخر ${L.length} حاجات رصدتها:\n`+L.map(x=>`- ${x.title}${x.date?`، ${day(x.date+'T12:00').replace(/^[^،]*، ?/,'')}`:''}`).join('\n')+(mine.length?`\n\nخد بالك: ${mine.length>1?`${mine.length} منهم`:'واحد منهم'} يمس قانون سألتني فيه قبل كده.`:''),refs:L.map(x=>({p:clip(x.title,44),n:x.id})),chips:['افتح الرصد']}},
  whyText(){const t=lastTurn(t=>t.lines||t.quick||t.by);if(!t)return{text:'لسه ما قلتش رأي قانوني في المحادثة دي. اسألني وأنا أوريك جبت الكلام منين.'};const C=Object.values(t.cites||{});return{text:`عن سؤالك «${clip(t.q,70)}»:\n`+(C.length?`اعتمدت على:\n${C.map(c=>'- '+c.p).join('\n')}\n`:'ما اعتمدتش على نص بعينه، كان كلام عام.\n')+(t.log?.length?`\nعملت ${t.log.length} خطوات: ${t.log.slice(0,8).map(s=>s[0]).join('، ')}.`:'')+(t.by?`\nاللي كتب الرد: ${t.by}.`:'')+'\nاضغط على أي سند في الرد نفسه وهيفتح لك النص كامل.'}},
  learnedText(){const n=Object.keys(store.pref('learn')||{}).length,s=Object.keys(store.pref('skip')||{}).length,M=store.list('memory').length,r=runs[0];return{text:`من استعمالك: عرفت أنهي نصوص بتفيدك مع ${num(n)} كلمة${s?`، واستبعدت نصوص مع ${num(s)} كلمة`:''}، وفاكر عنك ${num(M)} معلومة.`+(r?`\nومن الرصد: آخر مرة كانت ${day(r.at)}، واتضاف ${num(r.added||0)} نص.`:''),chips:['افتح الإعدادات']}},
  hearing(){const id=conv?.matter;if(!id){const M=store.list('matters');return{text:M.length?'اختار القضية من صفحة القضايا وهتلاقي «بطاقة الجلسة» جوّاها.':'بطاقة الجلسة بتتعمل من جوه القضية. قول لي: افتح قضية باسم …',chips:M.length?['افتح القضايا']:null}}P.card(id);return{text:'فتحت لك بطاقة الجلسة. تقدر تطبعها أو تنزّلها.'}},
  exportLast(k){const t=lastTurn(t=>t.doc||t.lines||t.quick||(t.say||'').length>120);if(!t)return{text:'مافيش رد أحوّله لملف لسه. اطلب مني مذكرة أو رأي الأول.'};(async()=>{for(const x of k)await X.export(t,x,X.title(t),()=>plain(t))})();return{text:`جهّزت «${X.title(t)}» ${k.length>1?'ملفين: Word وPDF':k[0]==='word'?'ملف Word':'ملف PDF'}.`}},
  shareLast(){const t=lastTurn(t=>t.doc||t.lines||t.quick||t.say);if(!t)return{text:'مافيش حاجة أشاركها لسه.'};const text=plain(t),title=X.title(t);dialog(h('h2',{},'مشاركة'),h('p',{},'هفتح لك التطبيق والكلام جاهز، وإنت اللي تضغط إرسال.'),h('div',{class:'preview'},clip(text,600)),h('div',{class:'next'},navigator.share?h('button',{class:'btn first',onclick:()=>navigator.share({title,text}).catch(()=>{})},'اختار التطبيق'):null,h('a',{class:'btn',href:'mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(text.slice(0,1500))},'البريد'),h('button',{class:'btn',onclick:()=>copy(text)},'انسخ')));return{text:'جهّزت لك الكلام. راجعه وابعته بنفسك.'}}});
/** أثر التعديل: أي محادثاتك ومواعيدك تعتمد على قانون مسّه هذا الخبر؟ */
function impact(x){const L=new Set([...(Array.isArray(x.affects)?x.affects.map(a=>a.law||a):[]),...refs(`${x.title} ${x.summary||''}`).map(r=>r.law)].filter(k=>/^\d+\/\d{4}$/.test(k||'')&&k!==(x.id||'').replace('law-','').replace('-','/')));if(!L.size)return[];return store.list('conv').filter(c=>(c.turns||[]).some(t=>Object.values(t.cites||{}).some(y=>L.has(y.r)))).slice(0,6)}

/* ——— أزرار عامة ——— */
const DO={rail(){drawer()},find(){drawer(false);find()},title(){view==='work'&&conv&&store.get('conv',conv.id)&&convMenu(conv.id)},theme(){theme(dark()?'light':'dark')},attach(){attach()},
  scope(){dialog(h('h2',{},'أدوّر إزاي؟'),h('div',{},Object.entries(SCOPES).map(([k,[a,b]])=>h('button',{class:'pick','aria-pressed':String(scope===k),onclick:()=>{scope=k;store.pref('scope',k==='reverse'?'both':k);sync();$('#dlg').close();if(k==='reverse')$(view==='work'?'#q2':'#q').placeholder='الصق النص أو رقم المادة'}},h('b',{},a),h('span',{class:'src'},b)))))},
  mic(){if(!mic)return;const t=$(view==='work'?'#q2':'#q');if(mic.on){mic.d.stop();return}mic.base=t.value;mic.t=t;mic.d.start().catch(e=>{if(e?.code==='not_granted')$$('[data-do=mic]').forEach(b=>b.hidden=true);else toast('لم يبدأ الإملاء. اضغط مرة أخرى')})}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do],[data-go]');if(!b)return;if(b.dataset.do)DO[b.dataset.do]?.();else go(b.dataset.go)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();find()}});
$('#dlg').addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
P=pages({$,$$,h,fill,add,icon,link,clip,day,iso,num,left,leftText,prose,engine,brain,store,uid,toast,dialog,confirm,copy,save,voice,hitRow,show,showRef,nav,ask,attach,take,preview,past,stateOf,origin,marked,tokens,norm,place,KIND,GROUPS,refKey,theme,size,SIZES,impact,passport,due,go,read,get updates(){return updates},get runs(){return runs},plain,startWith(q,m,x={}){conv={id:uid(),title:clip(q||'محادثة',60),matter:m||'',turns:[],...x};openWork();const t=$('#q2');t.value=q||'';sync();t.focus()}});

/* ——— الإقلاع ——— */
// خارج claude.ai تعمل الصفحة بنماذج مفتوحة المصدر (open.js) وبالواجهة نفسها
if(!window.claude?.use&&!/(^|\.)(claude\.ai|claudeusercontent\.com|anthropic\.com)$/.test(location.hostname))await import('./open.js').catch(e=>console.warn('open',e));
store.on=e=>toast(e?.code==='quota_exceeded'?'امتلأت مساحة الحفظ. احذف ملفات قديمة':'لم يُحفظ آخر تغيير في حسابك، وهو محفوظ على هذا الجهاز');
sync();route();
if(window.claude?.open&&'serviceWorker'in navigator&&/^https:|localhost|127\.0\.0\.1/.test(location.origin))navigator.serviceWorker.register('sw.js').catch(()=>{});
engine.init().then(async()=>{if(!window.caches||!window.claude?.open||LS.get('dv')===engine.v)return;for(const n of await caches.keys()){const c=await caches.open(n);for(const r of await c.keys())if(/\/data\//.test(r.url)&&!r.url.includes(encodeURIComponent(engine.v))&&!/core\.json/.test(r.url))c.delete(r)}LS.set('dv',engine.v)}).catch(e=>{console.warn(e);if(!engine.core)toast('ما قدرتش أحمّل النصوص. تأكد من الإنترنت وافتح الصفحة تاني')});
addEventListener('note',e=>toast(String(e.detail)));
cap('sample',20000).then(s=>{brain.sample=s;on_()});
cap('downloads',20000).then(d=>{downloads=d});
cap('mcp',20000).then(m=>{if(m)brain.drive=new Drive(m)});
cap('dictation',20000).then(d=>{if(!d)return;mic={d,on:false};$$('[data-do=mic]').forEach(b=>b.hidden=false);d.onFinal(({text})=>{mic.base=(mic.base?mic.base.trimEnd()+' ':'')+text;mic.t.value=mic.base;mic.t.dispatchEvent(new Event('input'))});d.onPartial(({text})=>{mic.t.value=(mic.base?mic.base.trimEnd()+' ':'')+text});d.onState(({state})=>{mic.on=state==='listening';$$('[data-do=mic]').forEach(b=>b.setAttribute('aria-pressed',mic.on))})});
store.init().then(async()=>{const s=store.pref('scope');if(s&&SCOPES[s])scope=s;past();sync();if(view==='home'&&!/^#chat-/.test(location.hash))hello();else if(view!=='work')route();else if(location.hash.startsWith('#chat-')&&!conv)route();
  const u=await store.updates();updates=u.items.sort((a,b)=>String(b.date).localeCompare(a.date));runs=u.runs.sort((a,b)=>String(b.at).localeCompare(a.at));
  // الرصد اليومي يحدّث حالة نفاذ القوانين المتأثرة، والأحدث يغلب
  engine.init().then(()=>{for(const x of[...updates].reverse())for(const y of Array.isArray(x.affects)?x.affects:[])if(/^\d+\/\d{4}$/.test(y?.law)&&['live','dead','future','maybe'].includes(y.s))engine.status[y.law]={s:y.s,t:String(y.t||''),n:String(y.n||'')}}).catch(()=>{});const seen=store.pref('seen')||'',n=updates.filter(x=>String(x.found||x.date)>seen).length,b=$('#newCount');b.hidden=!n;b.textContent=n;if(view==='pulse')P.pulse()});
// إن صدرت نسخة جديدة والصفحة مفتوحة، يعود ما كتبته ولم ترسله.
try{const hot=window.claude?.hot;hot?.snapshot?.(()=>({q:$('#q').value,q2:$('#q2').value}));hot?.ready?.(d=>{for(const k of['q','q2'])if(d?.[k]&&!$('#'+k).value)$('#'+k).value=d[k];sync()})}catch{}
