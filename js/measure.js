// القياس المنشور: نفس مقياس eval/run.mjs يعمل داخل المتصفح على data/eval.json، وصفحته ومراجعة المالك لها.
import{refKey}from'./engine.js';
import{h,fill,add}from'./ui.js';
import{qualitySection,ocrSection}from'./quality.js';
import{proposalsSection}from'./proposals.js';

export const keyOf=x=>refKey(x.d)+':'+((x.u?.l.match(/مادة (\d+(?: مكرر(?: (?:ثانيا|ثالثا|رابعا|[أ-ي])(?= |$))?)?)/)||[])[1]||'');
export const label=r=>{const[l,a]=r.split(':'),[n,y]=l.split('/');return`مادة ${a} من ${l==='0/2014'?'الدستور':l==='131/1948'?'القانون المدني':`القانون ${n} لسنة ${y}`}`};
/** مساحة التعلم والمراجعة: على هذا الجهاز وحده، لا تُرسل لأي مكان (saveLocal بلا push). */
export function box(store){const b=store.mem.learn||(store.mem.learn=store.readLocal('learn'));b.sig||=[];b.rules||=[];b.log||=[];b.rejected||=[];b.rev||={};return b}
export const keep=store=>store.saveLocal('learn');
const stopped=s=>{if(s?.aborted)throw Object.assign(new Error('اتوقف'),{name:'AbortError'})};

/** نسخة محايدة من العقل: بلا نموذج ولا تعلم استعمال ولا «لا يناسبني»، ومعها خريطة المفاهيم الحالية وما يُجرَّب فوقها. */
export async function clean(brain,extra=[]){await brain.e.init();await brain.map('');if(!brain.M)throw new Error('خريطة المفاهيم ما اتحملتش');
  const b=Object.create(Object.getPrototypeOf(brain)),M=await brain.M;
  return Object.assign(b,{e:brain.e,sample:null,mcp:null,M:Promise.resolve([...M,...extra]),T:brain.T,learned:async()=>[],skipped:()=>false})}

const sum=()=>({n:0,read:0,top2:0,mrr:0});
export async function measure(brain,{sets,onStep,signal,extra}={}){
  const t0=Date.now(),b=await clean(brain,extra),data=await brain.e.get('eval.json');
  const S=data.sets.filter(s=>!sets||sets.includes(s.id)),N=S.reduce((n,s)=>n+s.q.length,0),total=sum(),out=[];let done=0;
  for(const s of S){const r={id:s.id,name:s.name,...sum(),misses:[]};
    for(const[q,want]of s.q){stopped(signal);
      const near=await b.near(q),K=near.hits.map(keyOf),i=K.findIndex(k=>want.includes(k)),p=b.best(near,2).map(keyOf),two=p.some(k=>want.includes(k));
      r.n++;if(i>=0){r.read++;r.mrr+=1/(i+1)}if(two)r.top2++;if(!(i>=0&&two))r.misses.push({q,want,got:i>=0?p:K.slice(0,4),read:i>=0});
      onStep?.({done:++done,n:N,set:s.id,name:s.name});await new Promise(f=>setTimeout(f))}
    for(const k of['n','read','top2','mrr'])total[k]+=r[k];r.mrr/=r.n||1;out.push(r)}
  total.mrr/=total.n||1;return{sets:out,total,ms:Date.now()-t0,v:brain.e.v}}

