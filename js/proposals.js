// المستوى الثاني من التطوير (البند 41): تجمع المشاكل من الجهاز، وتقترح، وتكتب مواصفة. المنصة لا تعدّل كودها.
import{h,fill,clip}from'./ui.js';
import{box,keep,save,label}from'./measure.js';

export function noteUnread(store,name,error){const B=box(store),ext=(String(name||'').match(/\.[a-z0-9]{1,5}$/i)||['بلا امتداد'])[0].toLowerCase();
  B.unread=[...(B.unread||[]),{ext,error:clip(String(error||'ما طلعش نص'),120),at:Date.now()}].slice(-50);keep(store)}

const KINDS={
  search:['البحث ما وصلش للنص','أضف مرادفات ومفاهيم (pipeline/concepts.txt و site/js/dialect.js) للمواد المذكورة.','ممكن تعديل لسؤال يأذي غيره.','قياس البحث على كل المجموعات: المواد المذكورة توصل، ومفيش مجموعة تقل.'],
  gov:['المادة الحاكمة مش ضمن سند الرد','راجع ترتيب النصوص المرسلة للنموذج وتعليمات ذكر المادة في brain.js.','رد أطول أو أبطأ.','أعد نفس نوع الأسئلة: المادة المطلوبة تظهر ضمن السند.'],
  cites:['سند ملغي أو غير موجود','استبعد النص الملغي ورمز النص غير الموجود قبل عرض الرد، ووسّع علامات الإلغاء (pipeline/scrub.py).','حذف نص كان لازم لمسألة قديمة.','اختبار برد مزروع فيه سند ملغي: لا يظهر كسند صالح.'],
  invent:['رقم مادة أو قانون من برّه النصوص','أعد طلب الرد أو احذف الجملة لما الحارس (site/js/refs.js) يلاقي رقم ما اتقراش.','الحارس ممكن يمسك رقم صحيح بصيغة غريبة.','رد مزروع فيه رقم مخترع يتمسك، ورد سليم ما يتمسكش.'],
  shape:['رد من غير رأي واضح أو خطوات','شدّد صيغة «رأي» و«تالي» في تعليمات الكاتب (brain.js و council.js).','ردود متكلّفة في الأسئلة البسيطة.','أسئلة «أعمل إيه»: كلها فيها رأي وخطوات.'],
  wrong:['إجابات علّمتها غلط أو ناقصة','افحص كل مثال: البحث ولا الصياغة ولا سريان النص، وأصلح السبب مع اختبار يثبته.','إصلاح مثال واحد من غير أصل المشكلة.','المالك يعيد السؤال ويعلّم «صح».'],
  read:['أوراق ما اتقرتش أو اتقرت بشك','حسّن القراءة في site/js/files.js حسب الصيغة ونوع الصفحة.','بطء أو طلبات أكتر للنموذج.','قياس CER وWER قبل وبعد على نفس الصفحات.'],
  open:['أسئلة لسه مفتوحة أو ناقصها سند','أضف المصادر الناقصة لبرنامج الجمع (pipeline/collect.py)، أو وضّح للسائل المطلوب منه.','نص من مصدر غير رسمي.','السؤال من نفس النوع يرجع بسند من غير «فجوة».']};

/** يجمع الأدلة من الجهاز في ثمانية اقتراحات على الأكثر، الأكثر دليلًا أولًا. */
export function gather(store){
  const B=box(store),E={},add=(k,type,refs=[],q='',note='')=>(E[k]||(E[k]=[])).push({type,refs,q,note});
  for(const s of B.sig){if(s.kind==='none')add('search','بحث بلا نتيجة',s.refs,s.q);if(s.kind==='wrong')add('wrong','تقييم «غلط» في المحادثة',s.refs,s.q)}
  for(const m of B.misses||[])add('search','قياس البحث: '+m.set,m.want,m.q);
  for(const x of B.qual||[]){const c=x.checks;if(c.gov===false&&B.rev[x.q]!==0)add('gov',x.set,x.want,x.q);
    if(c.dead.length||c.ghost)add('cites',x.set,c.dead,x.q);if(c.bad.length)add('invent',x.set,x.refs,x.q);if(!c.opinion||c.steps===false)add('shape',x.set,x.refs,x.q);
    if(x.review?.v==='wrong'||x.review?.v==='part')add('wrong',`${x.set} (${x.review.v==='wrong'?'غلط':'ناقص'})`,x.refs,x.q,x.review.note)}
  for(const u of B.unread||[])add('read',`ملف ${u.ext} ما اتقراش`);
  for(const f of store.mem.files?store.files():[])if(f.uncertain)add('read','ملف فيه كلمات مش متأكد منها');
  for(const o of B.ocr||[])if(o.cer>.02)add('read',`صفحة ${o.type}: غلط الحروف ${(o.cer*100).toFixed(1)}%`);
  for(const c of store.list('conv'))for(const t of c.turns||[]){if(t.noai||t.err)add('open','سؤال من غير رد',[],t.q);else if(t.lines?.some(l=>l.k==='فجوة'))add('open','رد فيه فجوة',Object.values(t.cites||{}).map(x=>x.r),t.q)}
  return Object.entries(E).map(([id,ev])=>{const[problem,change,risk,verify]=KINDS[id];return{id,problem,change,risk,verify,count:ev.length,ev}}).sort((a,b)=>b.count-a.count).slice(0,8)}

