import { contents, fetchIssue, source, validate } from './journal-feed.js';

const journal = document.querySelector('#journal');
const find = selector => journal.querySelector(selector);
const book = find('.book');
const categories = [...journal.querySelectorAll('[data-section]')];
const list = find('#entries');
const reader = find('#reader');
const pane = find('#entry-scroll');
const status = find('#journal-status');
const retry = find('#retry-journal');
const narrow = matchMedia('(max-width: 875px), (max-width: 1080px) and (max-height: 520px) and (pointer: coarse)');
const local = (en, cn) => document.documentElement.lang === 'zh-Hans' ? cn : en;
const day = () => new Date().toISOString().slice(0,10);
const number = n => String(n).padStart(2,'0');
const sectionNames = {
  recent: ['Recent','近期'], legacy: ['Legacy','大事记'], articles: ['Articles','文章']
};
let issue, today, category = 'updates', rows = [], opened = false;
const chosen = {};
const progress = new Map();

function trackReading() {
  const range = pane.scrollHeight - pane.clientHeight;
  if (range > 0 && !reader.hidden) progress.set(chosen[category],pane.scrollTop / range);
  pane.classList.toggle('more', range - pane.scrollTop > 2);
}

function node(tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

function updateView() {
  book.classList.toggle('reading', opened && narrow.matches);
  reader.hidden = !rows.length || (narrow.matches && !opened);
  const current = list.querySelector('[aria-current]');
  if (current) current.removeAttribute('aria-current');
  if (reader.hidden) return;
  const index = rows.findIndex(row => row.id === chosen[category]);
  const row = rows[index];
  list.querySelector('[data-id="' + row.id + '"]').setAttribute('aria-current','true');
  find('#entry-meta').textContent = local(...sectionNames[row.group]) + '   /   ' +
    (row.date || number(index + 1));
  const title = find('#entry-heading');
  const body = find('#entry-body');
  title.lang = body.lang = row.lang;
  title.textContent = row.title;
  body.replaceChildren(...row.body.split(/\r?\n\r?\n/).map(text => node('p', text)));
  if (/[?？]$/.test(body.firstChild.textContent)) body.firstChild.className = 'question';
  find('#folio').textContent = number(index + 1) + ' / ' + number(rows.length);
  find('#earlier').disabled = index === 0;
  find('#later').disabled = index === rows.length - 1;
  pane.scrollTop = (progress.get(row.id) || 0) * Math.max(0, pane.scrollHeight - pane.clientHeight);
  trackReading();
}

function showList() {
  if (!issue) return;
  // On small screens the index grows with the issue. Keep a lower anchor in view
  // if its first scroll finished before the bundled file arrived.
  const below = document.querySelector('#community');
  const before = below.getBoundingClientRect().top;
  const keepPosition = before <= innerHeight * .39 || scrollY + innerHeight >= document.documentElement.scrollHeight - 8;
  const top = list.scrollTop;
  const focusId = list.contains(document.activeElement) && document.activeElement.dataset.id;
  today = day();
  rows = contents(issue.entries, local(false,true), today)[category];
  list.replaceChildren();
  let group;
  for (const [index,row] of rows.entries()) {
    if (row.group !== group) {
      group = row.group;
      if (group !== 'articles') list.append(node('h3',local(...sectionNames[group])));
    }
    const button = node('button','',row.group);
    button.dataset.id = row.id;
    button.setAttribute('aria-controls','reader');
    const caption = node('span', row.title);
    caption.lang = row.lang;
    button.append(node('small',row.date || number(index + 1)), caption);
    list.append(button);
  }
  if (!rows.length) {
    opened = false;
    list.append(node('p',category === 'updates' ? local('No updates yet.','暂无更新。') :
      local('No articles yet.','暂无文章。')));
  }
  if (!rows.some(row => row.id === chosen[category])) chosen[category] = rows[0]?.id;
  categories.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.section === category)));
  updateView();
  list.scrollTop = top;
  if (focusId) list.querySelector('[data-id="' + focusId + '"]')?.focus({preventScroll:true});
  if (keepPosition)
    window.scrollBy({top:below.getBoundingClientRect().top - before, behavior:'instant'});
}

