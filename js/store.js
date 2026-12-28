// الذاكرة الدائمة: مساحة خاصة لكل مستخدم في قاعدة بيانات الصفحة، ونسخة محلية احتياطية إن لم تتوفر.
const race=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
export const cap=(n,ms=12000)=>window.claude?.use?race(window.claude.use(n).catch(()=>null),ms):Promise.resolve(null);
const LS='mantouq:';
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
export const store={
  mode:'local',db:null,base:null,mem:{},on:null,
  async init(){
    for(const k of['conv','matters','files','memory','dates','prefs'])this.mem[k]=this.readLocal(k);
    const[db,user]=await Promise.all([cap('db'),cap('user')]);
    if(!db)return this;this.shared=db;let id=null;try{id=await race(user?.id?.()??null,9000)}catch{}
    if(!id)return this;
    const base='data/users/'+id+'/lists/';
    try{
      const kinds=['conv','matters','memory','dates','prefs'];
      const got=await race(Promise.all(kinds.map(k=>db.collection(base+k).get())),12000);
      if(!got)return this;
      this.db=db;this.base=base;this.mode=db.local?'device':'cloud';
      got.forEach((s,i)=>{const m={};for(const d of s.docs)m[d.id]=structuredClone(d.data());const loc=this.mem[kinds[i]];
        for(const k in loc)if(!m[k]&&s.metadata?.fromCache===false){m[k]=loc[k];this.push(kinds[i],k)}
        this.mem[kinds[i]]=m;this.saveLocal(kinds[i])});
    }catch(e){console.warn('db',e.code||e)}
    return this;
  },
  /** نصوص الملفات تُحمّل عند الحاجة فقط، والملف الكبير يُحفظ أجزاءً. */
  async loadFiles(){if(this.filesReady)return;this.filesReady=true;if(!this.db)return;try{const s=await race(this.db.collection(this.base+'files').get(),20000);if(!s){this.filesReady=false;return}for(const d of s.docs)this.mem.files[d.id]=structuredClone(d.data())}catch(e){this.filesReady=false;this.on?.(e)}},
  files(f=()=>true){const g={};for(const[id,p]of Object.entries(this.mem.files)){const k=p.gid||id;(g[k]=g[k]||[]).push(p)}return Object.entries(g).map(([gid,P])=>{P.sort((a,b)=>(a.part||0)-(b.part||0));return{...P[0],gid,text:P.map(p=>p.text).join('')}}).filter(f).sort((a,b)=>b.at-a.at)},
  async putFile(f){const gid=uid(),t=f.text,N=90000;for(let i=0;i===0||i*N<t.length;i++)await this.put('files',gid+'-'+i,{...f,gid,part:i,text:t.slice(i*N,(i+1)*N),at:Date.now()});return gid},
  delFile(gid){for(const id of Object.keys(this.mem.files))if((this.mem.files[id].gid||id)===gid)this.del('files',id)},
  moveFile(gid,x){for(const id of Object.keys(this.mem.files))if((this.mem.files[id].gid||id)===gid)this.put('files',id,{...this.mem.files[id],...x})},
  readLocal(k){try{return JSON.parse(localStorage.getItem(LS+k)||'{}')}catch{return{}}},
  saveLocal(k){try{localStorage.setItem(LS+k,JSON.stringify(k==='files'?Object.fromEntries(Object.entries(this.mem.files).slice(-12)):this.mem[k]))}catch{}},
  list(k){return Object.entries(this.mem[k]||{}).map(([id,v])=>({id,...v})).sort((a,b)=>(b.at||0)-(a.at||0))},
  get(k,id){return this.mem[k]?.[id]},
  q:new Map,
  async push(k,id){if(!this.db)return;const key=k+'/'+id;const prev=this.q.get(key)||Promise.resolve();const run=prev.then(async()=>{const v=this.mem[k][id],ref=this.db.doc(this.base+k+'/'+id);try{if(v===undefined)await ref.delete();else await ref.set(JSON.parse(JSON.stringify(v)))}catch(e){this.on?.(e)}});this.q.set(key,run);return run},
  put(k,id,v){this.mem[k][id]={...v,at:v.at||Date.now()};this.saveLocal(k);return this.push(k,id)},
  del(k,id){delete this.mem[k][id];this.saveLocal(k);return this.push(k,id)},
  pref(k,v){const p=this.mem.prefs?.main||{};if(v===undefined)return p[k];this.put('prefs','main',{...p,[k]:v,at:Date.now()})},
  async updates(){if(!this.shared)return{items:[],runs:[]};try{const[a,b]=await race(Promise.all([this.shared.collection('updates').orderBy('date','desc').limit(400).get(),this.shared.collection('runs').orderBy('at','desc').limit(10).get()]),12000)||[];return{items:(a?.docs||[]).map(d=>({id:d.id,...d.data()})),runs:(b?.docs||[]).map(d=>({id:d.id,...d.data()}))}}catch{return{items:[],runs:[]}}}
};