const art=r=>/^\d+\/\d{4}:\d/.test(r)?label(r):/^\d+\/\d{4}/.test(r)?'قانون '+r.replace(/:$/,'').replace('/',' لسنة '):'';
const tally=L=>Object.entries(L.reduce((o,x)=>(o[x]=(o[x]||0)+1,o),{})).sort((a,b)=>b[1]-a[1]);
const LAYOUT=['site/: المنصة نفسها، ملفات ثابتة ووحدات ES من غير خطوة بناء (site/js)، عربي من اليمين للشمال.',
  'site/data/: القاعدة والفهرس، ويبنيها pipeline/ (لا تُعدّل باليد).','eval/: أسئلة قياس البحث (eval/run.mjs). tests/: اختبارات Playwright بنموذج وهمي.',
  'supabase/ و host/: الخادم وبرنامج الجمع والاستضافة.','docs/HANDOFF.md: الحالة والناقص، و tools/publish.mjs للنشر (بموافقة المالك فقط).'];

/** المواصفة: أنواع الأسئلة وأرقام المواد وحدها، إلا لو المالك طلب نص الأسئلة. */
export function brief(store,withText=false){
  const B=box(store),ok=gather(store).filter(p=>B.prop?.[p.id]==='approved');
  return['# مواصفة تطوير «حكيم القانون»','','المنصة لا تعدّل كودها. هذه مواصفة اعتمدها المالك لتُلصق في أداة برمجة.','','## المستودع',...LAYOUT.map(x=>'- '+x),
    ...ok.flatMap((p,i)=>{const R=tally(p.ev.flatMap(e=>(e.refs||[]).map(art).filter(Boolean))).slice(0,12);
      return['',`## ${i+1}. ${p.problem}`,`- عدد الأدلة: ${p.count}`,`- أنواع الحالات: ${tally(p.ev.map(e=>e.type)).map(([k,n])=>`${k} (${n})`).join('، ')}`,...(R.length?[`- المواد: ${R.map(([k])=>k).join('، ')}`]:[]),
        `- التغيير المقترح: ${p.change}`,`- المخاطرة: ${p.risk}`,`- اختبار القبول: ${p.verify}`,...(withText?['- أمثلة:',...[...new Set(p.ev.filter(e=>e.q).map(e=>e.q+(e.note?` (ملاحظة: ${e.note})`:'')))].slice(0,5).map(q=>'  - '+q.replace(/\s+/g,' '))]:[])]}),
    '','## شروط القبول العامة','- اكتب التعديل في فرع مستقل، وأضف لكل بند اختبارًا يفشل قبله وينجح بعده.','- كل الاختبارات في tests/ تنجح، وقياس البحث لا يتراجع في أي مجموعة.','- لا تغيّر قواعد السرية أو التكلفة أو الصلاحيات أو معايير القياس.','- لا تنشر؛ اعرض الفرق والمخاطر على المالك.',''].join('\n')}

export function proposalsSection(X){
  const{store}=X,B=box(store),cards=h('div',{}),txt=h('input',{type:'checkbox',id:'propText'}),status=h('p',{class:'src',role:'status'});
  const set=(id,v)=>{B.prop={...B.prop};if(v)B.prop[id]=v;else delete B.prop[id];keep(store);paint()};
  function card(p){const s=B.prop?.[p.id];return h('div',{class:'card prop','data-id':p.id},h('h3',{},p.problem),h('p',{class:'src'},`الأدلة: ${p.count}`),h('p',{},'التعديل: '+p.change),h('p',{class:'src'},'المخاطرة: '+p.risk),h('p',{class:'src'},'نتأكد إزاي: '+p.verify),
    s?h('p',{class:'st live'},'في المواصفة'):null,h('div',{class:'next'},s?h('button',{class:'btn undo',type:'button',onclick:()=>set(p.id)},'رجّعه'):[h('button',{class:'btn first ok',type:'button',onclick:()=>set(p.id,'approved')},'اعتمد'),h('button',{class:'btn no',type:'button',onclick:()=>set(p.id,'rejected')},'ارفض')]))}
  function paint(){const P=gather(store),no=P.filter(p=>B.prop?.[p.id]==='rejected'),yes=P.filter(p=>B.prop?.[p.id]!=='rejected');
    fill(cards,yes.length?yes.map(card):h('p',{class:'src'},'مافيش اقتراحات دلوقتي.'),no.length?h('details',{},h('summary',{},`المرفوض (${no.length})`),no.map(card)):null);get.disabled=!P.some(p=>B.prop?.[p.id]==='approved')}
  const get=h('button',{class:'btn',type:'button',id:'propSave',onclick:()=>{const md=brief(store,txt.checked),a=h('a',{href:URL.createObjectURL(new Blob([md],{type:'text/markdown;charset=utf-8'})),download:`hakeem-spec-${new Date().toISOString().slice(0,10)}.md`});
    if(X.save)X.save(a.download,new Blob([md],{type:'text/markdown;charset=utf-8'}));else{document.body.append(a);a.click();a.remove()}setTimeout(()=>URL.revokeObjectURL(a.href),4000);status.textContent='المواصفة جاهزة. الزقها في أي أداة برمجة.'}},'نزّل المواصفة');
  paint();store.loadFiles?.().then(paint,()=>{});
  const el=h('section',{id:'props'},h('h2',{},'اقتراحات التطوير'),h('p',{},'دي مشاكل اتجمعت من جهازك. «حكيم القانون» ما بيعدّلش الكود بتاعه بنفسه: بيكتب مواصفة، وإنت تديها لأداة برمجة.'),cards,
    h('label',{},txt,' ضيف نص الأسئلة وملاحظاتي (خلي بالك لو فيها أسرار)'),h('div',{class:'next'},get),status);
  el.refresh=paint;return el}
