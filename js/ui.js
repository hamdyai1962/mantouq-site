// أدوات العرض المشتركة بين كل الشاشات.
export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
/** ينشئ عنصرًا، والنصوص كلها تدخل كنص لا كشفرة. */
export function h(tag,a,...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(a||{})){if(v==null||v===false)continue;if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='class')e.className=v;else if(k in e&&typeof v!=='string')e[k]=v;else e.setAttribute(k,v===true?'':v)}for(const c of kids.flat(3))if(c!=null&&c!==false)e.append(c);return e}
export const fill=(e,...k)=>{e.replaceChildren(...k.flat(3).filter(c=>c!=null&&c!==false));return e},add=(e,...k)=>{e.append(...k.flat(3).filter(c=>c!=null&&c!==false));return e};
export const icon=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','i');s.setAttribute('aria-hidden','true');const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#'+n);s.append(u);return s};
export const link=(u,t)=>/^https?:\/\//.test(u||'')?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},t):h('span',{},t);
export const clip=(t,n)=>t.length>n?t.slice(0,n).replace(/\s\S*$/,'')+'…':t;
export const day=d=>new Date(d).toLocaleDateString('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
export const iso=d=>{const x=new Date(d);return`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
export const num=n=>Number(n).toLocaleString('en-US');
export const left=d=>Math.round((new Date(d+'T12:00')-new Date(iso(new Date())+'T12:00'))/864e5);
export const leftText=n=>n<0?`فات من ${-n} يوم`:n===0?'النهارده آخر يوم':n===1?'فاضل يوم واحد':n===2?'فاضل يومين':n<=10?`فاضل ${n} أيام`:`فاضل ${n} يوم`;
/** العدد مع معدوده: محادثة واحدة، محادثتين، 5 محادثات، 12 محادثة. */
export const many=(n,one,two,few)=>n===0?`مافيش ${few}`:n===1?`${one} ${/ة$/.test(one)?'واحدة':'واحد'}`:n===2?two:n<=10?`${n} ${few}`:`${n} ${one}`;
/** يحوّل النص إلى فقرات وقوائم بسيطة. cite: يحوّل [1] إلى زر سند. */
export function prose(text,cite){
  const bit=t=>t.split(/(\[\d\]|\*\*[^*]+\*\*)/).map(x=>/^\[\d\]$/.test(x)?(cite?cite(+x[1]):''):/^\*\*/.test(x)?h('b',{},x.slice(2,-2)):x);const out=[];let ul=null;
  for(const raw of String(text).split('\n')){const l=raw.trim();if(!l){ul=null;continue}const m=l.replace(/ +(?=[.،؛؟!])/g,'').match(/^(?:[-•*–]|\d{1,2}[.)-])\s+(.*)$/);if(m){if(!ul){ul=h('ul',{class:'dash'});out.push(ul)}ul.append(h('li',{},bit(m[1])))}else{ul=null;out.push(h('p',{},bit(l.replace(/^#+\s*/,''))))}}
  return out}
let tt;export function toast(t,act,fn){const e=$('#toast');e.replaceChildren(h('span',{},t));if(act)e.append(h('button',{onclick:()=>{e.classList.remove('on');fn()}},act));e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),act?30000:3400)}
export function dialog(...kids){const d=$('#dlg');fill(d,h('button',{class:'close',type:'button','aria-label':'إغلاق',onclick:()=>d.close()},icon('x')),...kids);if(!d.open)d.showModal();d.scrollTop=0;return d}
export const confirm=(title,text,yes,fn)=>dialog(h('h2',{},title),h('p',{},text),h('div',{class:'next'},h('button',{class:'btn danger',onclick:()=>{$('#dlg').close();fn()}},yes),h('button',{class:'btn',onclick:()=>$('#dlg').close()},'إلغاء')));
export async function copy(t,msg='اتنسخ'){try{await navigator.clipboard.writeText(t)}catch{const a=h('textarea',{style:'position:fixed;opacity:0'});a.value=t;document.body.append(a);a.select();try{document.execCommand('copy')}catch{}a.remove()}toast(msg)}
/** القراءة بالصوت، بصوت عربي إن وُجد على الجهاز. */
export const voice={on:null,has:()=>'speechSynthesis'in window,stop(){try{speechSynthesis.cancel()}catch{}this.on?.();this.on=null},say(t,done){this.stop();const V=speechSynthesis.getVoices().filter(v=>/^ar/i.test(v.lang)),v=V.find(x=>/EG/i.test(x.lang))||V[0];this.on=done;const bits=String(t).replace(/\[\d\]/g,'').match(/[^.؟!\n]{1,180}(?:[.؟!\n]|\s|$)/g)||[];bits.forEach((b,i)=>{const u=new SpeechSynthesisUtterance(b);u.lang=v?.lang||'ar-EG';if(v)u.voice=v;u.rate=.98;if(i===bits.length-1)u.onend=u.onerror=()=>{if(this.on===done){this.on=null;done?.()}};speechSynthesis.speak(u)})}};
