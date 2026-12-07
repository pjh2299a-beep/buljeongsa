const button=document.querySelector('#music-toggle');
const audio=new Audio('./bgm.mp3');
audio.preload='none';audio.loop=true;audio.volume=.25;
function label(){button.textContent=audio.paused?'배경음악 켜기':'배경음악 끄기';button.setAttribute('aria-pressed',String(!audio.paused))}
button.onclick=async()=>{if(audio.paused){try{await audio.play();sessionStorage.setItem('temple.music','on')}catch{button.textContent='음악 다시 재생'}}else{audio.pause();sessionStorage.setItem('temple.music','off')}};
audio.onplay=audio.onpause=label;
if(sessionStorage.getItem('temple.music')==='on')audio.play().catch(label);
