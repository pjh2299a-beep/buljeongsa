import {profile,historyText,heritage} from './profile.js?v=heritage-edit';
import * as api from './api.js';
import {sample} from './content.js';
const app=document.querySelector('#app'),dialog=document.querySelector('#detail'),article=document.querySelector('#article');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>app.querySelector(s);
const mark='<span class="mark"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M20 29C13 25 14 16 20 8c6 8 7 17 0 21Zm0 0C12 29 6 22 6 16c6 0 11 5 14 13Zm0 0c8 0 14-7 14-13-6 0-11 5-14 13ZM8 30q12 5 24 0"/></svg></span>';
const standalone=document.documentElement.hasAttribute('data-standalone');
const titles={home:'홈',about:'사찰 소개',news:'불정사 소식',visit:'방문 안내'};
function menus(data){return data?.menus??['about','news','visit'].map(id=>({id,label:titles[id],body:'',hidden:false}))}
const detailKey=new URLSearchParams(location.search).get('page');
const postKey=new URLSearchParams(location.search).get('post')||location.pathname.match(/news-([\w-]+)\.html$/)?.[1];
const indexed=new Set(JSON.parse(document.querySelector('#published-routes')?.textContent||'[]'));
const urlFor=key=>indexed.has('p-'+key+'.html')?'./p-'+key+'.html':standalone?'?page='+key:!Object.hasOwn(titles,key)?'./page.html?page='+encodeURIComponent(key):'./'+(key==='home'?'index':key)+'.html';
const pageKey=(postKey?'news':null)||location.pathname.match(/p-([\w-]+)\.html$/)?.[1]||detailKey|| (standalone?new URLSearchParams(location.search).get('page')||'home':location.pathname.split('/').pop().replace('.html',''));
const logo='<a class="logo" data-page="home" href="'+urlFor('home')+'" aria-label="불정사 홈">'+mark+'<span>불정사<small>BULJEONGSA</small></span></a>';
const header=(nav=true,active='home')=>'<header class="head wrap">'+logo+(nav?'<button class="menu" aria-expanded="false">메뉴</button><nav class="nav">'+menus(view).filter(m=>!m.hidden).map(({id:k,label})=>'<a data-page="'+k+'" href="'+urlFor(k)+'" '+(active===k?'aria-current="page"':'')+'>'+esc(label)+'</a>').join('')+'</nav>':'<a href="'+urlFor('home')+'">홈으로</a>')+'</header>';
let draft,revision,dirty=false,mode='',slide=0,live,view,privateView=false,noticeTimer,busy=false,cache=new Map(),slideTimer;
function toast(msg){const el=document.querySelector('#toast');el.textContent=msg;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.textContent='',5500)}
function setMode(m){mode=m;dialog.close();for(const p of cache.values())p.then(u=>{if(u.startsWith('blob:'))URL.revokeObjectURL(u)}).catch(()=>{});cache.clear()}
async function fill(root){await Promise.all([...root.querySelectorAll('img[data-src]')].map(async img=>{const p=img.dataset.src,k=privateView+'|'+p;try{if(!cache.has(k))cache.set(k,api.photo(p,privateView));img.src=await cache.get(k)}catch(e){cache.delete(k);img.alt+=' (사진을 불러오지 못했습니다)'}}))}
function img(src,alt,cl=''){return src?'<img class="'+cl+'" data-src="'+esc(src)+'" alt="'+esc(alt)+'">':''}
function publicView(data,preview=false,key=preview?'home':pageKey){
 if(!key||key==='index')key='home';
 const menu=menus(data).find(m=>m.id===key&&!m.hidden);
 const post=key==='news'&&postKey&&!preview?data.posts.find(p=>p.id===postKey):null;
 const visible=menus(data).filter(m=>!m.hidden);
 const target=visible.find(m=>m.id==='about')||visible[0];
 setMode(preview?'preview':'public');view=data;privateView=preview;slide=0;if(slideTimer)clearInterval(slideTimer);slideTimer=undefined;
 document.title=(post?.title||menu?.label||titles[key]||'페이지')+' | 전주 불정사';
 const pages={
 home:()=>'<section class="hero" aria-label="대표 사진"><div id="cover"></div><div class="wrap"><div class="eyebrow">BULJEONGSA TEMPLE</div><h1>'+esc(data.title)+'</h1><p>'+esc(data.intro)+'</p>'+(target?'<a class="cta" data-page="'+esc(target.id)+'" href="'+urlFor(target.id)+'">'+esc(target.id==='about'?data.button:target.label)+'</a>':'')+'</div><div class="slider" id="slides"></div></section>',
 about:()=>'<section class="section wrap" id="about"><div class="sectiontop"><div><div class="eyebrow">TEMPLE SCENERY</div><h1>'+esc(data.about)+'</h1></div><p class="story">'+esc(data.story)+'</p></div><div class="gallery scenery">'+data.photos.map((p,i)=>'<button data-reveal data-gallery="'+i+'">'+img(p.src,p.alt)+'<span>'+esc(p.alt)+'</span></button>').join('')+'</div>'+profile(data,esc)+'</section>',
 news:()=>'<section class="section wrap news" id="news"><div class="eyebrow">TEMPLE NEWS</div><div class="sectiontop"><h1>불정사 소식</h1></div>'+data.posts.map((p,i)=>'<a class="post" href="'+(indexed.has('news-'+p.id+'.html')?'./news-'+p.id+'.html':'./news.html?post='+encodeURIComponent(p.id))+'" data-post="'+i+'"><small>'+esc(p.tag||'사찰소식')+'</small><strong>'+esc(p.title)+'</strong><small>'+esc(p.date)+'</small><i aria-hidden="true">＋</i></a>').join('')+(data.posts.length?'':'아직 등록된 소식이 없습니다.')+'</section>',
 visit:()=>'<section class="section visit" id="visit"><div class="wrap"><div class="eyebrow">VISIT US</div><h1>방문 안내</h1>'+(data.visit && data.visit!==sample.visit?'<p>'+esc(data.visit).replace(/0\d{1,2}-\d{3,4}-\d{4}/g,n=>'<a href="tel:'+n.replaceAll('-','')+'">'+n+'</a>')+'</p>':'')+''+(data.visit?.includes('남고산성1길 53-140')?'':'<address style="font-style:normal;margin:1rem 0">전북특별자치도 전주시 완산구 남고산성1길 53-140</address>')+'<div class="actions" style="margin-bottom:1rem"><a class="sub" href="https://naver.me/xZKg97sT" target="_blank" rel="noopener">네이버지도에서 보기</a><a class="primary" href="https://map.naver.com/p/directions/-/3zpdi8,2zA1WN,%EB%B6%88%EC%A0%95%EC%82%AC,34454087,PLACE_POI/-/transit" target="_blank" rel="noopener">네이버 길찾기</a><a class="sub" href="https://www.google.com/maps/search/?api=1&amp;query=35.80271434,127.157969" target="_blank" rel="noopener">구글 지도</a></div></div></section>'
 };
 const section=key==='home'?pages.home():!menu?'<section class="wrap section"><h1>공개되지 않은 페이지입니다</h1></section>':post?'<article class="section wrap"><h1>'+esc(post.title)+'</h1><p>'+esc(post.date||'')+'</p>'+img(post.photo,post.title)+'<p class="story">'+esc(post.body)+'</p><a href="./news.html">소식 목록</a></article>':Object.hasOwn(pages,key)?pages[key]():'<section class="section wrap"><h1>'+esc(menu.label)+'</h1><p class="story">'+esc(menu.body)+'</p></section>';
 app.innerHTML=(preview?'<div class="previewbar"><strong>미리보기</strong><button class="sub" id="back">편집으로</button></div>':'')+header(true,key)+'<main id="main" class="page-'+esc(key)+'">'+section+'</main><footer class="foot"><div class="wrap"><strong>불정사</strong><span>대한민국태고종 전통사찰</span><small>'+(data.photos.some(p=>p.src.startsWith('assets/'))?'기본 풍경 이미지는 사찰 분위기를 담은 예시입니다.':'')+'</small><a href="#admin">관리</a></div></footer>';
 if(key==='home')showSlide();fill(app);
 if(!preview&&'IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const reveal=app.querySelectorAll('.sectiontop,[data-reveal],.post,.temple-profile,.visit,.section.wrap>h1');reveal.forEach(el=>el.classList.add('reveal'));const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{entry.target.classList.toggle('is-visible',entry.isIntersecting)}),{threshold:0,rootMargin:"0px 0px -4% 0px"});reveal.forEach(el=>observer.observe(el))}
 $('.menu').onclick=e=>{const open=$('.nav').classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',String(open))};
 if(preview)$('#back').onclick=editor;
}
let slideRequest = 0;
async function showSlide() {
 const cover = $('#cover'), controls = $('#slides'), photos = view.photos;
 if (!cover || !photos.length) return;
 clearTimeout(slideTimer);
 const request = ++slideRequest;
 const current = cover.lastElementChild;
 const photo = photos[slide];
 const next = new Image();
 next.alt = photo.alt || '';
 try {
   const key = privateView + '|' + photo.src;
   if (!cache.has(key)) cache.set(key, api.photo(photo.src, privateView));
   next.src = await cache.get(key);
   await next.decode();
   if (!cover.isConnected || request !== slideRequest) return;
   if (current) next.className = 'incoming-photo';
   cover.replaceChildren(...(current ? [current, next] : [next]));
   if (current) setTimeout(() => current.remove(), 1500);
   if (photos.length > 1) {
     if (!controls.firstChild) controls.innerHTML = '<button data-step="-1" aria-label="이전 사진">‹</button><span></span><button data-step="1" aria-label="다음 사진">›</button>';
     controls.querySelector('span').textContent = String(slide+1).padStart(2,'0')+' / '+String(photos.length).padStart(2,'0');
   }
 } catch { cache.delete(privateView + '|' + photo.src); }
 if (cover.isConnected && request === slideRequest && photos.length > 1) {
   slideTimer = setTimeout(() => {
     if (!cover.isConnected) return;
     slide = (slide + 1) % photos.length;
     showSlide();
   }, 5000);
 }
}
function openDetail(html){article.innerHTML=html;fill(article);dialog.showModal()}
dialog.querySelector('.close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
function loginScreen(){setMode('login');privateView=false;app.innerHTML=header(false)+'<main id="main" class="login"><div class="eyebrow">TEMPLE ADMIN</div><h1>관리자 로그인</h1><form><label for="email">이메일</label><input id="email" autocomplete="username" type="email" required><label for="pw">비밀번호</label><input id="pw" autocomplete="current-password" type="password" required><p class="error" role="alert"></p><button class="primary">로그인</button></form>'+(!api.configured?'<p class="muted">새 프로젝트 연결 후 로그인을 사용할 수 있습니다.</p><a class="sub" href="./setup.html">초기 설정 안내</a>':'')+'</main>';
 $('form').onsubmit=async e=>{e.preventDefault();const b=$('form button');b.disabled=true;try{await api.login($('#email').value,$('#pw').value);await loadEditor()}catch(err){$('.error').textContent=err.message}finally{b.disabled=false}}}
async function loadEditor(){const row=await api.page('draft');draft=structuredClone(row.content||sample);draft.menus=menus(draft);draft.historyText??=historyText;draft.heritageDescriptions=heritage.map((item,i)=>draft.heritageDescriptions?.[i]??item[1]);revision=row.revision;dirty=false;editor()}
function field(label,key,val,area=false){const id='f-'+key.replaceAll('.','-');return '<label for="'+id+'">'+label+'</label>'+(area?'<textarea id="'+id+'" data-key="'+key+'">'+esc(val)+'</textarea>':'<input id="'+id+'" data-key="'+key+'" value="'+esc(val)+'">')}
const types='accept="image/jpeg,image/png,image/webp"';
function fileInput(label,action){return '<label>'+label+'<input type="file" '+types+' data-file="'+action+'"></label>'}
function button(label,action,disabled=false){return '<button type="button" data-do="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>'}
function menuEditor(){
 return '<section class="panel"><h2>메뉴 관리</h2>'+draft.menus.map((m,i)=>'<div class="item">'+field('메뉴 이름','menus.'+i+'.label',m.label)+(Object.hasOwn(titles,m.id)?'':field('페이지 본문','menus.'+i+'.body',m.body,true))+'<div class="actions">'+button(m.hidden?'다시 표시':'숨기기','togglemenu.'+i)+button('위로','menup.'+i,i===0)+button('아래로','mendown.'+i,i===draft.menus.length-1)+(Object.hasOwn(titles,m.id)?'':button('삭제','delmenu.'+i))+'</div></div>').join('')+button('새 메뉴 추가','addmenu')+'</section>'
}
function editor(){setMode('edit');privateView=true;app.innerHTML=header(false)+'<main id="main" class="admin"><div class="eyebrow">TEMPLE ADMIN</div><div class="sectiontop"><h1>홈페이지 관리</h1><button class="sub" data-do="logout">로그아웃</button></div>'+menuEditor()+'<section class="panel"><h2>검색 유입 통계</h2><p><a href="https://search.google.com/search-console" target="_blank" rel="noopener">Google Search Console</a> · <a href="https://searchadvisor.naver.com/console/board" target="_blank" rel="noopener">네이버 서치어드바이저</a> · <a href="https://analytics.google.com/" target="_blank" rel="noopener">Google 애널리틱스</a></p></section><section class="panel"><h2>홈페이지 문구</h2>'+[['메인 제목','title',true],['소개 문구','intro'],['버튼 문구','button'],['사찰 소개 제목','about'],['사찰 소개 본문','story',true],['내력과 전각','historyText',true],['주지스님 법명','abbotName'],['주지스님 인사말','abbotGreeting',true],['방문 안내 · 주소와 연락처','visit',true]].map(([l,k,a])=>field(l,k,draft[k],a)).join('')+'</section><section class="panel"><h2>문화유산 설명</h2>'+heritage.map(([title],i)=>field(title,'heritageDescriptions.'+i,draft.heritageDescriptions[i],true)).join('')+'</section><section class="panel"><h2>사찰 사진</h2><p>첫 번째 사진이 홈페이지의 대표 사진입니다.</p>'+draft.photos.map((p,i)=>'<div class="item">'+img(p.src,p.alt,'thumb')+field('사진 설명','photos.'+i+'.alt',p.alt)+fileInput('사진 교체','photo.'+i)+'<div class="actions">'+button('위로','up.'+i,i===0)+button('아래로','down.'+i,i===draft.photos.length-1)+button('삭제','delphoto.'+i)+'</div></div>').join('')+fileInput('사진 추가 · JPG, PNG, WebP (최대 8MB)','new')+'</section><section class="panel"><h2>게시글</h2>'+draft.posts.map((p,i)=>'<div class="item">'+field('제목','posts.'+i+'.title',p.title)+field('분류','posts.'+i+'.tag',p.tag)+field('본문','posts.'+i+'.body',p.body,true)+img(p.photo,'첨부 사진','thumb')+fileInput('사진 첨부 또는 교체','post.'+i)+'<div class="actions">'+(p.photo?button('첨부 삭제','detach.'+i):'')+button('게시글 삭제','delpost.'+i)+'</div></div>').join('')+'<div class="actions">'+button('새 글 작성','newpost')+'</div></section><div class="toolbar actions">'+button('임시저장','save')+button('미리보기','preview')+'<button class="primary" data-do="publish">공개</button><small id="state">'+(dirty?'저장하지 않은 변경사항':'저장된 초안')+'</small></div></main>';fill(app)}
function changed(){dirty=true;if($('#state'))$('#state').textContent='저장하지 않은 변경사항'}
app.addEventListener('input',e=>{if(!e.target.dataset.key)return;const keys=e.target.dataset.key.split('.'),last=keys.pop();keys.reduce((o,k)=>o[k],draft)[last]=e.target.value;changed()});
async function locked(fn){if(busy)return;busy=true;app.inert=true;try{await fn()}catch(e){toast(e.message)}finally{busy=false;app.inert=false}}
app.addEventListener('change',e=>{const kind=e.target.dataset.file,file=e.target.files?.[0];if(!kind||!file)return;locked(async()=>{const src=await api.upload(file),[k,i]=kind.split('.');if(k==='new')draft.photos.push({src,alt:file.name.replace(/\.[^.]+$/,'')});else if(k==='photo')draft.photos[i].src=src;else draft.posts[i].photo=src;changed();editor();toast('사진을 첨부했습니다. 임시저장 또는 공개를 선택해 주세요.')})});
app.addEventListener('click',e=>{const el=e.target.closest('button,a');if(!el)return;
 if(el.dataset.page&&mode==='preview'){e.preventDefault();publicView(draft,true,el.dataset.page);window.scrollTo(0,0);return}
 if(el.matches('.nav a')){$('.nav').classList.remove('open');$('.menu').setAttribute('aria-expanded','false')}
 if(el.dataset.step){slide=(slide+Number(el.dataset.step)+view.photos.length)%view.photos.length;showSlide()}
 if(el.dataset.gallery!==undefined){const p=view.photos[el.dataset.gallery];openDetail('<h2>'+esc(p.alt)+'</h2>'+img(p.src,p.alt))}
 if(el.dataset.post!==undefined&&mode==='preview'){e.preventDefault();const p=view.posts[el.dataset.post];openDetail('<small>'+esc(p.tag)+' '+esc(p.date)+'</small><h2>'+esc(p.title)+'</h2>'+img(p.photo,p.title)+'<p>'+esc(p.body)+'</p>')}
 if(!el.dataset.do)return;locked(async()=>{const [action,s]=el.dataset.do.split('.'),i=Number(s),photos=draft.photos;
 if(action==='logout'){if(dirty&&!confirm('저장하지 않은 변경사항을 버리고 로그아웃할까요?'))return;await api.logout();dirty=false;draft=null;location.href='./';return}
 if(action==='preview'){publicView(draft,true);window.scrollTo(0,0);return}
 if(action==='publish'||action==='save'){if(action==='publish'){if(draft.menus.some(m=>!m.label.trim()))throw Error('메뉴 이름을 입력해 주세요.');if(!draft.title.trim()||!draft.button.trim()||draft.posts.some(p=>!p.title.trim()||!p.body.trim()))throw Error('메인 제목, 버튼 문구, 게시글 제목과 본문을 입력해 주세요.');if(!confirm('현재 편집한 내용을 방문자에게 공개할까요?'))return}
 revision=await api.save(draft,revision,action==='publish');dirty=false;$('#state').textContent=action==='publish'?'공개 완료':'임시저장 완료';toast($('#state').textContent);return}
 if(action==='addmenu')draft.menus.push({id:crypto.randomUUID(),label:'새 메뉴',body:'',hidden:false});
 if(action==='togglemenu')draft.menus[i].hidden=!draft.menus[i].hidden;
 if(action==='delmenu'&&confirm('이 메뉴와 본문을 초안에서 삭제할까요?'))draft.menus.splice(i,1);
 if(action==='menup'||action==='mendown'){const j=i+(action==='menup'?-1:1);[draft.menus[i],draft.menus[j]]=[draft.menus[j],draft.menus[i]]}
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






