// حفظ على الجهاز (IndexedDB)، ومزامنة اختيارية بين الأجهزة برمز سري. المزامنة مشفرة قبل أن تغادر الجهاز.
import{CFG}from'./config.js';
let _db;const open=()=>_db||(_db=new Promise((r,j)=>{const q=indexedDB.open('mantouq',1);q.onupgradeneeded=()=>{q.result.createObjectStore('d');q.result.createObjectStore('t')};q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)}));
const tx=async(s,m,f)=>{const d=await open();return new Promise((r,j)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>r(q?.result);t.onerror=()=>j(t.error);t.onabort=()=>j(t.error)})};
const all=async s=>{const d=await open();return new Promise((r,j)=>{const o=[],q=d.transaction(s).objectStore(s).openCursor();q.onsuccess=()=>{const c=q.result;if(c){o.push([c.key,c.value]);c.continue()}else r(o)};q.onerror=()=>j(q.error)})};
export const idb={
  get:k=>tx('d','readonly',s=>s.get(k)),
  set:async(k,v)=>{await tx('d','readwrite',s=>s.put(v,k));await tx('t','readwrite',s=>s.delete(k));vault.soon()},
  del:async k=>{await tx('d','readwrite',s=>s.delete(k));await tx('t','readwrite',s=>s.put(Date.now(),k));vault.soon()},
  under:async p=>(await all('d')).filter(([k])=>k.startsWith(p)&&!k.slice(p.length).includes('/'))
};
/* ——— المزامنة ——— */
const A='ABCDEFGHJKMNPQRSTVWXYZ23456789',K='mantouq:code',enc=new TextEncoder,dec=new TextDecoder;
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const pipe=async(u,S)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
const norm=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
async function keys(code){const raw=await crypto.subtle.importKey('raw',enc.encode(norm(code)),'PBKDF2',false,['deriveBits','deriveKey']),p=s=>({name:'PBKDF2',hash:'SHA-256',iterations:210000,salt:enc.encode('mantouq/'+s)});
  const id=[...new Uint8Array(await crypto.subtle.deriveBits(p('id'),raw,256))].map(b=>b.toString(16).padStart(2,'0')).join('');return{id,key:await crypto.subtle.deriveKey(p('key'),raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}}
const rpc=async(f,b)=>{const r=await fetch(`${CFG.api}/rest/v1/rpc/${f}`,{method:'POST',headers:{apikey:CFG.key,'content-type':'application/json'},body:JSON.stringify(b)});if(!r.ok)throw new Error((await r.text()).slice(0,200));return r.json()};
let ver=0,KEY=null,timer=null,busy=null;
const MAX=5_500_000;
export const vault={
  state:'off',on:null,
  code(){try{return localStorage.getItem(K)||''}catch{return''}},
  fresh(){const L=[];while(L.length<25){for(const b of crypto.getRandomValues(new Uint8Array(40)))if(b<240&&L.length<25)L.push(A[b%30])}return L.join('').match(/.{5}/g).join('-')},
  valid:c=>norm(c).length===25,
  async has(code){return!!(await rpc('vault_get',{p_id:(await keys(code)).id}))[0]},
  async start(code){localStorage.setItem(K,norm(code).match(/.{5}/g).join('-'));KEY=null;ver=0;await this.sync()},
  stop(){try{localStorage.removeItem(K)}catch{}KEY=null;ver=0;this.set('off')},
  set(s){this.state=s;this.on?.(s)},
  soon(){if(!this.code())return;clearTimeout(timer);timer=setTimeout(()=>this.sync().catch(()=>{}),9000)},
  pull(ms){return this.code()?Promise.race([this.sync(),new Promise(r=>setTimeout(r,ms))]):Promise.resolve()},
  sync(){return busy||(busy=this._sync().finally(()=>busy=null))},
  async _sync(){const c=this.code();if(!c)return;this.set('busy');try{KEY=KEY||await keys(c);
    for(let n=0;n<4;n++){
      const far=(await rpc('vault_get',{p_id:KEY.id}))[0];let R={d:{},t:{}};ver=far?.v||0;
      if(far){const u=un(far.data),pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},KEY.key,u.subarray(12));R=JSON.parse(dec.decode(await pipe(new Uint8Array(pt),new DecompressionStream('gzip'))))}
      const D=Object.fromEntries(await all('d')),T=Object.fromEntries(await all('t')),at=v=>+v?.at||0;let changedHere=false;const inn=[],out=[];
      // الأحدث يغلب، والحذف يُحترم إن كان بعد آخر تعديل
      for(const[k,t]of Object.entries(R.t))if(!(T[k]>=t))T[k]=t;
      for(const[k,v]of Object.entries(R.d))if(!D[k]||at(v)>at(D[k])){D[k]=v;inn.push(k);changedHere=true}
      for(const[k,t]of Object.entries(T)){if(D[k]&&at(D[k])<=t){delete D[k];out.push(k);changedHere=true}else if(D[k])delete T[k];else if(Date.now()-t>120*864e5)delete T[k]}
      // يكتب الفروق وحدها، حتى لا يضيع ما كتبه المستخدم أثناء المزامنة
      const d=await open();await new Promise((r,j)=>{const x=d.transaction(['d','t'],'readwrite'),a=x.objectStore('d'),b=x.objectStore('t');for(const k of inn)if(D[k])a.put(D[k],k);for(const k of out){a.delete(k);b.put(T[k],k)}for(const[k,t]of Object.entries(R.t))if(T[k]===t)b.put(t,k);x.oncomplete=r;x.onerror=()=>j(x.error)});
      const same=far&&JSON.stringify(Object.entries(R.d).map(([k,v])=>[k,at(v)]).sort())===JSON.stringify(Object.entries(D).map(([k,v])=>[k,at(v)]).sort())&&Object.keys(R.t).length===Object.keys(T).length;
      if(!same){const pack=async X=>{const z=await pipe(enc.encode(JSON.stringify({d:X,t:T})),new CompressionStream('gzip')),iv=crypto.getRandomValues(new Uint8Array(12)),e=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},KEY.key,z)),u=new Uint8Array(12+e.length);u.set(iv);u.set(e,12);return b64(u)};
        let s=await pack(D),partial=false;if(s.length>MAX){s=await pack(Object.fromEntries(Object.entries(D).filter(([k])=>!k.includes('/files/'))));partial=true;if(s.length>MAX)throw new Error('too big')}
        const v=await rpc('vault_put',{p_id:KEY.id,p_v:ver,p_data:s});if(!v)continue;ver=v;this.partial=partial}
      this.at=Date.now();this.set('ok');return changedHere}
    throw new Error('conflict')}catch(e){this.set('err');throw e}}
};
