import {projectUrl,publishableKey} from './config.js';
export const configured=Boolean(projectUrl && publishableKey);
let session=JSON.parse(sessionStorage.getItem('temple.session')||'null'), refreshTask;
function remember(value){session=value;if(value)sessionStorage.setItem('temple.session',JSON.stringify(value));else sessionStorage.removeItem('temple.session')}
async function call(route,{method='GET',body,token,blob=false}={}){
 if(!configured)throw Error('Supabase 초기 연결이 필요합니다.');
 const headers={apikey:publishableKey};
 if(token)headers.Authorization='Bearer '+token;
 // Legacy anon JWTs can also be used directly by the Storage API.
 else if(publishableKey.startsWith('eyJ'))headers.Authorization='Bearer '+publishableKey;
 if(body)headers['Content-Type']=body instanceof Blob?body.type:'application/json';
 const r=await fetch(projectUrl.replace(/\/$/,'')+route,{method,headers,cache:'no-store',body:body instanceof Blob?body:body?JSON.stringify(body):undefined});
 if(!r.ok){const e=await r.json().catch(()=>({}));throw Error(e.message||e.error_description||e.error||'요청을 완료하지 못했습니다.');}
 return blob?r.blob():r.text().then(t=>t?JSON.parse(t):null)
}
async function access(){if(!session)return null;if(Date.now()/1000<session.expires_at-60)return session.access_token;
 if(!refreshTask)refreshTask=call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}).then(remember).finally(()=>refreshTask=null);
 await refreshTask;return session.access_token}
export async function login(email,password){remember(await call('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}}));if(!await isAdmin()){await logout();throw Error('지정된 관리자만 로그인할 수 있습니다.')}}
export async function isAdmin(){return session && await call('/rest/v1/rpc/temple_admin',{method:'POST',body:{},token:await access()})}
export async function logout(){try{if(session)await call('/auth/v1/logout',{method:'POST',token:await access()})}finally{remember(null)}}
export async function page(stage){const rows=await call('/rest/v1/temple_pages?select=content,revision&stage=eq.'+stage,{token:stage==='draft'?await access():null});if(!rows.length)throw Error('페이지 권한 또는 초기 설정을 확인해 주세요.');return rows[0]}
export async function save(payload,expected,publish){return call('/rest/v1/rpc/temple_save',{method:'POST',token:await access(),body:{payload,expected,publish}})}
export async function upload(file){const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];if(!ext||file.size>8388608)throw Error('8MB 이하의 JPG, PNG, WebP 사진을 선택해 주세요.');
 const path=crypto.randomUUID()+'.'+ext;await call('/storage/v1/object/temple-media/'+path,{method:'POST',token:await access(),body:file});return path}
export async function photo(path,privateView){if(/^assets\/(hero|courtyard|garden)\.jpg$/.test(path))return './'+path.slice('assets/'.length);if(!/^[a-z0-9-]+\.(jpg|png|webp)$/.test(path))throw Error('잘못된 사진 경로입니다.');
 return URL.createObjectURL(await call('/storage/v1/object/authenticated/temple-media/'+path,{blob:true,token:privateView?await access():null}))}
