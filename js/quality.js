// قياس جودة الرد المكتوب (البند 40): أسئلة حقيقية بنفس عقل المستخدم، وفحص آلي بالكود، ومراجعة المحامي، ودقة قراءة الأوراق.
import{unsupported}from'./refs.js';
import{norm,digits}from'./ar.js';
import{read}from'./files.js';
import{h,fill,clip}from'./ui.js';
import{uid}from'./store.js';
import{box,keep,save,table,keyOf,label}from'./measure.js';
import{noteUnread}from'./proposals.js';

const KEEP=60;
const list=b=>b.qual||(b.qual=[]);

/** يختار أسئلة موزعة على المجموعات، والذي لم يُجرَّب أولًا. */
export function pick(data,n,done=new Set,bad={}){const Q=data.sets.map(s=>s.q.filter(([q])=>bad[q]!==0).map(([q,want])=>({q,want,set:s.name})).sort((a,b)=>done.has(a.q)-done.has(b.q))),out=[],seen=new Set;
  for(let i=0;out.length<n&&Q.some(l=>i<l.length);i++)for(const l of Q){const x=l[i];if(x&&out.length<n&&!seen.has(x.q)){seen.add(x.q);out.push(x)}}return out}

/** الفحص الآلي لرد واحد. لا يسأل أي نموذج. */
export function check(engine,q,want,r){
  const{ctx}=r,L=(r.parsed?.lines||[]).filter(l=>l.k!=='ذاكرة'),doc=r.parsed?.doc,z=r.quick;
  const text=z?z.text:[...L.map(l=>l.t),doc?.body||''].join('\n').trim();
  const nums=z?[...z.text.matchAll(/\[(\d)\]/g)].map(m=>+m[1]):[];
  const ids=[...new Set(z?nums.map(n=>z.ids[n-1]).filter(Boolean):[...L.flatMap(l=>l.ids||[]),...(doc?.cites||[])])];
  const ghost=[...new Set(z?nums.filter(n=>!z.ids[n-1]).map(n=>`[${n}]`):[...String(r.raw||'').matchAll(/\bu(\d+)\b/g)].map(m=>'u'+m[1]).filter(i=>!ctx.seen.has(i)))];
  const refs=[],dead=[],outside=[];let good=0;
  for(const i of ids){const x=ctx.seen.get(i);if(!x||x.u.u>=9e6){outside.push(i);continue}const k=keyOf(x);refs.push(k);
    if(engine.state(x.d)?.s==='dead'||x.u.ch?.some(c=>c[2]==='ألغى'))dead.push(k);else good++}
  const asks=/[أا]عمل [إا]يه/.test(q),opinion=z?text.length>60:L.some(l=>l.k==='رأي'&&l.t.length>15);
  const steps=!asks?null:L.some(l=>l.k==='تالي')||/(^|\n)\s*(\d{1,2}[.)-]|[-•])\s/.test(text)||/أولا?ً?[\s:،]/.test(text);
  return{text,refs:[...new Set(refs)],checks:{gov:want?.length?want.some(w=>refs.includes(w)):null,cites:[good,ids.length+ghost.length],ghost:ghost.length+outside.length,dead,
    bad:[...new Set(unsupported(text.replace(/\[\d\]/g,''),ctx.have))],opinion,steps}}}

