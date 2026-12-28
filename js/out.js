// إخراج Word وPDF بالعربية. الأول ملف قابل للتعديل، والثاني صفحات مرسومة بالخط نفسه.
import{lib}from'./files.js';
const parts=t=>t.replace(/\r/g,'').split('\n');
const isHead=l=>/^#+ /.test(l)||/^(?:أولًا|أولاً|ثانيًا|ثانياً|ثالثًا|ثالثاً|رابعًا|رابعاً|خامسًا|خامساً|الوقائع|الأسباب|الدفاع|الطلبات|بناءً عليه|بناء عليه|لذلك|الموضوع|تمهيد|الرأي|الأسانيد|ما يلزم استكماله|الاعتراض المتوقع والرد عليه)[ :.–-]*$/.test(l.trim());
export async function word(title,body){
  const D=await lib('docx.iife.js','docx'),F={ascii:'Simplified Arabic',hAnsi:'Simplified Arabic',cs:'Simplified Arabic',eastAsia:'Simplified Arabic'};
  const run=(t,o={})=>new D.TextRun({text:t,rightToLeft:true,font:F,size:28,sizeComplexScript:28,...o});
  const P=(t,o={},r={})=>new D.Paragraph({bidirectional:true,alignment:D.AlignmentType.BOTH,spacing:{after:120,line:360},...o,children:[run(t,r)]});
  const ch=[P(title,{alignment:D.AlignmentType.CENTER,spacing:{after:320}},{bold:true,boldComplexScript:true,size:34,sizeComplexScript:34})];
  for(const l of parts(body)){if(!l.trim())continue;const h=isHead(l),c=/^\s*(?:بسم الله|\*\*\*)/.test(l);ch.push(P(l.replace(/^#+ /,'').replace(/\*\*/g,''),h?{alignment:D.AlignmentType.START,spacing:{before:240,after:120},keepNext:true}:c?{alignment:D.AlignmentType.CENTER}:{},h?{bold:true,boldComplexScript:true,size:30,sizeComplexScript:30}:{}))}
  const doc=new D.Document({creator:'عمدة القانون',title,sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1417,bottom:1134,right:1417,left:1417}}},footers:{default:new D.Footer({children:[new D.Paragraph({alignment:D.AlignmentType.CENTER,children:[new D.TextRun({children:[D.PageNumber.CURRENT],font:F,size:22})]})]})},children:ch}]});
  return D.Packer.toBlob(doc);
}
export async function pdf(title,body){
  const J=(await lib('jspdf.umd.min.js','jspdf')).jsPDF;await Promise.all(['400 20px Amiri','700 20px Amiri'].map(f=>document.fonts.load(f,'منطوق'))).catch(()=>{});
  const S=2.4,W=794,H=1123,M=84,doc=new J({unit:'px',format:[W,H],hotfixes:['px_scaling'],compress:true});let cv,x,y,n=0;
  const page=()=>{if(cv)flush();n++;cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;x=cv.getContext('2d');x.scale(S,S);x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#111';x.direction='rtl';y=M+10};
  const flush=()=>{x.font='400 14px Amiri';x.textAlign='center';x.fillText(String(n),W/2,H-42);if(n>1)doc.addPage([W,H]);doc.addImage(cv.toDataURL('image/jpeg',.9),'JPEG',0,0,W,H,undefined,'FAST')};
  const line=(t,f,lh,al,just)=>{if(y+lh>H-M){page()}x.font=f;x.textAlign=al;const w=x.measureText(t).width,ww=t.split(' ');if(just&&ww.length>3&&w>(W-2*M)*.74){const gap=((W-2*M)-ww.reduce((a,b)=>a+x.measureText(b).width,0))/(ww.length-1);let px=W-M;x.textAlign='right';for(const q of ww){x.fillText(q,px,y+lh*.72);px-=x.measureText(q).width+gap}}else x.fillText(t,al==='center'?W/2:W-M,y+lh*.72);y+=lh};
  const block=(t,f,lh,al='right',after=8)=>{x.font=f;let cur='';const ls=[];for(const w of t.split(/ +/)){const z=cur?cur+' '+w:w;if(x.measureText(z).width>W-2*M&&cur){ls.push(cur);cur=w}else cur=z}if(cur)ls.push(cur);ls.forEach((l,i)=>line(l,f,lh,al,al==='right'&&i<ls.length-1));y+=after};
  page();block(title,'700 25px Amiri',42,'center',18);
  for(const l of parts(body)){if(!l.trim()){y+=6;continue}const t=l.replace(/^#+ /,'').replace(/\*\*/g,'').trim();if(isHead(l)){if(y>H-M-90)page();y+=8;block(t,'700 21px Amiri',36,'right',4)}else block(t,'400 19px Amiri',34)}
  flush();return doc.output('blob');
}