export function save(name,data){const a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'})),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
export const table=(head,rows)=>h('div',{style:'overflow-x:auto'},h('table',{style:'width:100%;border-collapse:collapse;text-align:start'},h('tr',{},head.map(x=>h('th',{style:'padding:6px;text-align:start'},x))),rows.map(r=>h('tr',{},r.map(x=>h('td',{style:'padding:6px;border-top:1px solid var(--line)'},x))))));

export function measurePage(X){
  const{brain,store}=X,B=box(store),out=h('div',{}),status=h('p',{class:'src',role:'status'}),count=h('p',{class:'big',id:'revCount'}),rev=h('div',{});let ctl=null,data=null,res=null;
  const open=async r=>{const[l,a]=r.split(':'),x=(await brain.e.byRef(l,a)).find(z=>z.u);if(x)X.show?.(x.d,x.u)};
  const art=r=>h('button',{class:'cite',onclick:()=>open(r)},label(r));
  const all=()=>data.sets.flatMap(s=>s.q),mark=q=>B.rev[q];
  function counts(){const Q=[...new Set(all().map(x=>x[0]))],ok=Q.filter(q=>mark(q)===1).length,no=Q.filter(q=>mark(q)===0).length;
    count.textContent=`راجعها إنسان: ${ok+no} من ${Q.length} (صح ${ok}، غلط ${no}). الباقي غير معتمد.`;
    if(res){const M=new Set(res.sets.flatMap(s=>s.misses).filter(m=>!m.read).map(m=>m.q)),good=Q.filter(q=>mark(q)===1);
      if(good.length)count.textContent+=` في المعتمد بس: ${good.filter(q=>!M.has(q)).length} من ${good.length}.`}}
  function question([q,want]){const tag=h('span',{class:'src'}),bs=[[1,'صح'],[0,'غلط']].map(([v,t])=>h('button',{class:'btn',type:'button',onclick:()=>{if(B.rev[q]===v)delete B.rev[q];else B.rev[q]=v;keep(store);paint();counts()}},t));
    const paint=()=>{const m=mark(q);tag.textContent=m===1?'معتمد: صح':m===0?'اتعلّم إنه غلط':'غير معتمد';bs.forEach((b,i)=>{const on=m===[1,0][i];b.classList.toggle('first',on);b.setAttribute('aria-pressed',on)})};paint();
    return h('div',{class:'tile rq'},h('b',{},q),h('div',{},want.map(art)),tag,h('div',{class:'next'},bs))}
  const load=async()=>{await brain.e.init();data=await brain.e.get('eval.json');counts();
    fill(rev,data.sets.map(s=>{const inner=h('div',{}),d=h('details',{},h('summary',{},`${s.name} (${s.q.length})`),inner);d.addEventListener('toggle',()=>{if(d.open&&!inner.firstChild)add(inner,s.q.map(question))});return d}))};
  const go=h('button',{class:'btn first',type:'button',onclick:async()=>{if(ctl)return ctl.abort();ctl=new AbortController;go.textContent='وقّف';fill(out);status.textContent='بجهّز…';
    try{res=await measure(brain,{signal:ctl.signal,onStep:s=>status.textContent=`سؤال ${s.done} من ${s.n} (${s.name})`});
      B.misses=res.sets.flatMap(s=>s.misses.filter(m=>!m.read).map(m=>({q:m.q,want:m.want,set:s.name})));keep(store);props.refresh();show();counts();status.textContent=`خلص في ${Math.round(res.ms/1000)} ثانية.`}
    catch(e){status.textContent=e.name==='AbortError'?'وقّفت القياس.':'القياس ماكملش: '+e.message}
    ctl=null;go.textContent='شغّل القياس قدامك'}},'شغّل القياس قدامك');
  function show(){const row=s=>[s.name,s.n,`${s.read} من ${s.n}`,`${s.top2} من ${s.n}`,s.mrr.toFixed(2)],miss=res.sets.flatMap(s=>s.misses.map(m=>({...m,set:s.name})));
    fill(out,table(['المجموعة','الأسئلة','المادة الصح وصلت','من أول نصين','متوسط الترتيب'],[...res.sets.map(row),row({...res.total,name:'الإجمالي'})]),
      B.rules.length?h('p',{class:'src'},`النتيجة دي فيها ${B.rules.length} تعديل إنت اعتمدته على الجهاز ده.`):null,
      h('div',{class:'next'},h('button',{class:'btn',type:'button',onclick:()=>save(`hakeem-measure-${new Date().toISOString().slice(0,10)}.json`,{...res,at:new Date().toISOString(),rules:B.rules.map(r=>r.line),review:B.rev})},'نزّل النتيجة')),
      h('details',{},h('summary',{},`الأسئلة اللي وقع فيها (${miss.length})`),miss.map(m=>h('div',{class:'tile'},h('b',{},m.q),h('p',{class:'src'},`${m.set}. ${m.read?'وصلت بس مش من أول نصين':'ما وصلتش خالص'}`),h('div',{},'المطلوب: ',m.want.map(art)),h('div',{},'اللي طلع: ',m.got.map(art))))))}
  // أقسام الجودة والقراءة والاقتراحات
  const props=proposalsSection(X),qual=qualitySection(X,props.refresh),ocr=ocrSection(X,props.refresh);
  load().catch(()=>status.textContent='أسئلة القياس ما اتحملتش. حدّث الصفحة.');
  return h('div',{},h('header',{},h('h1',{},'قياس الحكيم'),h('p',{},'اختبار تشغّله بنفسك على جهازك وتشوف النتيجة.')),
    h('p',{},'بنقيس حاجة واحدة: لما تسأل بكلامك، هل «حكيم القانون» بيوصل للمادة اللي تحكم المسألة؟'),
    h('p',{class:'warn soft'},'القياس الأول ده مش بيقيس جودة الرد المكتوب ولا صحته، ولا إن القانون لسه ساري. الرد المكتوب ليه قسم لوحده تحت.'),
    h('p',{},'أول تجربة على أسئلة جديدة تمامًا، قبل أي إصلاح: 22 من 30، وبعدها 20 من 30. الأرقام الأعلى اللي هتظهر هنا جت بعد ما صلّحنا الأخطاء على نفس الأسئلة، فمش معناها إنه هيجيب كده في سؤال جديد.'),
    h('div',{class:'next'},go),status,out,qual,ocr,props,h('h2',{},'مراجعة المحامي'),h('p',{class:'src'},'علّم على المادة المطلوبة لكل سؤال: صح ولا غلط. العلامات بتفضل على جهازك.'),count,rev)}