function read(id, fromList) {
  if (!id) return;
  chosen[category] = id;
  opened = true;
  updateView();
  const current = list.querySelector('[aria-current]');
  if (!narrow.matches && !fromList) {
    const item = current.getBoundingClientRect(), box = list.getBoundingClientRect();
    if (item.top < box.top) list.scrollTop += item.top - box.top;
    if (item.bottom > box.bottom) list.scrollTop += item.bottom - box.bottom;
  }
  if (fromList && (narrow.matches || pane.getBoundingClientRect().top < 72)) {
    book.scrollIntoView({block:'start',behavior:'instant'});
  }
  pane.focus({preventScroll:true});
}

function back() {
  opened = false;
  updateView();
  const selected = list.querySelector('[data-id="' + chosen[category] + '"]');
  selected?.focus({preventScroll:true});
  if (narrow.matches) book.scrollIntoView({block:'start',behavior:'instant'});
}

for (const button of categories) button.onclick = () => {
  if (button.dataset.section === category) return;
  category = button.dataset.section;
  opened = false;
  list.scrollTop = 0;
  showList();
};
list.onclick = event => {
  const item = event.target.closest('button[data-id]');
  if (item) read(item.dataset.id,true);
};
find('#return-list').onclick = back;
function turnPage(offset) {
  const index = rows.findIndex(row => row.id === chosen[category]);
  read(rows[index + offset]?.id);
}
find('#earlier').onclick = () => turnPage(-1);
find('#later').onclick = () => turnPage(1);
reader.onkeydown = event => {
  if (event.key === 'Escape') back();
  if (event.key === 'ArrowLeft') find('#earlier').click();
  if (event.key === 'ArrowRight') find('#later').click();
};
pane.onscroll = trackReading;
new ResizeObserver(trackReading).observe(pane);
narrow.addEventListener('change',showList);
// Rotation can move the reader off screen before the new layout settles.
let readingVisible = false;
new IntersectionObserver(([entry]) => {
  readingVisible = entry.intersectionRatio >= .5;
}, {threshold:.5}).observe(reader);
matchMedia('(orientation: landscape)').addEventListener('change',() => {
  if (opened && narrow.matches && readingVisible)
    book.scrollIntoView({block:'start',behavior:'instant'});
});
document.addEventListener('languagechange',() => { showList(); showStatus(); });

// The previous public issue predates the combined Updates tab and the new articles.
// While the lobby is still serving it, use the approved edition shipped with the site.
const previousRelease = '6b4800499377438cb0b5e673e5297cea';
const cacheKey = 'rr.journal.v1';
let bundled, offline = false, busy = false, visible = false, lastCheck = 0;
function showStatus() {
  status.textContent = offline ? (issue ? local('Showing saved journal.','正在显示已保存的手记。') :
    local('Journal unavailable.','手记暂时无法加载。')) : issue ? '' : local('Loading journal…','正在加载手记…');
  retry.hidden = !offline;
  retry.disabled = busy;
}

async function refresh(force = false) {
  if (busy || !force && (!visible || document.hidden || Date.now() - lastCheck < 60000)) return;
  lastCheck = Date.now();
  busy = true;
  showStatus();
  try {
    if (!issue && offline) await loadSaved();
    const next = await fetchIssue(source + '?minute=' + Math.floor(lastCheck / 60000), issue);
    if (next.revision !== previousRelease && next.revision !== issue?.revision) {
      issue = next;
      showList();
      try { localStorage.setItem(cacheKey, JSON.stringify({base:bundled?.revision,issue})); } catch {}
    }
    offline = !issue;
  } catch {
    offline = true;
  } finally {
    busy = false;
    if (issue && day() !== today) showList();
    showStatus();
  }
}

async function loadSaved() {
  try {
    bundled = await fetchIssue('/journal.json');
    issue = bundled;
  } catch { /* The public feed or a previously cached issue may still be available. */ }
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey));
    if (cached?.issue && (!bundled || cached.base === bundled.revision) &&
        cached.issue.revision !== previousRelease) issue = validate(cached.issue, bundled);
  } catch { /* Browser storage is optional. */ }
  if (issue) showList();
}

async function start() {
  await loadSaved();
  showStatus();
  retry.onclick = () => refresh(true);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) refresh();
  }).observe(journal);
  document.addEventListener('visibilitychange',() => refresh());
  setInterval(() => refresh(),60000);
}
start();
