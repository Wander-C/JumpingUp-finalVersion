const $=id=>document.getElementById(id);
// Keep achievement indices stable for existing saves.
const achievements=[
  '首次坠落','累计失败 100 次','镜流无伤 30 层','罗刹单局治疗 3 次',
  '连续落回起点 3 次','单局触发 3 次追捕','剩 1 心通关',
  '第 99 层坠落','首次通关','无尽 300 层'
];
const guide=`自动跳跃，左右可穿屏
移动　A / D、方向键或拖动
技能　Shift、空格或点按
暂停　Esc / P　　重试　R

镜流　落地恢复冲刺，连跳转魄
罗刹　满花开结界，留花可救坠

金晶挡伤，绿令降警戒
踩敌高跳，▲ 禁踩
警戒满时避开封锁线`;
let state='home',mode='story',char='jingliu',audioCtx,timer,last=0,acc=0,pointer=null;
let save={best:{},got:[],deaths:0,sound:true};
function storageError(){$('storage').textContent='浏览器存储不可用 · 仅本次有效'}
try{Object.assign(save,JSON.parse(localStorage.getItem('yueyu.1')||'{}'))}catch{storageError()}
function persist(){try{localStorage.setItem('yueyu.1',JSON.stringify(save))}catch{storageError()}}
function dateKey(){
  const d=new Date();
  return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
}
function key(){return mode==='daily'?'daily'+dateKey():mode}
function toast(s){
  clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,1800);
}
function unlock(i){
  if(save.got.includes(i))return;
  save.got.push(i);G.earned.push(achievements[i]);persist();
}
function sound(type){
  if(!save.sound||!window.AudioContext)return;
  if(!audioCtx){try{audioCtx=new AudioContext()}catch{return}}
  if(audioCtx.state==='suspended')audioCtx.resume();
  const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();
  const [a,b,d]={jump:[260,510,.075],dash:[1200,170,.17],hit:[150,35,.23],shield:[440,1080,.28]}[type];
  o.type=type==='hit'?'triangle':'sine';
  o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);
  g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+d);
}
function modal(title,body,actions){
  $('dialog').classList.remove('catalog');
  $('dialog').hidden=false;$('toast').hidden=true;
  document.querySelector('h2').textContent=title;
  const article=document.querySelector('article');
  article.textContent=body;article.scrollTop=0;
  $('actions').replaceChildren();
  actions.forEach(([s,fn],i)=>{
    const b=document.createElement('button');b.textContent=s;b.onclick=fn;
    if(!i)b.className='primary';$('actions').append(b);
  });
}
function menu(){
  state='home';$('home').hidden=false;$('dialog').hidden=$('hud').hidden=$('toast').hidden=true;
  init(char,mode,42);G.floorCount=56;drawBackground(.1);decor();
  for(const b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===mode);
  for(const b of document.querySelectorAll('[data-char]'))b.classList.toggle('active',b.dataset.char===char);
  const record=save.best[key()];
  const best=record?'最佳 '+record.n+' 层 · '+record.time+' 秒':'';
  $('rule').textContent=mode==='daily'?'♥♥ · 碎台增多 · 机巧鸟加倍'+(best?'\n'+best:''):best;
  $('tip').textContent='← → 或拖动移动　·　Shift 或点按技能';
  $('sound').textContent='音效 '+(save.sound?'开':'关');
  $('awards').textContent='成就 '+save.got.length+'/10';
}
function start(){
  sound('shield');
  init(char,mode,mode==='daily'?dateKey():Math.floor(Math.random()*4294967296));
  G.key=key();G.record=save.best[G.key]?.n||0;
  $('home').hidden=true;resume();
}
function resume(){
  pointer=null;G.keys={};G.pointerX=null;
  state='play';$('dialog').hidden=true;$('hud').hidden=false;
  last=performance.now();acc=0;hud();draw();
}
function pause(){
  if(state!=='play')return;
  state='pause';
  pauseMenu();
}
function pauseMenu(){
  modal('暂停',zones[zone()]+'　·　第 '+G.floorCount+' 层\n已用 '+(G.frame/60).toFixed(1)+' 秒　·　警戒 '+G.alert+'%',[
    ['继续',resume],['图鉴',()=>openAtlas()],['操作',()=>modal('操作',guide,[['继续',resume]])],['重新开始',start],['返回',menu]]);
}
function finish(reason){
  if(G.over)return;
  G.over=true;state='end';$('hud').hidden=true;
  const win=reason==='通关',n=G.floorCount,time=+(G.frame/60).toFixed(1),old=save.best[G.key];
  if(!old||n>old.n||n===old.n&&time<old.time)save.best[G.key]={n,time,char:G.char};
  if(win){unlock(8);if(G.hearts===1)unlock(6)}
  else{
    if(++save.deaths>=100)unlock(1);
    if(reason==='坠入深渊'){unlock(0);if(n===99)unlock(7)}
  }
  persist();sound(win?'shield':'hit');
  const stats=n+' 层　·　'+time+' 秒　·　最佳 '+save.best[G.key].n+' 层';
  modal(win?'通关':reason,stats+(G.earned.length?'\n新成就 +'+G.earned.length:''),[['重试　R',start],['返回',menu]]);
}
function hud(){
  const n=G.floorCount,j=G.char==='jingliu',sec=t=>Math.ceil(t/60)+'s';
  $('floor').textContent=n+(G.mode==='endless'?' 层':' / 100');
  $('zone').textContent=zones[zone()]+' · 余 '+(ends[zone()]-(n?((n-1)%100+1):0));
  $('life').textContent='♥'.repeat(G.hearts)+'♡'.repeat(3-G.hearts)+(G.shield?' ◈':'');
  $('meter').firstElementChild.style.width=G.alert+'%';
  $('alert').textContent=G.final?'最终封锁':G.chase?'追捕 '+sec(G.chase):'警戒 '+G.alert+'%';
  $('resource').textContent=(j?'朔望 ':'白花 ')+'◆'.repeat(G.stack)+'◇'.repeat(2-G.stack)+(G.power?' 转魄 '+sec(G.power):G.field?' 结界 '+sec(G.field):j?' 连跳 '+G.chain:G.rescue?(G.stack===2?' · 可救坠':' · 满花救坠'):' · 已救坠');
  $('skill').textContent=j?'月影':'结界';
  $('skill').disabled=!!(G.flight||G.hold||(j?!G.ready:G.stack<2||G.field));
}
function loop(t){
  if(state==='play'){
    const frame=G.frame;
    acc+=Math.max(0,Math.min(100,t-last));last=t;
    while(acc>=1000/60&&state==='play'){update();acc-=1000/60}
    if(frame!==G.frame){draw();if(state==='play')hud()}
  }
  requestAnimationFrame(loop);
}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;menu()};
for(const b of document.querySelectorAll('[data-char]'))b.onclick=()=>{char=b.dataset.char;menu()};
$('sound').onclick=()=>{save.sound=!save.sound;persist();menu();sound('jump')};
$('start').onclick=start;$('pause').onclick=pause;
$('guide').onclick=()=>modal('操作',guide,[['返回',menu]]);
$('atlas').onclick=()=>openAtlas();
$('awards').onclick=()=>modal('成就录',achievements.map((a,i)=>(save.got.includes(i)?'◆ ':'◇ ')+a).join('\n'),[['返回',menu]]);
$('skill').onpointerdown=e=>{e.preventDefault();if(state==='play')skill()};
$('skill').onclick=e=>{if(!e.detail&&state==='play')skill()};
function move(e){const r=cv.getBoundingClientRect();G.pointerX=clamp((e.clientX-r.left)*W/r.width,0,W)}
cv.onpointerdown=e=>{if(state==='play'&&pointer===null){pointer=e.pointerId;cv.setPointerCapture(pointer);move(e)}};
cv.onpointermove=e=>{if(pointer===e.pointerId)move(e)};
cv.onlostpointercapture=cv.onpointerup=cv.onpointercancel=e=>{if(e.pointerId===pointer){G.pointerX=null;pointer=null}};
function keyboard(e){
  const down=e.type==='keydown',k=e.code;
  if(down&&!e.repeat){
    if(k==='Escape'&&!$('dialog').hidden&&$('dialog').classList.contains('catalog'))return closeAtlas();
    if(k==='Escape'||k==='KeyP'){if(state==='pause')resume();else pause();return}
    if(k==='KeyR'&&state==='end')return start();
  }
  if(state!=='play')return;
  if(['ShiftLeft','ShiftRight','Space'].includes(k)){e.preventDefault();if(down&&!e.repeat)skill()}
  if(k==='KeyA'||k==='ArrowLeft')G.keys.left=down;
  if(k==='KeyD'||k==='ArrowRight')G.keys.right=down;
}
window.onkeydown=window.onkeyup=keyboard;window.onblur=pause;
document.onvisibilitychange=()=>{if(document.hidden)pause()};
menu();preloadAll();requestAnimationFrame(loop);

