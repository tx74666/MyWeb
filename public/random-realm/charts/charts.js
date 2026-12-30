'use strict';

// 30 Dec 2026. These are independent forecast intervals, not AA results.
// A citation establishes that a model was disclosed, never its projected score.
const voyager = 'https://openai.com/index/voyager/';
const modelNotes = 'https://www.anthropic.com/news/piloting-a-speed-limit';
const forecasts = [
  ['OpenAI','GPT-7',78,85],
  ['Anthropic','Claude Model 9',74,82],
  ['OpenAI','GPT-Bel',72,80],
  ['OpenAI','Ada successor',70,77],
  ['Anthropic','Claude Model 8',69,74,modelNotes],
  ['Anthropic','Claude Model 7',68,73,modelNotes],
  ['Anthropic','Claude Fable Next',66,72],
  ['Google','Gemini 4 Krypton',64,73],
  ['OpenAI','GPT-Ada',63,71,voyager],
  ['Google','Gemini 4 Neon 2',61,70],
  ['OpenAI','Gacrux',63,69],
  ['xAI','Grok 3.6T',56,70]
].map(([company,name,low,high,url]) => ({
  company,name,low,high,url,kind:url?'documented':'scenario',score:(low+high)/2
}));

// This view follows the 29-model AA chart from 30 Dec 2026, including tie order.
const reference = [
  ['Anthropic','Claude Opus 5.6',65,'Max, Default Fallback'],
  ['Anthropic','Claude Fable 5.2',62,'Max, Default Fallback'],
  ['OpenAI','GPT-6.3 Astra',61,'Max'],
  ['Google','Gemini 4 Neon',59,'Xhigh'],
  ['Anthropic','Claude Sonnet 5.6',59,'Max, Default Fallback'],
  ['Google','Gemini 4 Carbon',55,'High'],
  ['Google','Gemini Helium',55,'Xhigh'],
  ['OpenAI','GPT-6.2 Sol',54,'Max'],
  ['OpenAI','GPT-6.1 Terra',47,'Max'],
  ['Meta','Muse Wonder Full',46,'Max',true],
  ['MiniMax','MiniMax-M4',43,'Max'],
  ['Moonshot AI','Kimi K3.1 Pro',43,'Max'],
  ['Meta','Muse Wonder',40,'Max'],
  ['DeepSeek','DeepSeek V4.1 Flash',40,'1214, Max'],
  ['Alibaba','Qwen4 Max',39,''],
  ['Meta','Muse Ember 1.1',37,'Max'],
  ['Z.ai','GLM-5.4',37,'Max'],
  ['Mistral','Mistral 5 Flash',37,'Max'],
  ['Amazon','Amazon Ergo',35,''],
  ['xAI','Grok 4.7',34,'Xhigh'],
  ['Anthropic','Claude Haiku 5.5',34,'Max'],
  ['Tencent','Tencent Hy4',32,''],
  ['Meta','Muse Glimmer 1.5',31,'Xhigh'],
  ['Thinking Machines','Inkling 2 Small',28,''],
  ['OpenAI','GPT-6 Luna',24,'Max'],
  ['Alibaba','Qwen4 35B A3B',24,'Xhigh'],
  ['Upstage','Solar Mini 4.5',23,''],
  ['Reflection','Beam 1.0',15,''],
  ['NVIDIA','Nemotron 3.5 Super VL',13,'']
];
function measured([company,name,score,setting,noApi=false]) {
  return {company,name,score,setting,noApi,low:score,high:score,kind:'measured'};
}
const results=reference.map(measured);
const extra=[
  ['Google','Gemini 4 Hydrogen',51,'Xhigh'],
  ['Moonshot AI','Kimi K3.2 Flash',44,'Max']
].map(measured);
const models=[...forecasts,...results,...extra];
const views={
  focus:[...forecasts.filter(m=>['Claude Model 9','GPT-Bel','Claude Model 8','GPT-Ada'].includes(m.name)),
    ...results.slice(0,23),...extra],
  results, forecast:forecasts, all:models
};
const brands={
  'Anthropic':['anthropic','#cb795b'], 'OpenAI':['openai','#212121'],
  'Google':['google','#34a853'], 'Meta':['meta','#0089ef'],
  'MiniMax':['minimax','#e13768'], 'Moonshot AI':['kimi','#0277fa'],
  'DeepSeek':['deepseek','#2246d9'], 'Alibaba':['qwen','#fb7614'],
  'Z.ai':['zai','#207bf1'], 'Mistral':['mistral','#ed3108'],
  'Amazon':['amazon','#fc9800'], 'xAI':['xai','#7669ce'],
  'Tencent':['tencent','#55aff1'], 'Thinking Machines':['thinkingmachines','#676767'],
  'Upstage':['upstage','#7859ed'], 'Reflection':['reflection','#195631'],
  'NVIDIA':['nvidia','#77ad00']
};
let point='score';
const $ = selector => document.querySelector(selector);
const viewport = $('#window');
const columns = $('#columns');
const company = $('#company');
const initialView=new URLSearchParams(location.search).get('view');
let mode = Object.hasOwn(views,initialView)?initialView:'focus';
let selected = mode==='focus'?'GPT-Ada':'', split = 'now';
let zh = /^zh\b/i.test(navigator.language);
try {
  const lang = localStorage.getItem('rr.language');
  if (lang) zh = lang==='zh';
} catch { /* Allow private browsing. */ }
const local = (en,cn) => zh ? cn : en;
const bilingual = Array.from(document.querySelectorAll('[data-zh]'), el => [el,el.textContent]);
function make(tag,content,cls) {
  const el = document.createElement(tag);
  if (content!==undefined) el.textContent=content;
  if (cls) el.className=cls;
  return el;
}
function toggle(selector,field,value) {
  for (const button of document.querySelectorAll(selector+' button'))
    button.setAttribute('aria-pressed',String(button.dataset[field]===value));
}
function label(model) {
  if (model.kind==='measured') return local('AA score','AA 实测');
  if (model.kind==='documented') return local('Independent forecast','独立预测');
  return local('Hypothetical scenario','假设情景');
}
const printed = m => m.low===m.high ? String(m.score) : m.low+'–'+m.high;
const modelName = m => zh && m.name==='Ada successor' ? 'Ada 后继模型' : m.name;

