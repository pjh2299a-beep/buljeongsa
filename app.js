import * as api from './api.js';
import {sample} from './content.js';
const app=document.querySelector('#app'),dialog=document.querySelector('#detail'),article=document.querySelector('#article');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>app.querySelector(s);
const mark='<span class="mark"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M20 29C13 25 14 16 20 8c6 8 7 17 0 21Zm0 0C12 29 6 22 6 16c6 0 11 5 14 13Zm0 0c8 0 14-7 14-13-6 0-11 5-14 13ZM8 30q12 5 24 0"/></svg></span>';
const standalone=document.documentElement.hasAttribute('data-standalone');
const titles={home:'홈',about:'사찰 소개',news:'불정사 소식',visit:'방문 안내'};
const urlFor=key=>standalone?'?page='+key:'./'+(key==='home'?'index':key)+'.html';
const pageKey=standalone?new URLSearchParams(location.search).get('page')||'home':location.pathname.split('/').pop().replace('.html','');
const logo='<a class="logo" data-page="home" href="'+urlFor('home')+'" aria-label="불정사 홈">'+mark+'<span>불정사<small>BULJEONGSA</small></span></a>';
const header=(nav=true,active='home')=>'<header class="head wrap">'+logo+(nav?'<button class="menu" aria-expanded="false">메뉴</button><nav class="nav">'+['about','news','visit'].map(k=>'<a data-page="'+k+'" href="'+urlFor(k)+'" '+(active===k?'aria-current="page"':'')+'>'+titles[k]+'</a>').join('')+'</nav>':'<a href="'+urlFor('home')+'">홈으로</a>')+'</header>';
let draft,revision,dirty=false,mode='',slide=0,live,view,privateView=false,noticeTimer,busy=false,cache=new Map();
function toast(msg){const el=document.querySelector('#toast');el.textContent=msg;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.textContent='',5500)}
function setMode(m){mode=m;dialog.close();for(const p of cache.values())p.then(u=>{if(u.startsWith('blob:'))URL.revokeObjectURL(u)}).catch(()=>{});cache.clear()}
async function fill(root){await Promise.all([...root.querySelectorAll('img[data-src]')].map(async img=>{const p=img.dataset.src,k=privateView+'|'+p;try{if(!cache.has(k))cache.set(k,api.photo(p,privateView));img.src=await cache.get(k)}catch(e){cache.delete(k);img.alt+=' (사진을 불러오지 못했습니다)'}}))}
function img(src,alt,cl=''){return src?'<img class="'+cl+'" data-src="'+esc(src)+'" alt="'+esc(alt)+'">':''}
function publicView(data,preview=false,key=preview?'home':pageKey){
 if(!Object.hasOwn(titles,key))key='home';
 setMode(preview?'preview':'public');view=data;privateView=preview;slide=0;
 document.title=titles[key]+' | 불정사';
 const pages={
 home:()=>'<section class="hero" aria-label="대표 사진"><div id="cover"></div><div class="wrap"><div class="eyebrow">BULJEONGSA TEMPLE</div><h1>'+esc(data.title)+'</h1><p>'+esc(data.intro)+'</p><a class="cta" data-page="about" href="'+urlFor('about')+'">'+esc(data.button)+'</a></div><div class="slider" id="slides"></div></section>',
 about:()=>'<section class="section wrap" id="about"><div class="sectiontop"><div><div class="eyebrow">TEMPLE SCENERY</div><h1>'+esc(data.about)+'</h1></div><p class="story">'+esc(data.story)+'</p></div><div class="gallery">'+data.photos.map((p,i)=>'<button data-gallery="'+i+'">'+img(p.src,p.alt)+'<span>'+esc(p.alt)+'</span></button>').join('')+'</div></section>',
 news:()=>'<section class="section wrap news" id="news"><div class="eyebrow">TEMPLE NEWS</div><div class="sectiontop"><h1>불정사 소식</h1></div>'+data.posts.map((p,i)=>'<button class="post" data-post="'+i+'"><small>'+esc(p.tag||'사찰소식')+'</small><strong>'+esc(p.title)+'</strong><small>'+esc(p.date)+'</small><i aria-hidden="true">＋</i></button>').join('')+(data.posts.length?'':'아직 등록된 소식이 없습니다.')+'</section>',
 visit:()=>'<section class="section visit" id="visit"><div class="wrap"><div class="eyebrow">VISIT US</div><h1>방문 안내</h1>'+(data.visit && data.visit!==sample.visit?'<p>'+esc(data.visit)+'</p>':'')+''+(data.visit?.includes('남고산성1길 53-140')?'':'<address style="font-style:normal;margin:1rem 0">전북특별자치도 전주시 완산구 남고산성1길 53-140</address>')+'<div class="actions" style="margin-bottom:1rem"><a class="sub" href="https://naver.me/xZKg97sT" target="_blank" rel="noopener">네이버지도에서 보기</a><a class="primary" href="https://map.naver.com/p/directions/-/3zpdi8,2zA1WN,%EB%B6%88%EC%A0%95%EC%82%AC,34454087,PLACE_POI/-/transit" target="_blank" rel="noopener">네이버 길찾기</a></div><iframe title="불정사 위치 지도" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=127.1465%2C35.797%2C127.1695%2C35.8085&amp;layer=mapnik&amp;marker=35.80271434%2C127.157969" style="display:block;width:100%;height:clamp(280px,55vw,440px);border:1px solid #cad0c2;border-radius:4px;background:#f8f7f2"></iframe><p style="margin:.45rem 0 0"><small>지도 데이터 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" style="text-decoration:underline">OpenStreetMap 기여자</a></small></p></div></section>'
 };
 app.innerHTML=(preview?'<div class="previewbar"><strong>미리보기</strong><button class="sub" id="back">편집으로</button></div>':'')+header(true,key)+'<main id="main" class="page-'+key+'">'+pages[key]()+'</main><footer class="foot"><div class="wrap"><strong>불정사</strong><small>'+(data.photos.some(p=>p.src.startsWith('assets/'))?'기본 풍경 이미지는 사찰 분위기를 담은 예시입니다.':'')+'</small><a href="#admin">관리</a></div></footer>';
 if(key==='home')showSlide();fill(app);
 $('.menu').onclick=e=>{const open=$('.nav').classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',String(open))};
 if(preview)$('#back').onclick=editor;
}
function showSlide(){const pics=view.photos,p=pics[slide];$('#cover').innerHTML=p?img(p.src,p.alt):'';fill($('#cover'));$('#slides').innerHTML=pics.length>1?'<button data-step="-1" aria-label="이전 사진">‹</button><span>'+String(slide+1).padStart(2,'0')+' / '+String(pics.length).padStart(2,'0')+'</span><button data-step="1" aria-label="다음 사진">›</button>':''}
function openDetail(html){article.innerHTML=html;fill(article);dialog.showModal()}
dialog.querySelector('.close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
function loginScreen(){setMode('login');privateView=false;app.innerHTML=header(false)+'<main id="main" class="login"><div class="eyebrow">TEMPLE ADMIN</div><h1>관리자 로그인</h1><form><label for="email">이메일</label><input id="email" autocomplete="username" type="email" required><label for="pw">비밀번호</label><input id="pw" autocomplete="current-password" type="password" required><p class="error" role="alert"></p><button class="primary">로그인</button></form>'+(!api.configured?'<p class="muted">새 프로젝트 연결 후 로그인을 사용할 수 있습니다.</p><a class="sub" href="./setup.html">초기 설정 안내</a>':'')+'</main>';
 $('form').onsubmit=async e=>{e.preventDefault();const b=$('form button');b.disabled=true;try{await api.login($('#email').value,$('#pw').value);await loadEditor()}catch(err){$('.error').textContent=err.message}finally{b.disabled=false}}}
async function loadEditor(){const row=await api.page('draft');draft=structuredClone(row.content||sample);revision=row.revision;dirty=false;editor()}
function field(label,key,val,area=false){const id='f-'+key.replaceAll('.','-');return '<label for="'+id+'">'+label+'</label>'+(area?'<textarea id="'+id+'" data-key="'+key+'">'+esc(val)+'</textarea>':'<input id="'+id+'" data-key="'+key+'" value="'+esc(val)+'">')}
const types='accept="image/jpeg,image/png,image/webp"';
function fileInput(label,action){return '<label>'+label+'<input type="file" '+types+' data-file="'+action+'"></label>'}
function button(label,action,disabled=false){return '<button type="button" data-do="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>'}
function editor(){setMode('edit');privateView=true;app.innerHTML=header(false)+'<main id="main" class="admin"><div class="eyebrow">TEMPLE ADMIN</div><div class="sectiontop"><h1>홈페이지 관리</h1><button class="sub" data-do="logout">로그아웃</button></div><section class="panel"><h2>홈페이지 문구</h2>'+[['메인 제목','title',true],['소개 문구','intro'],['버튼 문구','button'],['사찰 소개 제목','about'],['사찰 소개 본문','story',true],['방문 안내 · 주소와 연락처','visit',true]].map(([l,k,a])=>field(l,k,draft[k],a)).join('')+'</section><section class="panel"><h2>사찰 사진</h2><p>첫 번째 사진이 홈페이지의 대표 사진입니다.</p>'+draft.photos.map((p,i)=>'<div class="item">'+img(p.src,p.alt,'thumb')+field('사진 설명','photos.'+i+'.alt',p.alt)+fileInput('사진 교체','photo.'+i)+'<div class="actions">'+button('위로','up.'+i,i===0)+button('아래로','down.'+i,i===draft.photos.length-1)+button('삭제','delphoto.'+i)+'</div></div>').join('')+fileInput('사진 추가 · JPG, PNG, WebP (최대 8MB)','new')+'</section><section class="panel"><h2>게시글</h2>'+draft.posts.map((p,i)=>'<div class="item">'+field('제목','posts.'+i+'.title',p.title)+field('분류','posts.'+i+'.tag',p.tag)+field('본문','posts.'+i+'.body',p.body,true)+img(p.photo,'첨부 사진','thumb')+fileInput('사진 첨부 또는 교체','post.'+i)+'<div class="actions">'+(p.photo?button('첨부 삭제','detach.'+i):'')+button('게시글 삭제','delpost.'+i)+'</div></div>').join('')+'<div class="actions">'+button('새 글 작성','newpost')+'</div></section><div class="toolbar actions">'+button('임시저장','save')+button('미리보기','preview')+'<button class="primary" data-do="publish">공개</button><small id="state">'+(dirty?'저장하지 않은 변경사항':'저장된 초안')+'</small></div></main>';fill(app)}
function changed(){dirty=true;if($('#state'))$('#state').textContent='저장하지 않은 변경사항'}
app.addEventListener('input',e=>{if(!e.target.dataset.key)return;const keys=e.target.dataset.key.split('.'),last=keys.pop();keys.reduce((o,k)=>o[k],draft)[last]=e.target.value;changed()});
async function locked(fn){if(busy)return;busy=true;app.inert=true;try{await fn()}catch(e){toast(e.message)}finally{busy=false;app.inert=false}}
app.addEventListener('change',e=>{const kind=e.target.dataset.file,file=e.target.files?.[0];if(!kind||!file)return;locked(async()=>{const src=await api.upload(file),[k,i]=kind.split('.');if(k==='new')draft.photos.push({src,alt:file.name.replace(/\.[^.]+$/,'')});else if(k==='photo')draft.photos[i].src=src;else draft.posts[i].photo=src;changed();editor();toast('사진을 첨부했습니다. 임시저장 또는 공개를 선택해 주세요.')})});
app.addEventListener('click',e=>{const el=e.target.closest('button,a');if(!el)return;
 if(el.dataset.page&&mode==='preview'){e.preventDefault();publicView(draft,true,el.dataset.page);window.scrollTo(0,0);return}
 if(el.matches('.nav a')){$('.nav').classList.remove('open');$('.menu').setAttribute('aria-expanded','false')}
 if(el.dataset.step){slide=(slide+Number(el.dataset.step)+view.photos.length)%view.photos.length;showSlide()}
 if(el.dataset.gallery!==undefined){const p=view.photos[el.dataset.gallery];openDetail('<h2>'+esc(p.alt)+'</h2>'+img(p.src,p.alt))}
 if(el.dataset.post!==undefined){const p=view.posts[el.dataset.post];openDetail('<small>'+esc(p.tag)+' '+esc(p.date)+'</small><h2>'+esc(p.title)+'</h2>'+img(p.photo,p.title)+'<p>'+esc(p.body)+'</p>')}
 if(!el.dataset.do)return;locked(async()=>{const [action,s]=el.dataset.do.split('.'),i=Number(s),photos=draft.photos;
 if(action==='logout'){if(dirty&&!confirm('저장하지 않은 변경사항을 버리고 로그아웃할까요?'))return;await api.logout();dirty=false;draft=null;location.href='./';return}
 if(action==='preview'){publicView(draft,true);window.scrollTo(0,0);return}
 if(action==='publish'||action==='save'){if(action==='publish'){if(!draft.title.trim()||!draft.button.trim()||draft.posts.some(p=>!p.title.trim()||!p.body.trim()))throw Error('메인 제목, 버튼 문구, 게시글 제목과 본문을 입력해 주세요.');if(!confirm('현재 편집한 내용을 방문자에게 공개할까요?'))return}
 revision=await api.save(draft,revision,action==='publish');dirty=false;$('#state').textContent=action==='publish'?'공개 완료':'임시저장 완료';toast($('#state').textContent);return}
 if(action==='newpost')draft.posts.unshift({id:crypto.randomUUID(),title:'',body:'',photo:'',tag:'사찰소식',date:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date())});
 if(action==='delpost'&&confirm('초안에서 이 글을 삭제할까요?'))draft.posts.splice(i,1);
 if(action==='delphoto'&&confirm('초안에서 이 사진을 삭제할까요?'))photos.splice(i,1);
 if(action==='detach')draft.posts[i].photo='';
 if(action==='up'||action==='down'){const j=i+(action==='up'?-1:1);[photos[i],photos[j]]=[photos[j],photos[i]]}
 changed();editor();if(action==='newpost')app.querySelector('[data-key="posts.0.title"]').focus()
 })});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
async function route(){try{if(location.hash==='#admin'){if(mode==='preview'&&draft){editor();return}if(mode==='edit')return;if(api.configured&&await api.isAdmin())await loadEditor();else loginScreen();return}
 if(mode==='public')return;
 if(dirty&&!confirm('저장하지 않은 변경사항을 버리고 홈페이지로 이동할까요?')){location.hash='admin';return}dirty=false;
 live=api.configured?(await api.page('live')).content||sample:sample;publicView(live);requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView())
 }catch(e){if(location.hash==='#admin'){loginScreen();$('.error').textContent=e.message}else{app.innerHTML=header(false)+'<main class="wrap"><h1>홈페이지를 불러오지 못했습니다</h1><p>'+esc(e.message)+'</p><button class="sub" onclick="location.reload()">다시 시도</button> <a href="#admin">관리</a></main>'}}}
window.addEventListener('hashchange',route);route();
