'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const translations = all('[data-zh]').map(node => [node, node.textContent]);
const labels = {
  '#copy': ['Copy link','复制官网链接'], '#toggle': ['Menu','菜单'],
  '#undo-btn': ['Undo','撤销'], '#reset-btn': ['Reset island','重置浮岛'],
  '#prev': ['Previous screenshot','上一张'], '#next': ['Next screenshot','下一张'],
  '#close': ['Close video','关闭视频'], '#menu': ['Main','主导航'],
  '#island': ['Island builder','浮岛建造'], '.palette': ['Building tools','建造工具'],
  '.down': ['About Random Realm','关于 Random Realm'], '.gallery': ['Gameplay screenshots','实机截图']
};
const shots = [
  ['sunset','Parkour at sunset','落日跑酷'],
  ['build','Building an elevated road','搭建高架路'],
  ['nexus','Outside Project Nexus','Project Nexus 门前'],
  ['snooker','A frame of snooker','斯诺克对局'],
  ['arena','In the arena','竞技场']
];
let shot = 0;
let pieces = 0;
let zh = /^zh\b/i.test(navigator.language);
try {
  const pref = localStorage.getItem('rr.language');
  if (pref) zh = pref === 'zh';
} catch { /* The page also works with browser storage disabled. */ }

function showShot(index) {
  shot = (index + shots.length) % shots.length;
  const item = shots[shot];
  const src = '/media/' + item[0] + '.jpg';
  if ($('#scene').getAttribute('src') !== src) $('#scene').src = src;
  $('.caption').textContent = $('#scene').alt = item[zh ? 2 : 1];
  $('.counter').textContent = String(shot + 1).padStart(2, '0') + ' / ' + String(shots.length).padStart(2,'0');
  all('.ticks i').forEach((el,i) => el.classList.toggle('here', i === shot));
}
function updateCount() {
  $('#count').textContent = zh ? '岛上有 ' + pieces + ' 件物品' : pieces + (pieces === 1 ? ' piece on the island' : ' pieces on the island');
}
function language() {
  document.documentElement.lang = zh ? 'zh-Hans' : 'en';
  document.title = zh ? 'Random Realm — 紫流星工作室' : 'Random Realm — Violet Meteor Studio';
  $('#language').lang = zh ? 'en' : 'zh-Hans';
  $('#language span').textContent = zh ? 'EN' : '中文';
  for (const [node,en] of translations) {
    if (zh) node.textContent = node.dataset.zh;
    else if (node === $('.story h2')) {
      const emphasis = document.createElement('em');
      emphasis.textContent = 'reshape.';
      node.replaceChildren('A world you can ', emphasis);
    } else node.textContent = en;
  }
  for (const [selector,options] of Object.entries(labels)) {
    const el = $(selector);
    const value = options[zh ? 1 : 0];
    el.setAttribute('aria-label', value);
    if (el.hasAttribute('title')) el.title = value;
  }
  showShot(shot);
  updateCount();
}
language();
$('#language').onclick = () => {
  zh = !zh;
  language();
  try { localStorage.setItem('rr.language', zh ? 'zh' : 'en'); } catch {}
};
$('#next').onclick = () => showShot(shot + 1);
$('#prev').onclick = () => showShot(shot - 1);
let tap = null;
$('#scene').addEventListener('touchstart', e => { tap = e.touches[0]; }, {passive:true});
$('#scene').addEventListener('touchend', e => {
  if (!tap) return;
  const end = e.changedTouches[0];
  const dx = end.clientX - tap.clientX;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(end.clientY - tap.clientY))
    showShot(shot + (dx < 0 ? 1 : -1));
  tap = null;
}, {passive:true});

const toggle = $('#toggle');
const menu = $('#menu');
function openNav(open) {
  toggle.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('open', open);
}
toggle.onclick = () => openNav(!menu.classList.contains('open'));
document.addEventListener('click', e => { if (!toggle.contains(e.target)) openNav(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { openNav(false); toggle.focus(); }
});
const links = all('#menu a');
const sections = links.slice(1).map(a => $(a.hash));
function followScroll() {
  let active = 0;
  sections.forEach((el,i) => { if (el.getBoundingClientRect().top <= innerHeight * .39) active = i + 1; });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 8) active = links.length - 1;
  if (links[active].hasAttribute('aria-current')) return;
  links.forEach((a,i) => i === active ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', followScroll, {passive:true});
addEventListener('resize', followScroll);
followScroll();

let noticeTimer;
$('#copy').onclick = async () => {
  const notice = $('#notice');
  const url = location.origin + location.pathname;
  try {
    await navigator.clipboard.writeText(url);
    notice.textContent = zh ? '官网链接已复制' : 'Link copied';
  } catch { notice.textContent = url; }
  notice.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 4500);
};

const film = $('#film');
const video = $('#video');
$('#trailer').onclick = () => {
  $('#film-error').hidden = true;
  film.showModal();
  if (!video.src || video.error) video.src = '/media/gameplay.mp4';
  video.play().catch(() => { if (video.error) $('#film-error').hidden = false; });
};
video.onerror = () => { $('#film-error').hidden = false; };
$('#close').onclick = () => film.close();
film.addEventListener('click', e => {
  const r = film.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) film.close();
});
film.onclose = () => { video.pause(); video.currentTime = 0; };

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  for (let i = 0; i < 21; i++) {
    const dot = document.createElement('i');
    dot.style.cssText = 'left:' + (73*i % 100) + '%;top:' + (15 + 43*i % 85) + '%;--size:' + (i%3+2) + 'px;animation-delay:-' + (i*.77) + 's';
    $('.motes').append(dot);
  }
}
const island = window.createIsland($('#island'), state => {
  pieces = state.placed;
  updateCount();
  $('#undo-btn').disabled = !state.canUndo;
  $('#reset-btn').disabled = !state.canUndo;
});
const palette = all('[data-piece]');
for (const btn of palette) btn.onclick = () => {
  island.select(btn.dataset.piece);
  palette.forEach(item => item.setAttribute('aria-pressed', String(item === btn)));
};
$('#undo-btn').onclick = () => island.undo();
$('#reset-btn').onclick = () => island.reset();
