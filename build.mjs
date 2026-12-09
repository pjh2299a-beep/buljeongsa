import fs from 'node:fs';
import {projectUrl,publishableKey} from './config.js';
import {sample} from './content.js';
import {profile} from './profile.js';
import {execFileSync} from 'node:child_process';
const output='_site/';
fs.mkdirSync(output,{recursive:true});
const base=new URL(process.env.SITE_URL||'https://pjh2299a-beep.github.io/buljeongsa/');
if(!base.pathname.endsWith('/'))base.pathname+='/';
const read=f=>fs.readFileSync(f,'utf8'), write=(f,s)=>fs.writeFileSync(output+f,s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const response=await fetch(projectUrl+'/rest/v1/temple_pages?stage=eq.live&select=content',{headers:{apikey:publishableKey}});
if(!response.ok)throw Error('Public content read failed '+response.status);
const data=(await response.json())[0]?.content||sample;
for(const f of fs.readdirSync('.').filter(f=>/\.(?:css|js|jpg|png|webp|mp3|sql|html)$/.test(f)))fs.copyFileSync(f,output+f);
const defaultMenus=['about','news','visit'].map((id,i)=>({id,label:['사찰 소개','불정사 소식','방문 안내'][i]}));
const menus=(data.menus||defaultMenus).filter(m=>!m.hidden);
const fileFor=id=>defaultMenus.some(m=>m.id===id)?id+'.html':'p-'+id+'.html';
const nav=menus.map(m=>'<a href="'+esc(fileFor(m.id))+'">'+esc(m.label)+'</a>').join(' · ');
const urls=[];
const ga=process.env.GA_ID||'';
const track=/^G-[A-Z0-9]+$/.test(ga)?'<script async src="https://www.googletagmanager.com/gtag/js?id='+ga+'"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","'+ga+'")</script>':'';
const images=new Map();
async function photo(path){
 if(!path)return '';
 if(/^assets\/(hero|garden|courtyard)\.jpg$/.test(path))return path.split('/')[1];
 if(!/^[\w-]+\.(jpg|png|webp)$/.test(path))return '';
 if(!images.has(path)){const r=await fetch(projectUrl+'/storage/v1/object/authenticated/temple-media/'+path,{headers:{apikey:publishableKey}});if(!r.ok)throw Error('Published photo unavailable');fs.mkdirSync(output+'photos',{recursive:true});write('photos/'+path,Buffer.from(await r.arrayBuffer()));images.set(path,'photos/'+path)}
 return images.get(path)
}
const hero=await photo(data.photos[0]?.src);
const assetStamp=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim();
function render(file,title,body,description,image=hero,extra=''){
 const url=new URL(file==='index.html'?'./':file,base).href;urls.push(url);
 const name=title+' | 전주 불정사',desc=String(description||title).replace(/\s+/g,' ').slice(0,150);
 const head='<title>'+esc(name)+'</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+esc(url)+'"><meta property="og:type" content="website"><meta property="og:title" content="'+esc(name)+'"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:url" content="'+esc(url)+'"><meta property="og:locale" content="ko_KR"><meta name="twitter:card" content="summary_large_image">'+(image?'<meta property="og:image" content="'+esc(new URL(image,base).href)+'">':'')+extra+track;
 let t=read('index.html').replace(/<title>.*?<\/title>/,()=>head).replace('<div id="app"></div>',()=>'<div id="app"><header class="wrap head"><a href="./">불정사</a><nav>'+nav+'</nav></header><main class="wrap section"><h1>'+esc(title)+'</h1>'+body+'</main><footer class="foot">불정사 · 대한민국태고종 전통사찰</footer></div>').replace('./app.js','./app.js?v='+assetStamp).replace('./style.css','./style.css?v='+assetStamp);
 write(file,t)
}
const para=t=>'<p>'+esc(t)+'</p>';
const figure=async p=>'<figure><img loading="lazy" width="640" style="max-width:100%;height:auto" src="'+esc(await photo(p.src))+'" alt="'+esc(p.alt)+'"></figure>';
const info={'@context':'https://schema.org','@type':'BuddhistTemple',name:'불정사',url:base.href,address:'전북특별자치도 전주시 완산구 남고산성1길 53-140',telephone:'063-284-8025',sameAs:['https://naver.me/xZKg97sT']};
render('index.html','전주 고덕산 불정사',para(data.intro),'전주 완산구 고덕산에 자리한 불정사의 사찰 소개, 지정문화유산, 사찰 소식과 오시는 길을 안내합니다.',hero,'<script type="application/ld+json">'+JSON.stringify(info).replace(/</g,'\\u003c')+'</script>');
for(const m of menus){if(!/^[\w-]+$/.test(m.id))continue;
 let d=m.body||m.label,b=para(d);
 if(m.id==='about'){d=data.story;b=para(d)+(await Promise.all(data.photos.map(figure))).join('')+profile(data,esc)}
 if(m.id==='visit'){d=data.visit;b=para(d)+'<a href="https://naver.me/xZKg97sT">네이버지도에서 보기</a>'}
 if(m.id==='news'){d='전주 불정사의 공지사항과 행사 소식';b='';for(const p of data.posts){if(!/^[\w-]+$/.test(p.id))continue;const f='news-'+p.id+'.html';b+='<p><a href="'+f+'">'+esc(p.title)+'</a></p>';render(f,p.title,para(p.date)+para(p.body)+(p.photo?await figure({src:p.photo,alt:p.title}):''),p.body,(await photo(p.photo))||hero)}}
 render(fileFor(m.id),m.label,b,d)
}
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+esc(u)+'</loc></url>').join('')+'</urlset>');
write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+new URL('sitemap.xml',base).href+'\n');
for(const f of ['google','naver']){const token=process.env[f.toUpperCase()+'_VERIFY'];if(token&&/^[a-zA-Z0-9_-]+$/.test(token)){const s=fs.readFileSync(output+'index.html','utf8');write('index.html',s.replace('</head>','<meta name="'+(f==='google'?'google-site-verification':'naver-site-verification')+'" content="'+token+'"></head>'))}}

const paths=urls.map(u=>new URL(u).pathname.split('/').pop());
for(const file of fs.readdirSync(output).filter(f=>f.endsWith('.html')&&f!=='setup.html')){
 let html=fs.readFileSync(output+file,'utf8').replace('</head>','<script type="application/json" id="published-routes">'+JSON.stringify(paths).replace(/</g,'\\u003c')+'</script></head>');
 if(fs.existsSync(output+'bgm.mp3'))html=html.replace('</body>','<button class="music-button" id="music-toggle" aria-label="배경음악 켜기" title="배경음악 켜기" aria-pressed="false">♫</button><script type="module" src="./music.js?v=autostart"></script></body>');
 const original = new URL(file === 'index.html' ? './' : file, base);
 const translated = language => '?lang='+language;
 const picker = '<nav class="language-picker" aria-label="언어 선택 / Languages" translate="no">' +
   '<a href="'+esc(original.href)+'" lang="ko">한국어</a>' +
   '<a href="'+translated('en')+'" lang="en">English</a>' +
   '<a href="'+translated('ja')+'" lang="ja">日本語</a></nav>';
 write(file, html.replace('</body>', picker + '<script type=module src=./language.js></script></body>'));
}




for(const lang of ['en','ja']) write(lang+'.html','<!doctype html><meta charset=utf-8><meta http-equiv=refresh content="0;url=./?lang='+lang+'">');
