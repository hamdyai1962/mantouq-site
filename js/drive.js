// Google Drive الخاص بالمستخدم، عبر موصل حسابه في Claude. للقراءة فقط.
import{unflip}from'./files.js';
const S='Google Drive',J=r=>{let p=r?.payload??r?.structuredContent;if(typeof p==='string')try{p=JSON.parse(p)}catch{}return p||{}};
const q=s=>s.replace(/[\\']/g,' ').trim();
export class Drive{
  constructor(mcp){this.m=mcp}
  async search(text,n=8){const w=q(text);const p=J(await this.m.callTool(S,'search_files',{query:w?`fullText contains '${w}' or title contains '${w}'`:"mimeType != 'application/vnd.google-apps.folder'",pageSize:n,...(w?{snippetVerbosity:'BRIEF'}:{excludeContentSnippets:true,orderBy:'modifiedTime desc'})}));
    return(p.files||[]).filter(f=>f.mimeType!=='application/vnd.google-apps.folder').map(f=>({id:String(f.id),name:String(f.title||f.name||'ملف'),type:String(f.mimeType||''),date:String(f.modifiedTime||'').slice(0,10),snippet:unflip(String(f.contentSnippet||f.snippet||''))}))}
  async read(id){const p=J(await this.m.callTool(S,'read_file_content',{fileId:id}));return{name:String(p.title||'ملف من Drive'),text:unflip(String(p.fileContent||p.content||'')).trim()}}
  /** ما بداخل مجلد واحد، صفحة بعد صفحة. */
  async inside(id){const o=[];let tok;for(let i=0;i<8;i++){const p=J(await this.m.callTool(S,'search_files',{query:`'${q(id)}' in parents and trashed = false`,pageSize:50,excludeContentSnippets:true,...(tok?{pageToken:tok}:{})}));for(const f of p.files||[])o.push({id:String(f.id),name:String(f.title||f.name||'ملف'),at:String(f.modifiedTime||''),dir:f.mimeType==='application/vnd.google-apps.folder'});tok=p.nextPageToken;if(!tok)break}return o}
  static say(e){return({needs_reauth:'اتصال Google Drive انتهى. أعد توصيله من إعدادات الموصلات في Claude',server_not_connected:'Google Drive غير موصول بحسابك في Claude. وصّله من إعدادات الموصلات ثم أعد المحاولة',server_not_found:'Google Drive غير موصول بحسابك في Claude',approval_required:'لم تتم الموافقة على قراءة Google Drive',blocked_by_policy:'سياسة حسابك تمنع Google Drive هنا'})[e?.code]||'تعذر الوصول إلى Google Drive الآن'}
}
