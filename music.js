const button = document.querySelector('#music-toggle');
const tracks = ['bgm.mp3', 'bgm2.mp3', 'bgm3.mp3'];
const audio = new Audio();
audio.preload = 'none';
audio.volume = 0.25;
const key = 'temple.playlist.v1';
let saved;
try { saved = JSON.parse(sessionStorage.getItem(key)); } catch {}
function shuffled() {
  const order = tracks.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
let order = Array.isArray(saved?.order) && saved.order.slice().sort().join() === '0,1,2' ? saved.order : shuffled();
let index = [0,1,2].includes(saved?.index) ? saved.index : 0;
let enabled = saved?.enabled === true;
function persist() {
  try { sessionStorage.setItem(key, JSON.stringify({order, index, enabled, seconds:audio.currentTime})); } catch {}
}
function label() {
  button.textContent = '♫';
  button.setAttribute('aria-label', audio.paused ? '배경음악 켜기' : '배경음악 끄기');
  button.title = audio.paused ? '배경음악 켜기' : '배경음악 끄기';
  button.setAttribute('aria-pressed', String(!audio.paused));
}
function select(seconds = 0) {
  audio.src = './' + tracks[order[index]];
  if (seconds > 0 && Number.isFinite(seconds)) audio.currentTime = seconds;
}
async function play() {
  try { await audio.play(); enabled = true; persist(); }
  catch { enabled = false; label(); }
}
select(saved?.seconds);
audio.onplay = audio.onpause = label;
audio.onended = () => {
  const last = order[index];
  if (++index === tracks.length) {
    order = shuffled();
    if (order[0] === last) [order[0], order[1]] = [order[1], order[0]];
    index = 0;
  }
  select(); play();
};
button.onclick = () => {
  if (audio.paused) play();
  else { enabled = false; audio.pause(); persist(); }
};
window.addEventListener('pagehide', persist);
if (enabled) play();

