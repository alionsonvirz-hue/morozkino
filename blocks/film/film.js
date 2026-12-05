(()=>{

const section = document.querySelector('.mk-film');
if (!section) return;
const video=section.querySelector('video'), start=section.querySelector('.start'), ticket=section.querySelector('.ticket'), statusLine=section.querySelector('.status');
const rail=section.querySelector('.rail'), track=section.querySelector('.track'), group=section.querySelector('.group'), toggle=section.querySelector('.toggle');
const copy=group.cloneNode(true);copy.setAttribute('aria-hidden','true');copy.querySelectorAll('button').forEach(button=>button.tabIndex=-1);track.append(copy);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = motion.matches, visible = false, hover = false, focus = false, pressed = false;
let groupWidth = group.getBoundingClientRect().width;
new ResizeObserver(() => { groupWidth = group.getBoundingClientRect().width; }).observe(group);
let frame = 0, previous = 0, carry = 0, cooldown = 0;

function canScroll() {
  return visible && !document.hidden && !paused && !hover && !focus && !pressed && video.paused;
}
function tick(time) {
  frame = 0;
  if (!canScroll()) return;
  const delta = previous ? Math.min(time - previous, 64) : 0;
  previous = time;
  if (time >= cooldown) {
    carry += delta * .019;
    const pixels = Math.floor(carry);
    if (pixels) {
      carry -= pixels;
      if (groupWidth) rail.scrollLeft = (rail.scrollLeft + pixels) % groupWidth;
    }
  }
  frame = requestAnimationFrame(tick);
}
function sync() {
  toggle.setAttribute('aria-pressed', String(paused));
  toggle.setAttribute('aria-label', paused ? 'Возобновить прокрутку' : 'Остановить прокрутку');
  if (canScroll()) {
    if (!frame) frame = requestAnimationFrame(tick);
  } else {
    cancelAnimationFrame(frame);
    frame = previous = 0;
  }
}
toggle.onclick = () => { paused = !paused; sync(); };
motion.addEventListener('change', () => { paused = motion.matches; sync(); });
rail.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { hover = true; sync(); } });
rail.addEventListener('pointerleave', () => { hover = false; sync(); });
rail.addEventListener('pointerdown', () => { pressed = true; sync(); });
function release() {
  if (!pressed) return;
  cooldown = performance.now() + 2400;
  pressed = false;
  sync();
}
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);
rail.addEventListener('wheel', () => { cooldown = performance.now() + 2400; }, {passive:true});
rail.addEventListener('focusin', () => { focus = true; sync(); });
rail.addEventListener('focusout', event => { focus = rail.contains(event.relatedTarget); sync(); });
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(rail);
document.addEventListener('visibilitychange', sync);
video.addEventListener('play', sync);
video.addEventListener('pause', sync);
sync();

new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) video.pause();
}).observe(video);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) video.pause();
});

let pendingTime=0;
video.addEventListener('loadedmetadata', () => {
  if (pendingTime) video.currentTime = pendingTime;
  if (Number.isFinite(video.duration)) {
    const total = Math.floor(video.duration);
    const duration = Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
    ticket.textContent = duration;
    start.setAttribute('aria-label', 'Посмотреть полный фильм, ' + duration);
  }
});
let playAttempt = 0;
function playAt(time) {
  const attempt = ++playAttempt;
  pendingTime = time;
  statusLine.textContent = '';
  if (!video.hasAttribute('src')) video.src = video.dataset.file;
  if (video.readyState >= 1) video.currentTime = time;
  video.controls = true;
  function showMovie() {
    if (playAttempt !== attempt || video.paused) return;
    start.hidden = true;
    ticket.hidden = true;
  }
  video.play().then(() => {
    if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(showMovie);
    else showMovie();
  }).catch(error => {
    if (playAttempt !== attempt || error.name === 'AbortError') return;
    start.hidden = false;
    ticket.hidden = false;
    if (error.name !== 'NotAllowedError') statusLine.textContent = 'Не удалось запустить фильм. Попробуйте ещё раз';
  });
}
start.onclick=()=>playAt(0);track.addEventListener('click',e=>{const btn=e.target.closest('button[data-time]');if(btn)playAt(Number(btn.dataset.time))});
video.addEventListener('ended',()=>{start.hidden=false;ticket.hidden=false;video.controls=false});

})();