/** المحاور: البسط والمقام، والدرجة أدنى محور لا المتوسط. ما لم يُقس «غير مقاس». */
export function axes(R,rev={}){
  const ax=(name,L,ok)=>({name,num:L.filter(ok).length,den:L.length}),G=R.filter(x=>x.checks.gov!==null&&rev[x.q]!==0),C=R.map(x=>x.checks.cites);
  const A=[ax('المادة الحاكمة ضمن السند',G,x=>x.checks.gov),
    {name:'صحة الاستشهاد (موجود ومش ملغي)',num:C.reduce((s,c)=>s+c[0],0),den:C.reduce((s,c)=>s+c[1],0)},
    ax('مفيش رقم مادة أو قانون من برّه النصوص',R,x=>!x.checks.bad.length),
    ax('رأي واضح، وخطوات لو طلبتها',R,x=>x.checks.opinion&&x.checks.steps!==false),
    ax('الصحة القانونية (مراجعتك)',R.filter(x=>x.review?.v),x=>x.review.v==='ok'),
    ...['صحة النسخة حسب التاريخ','الامتناع الصحيح لما مفيش سند','كشف العيوب المزروعة في المحررات'].map(name=>({name,num:0,den:0}))];
  for(const a of A)a.pct=a.den?Math.floor(a.num*1000/a.den)/10:null;
  const M=A.filter(a=>a.den),low=M.length?M.reduce((m,a)=>a.pct<m.pct?a:m):null,critical=R.reduce((s,x)=>s+x.checks.dead.length+x.checks.ghost+(x.checks.bad.length?1:0),0);
  return{list:A,low,critical,certified:M.length===A.length&&low.pct>=98&&!critical}}

/** سؤال واحد بنفس العقل، من غير ما يتعلّم من أسئلة القياس. */
export async function answer(brain,{q,want,set,typed},{signal,onStep}={}){
  const b=Object.assign(Object.create(brain),{learn:()=>{}}),lite=brain.power()==='lite',t0=Date.now();
  const r=await b.ask(q,{scope:'own',deep:true,mode:'answer',lite,signal,onStep});
  if(!r.parsed&&!r.quick)throw new Error('النموذج ما ردش');
  const c=check(brain.e,q,want,r),C=r.council;
  return{id:uid(),at:Date.now(),q,set:set||'سؤال مكتوب',typed:!!typed,want:want||null,refs:c.refs,checks:c.checks,ms:Date.now()-t0,agree:C?.length?[C.filter(x=>x.at==='ok').length,C.length]:null,text:clip(c.text,4000),by:r.model||r.quick?.model||'',review:null}}

/* ——— دقة القراءة ——— */
/** مسافة التحرير بصفين فقط، بعد قص المتطابق من الطرفين. */
export function distance(a,b){let s=0,n=a.length,m=b.length;while(s<n&&s<m&&a[s]===b[s])s++;while(n>s&&m>s&&a[n-1]===b[m-1]){n--;m--}n-=s;m-=s;if(!n||!m)return n||m;
  const id=new Map,code=(x,len)=>{const o=new Int32Array(len);for(let i=0;i<len;i++){const k=x[s+i];if(!id.has(k))id.set(k,id.size);o[i]=id.get(k)}return o},A=code(a,n),B=code(b,m),D=new Int32Array(m+1);
  for(let j=0;j<=m;j++)D[j]=j;for(let i=1;i<=n;i++){let diag=D[0];D[0]=i;const c=A[i-1];for(let j=1;j<=m;j++){const up=D[j];let v=diag+(c===B[j-1]?0:1);if(up+1<v)v=up+1;if(D[j-1]+1<v)v=D[j-1]+1;D[j]=v;diag=up}}return D[m]}
/** أي عناصر a لها نظير في b بالترتيب (أطول تتابع مشترك). */
function matched(a,b){const n=a.length,m=b.length,D=Array.from({length:n+1},()=>new Uint16Array(m+1)),o=new Array(n).fill(false);
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)D[i][j]=a[i]===b[j]?D[i+1][j+1]+1:Math.max(D[i+1][j],D[i][j+1]);
  for(let i=0,j=0;i<n&&j<m;)if(a[i]===b[j]){o[i]=true;i++;j++}else if(D[i+1][j]>=D[i][j+1])i++;else j++;return o}
