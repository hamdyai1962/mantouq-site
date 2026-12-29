// وردة الحكيم: زخرفة خيامية حية. هي وجه المنصة: تهدأ، وتسمع وأنت تكتب، وتنسج وهي تفكر.
const N='http://www.w3.org/2000/svg';
const f=n=>+n.toFixed(2);
/** بتلة لوتس من المركز إلى الخارج. */
const petal=(a,b,w,k=.55)=>`M0 ${-a}C${f(w)} ${f(-a-(b-a)*.22)} ${f(w)} ${f(-a-(b-a)*k)} 0 ${-b}C${f(-w)} ${f(-a-(b-a)*k)} ${f(-w)} ${f(-a-(b-a)*.22)} 0 ${-a}Z`;
const ring=(n,d,cls,off=0)=>Array.from({length:n},(_,i)=>`<path class="${Array.isArray(cls)?cls[i%cls.length]:cls}" d="${d}" transform="rotate(${f(360/n*(i+off))})"/>`).join('');
const star=(n,R,r)=>'M'+Array.from({length:n*2},(_,i)=>{const a=Math.PI*i/n-Math.PI/2,q=i%2?r:R;return`${f(Math.cos(a)*q)} ${f(Math.sin(a)*q)}`}).join('L')+'Z';
/** full: الوردة الكبيرة. وإلا نسخة مبسطة للأيقونة بجوار الرد. */
export function rose(full=true){
  const s=document.createElementNS(N,'svg');s.setAttribute('viewBox','-200 -200 400 400');s.setAttribute('class','rose'+(full?' big':''));s.setAttribute('aria-hidden','true');
  s.innerHTML=full?`<g class="r r1">${ring(24,petal(118,192,15,.62),['c-teal','c-sky'])}${ring(24,`M0 -196a4.500 4.500 0 1 0 .01 0Z`,'c-saf',.5)}</g>
<g class="r r2">${ring(12,petal(74,170,30,.6),['c-pom','c-saf'])}${ring(12,petal(88,150,15,.6),['c-rose','c-amber'])}${ring(12,'M0 -100L0 -146','stitch')}</g>
<g class="r r3"><path class="c-deep" d="${star(12,104,82)}"/>${ring(12,petal(40,92,15,.6),['c-white','c-sky'])}${ring(12,petal(50,80,6,.6),['c-pom','c-teal'])}</g>
<g class="r r4"><path class="c-saf" d="${star(8,56,43)}"/><path class="line" d="${star(8,49,38)}"/></g><circle class="c-deep" r="35"/><circle class="line2" r="29"/><text class="ain" y="3" text-anchor="middle">ح</text>`
  :`<g class="r r2">${ring(12,petal(70,190,34,.6),['c-pom','c-saf'])}</g><g class="r r3">${ring(12,petal(60,122,17,.6),['c-white','c-sky'],.5)}</g><circle class="c-deep" r="74"/><text class="ain" y="8" text-anchor="middle" style="font-size:112px">ح</text>`;
  return s}
/** idle هادئة، listen تسمع، think تفكر، done انتهت. */
export const mood=(el,m)=>el&&(el.dataset.mood=m);
