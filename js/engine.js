// محرك البحث: يقرأ شظايا الفهرس والنص عند الحاجة فقط، ويعمل كله داخل المتصفح.
import{tokens,decode,hash,CODE,norm,digits,stem,STOP}from'./ar.js';
import{refs}from'./refs.js';
import{DIALECT,bare}from'./dialect.js';
export const KIND={const:'الدستور',law:'قانون',pm:'قرار رئيس مجلس الوزراء',pres:'قرار رئيس الجمهورية',min:'قرار وزاري',dec:'قرار',cass:'محكمة النقض',adm:'مجلس الدولة',scc:'المحكمة الدستورية العليا',gaz:'عدد رسمي'};
export const GROUPS={all:null,laws:['const','law'],regs:['pm','pres','min','dec'],rulings:['cass','adm','scc'],council:['adm'],gazette:['gaz']};
// من العامية إلى لغة النصوص. الوزن أقل من كلمة السائل نفسها.
const SAY={'عقوبه':'يعاقب حبس غرامه','غرامه':'يعاقب غرامه','يتحبس':'يعاقب حبس','يتسجن':'يعاقب سجن','سواقه':'قياده مركبه رخصه','بسوق':'قياده مركبه','عربيه':'مركبه سياره','رخصه':'ترخيص رخصه','شروط':'يشترط شروط','مؤسسين':'شركاء مؤسسين','تختص':'اختصاص يختص','مختص':'اختصاص تختص','رسوم':'رسم نسبي رسوم','ممنوع':'يحظر لا يجوز','ينفع':'يجوز','يتشطب':'شطب محو','يتجدد':'تجديد تجدد','طرد':'اخلاء انهاء','يطرد':'اخلاء','شقه':'وحده سكنيه عين مؤجره مسكن','صاحب':'مؤجر مالك','فلوس':'مبلغ نقود','سلف':'قرض','وصل':'ايصال','ايصال':'تبديد امانه','شيك':'شيك رصيد','خناقه':'ضرب جرح','ضرب':'ضرب جرح ايذاء','حرامي':'سرقه','نصب':'احتيال نصب','ورث':'تركه ميراث وارث','ميراث':'تركه وارث','رفد':'فصل انهاء خدمه','رفدوني':'فصل انهاء خدمه','مرتب':'اجر راتب','قبض':'اجر','جزاء':'تاديب جزاءات','خصم':'خصم اجر جزاء','اجازه':'اجازه اجازات','غياب':'انقطاع','انذار':'اعذار انذار','بوليس':'ضبط شرطه','حبس':'حبس احتياطي','تعويض':'تعويض ضرر خطا','مقاول':'مقاوله','مورد':'توريد','توريد':'توريد مورد','ايجار':'ايجار مستاجر مؤجر','عماره':'عقار مبني','ارض':'ارض عقار','محضر':'اعلان محضر','طعن':'طعن استئناف','ميعاد':'ميعاد خلال يوما','تظلم':'تظلم قرار اداري','ترقيه':'ترقيه ترقيات','نقل':'نقل ندب','معاش':'معاش تأمين','خلع':'خلع تطليق','نفقه':'نفقه','حضانه':'حضانه','رؤيه':'رؤيه الصغير','تزوير':'تزوير محرر','رشوه':'رشوه موظف','سب':'سب قذف','قذف':'قذف سب','جامعه':'جامعه كليه هيئه تدريس','دكتور':'هيئه تدريس','معيد':'معيد مدرس مساعد','محامي':'محاماه محام','فسخ':'فسخ انفساخ','بيع':'بيع مبيع','ضمان':'ضمان عيوب خفيه','تقادم':'تقادم سقوط','اعدام':'اعدام','عزل':'عزل فصل','مدير':'رئيس مدير'};
// شظايا النصوص مضغوطة داخل نص JSON.
const unpack=s=>{const a=atob(s),b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).json()};
export class Engine{
  constructor(load){this.load=load;this.c=new Map;this.ready=null}
  get(p){let x=this.c.get(p);if(!x){x=this.load(p).then(z=>p[0]==='t'&&typeof z==='string'?unpack(z):z).catch(e=>{this.c.delete(p);throw e});this.c.set(p,x);if(this.c.size>130){const k=this.c.keys().next().value;if(k!==p&&!/core|len|status/.test(k))this.c.delete(k)}}return x}
  init(){return this.ready||(this.ready=(async()=>{const c=await this.get('core.json');this.v=c.v;const[l,s]=await Promise.all([this.get('len.json'),this.get('status.json')]);this.core=c;this.status=s;const L=this.L=new Float32Array(l.length);for(let i=0;i<l.length;i++)L[i]=Math.pow(2,CODE[l.charCodeAt(i)]/4)-1;return this})().catch(e=>{this.ready=null;throw e}))}
  docOf(u){const s=this.core.start;let a=0,b=s.length-1;while(a<b){const m=(a+b+1)>>1;if(s[m]<=u)a=m;else b=m-1}return a}
  async unit(u){const s=this.core.shard;let a=0,b=s.length-1;while(a<b){const m=(a+b+1)>>1;if(s[m]<=u)a=m;else b=m-1}const r=(await this.get(`t/${a}.json`))[u-s[a]];return r[3]?{u,l:r[0],t:r[1],p:r[2]||'',ch:r[3]}:{u,l:r[0],t:r[1],p:r[2]||''}}
  async doc(i){const d=(await this.get(`d/${Math.floor(i/this.core.dps)}.json`))[i%this.core.dps];return{i,...d}}
  units(i,from=0,n=40){const s=this.core.start[i],e=i+1<this.core.start.length?this.core.start[i+1]:this.core.n,o=[];for(let u=s+from;u<Math.min(e,s+from+n);u++)o.push(this.unit(u));return Promise.all(o)}
  end(i){return(i+1<this.core.start.length?this.core.start[i+1]:this.core.n)-this.core.start[i]}
  /** حالة النفاذ: مراجعة يدويًا إن وُجدت، وإلا ما ورد في النصوص نفسها. */
  state(d){const s=this.status[`${d.n}/${d.y}`];if(s&&(d.k==='law'||d.k==='const'))return{...s,checked:true};if(d.k!=='law')return null;if(d.rp)return{s:'maybe',t:'ورد نص بإلغائه',n:'وجدنا نصًا بالإلغاء في قانون لاحق. افتحه وتحقق من نطاق الإلغاء.'};return{s:'none',t:'حالة النفاذ لم تُراجع',n:d.up?`النص موحد بالتعديلات حتى ${d.up}.`:'راجع التعديلات أدناه قبل الاستشهاد.'}}
  async byRef(law,art){const ids=this.core.ref[law]||(law==='0/2014'?[0]:[]);const out=[];for(const i of ids){const d=await this.doc(i);if(d.k!=='law'&&d.k!=='const'&&ids.length>1&&!art)continue;if(!art){out.push({d,u:null});continue}const hit=await this.article(i,art);if(hit.length)for(const x of hit)out.push({d,u:x})}
    return out.sort((a,b)=>(a.d.k==='law'?0:1)-(b.d.k==='law'?0:1))}
  /** يبحث عن مادة برقمها داخل وثيقة، دون تحميل القانون كله. */
  async article(i,art){const w='م'+art,s=await this.get(`i/${hash(w,this.core.nidx)}.json`),e=s[w];if(!e)return[];const a=this.core.start[i],b=a+this.end(i),us=[];let last=0;decode(e[1],v=>{last+=v>>2;if(last>=a&&last<b)us.push(last)});return Promise.all(us.slice(0,6).map(u=>this.unit(u)))}
  async cites(i,art){const x=(await this.get(`c/${i%4}.json`))[i]||{};return art?x[art]||[]:x}
  expand(q){const base=[...new Set(tokens(q))],ex=new Map,put=(s,g)=>{for(const t of tokens(s))if(!base.includes(t)&&(ex.get(t)||0)<g)ex.set(t,g)};
    for(const w of norm(q).match(/[\u0621-\u064a]+/g)||[]){const k=SAY[w]?w:SAY[w.replace(/^(?:وال|بال|ال|ب|ل|و)/,'')]?w.replace(/^(?:وال|بال|ال|ب|ل|و)/,''):Object.keys(SAY).find(z=>z.length>3&&stem(norm(z))===stem(w));if(k)put(SAY[k],.42);if(STOP.has(w))continue;const F=bare(w),d=F.find(x=>DIALECT[x]);if(d)put(DIALECT[d],.5);else if(F.length>1&&!k)put(F.at(-1),.3)}
    return[...base.map(t=>[t,1]),...ex]}
  async search(q,{kinds=null,k=12,perDoc=3,law=null,rerank=true}={}){
    await this.init();const t0=Date.now(),N=this.core.n,avg=this.core.avg,terms=this.expand(q),R=refs(q),out=[];
    const direct=[];for(const r of R.slice(0,4))if(r.law&&!r.far||r.law&&r.art){for(const h of await this.byRef(r.law,r.art))if(!kinds||kinds.includes(h.d.k))direct.push(h)}
    const sc=new Float32Array(N),hit=new Uint8Array(N),dsc=new Map;let used=0,full=0;
    const tl=[...terms];for(const r of R)if(r.art)tl.push(['م'+r.art,1.2]);
    const packs=await Promise.all(tl.map(async([w,g])=>{try{return[w,g,(await this.get(`i/${hash(w,this.core.nidx)}.json`))[w]]}catch{return[w,g,null]}}));
    let ra=0,rb=N;if(law!=null){ra=this.core.start[law];rb=ra+this.end(law)}
    for(const[w,g,e]of packs){if(!e)continue;let df=e[0]||1,n=N;if(law!=null&&e[1]){let c=0,u=0;decode(e[1],v=>{u+=v>>2;if(u>=ra&&u<rb)c++});if(!c)continue;df=c;n=rb-ra}const idf=Math.log(1+(n-df+.5)/(df+.5))*g;if(g===1)full++;
      if(e[1]){used++;let u=0;decode(e[1],v=>{u+=v>>2;if(u<ra||u>=rb)return;const f=(v&3)+1,l=this.L[u];sc[u]+=idf*(f*2.2)/(f+1.2*(.25+.75*l/avg));if(g>=1&&hit[u]<255)hit[u]++})}
      if(e[2]){let i=0;const ti=Math.log(1+this.core.start.length/((e[2].length/2)+1))*g;decode(e[2],v=>{i+=v;dsc.set(i,(dsc.get(i)||0)+ti)})}}
    const top=[],P=this.core.prior,S=this.core.start;let di=law!=null?law:0,floor=0;const cap=rerank?Math.max(60,k*4):k*3;
    for(let u=ra;u<rb;u++){if(!sc[u])continue;while(di+1<S.length&&S[di+1]<=u)di++;let s=sc[u]*(.62+ +P[di]*.055)*(.55+.45*Math.min(1,hit[u]/Math.max(1,full)));const d=dsc.get(di);if(d)s+=d*.55*(.5+ +P[di]*.06);if(s<=floor)continue;top.push([s,u,di]);if(top.length>cap*6){top.sort((a,b)=>b[0]-a[0]);top.length=cap*2;floor=top[top.length-1][0]}}
    top.sort((a,b)=>b[0]-a[0]);const per=new Map,cand=[];
    for(const x of top){const n=per.get(x[2])||0;if(n>=perDoc&&law==null)continue;if(kinds){const d=await this.doc(x[2]);if(!kinds.includes(d.k))continue}per.set(x[2],n+1);cand.push(x);if(cand.length>=(rerank?Math.min(16,k+6):k))break}
    const base=new Set(terms.filter(t=>t[1]===1).map(t=>t[0])),nq=norm(q).replace(/[^\u0621-\u064a ]+/g,' ').trim();
    const res=await Promise.all(cand.map(async([s,u,i])=>{const[x,d]=await Promise.all([this.unit(u),this.doc(i)]);if(rerank){const ts=(norm(x.t).match(/[\u0621-\u064a]+/g)||[]).map(w=>STOP.has(w)?'':stem(w)),pos=[];ts.forEach((w,j)=>{if(base.has(w))pos.push([j,w])});let best=0;for(let a=0;a<pos.length;a++){const seen=new Set;for(let b=a;b<pos.length&&pos[b][0]-pos[a][0]<18;b++)seen.add(pos[b][1]);best=Math.max(best,seen.size)}s*=1+.5*best/Math.max(2,base.size);if(nq.length>9&&norm(x.t).includes(nq))s*=1.6;const st=this.state(d);if(st&&(st.s==='dead'||st.s==='maybe'))s*=.6;else if(d.k==='law'&&d.y<1960&&!st?.checked)s*=.62;if(d.k==='gaz')s*=.8;if(/إصدار|ديباجة/.test(x.l))s*=.7}return{s,d,u:x}}));
    res.sort((a,b)=>b.s-a.s);const seen=new Set;for(const h of[...direct.map(h=>({s:99,direct:true,...h})),...res]){const key=h.u?'u'+h.u.u:'d'+h.d.i;if(seen.has(key))continue;seen.add(key);out.push(h);if(out.length>=k)break}
    return{hits:out,terms:base,all:new Set(terms.map(t=>t[0])),ms:Date.now()-t0,refs:R};
  }
}
export const refKey=d=>d.k==='const'?'0/2014':`${d.n}/${d.y}`;
const short=(t,n=58)=>t.length>n?t.slice(0,n).replace(/\s\S*$/,'')+'…':t;
/** موضع النص كما يُكتب في الإسناد. */
export const place=(d,u)=>{if(!u)return d.t;if(d.k==='new')return short(d.t,70);const l=u.l.replace(/ \(تابع \d+\)/,'');if(d.k==='const')return l+' من الدستور';if(d.k==='law')return`${l} من ${d.n===131&&d.y===1948?'القانون المدني':d.n?`القانون ${d.n} لسنة ${d.y}`:short(d.t)}`;
  if(d.k==='scc')return`${l}، الدستورية العليا ${d.n}${d.j?' لسنة '+d.j+' ق':''}`;if(d.k==='cass')return`${l}، ${d.n?`نقض ${d.n}${d.j?' لسنة '+d.j+' ق':''}`:short(d.t)}`;if(d.k==='adm')return`${l}، ${d.n?`${/^المحكمة الإدارية/.test(d.t)?'إدارية عليا':/^محكمة القضاء/.test(d.t)?'قضاء إداري':/^المحكمة التأديبية/.test(d.t)?'تأديبية':'مجلس الدولة'} ${d.n}${d.j?' لسنة '+d.j+' ق':''}`:short(d.t)}`;
  if(d.k==='gaz')return short(d.t);return`${l} من ${d.n?`${KIND[d.k]} ${d.n} لسنة ${d.y}`:short(d.t)}`};