function selectModel(m) {
  selected=m.name;
  for (const b of columns.children) b.setAttribute('aria-pressed',String(b.dataset.name===selected));
  const detail=$('#detail');
  const identity=make('div');
  identity.append(make('strong',modelName(m)),make('small',m.company+' · '+label(m)));
  const value=make('strong',printed(m),'readout '+m.kind);
  const description=make('div');
  if (m.kind==='measured') {
    description.append(make('p',local('Published leaderboard score','榜单公布分数')+(m.setting?' · '+m.setting:'')),
      make('small',local('Artificial Analysis · 30 Dec 2026','Artificial Analysis · 2026 年 12 月 30 日')));
  } else {
    const position=$('#scenarios [aria-pressed=true]').textContent;
    description.append(make('p',position+' '+m[point]+local(' · AA reference ',' · 实测参考 ')+
      results[0].name.replaceAll(' ','\u00a0')+'\u00a0'+results[0].score));
    const note=make('small');
    if (m.url) {
      const link=make('a',local('Developer announcement ↗','机构公告 ↗'));
      link.href=m.url;
      link.target='_blank';
      link.rel='noopener';
      note.append(link,local(' · The range is our estimate, not an AA score.',' · 区间为主观估计，未获 AA 评分。'));
    } else {
      note.textContent=local('A possible model or codename. Both the label and the score are speculative.',
        '仅作情景推演，名称和分数均不代表正式发布。');
    }
    description.append(note);
  }
  detail.replaceChildren(identity,value,description);
}

function fitModels() {
  if (!viewport.clientWidth) return;
  hideTip();
  const min=parseFloat(getComputedStyle(columns).getPropertyValue('--min'));
  columns.style.setProperty('--page',Math.max(1,Math.floor(chartWidth()/min)));
  scrollInfo();
}
function chartWidth() {
  const style=getComputedStyle(viewport);
  return viewport.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
}
function scrollInfo() {
  if ($('#models').hidden || !viewport.clientWidth) return;
  const max=viewport.scrollWidth-viewport.clientWidth;
  $('.scroll-tools').hidden=max<2;
  if (max<2) {
    for (const b of columns.children) b.classList.remove('offpage');
    return;
  }
  const size=columns.firstElementChild.getBoundingClientRect().width;
  const first=Math.round(Math.max(0,Math.min(max,viewport.scrollLeft))/size)+1;
  const last=Math.min(columns.children.length,first+Math.round(chartWidth()/size)-1);
  Array.from(columns.children).forEach((b,i)=>b.classList.toggle('offpage',i+1<first||i+1>last));
  const active=Array.from(columns.children).findIndex(b=>b.dataset.name===selected)+1;
  if (active<first || active>last) {
    const name=columns.children[first-1].dataset.name;
    selectModel(models.find(m=>m.name===name));
  }
  $('#count').textContent=first+'–'+last+' / '+columns.children.length;
  $('#prev').disabled=viewport.scrollLeft<1;
  $('#next').disabled=viewport.scrollLeft>=max-1;
}
function axisName(m) {
  // Two short lines under the logo, with the full setting in the detail view.
  const name=modelName(m);
  const setting=m.setting?.split(', ')[0].toLowerCase();
  if (name==='DeepSeek V4.1 Flash') return 'DeepSeek\nV4.1 Flash (max)';
  if (name==='Nemotron 3.5 Super VL') return 'Nemotron\n3.5 Super VL';
  if (name==='Qwen4 35B A3B') return 'Qwen4 35B\nA3B (xhigh)';
  const title=setting?name+' ('+setting+')':name;
  const words=title.split(' ');
  if (title.length<=13 || words.length<2) return title;
  const lines=words.slice(1).map((_,i)=>[words.slice(0,i+1).join(' '),words.slice(i+1).join(' ')]);
  const width=pair=>Math.max(...pair.map(s=>s.length));
  return lines.sort((a,b)=>width(a)-width(b))[0].join('\n');
}

