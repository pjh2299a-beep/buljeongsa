const picker = document.querySelector('.language-picker');
const url = new URL(location.href);
let lang = url.searchParams.get('lang') || 'ko';
try {
 if (!url.searchParams.has('lang')) lang = sessionStorage.getItem('temple.lang') || 'ko';
} catch {}
if (!['en','ja','ko'].includes(lang)) lang='ko';
for (const link of picker.querySelectorAll('a')) {
 const dest = new URL(url);
 dest.searchParams.set('lang',link.lang);
 link.href=dest.href;
 if(link.lang===lang) link.setAttribute('aria-current','true');
}
try { sessionStorage.setItem('temple.lang',lang); } catch {}
const cache=new Map();
const known={
 '불정사':['Buljeongsa Temple','仏頂寺'],'사찰 소개':['About the temple','寺院紹介'],'방문 안내':['Visit','参拝案内'],'불정사 소식':['Temple news','お知らせ'],'불정사 둘러보기':['Explore the temple','境内を巡る'],'산사의 고요를,\n마음에 담다':['Carry the quiet of the temple with you','山寺の静けさを、心に'],'잠시 걸음을 늦추고 머물다 가는 곳, 불정사입니다.':['Slow your steps and stay awhile at Buljeongsa.','歩みをゆるめ、ひと休み。ここは仏頂寺です。'],'관리':['Admin','管理'],'메뉴':['Menu','メニュー'],'주지스님 인사말':['Greetings from the abbot','住職のご挨拶'],'불정사의 문화유산':['Cultural heritage','仏頂寺の文化遺産'],'불정사의 내력과 전각':['History and halls','由緒と諸堂'],'대한민국태고종 전통사찰':['Traditional temple of the Korean Taego Order','韓国太古宗の伝統寺院']};
async function translate(source){
 const key=source.trim();
 if(known[key])return known[key][lang==='en'?0:1];
 const endpoint=new URL('https://translate.googleapis.com/translate_a/single');
 endpoint.search=new URLSearchParams({client:'gtx',sl:'ko',tl:lang,dt:'t',q:key});
 const response=await fetch(endpoint);
 if(!response.ok)throw Error('Translation unavailable');
 return (await response.json())[0].map(part=>part[0]||'').join('');
}
function isPublic(){return location.hash!=='#admin' && !document.querySelector('.admin,.login,.previewbar');}
function scan(root){
 if(!isPublic())return;
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 let node;
 while(node=walk.nextNode()){
  if(!node.parentElement||node.parentElement.closest('script,style,[translate=no],textarea,input')||!/[가-힣]/.test(node.data))continue;
  const item=node, source=node.data;
  if(!cache.has(source))cache.set(source,translate(source).catch(()=>source));
  cache.get(source).then(value=>{if(item.isConnected&&item.data===source&&value!==source&&isPublic())item.data=value;});
 }
}
function update(){
 picker.hidden=!isPublic();
 document.documentElement.lang=isPublic()?lang:'ko';
 if(lang!=='ko'&&isPublic())scan(document.body);
}
new MutationObserver(update).observe(document.querySelector('#app'),{childList:true,subtree:true});
document.querySelector('#detail')?.addEventListener('toggle',update);
window.addEventListener('hashchange',update);
update();
