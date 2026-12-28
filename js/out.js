// إخراج Word وPDF بالعربية. الأول ملف قابل للتعديل، والثاني صفحات مرسومة بالخط نفسه.
import{lib}from'./files.js';
const parts=t=>t.replace(/\r/g,'').split('\n');
const isHead=l=>/^#+ /.test(l)||/^(?:أولًا|أولاً|ثانيًا|ثانياً|ثالثًا|ثالثاً|رابعًا|رابعاً|خامسًا|خامساً|الوقائع|الأسباب|الدفاع|الطلبات|بناءً عليه|بناء عليه|لذلك|الموضوع|تمهيد|الرأي|الأسانيد|ما يلزم استكماله|الاعتراض المتوقع والرد عليه)[ :.–-]*$/.test(l.trim());
/** رمز QR يفتح السند من الموبايل. */
async function qr(url,px=3){const Q=(await lib('qrcode.js','qrcode')),q=Q(0,'M');q.addData(url);q.make();const n=q.getModuleCount(),c=document.createElement('canvas');c.width=c.height=(n+4)*px;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))x.fillRect((j+2)*px,(i+2)*px,px,px);return c}
const headLines=H=>H?[H.name,H.title,H.tel].filter(Boolean):[];
export async function word(title,body,{head,cites}={}){
  const D=await lib('docx.iife.js','docx'),F={ascii:'Simplified Arabic',hAnsi:'Simplified Arabic',cs:'Simplified Arabic',eastAsia:'Simplified Arabic'};
  const run=(t,o={})=>new D.TextRun({text:t,rightToLeft:true,font:F,size:28,sizeComplexScript:28,...o});
  const P=(t,o={},r={})=>new D.Paragraph({bidirectional:true,alignment:D.AlignmentType.BOTH,spacing:{after:120,line:360},...o,children:[run(t,r)]});
  const ch=[P(title,{alignment:D.AlignmentType.CENTER,spacing:{after:320}},{bold:true,boldComplexScript:true,size:34,sizeComplexScript:34})];
  for(const l of parts(body)){if(!l.trim())continue;const h=isHead(l),c=/^\s*(?:بسم الله|\*\*\*)/.test(l);ch.push(P(l.replace(/^#+ /,'').replace(/\*\*/g,''),h?{alignment:D.AlignmentType.START,spacing:{before:240,after:120},keepNext:true}:c?{alignment:D.AlignmentType.CENTER}:{},h?{bold:true,boldComplexScript:true,size:30,sizeComplexScript:30}:{}))}
  if(cites?.length){ch.push(P('الأسانيد وروابطها',{pageBreakBefore:true,alignment:D.AlignmentType.START,spacing:{after:200}},{bold:true,boldComplexScript:true,size:30,sizeComplexScript:30}));for(const c of cites){ch.push(P([c.p,c.t,c.s].filter(Boolean).join('، '),{keepNext:true},{bold:true,boldComplexScript:true}));if(c.x)ch.push(P(c.x,{keepNext:!!c.url},{size:24,sizeComplexScript:24}));if(c.url){const v=await qr(c.url);const b=await new Promise(r=>v.toBlob(r,'image/png'));ch.push(new D.Paragraph({bidirectional:true,spacing:{after:260},children:[new D.ImageRun({type:'png',data:await b.arrayBuffer(),transformation:{width:84,height:84}}),new D.ExternalHyperlink({link:c.url,children:[new D.TextRun({text:'   افتح النص',rightToLeft:true,style:'Hyperlink',font:F,size:24,sizeComplexScript:24})]})]}))}}}
  const HL=headLines(head),hd=HL.length?{headers:{default:new D.Header({children:HL.map((t,i)=>P(t,{alignment:D.AlignmentType.START,spacing:{after:0,line:276}},i?{size:22,sizeComplexScript:22}:{bold:true,boldComplexScript:true,size:28,sizeComplexScript:28}))})}}:{};
  const doc=new D.Document({creator:'عمدة القانون',title,sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1417,bottom:1134,right:1417,left:1417}}},...hd,footers:{default:new D.Footer({children:[new D.Paragraph({alignment:D.AlignmentType.CENTER,children:[new D.TextRun({children:[D.PageNumber.CURRENT],font:F,size:22})]})]})},children:ch}]});
  return D.Packer.toBlob(doc);
}
export async function pdf(title,body,{head,cites}={}){
  const J=(await lib('jspdf.umd.min.js','jspdf')).jsPDF;await Promise.all(['400 20px Amiri','700 20px Amiri'].map(f=>document.fonts.load(f,'عمدة'))).catch(()=>{});
  const S=2.4,W=794,H=1123,M=84,doc=new J({unit:'px',format:[W,H],hotfixes:['px_scaling'],compress:true});let cv,x,y,n=0;const links=[];
  const page=()=>{if(cv)flush();n++;cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;x=cv.getContext('2d');x.scale(S,S);x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#111';x.direction='rtl';y=M+10};
  const flush=()=>{x.font='400 14px Amiri';x.textAlign='center';x.fillText(String(n),W/2,H-42);if(n>1)doc.addPage([W,H]);doc.addImage(cv.toDataURL('image/jpeg',.9),'JPEG',0,0,W,H,undefined,'FAST')};
  const line=(t,f,lh,al,just)=>{if(y+lh>H-M){page()}x.font=f;x.textAlign=al;const w=x.measureText(t).width,ww=t.split(' ');if(just&&ww.length>3&&w>(W-2*M)*.74){const gap=((W-2*M)-ww.reduce((a,b)=>a+x.measureText(b).width,0))/(ww.length-1);let px=W-M;x.textAlign='right';for(const q of ww){x.fillText(q,px,y+lh*.72);px-=x.measureText(q).width+gap}}else x.fillText(t,al==='center'?W/2:W-M,y+lh*.72);y+=lh};
  const block=(t,f,lh,al='right',after=8)=>{x.font=f;let cur='';const ls=[];for(const w of t.split(/ +/)){const z=cur?cur+' '+w:w;if(x.measureText(z).width>W-2*M&&cur){ls.push(cur);cur=w}else cur=z}if(cur)ls.push(cur);ls.forEach((l,i)=>line(l,f,lh,al,al==='right'&&i<ls.length-1));y+=after};
  page();{const HL=headLines(head);HL.forEach((t,i)=>block(t,i?'400 15px Amiri':'700 19px Amiri',i?22:28,'right',0));if(HL.length){x.fillRect(M,y+6,W-2*M,1);y+=26}}block(title,'700 25px Amiri',42,'center',18);
  for(const l of parts(body)){if(!l.trim()){y+=6;continue}const t=l.replace(/^#+ /,'').replace(/\*\*/g,'').trim();if(isHead(l)){if(y>H-M-90)page();y+=8;block(t,'700 21px Amiri',36,'right',4)}else block(t,'400 19px Amiri',34)}
  if(cites?.length){page();block('الأسانيد وروابطها','700 23px Amiri',38,'right',10);for(const c of cites){if(y+150>H-M)page();const top=y;if(c.url){const v=await qr(c.url,4);x.imageSmoothingEnabled=false;x.drawImage(v,M,top,88,88);x.imageSmoothingEnabled=true;links.push([n,M,top,88,88,c.url])}
      const R=W-2*M-108,wrap=(t,f,lh)=>{x.font=f;x.textAlign='right';let cur='';const out=w=>{x.fillText(w,W-M,y+lh*.72);y+=lh};for(const w of t.split(/\s+/)){const z=cur?cur+' '+w:w;if(x.measureText(z).width>R&&cur){out(cur);cur=w}else cur=z}if(cur)out(cur)};wrap([c.p,c.t,c.s].filter(Boolean).join('، '),'700 17px Amiri',28);if(c.x)wrap(c.x,'400 15px Amiri',25);y=Math.max(y,top+94)+16}}
  flush();for(const[p,a,b,w,z,u]of links){doc.setPage(p);doc.link(a,b,w,z,{url:u})}return doc.output('blob');
}