function brandMark(id) {
  if (id==='amazon'||id==='thinkingmachines')
    return make('span',id==='amazon'?'amazon':'THINKING\nMACHINES','mark '+id);
  const img=make('img',undefined,'mark '+id);
  img.src='providers/'+id+'.svg';
  img.alt='';
  return img;
}
const tip=$('#tooltip');
function hideTip(){tip.hidden=true}
function showTip(b,m) {
  const rect=b.querySelector('.fill').getBoundingClientRect();
  tip.replaceChildren(make('strong',modelName(m)),make('span',m.company+' · '+label(m)),
    make('span',printed(m)+(m.setting?' · '+m.setting:'')));
  tip.hidden=false;
  tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,rect.left+(rect.width-tip.offsetWidth)/2))+'px';
  tip.style.top=(rect.top>tip.offsetHeight+18?rect.top-tip.offsetHeight-10:rect.top+24)+'px';
}
document.addEventListener('keydown',e=>{if (e.key==='Escape') hideTip()});
document.addEventListener('pointerdown',e=>{if (!columns.contains(e.target)) hideTip()});
window.addEventListener('scroll',hideTip,{passive:true});
viewport.addEventListener('scroll',hideTip,{passive:true});

function column(m) {
  const [id,color]=brands[m.company];
  const b=make('button',undefined,'column '+m.kind);
  b.dataset.name=m.name;
  b.style.setProperty('--brand',color);
  b.setAttribute('aria-label',[modelName(m),m.company,label(m),printed(m)].join(', '));
  const fill=make('span',undefined,m.noApi?'fill checked':'fill');
  fill.append(make('b'));
  b.append(fill,brandMark(id),make('span',axisName(m),'model-name'));
  b.onpointerenter=e=>{if (e.pointerType==='mouse') showTip(b,m)};
  b.onpointerleave=hideTip;
  b.onfocus=()=>{if (b.matches(':focus-visible')) showTip(b,m)};
  b.onblur=hideTip;
  b.onclick=()=>{selectModel(m);showTip(b,m)};
  return b;
}