// Each page fits six entries. Opening the atlas never advances the simulation.
const atlasPages=[
  ['道具与机关',[
    ['机巧鸟','自动飞升 4 层，途中免受攻击。','#ffdf84','M4 17L18 21L24 16L30 21L44 17L34 30L27 29L24 36L21 29L14 30Z M21 23L24 26L27 23'],
    ['锁链','停留约 0.43 秒，选好方向后自动起跳。','#cbced9','M24 4a6 6 0 0 0-6 6v4a6 6 0 0 0 12 0v-4a6 6 0 0 0-6-6 M24 13v10 M24 17a6 6 0 0 0-6 6v3a6 6 0 0 0 12 0v-3a6 6 0 0 0-6-6 M24 25v10 M24 29a6 6 0 0 0-6 6v3a6 6 0 0 0 12 0v-3a6 6 0 0 0-6-6'],
    ['轮钥','前方 5 层的主平台向中央靠拢。','#ffc861','M9 24a15 15 0 1 0 30 0a15 15 0 1 0-30 0 M3 24H45 M24 4V44 M14 14L34 34 M14 34L34 14'],
    ['护盾','抵消一次伤害和击退，无法挡住封锁线。','#ffe19a','M7 24a17 17 0 1 0 34 0a17 17 0 1 0-34 0 M24 12L36 24L24 36L12 24Z'],
    ['通行令','警戒 −20，追捕期间无效。','#55efbd','M24 4L44 24L24 44L4 24Z M14 22L24 13L34 22 M21 21H26 M17 25H31L24 32 M21 30L26 35']
  ]],
  ['平台',[
    ['易碎台','踩一次就碎。转魄时踩下会变成冰台。','#ed917c','M4 18H22L18 24L24 26L19 32H4Z M28 18H44V32H25L30 25L24 23Z'],
    ['冰台','起跳后仍会滑行，提前减速或转向。','#8bdfff','M24 6V40 M9 15L39 31 M9 31L39 15 M18 10L24 16L30 10 M18 36L24 30L30 36'],
    ['火台','亮红预警，喷火时落地会受伤。','#ff9363','M5 40H43 M24 35C7 35 11 22 14 18L19 23Q26 15 22 5Q39 16 34 28Q31 35 24 35Z'],
    ['升降悬梯','上下移动，按平台落下时的位置瞄准。','#ffe594','M6 22H42V27H6Z M24 4V18 M17 11L24 4L31 11 M24 31V44 M17 37L24 44L31 37'],
    ['封印台','周期性消失。只剩「封」字时无法落脚。','#d6a5ff','M5 19H14V30H5Z M20 19H28V30H20Z M34 19H43V30H34Z M24 5L29 10L24 15L19 10Z'],
    ['巡逻平台','每 6 层出现。观察守卫位置再落脚。','#91d3bf','M3 14V32H45V14 M3 20H45 M12 20V32 M24 20V32 M36 20V32']
  ]],
  ['怪物',[
    '左右巡逻，接触会被撞开。可从上方踩踏。','预警后向你加速扑击，提前避开冲刺路线。',
    '红线预警后震地。跳离地面，禁止踩踏。'
  ].map((desc,i)=>[foes[i],desc])]
];
function closeAtlas(){
  if(state==='pause')pauseMenu();else menu();
}
function openAtlas(page=0){
  const actions=state==='pause'?[['继续',resume],['返回暂停',closeAtlas]]:[['返回',closeAtlas]];
  modal('图鉴','',actions);
  $('dialog').classList.add('catalog');
  const body=document.querySelector('article'),nav=document.createElement('nav');
  atlasPages.forEach(([name],i)=>{
    const b=document.createElement('button');
    b.textContent=name;b.classList.toggle('active',page===i);
    b.setAttribute('aria-pressed',String(page===i));
    b.onclick=()=>openAtlas(i);nav.append(b);
  });
  body.append(nav);
  atlasPages[page][1].forEach(([name,desc,color,path],i)=>{
    const row=document.createElement('div'),icon=document.createElement('div');
    row.className='entry';icon.className='icon';icon.setAttribute('aria-hidden','true');
    if(path){
      icon.style.color=color;
      icon.innerHTML='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>';
    }else{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=144;
      const g=canvas.getContext('2d');g.scale(2,2);
      const img=new Image();
      img.onload=()=>paintFoe(g,img,i,36,68);
      img.src=ASSETS['foe'+i];
      icon.append(canvas);
    }
    const copy=document.createElement('div'),nameTag=document.createElement('strong');
    nameTag.textContent=name;copy.append(nameTag,desc);row.append(icon,copy);body.append(row);
  });
}
