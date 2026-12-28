// أدوات النص العربي. مطابقة حرفيًا لملف pipeline/textkit.py: أي تغيير هنا يلزم هناك ثم إعادة بناء الفهرس.
const DIAC=/[\u0610-\u061a\u064b-\u065f\u0670\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const MAP={'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ة':'ه','ؤ':'و','ئ':'ي','ی':'ي','ک':'ك','ھ':'ه','ہ':'ه'};
[...'٠١٢٣٤٥٦٧٨٩'].forEach((c,i)=>MAP[c]=''+i);[...'۰۱۲۳۴۵۶۷۸۹'].forEach((c,i)=>MAP[c]=''+i);
const MRE=new RegExp('['+Object.keys(MAP).join('')+']','g');
export const norm=t=>String(t).replace(DIAC,'').replace(MRE,c=>MAP[c]).toLowerCase();
export const digits=t=>String(t).replace(/[٠-٩۰-۹]/g,c=>MAP[c]);
const PRE=['وال','بال','كال','فال','ولل','ال','لل'],SUF=['ها','ان','ات','ون','ين','يه','ه','ي'];
export const STOP=new Set('من في علي الي عن ان او ما لا لم لن قد كل اي هذا هذه ذلك تلك التي الذي الذين اللذين اذا كان كانت يكون تكون هو هي هم به بها له لها فيه فيها منه منها عليه عليها اليه اليها بين بعد قبل عند حتي ثم كما غير دون مع هل كيف متي اين ليس انه انها وان ولا وما فان فاذا لدي حيث يجوز المشار اليهما نحو ذات احد بعض وقد كذلك بان لان وهو وهي بشان شان ايه ازاي ليه انا انت احنا هو عايز عاوز اللي ده دي دول علشان عشان مش لو يعني بتاع كده'.split(' '));
export function stem(w){
  if(w.length>=5&&w[0]==='و'&&!w.startsWith('وال')){const x=w.slice(1);if(x.length>=4)w=x}
  for(const p of PRE)if(w.startsWith(p)&&w.length-p.length>=3){w=w.slice(p.length);break}
  for(const s of SUF)if(w.endsWith(s)&&w.length-s.length>=3){w=w.slice(0,-s.length);break}
  return w;
}
export const words=t=>norm(t).match(/[\u0621-\u064a]+/g)||[];
export function tokens(t){const o=[];for(const w of words(t)){if(w.length<2||STOP.has(w))continue;const s=stem(w);if(s.length>=2&&s.length<=18)o.push(s)}return o}
const ALPHA='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const CODE=new Uint8Array(128);[...ALPHA].forEach((c,i)=>CODE[c.charCodeAt(0)]=i);
export function decode(s,f){let v=0,b=0,last=0;for(let i=0;i<s.length;i++){const c=CODE[s.charCodeAt(i)];v|=(c&31)<<b;if(c&32)b+=5;else{f(v);v=0;b=0}}}
export function hash(t,n){let x=2166136261;for(let i=0;i<t.length;i++)x=Math.imul(x^t.charCodeAt(i),16777619)>>>0;return x%n}
/** يعلّم الكلمات المطابقة للسؤال داخل النص، ويرجع مقاطع آمنة للعرض: [نص, هل هو مطابق] */
export function marks(text,terms){
  const set=terms instanceof Set?terms:new Set(terms),out=[];let last=0;
  for(const m of text.matchAll(/[\u0621-\u065f\u0670\u0671-\u06d3]+/g)){const w=norm(m[0]);if(w.length<2||STOP.has(w)||!set.has(stem(w)))continue;if(m.index>last)out.push([text.slice(last,m.index),false]);out.push([m[0],true]);last=m.index+m[0].length}
  if(last<text.length)out.push([text.slice(last),false]);return out;
}