function rankColumns(animate=false) {
  hideTip();
  toggle('#scenarios','point',point);
  const nodes=Array.from(columns.children);
  const motion=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const positions=new Map();
  if (motion) {
    for(const b of nodes) positions.set(b,b.querySelector('.fill').getBoundingClientRect());
  }
  columns.classList.toggle('resorting',animate);
  const scale=mode==='results'?80:90;
  const value=b=>models.find(m=>m.name===b.dataset.name)[point];
  nodes.sort((a,b)=>value(b)-value(a));
  for(const b of nodes){
    const n=value(b);
    b.style.setProperty('--height',n/scale*100+'%');
    b.querySelector('b').textContent=String(n);
    columns.append(b);
  }
  if(motion) {
    for (const b of nodes) {
      const fill=b.querySelector('.fill');
      const start=positions.get(b), end=fill.getBoundingClientRect();
      const dx=start.left-end.left;
      const timing={duration:420,easing:'cubic-bezier(.18,.8,.3,1)'};
      if (dx) b.animate([{transform:'translateX('+dx+'px)'},{transform:'none'}],timing);
      if (start.height!==end.height)
        fill.animate([{height:start.height+'px'},{height:end.height+'px'}],timing);
    }
  }
  if (animate) {
    selectModel(models.find(m=>m.name===selected));
    scrollInfo();
  }
}
function drawModels(reset=false) {
  toggle('#views','view',mode);
  const prev=reset?'':company.value;
  const pool=views[mode];
  company.replaceChildren(new Option(local('All developers','全部机构'),''));
  for(const name of [...new Set(pool.map(m=>m.company))].sort()) company.add(new Option(name,name));
  company.value=prev;
  const visible=pool.filter(m=>!prev||m.company===prev);
  const hasForecast=visible.some(m=>m.kind!=='measured');
  $('#forecast-key').hidden=$('#scenarios').hidden=!hasForecast;
  $('#private-key').hidden=!visible.some(m=>m.noApi);
  $('.chart-tools').hidden=!hasForecast&&$('#private-key').hidden;
  const old=viewport.scrollLeft;
  columns.replaceChildren(...visible.map(column));
  columns.style.setProperty('--size',visible.length);
  rankColumns();
  const active=visible.find(m=>m.name===selected)||visible.find(m=>m.name===columns.firstChild.dataset.name);
  selectModel(active);
  fitModels();
  viewport.scrollLeft=reset?0:old;
  scrollInfo();
}
$('#scenarios').onclick=e=>{
  if (!e.target.dataset.point || e.target.dataset.point===point) return;
  point=e.target.dataset.point;
  rankColumns(true);
};
$('#views').onclick=e=>{
  if (!e.target.dataset.view || mode===e.target.dataset.view) return;
  mode=e.target.dataset.view;
  if(location.protocol!=='file:') {
    const url=new URL(location.href);
    if (mode==='focus') url.searchParams.delete('view');
    else url.searchParams.set('view',mode);
    history.replaceState(null,'',url);
  }
  selected=mode==='focus'?'GPT-Ada':'';
  drawModels(true);
};
company.onchange=()=>{selected='';viewport.scrollLeft=0;drawModels()};
viewport.onscroll=scrollInfo;
new ResizeObserver(fitModels).observe(viewport);
for (const [id,step] of [['#prev',-1],['#next',1]]) {
  $(id).onclick=()=>viewport.scrollBy({left:step*chartWidth(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}

// The current 1% is a group estimate. Only the proposal assigns shares to roles.
const roles = [
  {id:'cosha',name:'Randy',cn:'Randy',share:40},
  {id:'code',name:'Engineering',cn:'程序',share:20},
  {id:'art',name:'Art',cn:'美术',share:20},
  {id:'sound',name:'Audio',cn:'音频',share:10},
  {id:'play',name:'Playtesting',cn:'试玩反馈',share:10}
];
const current = [{...roles[0],share:99},{id:'others',name:'Rest of team',cn:'其他成员合计',share:1}];
function drawTeam() {
  const goal=split==='goal';
  toggle('#splits','split',split);
  const cast=$('#cast');
  cast.className=split;
  cast.replaceChildren();
  const shares=$('#shares');
  shares.replaceChildren();
  for (const role of goal?roles:current) {
    const card=make('div',undefined,'person '+role.id);
    const group=make('div',undefined,'portraits');
    for (const face of role.id==='others'?roles.slice(1):[role]) {
      const avatar=make('img');
      avatar.src=face.id+'.webp';
      avatar.alt=face.id==='cosha'?'COSHA':'';
      group.append(avatar);
    }
    const name=make('span',local(role.name,role.cn),'role');
    if(role.id==='cosha') name.append(make('small','COSHA'));
    card.append(group,name,make('strong',role.share+'%'));
    cast.append(card);
    const segment=make('span',undefined,role.id);
    segment.style.width=role.share+'%';
    shares.append(segment);
  }
  const diff=current[0].share-roles[0].share;
  $('#comparison').replaceChildren(
    make('strong',goal?'40%':'99%'),
    make('p',goal?local('Randy would cover '+diff+' percentage points less of the work. The remaining 60% is split across four proposed roles.',
      'Randy 的工作量占比下降 '+diff+' 个百分点，其余 60% 暂分给四个岗位。'):
      local('Randy currently handles nearly all the work. The other 1% is a combined estimate for everyone else.',
      '目前绝大部分工作由 Randy 承担。剩余 1% 是其他成员的合计估计。'))
  );
}
$('#splits').onclick=e=>{
  if (!e.target.dataset.split || e.target.dataset.split===split) return;
  split=e.target.dataset.split;
  drawTeam();
};
function route() {
  hideTip();
  const isTeam=location.hash==='#team';
  $('#models').hidden=isTeam;
  $('#team').hidden=!isTeam;
  for(const link of document.querySelectorAll('nav a')) {
    if (link.hash===(isTeam?'#team':'#models')) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  document.title=(isTeam?local('Team workload','团队分工'):local('AI forecasts','模型预测'))+' · RR Portal';
  if(isTeam) drawTeam();
  else drawModels();
}
function language() {
  document.documentElement.lang=local('en','zh-Hans');
  $('#language').textContent=local('中文','EN');
  $('#language').lang=local('zh-Hans','en');
  $('#prev').setAttribute('aria-label',local('Previous columns','上一组'));
  $('#next').setAttribute('aria-label',local('Next columns','下一组'));
  bilingual.forEach(([node,en])=>node.textContent=local(en,node.dataset.zh));
  route();
}
$('#language').onclick=()=>{
  zh=!zh;
  try {localStorage.setItem('rr.language',zh?'zh':'en')} catch { /* Optional. */ }
  language();
};
addEventListener('hashchange',()=>{route();window.scrollTo(0,0)});
language();