const raw=t=>String(t).replace(/^\[صفحة \d+\]$/gm,' ').replace(/\s+/g,' ').trim();
const plain=t=>norm(digits(raw(t))).replace(/(\d)[\/.\-](?=\d)/g,'$1/').replace(/[^\p{L}\p{N}\/\s]|\/(?!\d)/gu,' ').replace(/\s+/g,' ').trim();
/** ⟦س أو ص⟧ تُحسب بالقراءة الأولى، وكلماتها موسومة «غير متأكد». */
function marked(t){const words=[],unsure=[];raw(t).split(/(⟦[^⟧]*⟧)/).forEach((part,i)=>{const u=i%2===1,x=u?part.slice(1,-1).split(' أو ')[0]:part;for(const w of x.split(' ').filter(Boolean)){words.push(w);unsure.push(u)}});return{words,unsure}}
export function accuracy(truth,got){
  const H=marked(got),text=H.words.join(' '),rate=(a,b)=>a.length?distance(a,b)/a.length:null,W=s=>s.split(' ').filter(Boolean);
  const a=plain(truth),b=plain(text),T=W(a),P=[],U=[];H.words.forEach((w,i)=>{for(const x of W(plain(w))){P.push(x);U.push(H.unsure[i])}});
  const nums=s=>digits(raw(s)).match(/\d+(?:[\/.\-]\d+)*/g)?.map(x=>x.replace(/[.\-]/g,'/'))||[],N=nums(truth),right=matched(P,T),unc=U.filter(Boolean).length;
  return{cer:rate(a,b),wer:rate(T,W(b)),cerRaw:rate(raw(truth),text),werRaw:rate(W(raw(truth)),H.words),num:[matched(N,nums(text)).filter(Boolean).length,N.length],
    unc:[right.filter((ok,i)=>ok&&U[i]).length,unc],caught:[right.filter((ok,i)=>!ok&&U[i]).length,right.filter(ok=>!ok).length]}}

const TYPES=['مطبوع','ممسوح','خط يد'],pc=v=>v===null?'غير مقاس':(v*100).toFixed(1)+'%',of=([a,b])=>b?`${a} من ${b}`:'غير مقاس';

export function ocrSection(X,changed){
  const{brain,store}=X,B=box(store),out=h('div',{}),hist=h('div',{}),status=h('p',{class:'src',role:'status'});
  const file=h('input',{type:'file',id:'ocrFile',accept:'image/*,.pdf'}),truth=h('textarea',{rows:5,id:'ocrTruth',placeholder:'اكتب أو الزق النص الصح للورقة زي ما هو'}),type=h('select',{id:'ocrType'},TYPES.map(t=>h('option',{value:t},t)));
  const paint=()=>{const H=B.ocr||[];fill(hist,H.length?table(['النوع','صفحات','متوسط غلط الحروف','متوسط غلط الكلمات','الأرقام والتواريخ الصح'],TYPES.map(t=>{const L=H.filter(x=>x.type===t),avg=k=>L.length?L.reduce((s,x)=>s+x[k],0)/L.length:null;
    return[t,L.length,pc(avg('cer')),pc(avg('wer')),of(L.reduce((s,x)=>[s[0]+x.num[0],s[1]+x.num[1]],[0,0]))]})):null)};
  let busy=false;
  const go=h('button',{class:'btn first',type:'button',id:'ocrGo',onclick:async()=>{const f=file.files[0];if(busy)return;if(!f||!truth.value.trim())return status.textContent='ارفع صورة الصفحة واكتب نصها الصح.';
    busy=true;go.disabled=true;fill(out);status.textContent='بقرا الورقة…';
    try{const R=await read(f,{sample:brain.sample,note:m=>status.textContent=m}),r=R[0];if(!r?.text){noteUnread(store,f.name,r?.error);changed?.();throw new Error(r?.error||'ما طلعش نص')}
      if(truth.value.length>30000||r.text.length>30000)throw new Error('الصفحة طويلة قوي. قيس صفحة واحدة.');
      const a=accuracy(truth.value,r.text);if(a.cer===null)throw new Error('النص الصح فاضي');
      B.ocr=[{type:type.value,at:Date.now(),...a},...(B.ocr||[])];for(const t of TYPES){let n=0;B.ocr=B.ocr.filter(x=>x.type!==t||++n<=10)}keep(store);changed?.();
      fill(out,h('div',{class:'tile',id:'ocrResult'},table(['المقياس','بعد التوحيد','زي ما هو'],[['غلط الحروف (CER)',pc(a.cer),pc(a.cerRaw)],['غلط الكلمات (WER)',pc(a.wer),pc(a.werRaw)]]),
        h('p',{},`الأرقام والتواريخ الصح: ${of(a.num)}`),h('p',{},`الكلمات المعلّمة «مش متأكد» وطلعت صح: ${of(a.unc)}`),h('p',{},`الكلمات الغلط اللي اتعلّمت: ${of(a.caught)}`),
        h('details',{},h('summary',{},'النص اللي اتقرا'),h('p',{},r.text))));status.textContent='';paint()}
    catch(e){status.textContent='ما نفعش: '+e.message}
    busy=false;go.disabled=false}},'اقرا وقيس');
  paint();
  return h('section',{id:'ocrQ'},h('h2',{},'دقة قراءة الأوراق'),h('p',{class:'src'},'ارفع صورة صفحة، واكتب نصها الصح. القراءة بتستخدم طلب أو اتنين من النموذج. «بعد التوحيد» بيتجاهل التشكيل وشكل الألف والياء والترقيم.'),
    h('div',{class:'form'},h('label',{},'نوع الصفحة',type),h('label',{},'الصورة',file),h('label',{},'النص الصح',truth),go),status,out,hist)}

