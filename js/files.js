// قراءة الملفات على جهاز المستخدم: PDF وWord وExcel وصور وأرشيفات. الممسوح ضوئيًا والمكتوب بخط اليد يقرؤه النموذج.
import{norm}from'./ar.js';
const libs={};
export const lib=(src,g)=>libs[src]||(libs[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/'+src;s.onload=()=>ok(window[g]);s.onerror=()=>{delete libs[src];no(new Error('تعذر تحميل أداة القراءة'))};document.head.append(s)}));
const IMG=/\.(jpe?g|png|webp|gif|bmp|jfif|avif|heic|heif|tiff?)$/i,TXT=/\.(txt|md|csv|tsv|json|html?|xml|rtf|srt|log|eml)$/i;
const dec=async b=>{const u=new Uint8Array(await b.arrayBuffer());let t=new TextDecoder('utf-8').decode(u);if((t.match(/\ufffd/g)||[]).length>u.length/200)t=new TextDecoder('windows-1256').decode(u);return t};
export async function toJpeg(blob,max=1800){
  let bm;try{bm=await createImageBitmap(blob,{imageOrientation:'from-image'})}catch{throw new Error('صيغة الصورة لا يفتحها المتصفح. احفظها JPG أو PNG ثم ارفعها')}
  const k=Math.min(1,max/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);bm.close();return new Promise(r=>c.toBlob(r,'image/jpeg',.86));
}
const good=t=>(t.match(/[\u0621-\u064aA-Za-z]/g)||[]).length;
/** بعض ملفات PDF تخزّن العربية معكوسة الحروف. نكتشف ذلك من أداة التعريف ونعيد ترتيب السطر. */
export function unflip(t){const w=t.match(/[\u0621-\u064a]{4,}/g)||[];let a=0,b=0;for(const x of w){if(x.startsWith('ال'))a++;if(/ل(?:[أإآ])?ا$/.test(x))b++}if(b<6||b<a*2)return t;
  return t.split('\n').map(l=>/[\u0621-\u064a]/.test(l)?[...l.replace(/ل([أإآ])/g,'$1ل')].reverse().join('').replace(/[0-9٠-٩A-Za-z][0-9٠-٩A-Za-z.,/:-]*/g,m=>[...m].reverse().join('')).replace(/[()\[\]«»]/g,c=>({'(':')',')':'(','[':']',']':'[','«':'»','»':'«'})[c]):l).join('\n')}
const fixAr=t=>unflip(t.normalize('NFKC')).replace(/[\u200b-\u200f\u202a-\u202e]/g,'').replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
async function pdf(blob,note){
  const P=await lib('pdf.min.js','pdfjsLib');P.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
  const d=await P.getDocument({data:new Uint8Array(await blob.arrayBuffer()),isEvalSupported:false}).promise,pages=[],scans=[];
  for(let i=1;i<=d.numPages;i++){note?.(`صفحة ${i} من ${d.numPages}`);const p=await d.getPage(i),c=await p.getTextContent();let y=null,s='';for(const it of c.items){if(y!==null&&Math.abs(it.transform[5]-y)>4)s+='\n';y=it.transform[5];s+=it.str+(it.hasEOL?'\n':' ')}
    s=fixAr(s);if(good(s)>40)pages[i-1]=s;else if(scans.length<60){const v=p.getViewport({scale:1}),k=Math.min(2.2,1700/Math.max(v.width,v.height)),w=p.getViewport({scale:k}),cv=document.createElement('canvas');cv.width=w.width;cv.height=w.height;await p.render({canvasContext:cv.getContext('2d'),viewport:w}).promise;scans.push({n:i,blob:await new Promise(r=>cv.toBlob(r,'image/jpeg',.85))});cv.width=0}p.cleanup()}
  return{pages,scans,count:d.numPages};
}
const OCR=n=>`أمامك ${n===1?'صورة':'صور مرتبة'} لأوراق عربية، قد تكون مطبوعة أو بخط اليد. انسخ النص كما هو سطرًا بسطر، دون تلخيص أو تصحيح أو إضافة.
- الكلمة التي لا تتأكد منها ضعها بين ⟦ ⟧، وما لا يُقرأ اكتب مكانه ⟦غير مقروء⟧. لا تخمّن الأسماء والأرقام والتواريخ.
- اذكر الأختام والتوقيعات والهوامش بين قوسين مربعين، مثل [ختم: ...].
- ابدأ نص كل صورة بسطر: === ${'صفحة'} رقمها ===
لا تكتب شيئًا غير النص.`;
/** يقارن قراءتين كلمة بكلمة: المتفق عليه يبقى، والمختلف فيه يظهر بين ⟦ ⟧ بالقراءتين. */
export function agree(a,b){
  const W=s=>s.replace(/\n/g,' \n ').split(/ +/).filter(Boolean),N=w=>norm(w).replace(/[^\p{L}\p{N}]/gu,'')||w,A=W(a),B=W(b.replace(/[⟦⟧]/g,'')).filter(w=>w!=='\n'),n=A.length,m=B.length;if(!n||!m||n*m>6e6)return{text:a,same:0};
  const a1=A.map(w=>w==='\n'?'\n':N(w)),b1=B.map(N),D=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)D[i][j]=a1[i]===b1[j]?D[i+1][j+1]+1:Math.max(D[i+1][j],D[i][j+1]);
  const words=A.filter(w=>w!=='\n').length,same=D[0][0]/Math.max(words,m);if(same<.45)return{text:a,same};
  const o=[];let i=0,j=0,x=[],y=[];const put=()=>{const p=x.filter(w=>w!=='\n').join(' ').replace(/[⟦⟧]/g,''),q=y.join(' ');if(p||q)o.push(p&&q&&N(p.replace(/ /g,''))!==N(q.replace(/ /g,''))?`⟦${p} أو ${q}⟧`:p&&q?p:`⟦${p||q}⟧`);if(x.includes('\n'))o.push('\n');x=[];y=[]};
  while(i<n||j<m){if(i<n&&j<m&&a1[i]===b1[j]){put();o.push(A[i++]);j++}else if(i<n&&a1[i]==='\n'&&!y.length){put();o.push(A[i++])}else if(j>=m||i<n&&D[i+1][j]>=D[i][j+1])x.push(A[i++]);else y.push(B[j++])}put();
  return{text:o.join(' ').replace(/ ?\n ?/g,'\n'),same}}
/** الأوراق القليلة يقرؤها نموذجان مختلفان في الوقت نفسه ثم نقارن. بعد أول قراءة ننتظر الثانية 12 ثانية فقط. */
export async function ocr(list,sample,note,signal){
  const L=await sample.limits().catch(()=>null);if(!L?.images)throw new Error('قراءة الصور تحتاج نموذجًا، وهو غير متاح الآن. أعد المحاولة بعد قليل');
  const two=list.length<=4,step=two?1:Math.min(4,L.images.maxCount||4),parts=[],out=[];for(let i=0;i<list.length;i+=step)parts.push(list.slice(i,i+step));
  const one=async(part,lane)=>{const{text}=await sample(OCR(part.length),{images:part.map(p=>p.blob),modelTier:lane?'complex':'default',...(sample.open?{lane}:{}),...(lane?{}:{cache:{gcTime:86400000}}),signal});
    const bits=text.split(/===[^=\n]*===/).map(s=>s.trim()).filter(Boolean),all=text.replace(/===[^=\n]*===/g,'').trim();if(!all)throw new Error('');return part.map((p,j)=>bits.length===part.length?bits[j]:j===0?all:'')};
  let stop=null,n=0,bad=0;const safe=p=>p.catch(e=>{if(e.code==='cancelled')stop=e;return null}),late=()=>new Promise(r=>setTimeout(()=>r(null),12000));
  const work=async()=>{for(let part;!stop&&(part=parts.shift());){
      const a=safe(one(part,0)),b=two?safe(one(part,1)):null;let x,y=null;
      if(b){const win=await Promise.any([a.then(v=>v||Promise.reject()),b.then(v=>v||Promise.reject())]).catch(()=>null);if(win)[x,y]=await Promise.all([Promise.race([a,late()]),Promise.race([b,late()])])}else x=await a;
      if(stop)throw stop;n+=part.length;if(list.length>1)note?.(`قريت ${n} من ${list.length}`);
      const t=x||y;if(!t){bad+=part.length;for(const p of part)out.push({n:p.n,text:'[هذه الصفحة تعذرت قراءتها]'});continue}
      part.forEach((p,j)=>{const c=x&&y?agree(x[j],y[j]):{text:t[j]};out.push({n:p.n,text:c.text,...(c.same!=null?{same:c.same}:two?{alone:1}:{})})})}};
  await Promise.all(Array.from({length:sample.strong?.()?3:1},work));
  if(bad===list.length)throw new Error('نماذج القراءة زحمة دلوقتي وما قدرتش أقراها. جرّب تاني بعد شوية');
  return out.sort((p,q)=>p.n-q.n);
}
/** يرجع [{name,text,pages,kind,uncertain,error}] */
export async function read(file,{sample,note,signal,depth=0}={}){
  const name=file.name||'ملف',done=(text,x={})=>({name,text:fixAr(text),uncertain:(text.match(/⟦[^⟧]*⟧/g)||[]).length,...x});
  try{
    if(/\.zip$/i.test(name)||file.type==='application/zip'){
      if(depth>2)return[{name,error:'أرشيف متداخل بعمق زائد'}];const Z=await lib('jszip.min.js','JSZip'),z=await Z.loadAsync(file),out=[];let n=0;const all=Object.values(z.files).filter(f=>!f.dir&&!/__MACOSX|\.DS_Store/.test(f.name));
      for(const f of all.slice(0,400)){note?.(`${name}: ${++n} من ${Math.min(400,all.length)}`);const b=await f.async('blob');out.push(...await read(new File([b],f.name.split('/').pop()),{sample,note,signal,depth:depth+1}))}
      if(all.length>400)out.push({name,error:`قرأت أول 400 ملف من ${all.length}`});return out}
    if(/\.pdf$/i.test(name)||file.type==='application/pdf'){
      const p=await pdf(file,m=>note?.(`${name}: ${m}`));if(p.scans.length){if(!sample)return[{name,error:'ملف ممسوح ضوئيًا، وقراءته تحتاج النموذج، وهو غير متاح الآن'}];for(const r of await ocr(p.scans,sample,m=>note?.(`${name}: ${m}`),signal))p.pages[r.n-1]=r.text}
      return[done(p.pages.map((t,i)=>t?`[صفحة ${i+1}]\n${t}`:'').filter(Boolean).join('\n\n'),{pages:p.count,kind:p.scans.length?'scan':'pdf'})]}
    if(/\.docx$/i.test(name)){const M=await lib('mammoth.browser.min.js','mammoth');const r=await M.extractRawText({arrayBuffer:await file.arrayBuffer()});return[done(r.value,{kind:'word'})]}
    if(/\.(xlsx?|xlsm|ods)$/i.test(name)){const X=await lib('xlsx.full.min.js','XLSX'),w=X.read(new Uint8Array(await file.arrayBuffer()));return[done(w.SheetNames.map(s=>`[${s}]\n`+X.utils.sheet_to_csv(w.Sheets[s])).join('\n\n'),{kind:'sheet'})]}
    if(IMG.test(name)||/^image\//.test(file.type)){if(!sample)return[{name,error:'قراءة الصور تحتاج النموذج، وهو غير متاح الآن'}];const j=await toJpeg(file),[r]=await ocr([{n:1,blob:j}],sample,m=>note?.(`${name}: ${m}`),signal);return[done(r.text,{kind:'image',...(r.same!=null?{same:r.same}:{}),...(r.alone?{alone:1}:{})})]}
    if(TXT.test(name)||/^text\//.test(file.type)){let t=await dec(file);if(/\.(html?|xml|eml)$/i.test(name))t=new DOMParser().parseFromString(t,'text/html').body.textContent;if(/\.rtf$/i.test(name))t=t.replace(/\\'([0-9a-f]{2})/gi,(m,h)=>new TextDecoder('windows-1256').decode(new Uint8Array([parseInt(h,16)]))).replace(/\\u(-?\d+)\??/g,(m,n)=>String.fromCharCode((+n+65536)%65536)).replace(/\\par[d]?/g,'\n').replace(/[{}]|\\[a-z]+-?\d* ?/gi,'');return[done(t,{kind:'text'})]}
    if(/\.doc$/i.test(name))return[{name,error:'صيغة doc القديمة. احفظه docx أو PDF ثم ارفعه'}];
    if(/\.(rar|7z)$/i.test(name))return[{name,error:'هذا الأرشيف لا يُفتح هنا. أعد ضغطه ZIP ثم ارفعه'}];
    return[{name,error:'صيغة غير مدعومة'}];
  }catch(e){return[{name,error:e.code==='cancelled'?'توقفت القراءة':e.message&&!/^[\x00-\x7f]*$/.test(e.message)?e.message:'تعذر فتح الملف. تأكد أنه سليم وغير محمي بكلمة مرور'}]}
}
