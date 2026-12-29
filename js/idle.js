// شغل الخمول: لما الصفحة مفتوحة ومحدش بيستعملها 10 دقائق. كل خطوة صغيرة، وأي لمسة توقفها فورًا.
import{store}from'./store.js';import*as folder from'./folder.js';
const REST=10*60e3;
/** أسئلة بقيت بلا سند كافٍ: يعيد البحث عنها في كل نص نُشر بعدها، ويسجل ما وجده. */
export async function reask(X,stop){const done=store.pref('refound')||{},news=X.updates().filter(u=>u.text),out=[];if(!news.length)return out;
  for(const c of store.list('conv')){for(const t of c.turns||[]){if(stop())return out;if(!t.q||!(t.noai||t.quick||(t.lines||[]).some(l=>l.k==='فجوة')))continue;const id=c.id+':'+t.at;if(done[id]?.seen>=news.length)continue;
      const w=X.words(t.q);let best=null;for(const u of news){if(+new Date(u.found||u.date)<=t.at)continue;const hay=X.flat(u.title+' '+u.text),n=w.filter(x=>hay.includes(x)).length/(w.length||1);if(n>=.6&&n>(best?.n||0))best={n,id:u.id,title:u.title,date:u.date,url:u.url}}
      done[id]={seen:news.length,...(best?{hit:best,q:t.q.slice(0,120),conv:c.id,at:Date.now()}:{})};if(best)out.push(done[id]);await new Promise(r=>setTimeout(r,30))}}
  store.pref('refound',Object.fromEntries(Object.entries(done).slice(-300)));return out}
export function start(X,{rest=REST,say}={}){let last=Date.now(),busy=0,ran=0;const touch=()=>last=Date.now();for(const e of['pointerdown','keydown','scroll','touchstart'])addEventListener(e,touch,{passive:true,capture:true});
  const idle=()=>Date.now()-last>=rest&&!X.working()&&document.visibilityState==='visible'&&navigator.onLine!==false&&!navigator.connection?.saveData;
  const tick=async()=>{if(busy||!idle()||Date.now()-ran<6*3600e3&&ran)return;busy=1;const t0=last,stop=()=>last!==t0||X.working(),log=[];try{
      const u=await X.refresh();log.push(`راجعت الرصد: ${u} نص`);if(!stop()){const f=await reask(X,stop);if(f.length){log.push(`لقيت نص جديد لـ ${f.length} سؤال`);say?.(`لقيت نص جديد يخص سؤالك: ${f[0].q}`)}}
      if(!stop()){const s=await folder.again(X.brain).catch(()=>null);if(s)log.push(`مزامنة المجلد: ${s.add} جديد`)}if(!stop())ran=Date.now()}catch{}finally{busy=0;if(log.length)store.pref('idle',{at:Date.now(),log})}};
  const k=setInterval(tick,Math.min(60e3,rest));return{tick,end:()=>clearInterval(k)}}
