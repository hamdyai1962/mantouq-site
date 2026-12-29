// تقرير التغطية: ما في المكتبة وما ينقصها، محسوب من القاعدة نفسها عند بنائها (pipeline/cover.py).
import{h,fill,link,num}from'./ui.js';
const S={full:['كامل','live'],partial:['ناقص منه مواد','maybe'],missing:['مش موجود','dead']},K={law:'قانون',const:'دستور',pm:'قرار رئيس وزراء',pres:'قرار جمهوري',min:'قرار وزاري',dec:'قرار ولائحة',cass:'حكم نقض',adm:'حكم وفتوى مجلس الدولة',scc:'حكم دستورية عليا',gaz:'من الجريدة الرسمية'};
export async function coverPage(el,engine){fill(el,h('p',{class:'src'},'بحسب التغطية…'));let c;try{c=await engine.get('cover.json')}catch{return fill(el,h('p',{class:'warn'},'تعذر تحميل التقرير. جرّب تاني.'))}
  const L=c.checklist||[],n=k=>L.filter(x=>x.s===k).length;let show='missing',q='';
  const list=h('ul',{class:'res'}),draw=()=>{const w=q.trim(),R=L.filter(x=>(w||x.s===show)&&(!w||(x.ref+' '+x.t).includes(w)));fill(list,R.length?R.map(x=>h('li',{class:'filerow'},h('span',{class:'st '+S[x.s][1]},S[x.s][0]),h('b',{},`${x.t} ${x.ref}`),x.u?h('span',{class:'src'},'محدّث حتى '+x.u):null,x.why?h('span',{class:'src'},x.why):null)):h('li',{class:'src'},'مافيش.'))};
  const tabs=h('div',{class:'tabs'}),tab=()=>fill(tabs,Object.keys(S).map(k=>h('button',{'aria-pressed':String(show===k),onclick:()=>{show=k;tab();draw()}},`${S[k][0]} (${num(n(k))})`)));tab();draw();
  const years=Object.entries(c.byYear||{}).map(([k,y])=>{const Y=Object.keys(y).filter(x=>+x>1900).sort();return h('li',{},h('b',{},K[k]||k),h('span',{class:'src'},` ${num(Object.values(y).reduce((a,b)=>a+b,0))} من ${Y[0]||'؟'} إلى ${Y.at(-1)||'؟'}`))});
  fill(el,h('header',{},h('h1',{},'المكتبة كاملة ولا لأ؟'),h('p',{},`لأ، ومفيش مكتبة قانونية كاملة. من ${num(L.length)} قانون ولائحة هم الأكثر استعمالًا: ${num(n('full'))} كامل عندي، و${num(n('partial'))} ناقص منه مواد، و${num(n('missing'))} مش موجود.`)),
    h('p',{class:'src'},'«كامل» يعني أرقام مواده ماشية ورا بعض من غير نقص. مش معناها إن كل تعديل عليه اتراجع، فراجع الجريدة الرسمية قبل التقديم.'),
    h('input',{placeholder:'دوّر باسم القانون أو رقمه','aria-label':'ابحث في القائمة',oninput:e=>{q=e.target.value;draw()}}),tabs,list,
    h('div',{class:'sub'},h('h2',{},'كل اللي محفوظ'),h('ul',{class:'mini'},Object.entries(c.counts||{}).map(([k,v])=>h('li',{},h('b',{},num(v)),' ',K[k]||k)))),
    years.length?h('div',{class:'sub'},h('h2',{},'الأحكام بالسنين'),h('ul',{class:'mini'},years),h('p',{class:'src'},'أحكام النقض ومجلس الدولة المنشورة أكتر من كده بكتير. اللي هنا هو المتاح للعامة من غير اشتراك.')):null,
    h('p',{class:'src'},'التقرير محسوب من القاعدة نفسها، والرصد اليومي بيضيف الجديد.'))}