/* ——— قياس الإجابات ——— */
const V=[['ok','صح'],['part','ناقص'],['wrong','غلط']];
export function qualitySection(X,changed){
  const{brain,store}=X,B=box(store),score=h('div',{id:'qScore'}),cards=h('div',{id:'qCards'}),status=h('p',{class:'src',role:'status',id:'qStatus'}),cost=h('p',{class:'warn soft',id:'qCost'});let ctl=null;
  const n=h('select',{id:'qN',onchange:()=>price()},[3,5,10].map(x=>h('option',{value:x},x+' أسئلة'))),mine=h('textarea',{rows:2,id:'qMine',placeholder:'أو اكتب سؤالك إنت (من غير أسماء)',oninput:()=>price()});
  const price=()=>{const k=mine.value.trim()?1:+n.value,each=brain.sample&&brain.power()==='lite'?3:12;cost.textContent=`هيتعمل حوالي ${k*each} طلب للنموذج (حوالي ${each} لكل سؤال)، وبيتخصموا من حصتك المجانية النهارده.`};price();
  const ref=r=>/:$/.test(r)?r:label(r),yes=v=>v===null?'—':v?'نعم':'لا';
  function card(x){const c=x.checks,state=h('span',{class:'src'}),note=h('input',{class:'line',maxlength:200,placeholder:'ملاحظة قصيرة','aria-label':'ملاحظة',value:x.review?.note||'',oninput:()=>{x.review={v:x.review?.v||'',note:note.value};keep(store);changed?.()}});
    const bs=V.map(([v,t])=>h('button',{class:'btn',type:'button','data-v':v,onclick:()=>{x.review={v:x.review?.v===v?'':v,note:note.value};keep(store);mark();paint();changed?.()}},t));
    const mark=()=>{state.textContent=x.review?.v?'معتمد: '+V.find(y=>y[0]===x.review.v)[1]:'غير معتمد';bs.forEach((b,i)=>{const on=x.review?.v===V[i][0];b.classList.toggle('first',on);b.setAttribute('aria-pressed',on)})};mark();
    const line=(k,v,bad)=>h('li',{class:bad?'bad':''},`${bad?'✗':'✓'} ${k}: ${v}`);
    return h('div',{class:'tile qa'},h('b',{},x.q),h('p',{class:'src'},`${x.set} · ${Math.round(x.ms/1000)} ثانية${x.agree?` · وافق ${x.agree[0]} من ${x.agree[1]}`:''}`),
      h('ul',{},c.gov===null?null:line('المادة الحاكمة ضمن السند',c.gov?'نعم':`لا، المطلوب ${x.want.map(ref).join('، ')}`,!c.gov),
        line('السند موجود ومش ملغي',c.cites[1]?`${c.cites[0]} من ${c.cites[1]}${c.dead.length?`، ملغي: ${c.dead.map(ref).join('، ')}`:''}`:'مفيش سند',!c.cites[1]||c.cites[0]<c.cites[1]),
        line('أرقام من برّه النصوص',c.bad.length?c.bad.join('، '):'مفيش',!!c.bad.length),line('رأي واضح',yes(c.opinion),!c.opinion),c.steps===null?null:line('خطوات عملية',yes(c.steps),!c.steps)),
      h('details',{},h('summary',{},'الرد'),h('p',{},x.text)),state,h('div',{class:'next'},bs),note)}
  function paint(){const R=list(B),a=axes(R,B.rev);if(!R.length)return fill(score,h('p',{class:'src'},'لسه ما قستش أي رد.'));
    fill(score,h('p',{class:'big',id:'qLow'},a.low?`الدرجة: ${a.low.pct}% (${a.low.num} من ${a.low.den})، وهي أضعف محور: ${a.low.name}`:'غير مقاس'),
      h('p',{class:'src'},`${a.certified?'معتمد':'غير معتمد'} · ${R.length} إجابة · أخطاء حرجة: ${a.critical} · راجعت منها ${R.filter(x=>x.review?.v).length}. الإجابات النموذجية نفسها لسه محتاجة مراجعتك تحت.`),
      table(['المحور','النتيجة'],a.list.map(x=>[x.name,x.den?`${x.num} من ${x.den} (${x.pct}%)`:'غير مقاس'])),
      h('div',{class:'next'},h('button',{class:'btn',type:'button',id:'qSave',onclick:()=>save(`hakeem-quality-${new Date().toISOString().slice(0,10)}.json`,{at:new Date().toISOString(),score:a,results:R})},'نزّل نتيجة الإجابات')))}
  const all=()=>fill(cards,list(B).map(card));
  const go=h('button',{class:'btn first',type:'button',id:'qRun',onclick:async()=>{if(ctl)return ctl.abort();ctl=new AbortController;const sig=ctl.signal;go.textContent='وقّف الإجابات';let i=0,Q=[];
    try{status.textContent='بجهّز…';for(let k=0;k<40&&!brain.sample&&!sig.aborted;k++)await new Promise(r=>setTimeout(r,250));if(!brain.sample)throw new Error('النموذج مش متاح دلوقتي');price();
      await brain.e.init();const typed=mine.value.trim();Q=typed?[{q:typed,typed:true}]:pick(await brain.e.get('eval.json'),+n.value,new Set(list(B).map(x=>x.q)),B.rev);
      for(const x of Q){if(sig.aborted)break;const say=s=>status.textContent=`سؤال ${i+1} من ${Q.length}: ${s}`;say('بفكر…');
        const r=await answer(brain,x,{signal:sig,onStep:say});B.qual=[r,...list(B)].slice(0,KEEP);keep(store);i++;cards.prepend(card(r));while(cards.children.length>KEEP)cards.lastChild.remove();paint();changed?.()}
      status.textContent=sig.aborted?`وقّفت بعد ${i} من ${Q.length}.`:`خلص: ${i} من ${Q.length}.`}
    catch(e){status.textContent=sig.aborted?`وقّفت بعد ${i} من ${Q.length}.`:`وقف بعد ${i} من ${Q.length||'?'}: ${e.message||e.code||'حصة النموذج خلصت أو الإنترنت قطع'}`}
    ctl=null;go.textContent='شغّل على الأسئلة'}},'شغّل على الأسئلة');
  paint();all();
  return h('section',{id:'qual'},h('h2',{},'قياس الإجابة المكتوبة'),h('p',{},'الحكيم بيجاوب أسئلة حقيقية، والكود بيفحص الرد، وإنت كمحامي تحكم عليه.'),
    h('div',{class:'form'},h('label',{},'عدد الأسئلة',n),h('label',{},'سؤالك',mine)),cost,h('div',{class:'next'},go),status,score,cards)}
