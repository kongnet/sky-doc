'use strict';
const $ = id => document.getElementById(id);
const icons = {
  down:'M6 9l6 6 6-6',
  rank:'M3 5l9 5 9-5M3 10l9 5 9-5M3 15l9 5 9-5',
  trophy:'M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-5 1h10',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  books:'M3 4h4v16H3zM10 4v16M13 5l4-1 4 15-4 1z',
  cap:'M2 9l10-5 10 5-10 5zM6 11.5V17q6 4 12 0v-5.5M22 9v7',
  chat:'M21 11.5a9 8.5 0 0 1-9 8.5q-2.5 0-4.6-1L3 20l1.2-4A9 8.5 0 1 1 21 11.5M8 11.5h.2m3.7 0h.2m3.7 0h.2',
  settings:'M10 2h4l.8 2.5 2 .9 2.6-1.1 2.2 3.6-2 2.1v4l2 2.1-2.2 3.6-2.6-1.1-2 .9L14 22h-4l-.8-2.5-2-.9-2.6 1.1-2.2-3.6 2-2.1v-4l-2-2.1 2.2-3.6 2.6 1.1 2-.9z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
  expand:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
  shrink:'M8 3v6H2m20 0h-6V3m0 18v-6h6M2 15h6v6',
  play:'M5 4Q5 2 7 3L21 11Q22.5 12 21 13L7 21Q5 22 5 20z',
  keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15.5h8',
  pause:'M6 4h3v16H6zM15 4h3v16h-3z',
  skip:'M5 5l11 7-11 7zM19 5v14',
  speed:'M3 18a10 10 0 1 1 18 0M12 14l5-6M11 14a1 1 0 1 0 2 0 1 1 0 0 0-2 0M5 13h1m6-7v1m6 6h1M7 8l.8.8',
  target:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 8-8m-3 3V4l3-2v3h3l-3 2z',
  flame:'M12 22C5 22 1 15 7 8c0 2 1 3 2 3 3-2 4-6 3-9 4 2 8 7 8 12 0 4-3 8-8 8z M12 22c-4-1-4-4 0-8 4 4 4 7 0 8z',
  check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7.5 12l3 3 6-6',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  volume:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  history:'M3 5v5h5M4 9a9 9 0 1 1 0 7M12 7v5l3 2',
  close:'M6 6l12 12M18 6 6 18'
};
function icon(name) {
  return '<svg class="icon" viewBox="0 0 24 24" fill="'+ (['play','pause'].includes(name)?'currentColor':'none') +'" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7" aria-hidden="true"><path d="'+ icons[name] +'"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(node => node.outerHTML=icon(node.dataset.icon));
const pad = n => String(n).padStart(2,'0');
const storeKey = 'starType.v1';
const decks = window.decks;
const tabs = [...document.querySelectorAll('[data-deck]')];
const panel = $('panel');
const entry = $('entry');
let saved;
try { saved = JSON.parse(localStorage.getItem(storeKey)); } catch {}
const state = saved || {
  deck:'cet4', books:{}, music:true, volume:45, speech:true, effects:true,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches
};
function save() {
  try { localStorage.setItem(storeKey,JSON.stringify(state)); } catch {}
}
let book, card, mode, position, clean, duration, remaining;
let musicStarted=false, noteTimer, wrongTimer, clock=performance.now();
function notify(text) {
  clearTimeout(noteTimer);
  $('toast').hidden=false;
  $('toast').textContent=text;
  noteTimer=setTimeout(()=>$('toast').hidden=true,2300);
}
function speak(text,queue=false) { sound.read(text,()=>notify('朗读不可用，请检查设备的英语语音包'),queue); }
function fx(type) { if (state.effects) sound.effect(type); }
function updateMusic() {
  const live = state.music && musicStarted && !document.hidden;
  sound.music(live ? state.volume / 100 : 0);
  $('music').setAttribute('aria-pressed',state.music);
  $('music').title = state.music ? '关闭背景音乐' : '开启背景音乐';
  $('music').classList.toggle('live',live && !!state.volume);
}
function speed(level) { return Math.min(30,5+level); }
function makeOrder(length, first) {
  const order = Array.from({length},(_,i)=>i);
  for(let i=length-1;i>+first;i--) {
    const j=+first + Math.floor(Math.random()*(i+1-first));
    [order[i],order[j]]=[order[j],order[i]];
  }
  return order;
}
function selectDeck(key) {
  $('toast').hidden=true;
  sound.stop();
  state.deck=key;
  book=state.books[key] ??= {
    level:1,progress:0,total:0,streak:0,keys:0,hits:0,history:[],
    order:makeOrder(decks[key].length,true),index:0
  };
  book.score??=0;
  tabs.forEach(tab=>tab.setAttribute('aria-pressed',tab.dataset.deck===key));
  nextCard();
  save();
}
function updateStats() {
  $('level').textContent='LEVEL '+pad(book.level);
  $('score').textContent=String(book.score).padStart(6,'0');
  $('rate').textContent=speed(book.level);
  $('streak').textContent=book.streak;
  $('total').textContent=book.total;
  $('accuracy').textContent=book.keys?Math.round(100*book.hits/book.keys):100;
  $('count').textContent=book.progress;
  $('steps').innerHTML=Array.from({length:10},(_,i)=>'<i class="'+(i<book.progress?'lit':'')+'"></i>').join('');
}
// The first entries in the unused part of the deck are the visible enemies.
// Moving a chosen entry to the front keeps the other lanes in their original order.
const field=$('field');
const meaningBanner=$('meaning');
let meaningUntil=0, meaningTop=0;
// Depth is the fraction of the descent between the top clearance and the shield.
const entryDepth=[.12,.045,0];
let fleet=[], target, fieldHeight, fieldWidth, fieldTop, sourceSize;
let time=0, intro=0, aimAngle=0;
function stackedLanes() {
  return innerWidth<620 || (state.deck==='spoken' && innerWidth<780);
}
function laneCount() {
  return state.deck==='spoken' || stackedLanes() ? 2 : 3;
}
function populate(reset) {
  if (reset) {
    impact.clear();
    field.replaceChildren();
    fleet=[];
    intro=state.motion?820:0;
  }
  const capacity=laneCount();
  const letters=new Set(fleet.map(f=>f.card[0][0]));
  while(fleet.length<capacity) {
    const at=book.index+fleet.length;
    let j=at;
    while (j<book.order.length && letters.has(decks[state.deck][book.order[j]][0][0])) j++;
    if (j===book.order.length) break;
    [book.order[j],book.order[at]]=[book.order[at],book.order[j]];
    const card=decks[state.deck][book.order[at]];
    letters.add(card[0][0]);
    const lane=[0,1,2].find(n=>!fleet.some(f=>f.lane===n));
    const el=document.createElement('div');
    el.className='enemy';
    el.dataset.model=['triad','fold','twist'][lane];
    el.innerHTML='<canvas class="contour" width="240" height="240" aria-hidden="true"></canvas><div class="label" lang="en"></div>';
    const label=el.lastElementChild;
    label.textContent=card[0];
    const depth=entryDepth[fleet.length];
    field.append(el);
    fleet.push({el,label,lane,card,depth,arrival:reset ? 0 : 300,seed:Math.random()*6});
  }
}
function lock(f) {
  if (target) {
    target.el.classList.remove('focus');
    target.label.removeAttribute('id');
    target.label.textContent=target.card[0];
  }
  target=f;
  target.arrival=0;
  target.el.classList.add('focus');
  target.label.id='word';
  card=target.card;
  position=0;
  drawWord();
}
function fit() {
  const stacked=stackedLanes();
  for(const f of fleet) {
    const label=f.label;
    const limit=fieldWidth*(stacked ? .86 : fleet.length===3 ? .275 : .41);
    label.style.fontSize='';
    if (label.offsetWidth>limit) {
      label.style.fontSize=Math.max(11,parseFloat(getComputedStyle(label).fontSize)*limit/label.offsetWidth*.99)+'px';
    }
    f.width=f.el.offsetWidth;
    f.height=f.el.offsetHeight;
    f.core=f.el.firstElementChild.offsetHeight*.45;
  }
}
function drawWord() {
  clearTimeout(wrongTimer);
  if (target.label.childElementCount===card[0].length) {
    for (const [i,letter] of [...target.label.children].entries()) {
      letter.classList.toggle('typed',i<position);
      letter.classList.toggle('cursor',i===position);
      letter.classList.remove('wrong');
    }
    return;
  }
  target.label.replaceChildren(...[...card[0]].map((char,i)=>{
    const letter=document.createElement('span');
    letter.textContent=char;
    if (char===' ') letter.className='space';
    if (i<position) letter.classList.add('typed');
    if (i===position) letter.classList.add('cursor');
    return letter;
  }));
  fit();
}
function setMode(value) {
  mode=value;
  const waiting=mode==='ready'||mode==='retry';
  document.body.classList.remove('danger');
  $('start').hidden=$('hint').hidden=!waiting;
  $('playing').hidden=mode!=='typing';
  clearMeaning();
  $('result').hidden=true;
  if (waiting) {
    $('start').innerHTML=icon('play')+(mode==='retry'?'重新拦截':'开始战斗');
    $('hint').innerHTML=icon('keyboard')+(mode==='retry'?'目标突破防线，键入单词重试':state.deck==='spoken'?'输入首字母锁定，词间按空格':'直接输入任一单词即可开火');
  }
}
function nextCard() {
  entry.value='';
  clean=true;
  populate(true);
  lock(fleet[0]);
  updateStats();
  setMode('ready');
}
function begin() {
  if (!['ready','retry'].includes(mode)) return;
  if (!musicStarted) { musicStarted=true; updateMusic(); }
  intro=0;
  setMode('typing');
  startDescent();
  entry.focus({preventScroll:true});
}
function startDescent() {
  clock=performance.now();
  duration=remaining=60000*card[0].split(' ').length/speed(book.level);
  for (const f of fleet) f.from=f.depth;
  moveFleet(0);
}
function moveFleet(dt) {
  time+=dt;
  intro=Math.max(0,intro-dt);
  const animated=state.motion;
  const stacked=stackedLanes();
  const safeTop=Math.min(fieldHeight*.43,sourceSize*1.22+13);
  // Short words can share the top row on phones. Long phrases need separate rows.
  const pair=stacked && fleet.length===2 && fleet[0].width+fleet[1].width+54<fieldWidth;
  const separate=stacked && fleet.length===2 && !pair;
  const stackedHeight=separate ? fleet[0].height+fleet[1].height+32 : 0;
  const range=fieldHeight-safeTop-7;
  const urgent=mode==='typing' && remaining<duration*.23;
  document.body.classList.toggle('danger',urgent);
  for (const [i,f] of fleet.entries()) {
    const wave=animated ? Math.sin(time*.0013+f.seed) : 0;
    if (mode==='typing') {
      const end=[1,stacked ? .48 : .59,.29][i];
      f.depth=f.from+(end-f.from)*(1-Math.max(0,remaining/duration));
    }
    const idle=mode==='ready'||mode==='retry';
    // Leave space for the upper target on narrow screens, even with long phrases.
    const extra=separate && i===0 ? Math.max(0,stackedHeight-safeTop-range*entryDepth[0]) : 0;
    const offset=extra*Math.max(0,(1-f.depth)/(1-entryDepth[0]));
    const x=pair ? [.26,.74][f.lane] : stacked ? [.61,.39][f.lane] : fleet.length===2 ? [.26,.74][f.lane] : [.50,.205,.795][f.lane];
    const drift=f.lane===0 && idle ? .009 : .022;
    f.x=Math.max(f.width/2+9,Math.min(fieldWidth-f.width/2-9,fieldWidth*(x+wave*drift)));
    if (pair) {
      const other=fleet[1-i];
      const split=(fieldWidth+(f.width-other.width)*(f.lane===0?1:-1))/2;
      f.x=f.lane===0 ? Math.min(f.x,split-f.width/2-10) : Math.max(f.x,split+f.width/2+10);
    }
    f.y=safeTop+range*f.depth+offset-f.height;
    // Side lanes clear the level meter and score at the top of the field.
    if (!stacked && f.lane!==0 && innerWidth>820) {
      const start=safeTop+range*entryDepth[i]-f.height;
      const padding=Math.max(0,Math.min(76,fieldHeight*.2)-start);
      f.y+=padding*(1-f.depth)/(1-entryDepth[i]);
    }
    if (idle) f.y+=wave*5-(intro/820)**3*fieldHeight*.8;
    f.arrival=Math.max(0,f.arrival-dt);
    if (animated && f!==target) f.y-=Math.min(72,safeTop*.52)*(f.arrival/300)**2;
    if (separate && i===1) f.y=Math.min(f.y,fleet[0].y-f.height-15);
    f.el.style.transform='translate3d('+Math.round(f.x-f.width/2)+'px,'+Math.round(f.y)+'px,0)';
    f.el.classList.toggle('breach',urgent && i===0);
    curves.render(f.el.firstElementChild,f.el.dataset.model,animated ? time : 0,
      animated && f===target ? position/card[0].length : 0);
  }
  if (!meaningBanner.hidden && (time>=meaningUntil || fleet.some(f=>fieldTop+f.y+f.height+22>=meaningTop))) {
    clearMeaning();
  }
  if (target && mode==='typing') {
    const dy=fieldHeight+sourceSize/2-target.y-target.core;
    aimAngle=Math.atan2(target.x-fieldWidth/2,dy)*.8;
  } else {
    aimAngle*=Math.exp(-dt/160);
  }
  curves.render($('source'),'source',animated ? time : 0);
  $('source').style.transform='translateX(-50%) rotate('+aimAngle+'rad)';
}
function advanceOrder() {
  const slot=fleet.indexOf(target);
  const [hit]=book.order.splice(book.index+slot,1);
  book.order.splice(book.index,0,hit);
  target.el.remove();
  fleet.splice(slot,1);
  target=null;
  if (++book.index>=book.order.length) {
    book.order=makeOrder(book.order.length,false);
    if (hit===book.order[0]) [book.order[0],book.order[1]]=[book.order[1],book.order[0]];
    book.index=0;
  }
  populate(false);
  if (fleet.length===2 && fleet.some(f=>f.lane===2)) fleet.forEach((f,i)=>f.lane=i);
  // Spread successive arrivals out even if the entire wave is typed in one frame.
  fleet.forEach((f,i)=>{ f.depth=entryDepth[i]; });
  clean=true;
  lock(fleet[0]);
  startDescent();
}
function clearMeaning() {
  meaningBanner.hidden=true;
  $('result').classList.remove('highlight');
}
function showMeaning(text) {
  clearMeaning();
  const translation=$('translation');
  translation.textContent=text;
  translation.classList.toggle('long',text.length>10);
  // Use the clear area above the shield, then keep the definition in the footer.
  meaningBanner.textContent=text;
  meaningBanner.classList.toggle('long',text.length>10);
  meaningBanner.hidden=false;
  const height=meaningBanner.offsetHeight;
  const shieldY=fieldTop+fieldHeight;
  const clearY=Math.max(...fleet.map(f=>fieldTop+f.y+f.height))+32;
  meaningTop=Math.max(clearY,shieldY-Math.max(fieldHeight*.25+height/2,height+20));
  if (meaningTop+height>shieldY-15) {
    clearMeaning();
    return;
  }
  meaningBanner.style.top=meaningTop+'px';
  meaningUntil=time+1800;
  $('result').classList.add('highlight');
  if (state.motion) meaningBanner.animate([{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:170});
}
function complete(skipped=false) {
  const [text,ipa,meaning]=card;
  book.history.unshift([book.order[book.index+fleet.indexOf(target)],skipped]);
  book.history.length=Math.min(book.history.length,80);
  book.streak=clean && !skipped ? book.streak+1 : 0;
  if (!skipped) {
    const points=100+Math.min(10,Math.max(0,book.streak-1))*10;
    book.score+=points;
    book.total++;
    if (++book.progress===10) {
      book.progress=0;
      book.level++;
      notify('升级到 LEVEL '+pad(book.level)+' · '+speed(book.level)+' WPM');
    }
    fx(book.progress?'win':'level');
    fire(points);
  }
  advanceOrder();
  updateStats();
  save();
  $('answer').textContent=text;
  $('ipa').textContent='/'+ipa+'/';
  const brief=meaning.replace(/\([a-z.&]+\)/gi,'');
  const cut=brief.slice(0,20).lastIndexOf('；');
  showMeaning(brief.length<=20 ? brief : cut>0 ? brief.slice(0,cut) : brief.slice(0,19)+'…');
  $('translation').title=meaning;
  $('result').hidden=false;
  if (state.speech) speak(text,true);
}
function type(char) {
  if (panel.open || (char===' ' && !position)) return;
  if (mode!=='typing') {
    if (char==='Backspace') return;
    begin();
  }
  if (char==='Backspace') {
    position=Math.max(0,position-1);
    drawWord();
    return;
  }
  if (!position) {
    const match=fleet.find(f=>f.card[0][0]===char.toLowerCase());
    if (match && target!==match) {
      const ratio=remaining/duration;
      lock(match);
      duration=60000*card[0].split(' ').length/speed(book.level);
      remaining=duration*ratio;
      moveFleet(0);
    }
  }
  book.keys++;
  if (char.toLowerCase()===card[0][position]) {
    book.hits++;
    position++;
    drawWord();
    if (position===card[0].length) return complete();
    fire(0);
    fx('hit');
  } else {
    clean=false;
    book.streak=0;
    fx('miss');
    const letter=target.label.children[position];
    letter.classList.add('wrong');
    if (state.motion) target.label.animate([{transform:'translateX(-5px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:160});
    clearTimeout(wrongTimer);
    wrongTimer=setTimeout(()=>letter.classList.remove('wrong'),270);
  }
  updateStats();
}
function tick(now) {
  const dt=Math.max(0,now-clock);
  clock=Math.max(clock,now);
  if (!panel.open && !document.hidden) {
    if (mode==='typing') {
      remaining-=dt;
      if (remaining<=0) {
        book.streak=0;
        nextCard();
        setMode('retry');
        fx('miss');
        save();
      }
    }
    moveFleet(dt);
    if (state.motion) paintStars(now);
    impact.paint(dt,meaningBanner.hidden ? h : meaningTop-13);
  }
  requestAnimationFrame(tick);
}
document.addEventListener('keydown',event=>{
  if (panel.open||event.metaKey||event.altKey||event.ctrlKey||event.isComposing) return;
  const key=event.key;
  if (key==='Escape') {
    event.preventDefault();
    if (mode==='typing') openPanel('pause');
    return;
  }
  if (event.target.closest('button') && (key==='Enter'||(key===' ' && mode!=='typing'))) return;
  if (key==='Enter') { event.preventDefault();begin();return; }
  if (key==='Backspace'||/^[A-Za-z ]$/.test(key)) {
    event.preventDefault();
    if(!event.repeat || key==='Backspace') type(key);
  }
});
entry.addEventListener('input',e=>{
  if (e.isComposing) return;
  const typed=entry.value;
  entry.value='';
  if (e.inputType==='insertFromPaste') return;
  if (e.inputType==='deleteContentBackward') type('Backspace');
  else if (/^[a-zA-Z ]+$/.test(typed)) for (const char of typed) type(char);
  else if (typed) notify('请切换到英文输入法');
});
$('space').onclick=e=>{
  if (!e.target.closest('button')) {begin();entry.focus({preventScroll:true});}
};
$('start').onclick=begin;
$('skip').onclick=()=>{if(mode==='typing') complete(true);};
$('repeat').onclick=()=>{
  speak($('answer').textContent);
  entry.focus({preventScroll:true});
};
tabs.forEach(tab=>tab.onclick=()=>{
  if (state.deck!==tab.dataset.deck) selectDeck(tab.dataset.deck);
  tab.blur();
});
$('music').onclick=()=>{
  musicStarted=true;
  state.music=!state.music;
  if (!state.volume && state.music) state.volume=45;
  updateMusic();
  save();
  $('music').blur();
};
$('fullscreen').onclick=async()=>{
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {notify('当前浏览器不支持全屏');}
};
document.addEventListener('fullscreenchange',()=>{
  $('fullscreen').innerHTML=icon(document.fullscreenElement?'shrink':'expand');
  $('fullscreen').title=document.fullscreenElement?'退出全屏':'全屏';
});
if (!document.fullscreenEnabled) $('fullscreen').hidden=true;

function openPanel(name) {
  if (panel.open) return;
  const content=$('content');
  $('heading').textContent={settings:'练习设置',levels:'选择关卡',history:'练习记录',pause:'已暂停'}[name];
  const label=tabs.find(tab=>tab.dataset.deck===state.deck).textContent;
  const summary=label+' · LEVEL '+pad(book.level)+' · '+speed(book.level)+' WPM';
  if (name==='pause') {
    content.innerHTML='<p>'+summary+'</p><p>本关已答对 '+book.progress+' / 10 题，当前连击 '+book.streak+'。</p><button class="gold" id="resume">'+icon('play')+'继续练习</button>';
    $('resume').onclick=()=>panel.close();
  }
  if (name==='settings') {
    const options=[['music','背景音乐'],['speech','自动朗读英语'],['effects','按键与答题音效'],['motion','星空与打击动效']];
    content.innerHTML=options.map(([key,title])=>'<label class="setting">'+title+'<input type="checkbox" data-option="'+key+'" '+(state[key]?'checked':'')+'></label>'+
      (key==='music'?'<label class="setting">音乐音量<input type="range" min="0" max="100" value="'+state.volume+'"></label>':'')).join('')+
      '<p>在目标抵达防线前拼完单词。输入任意目标的首字母锁定，退格删光可换目标。击碎后直接拼下一个单词，无需等待。词组之间按空格。击碎一个目标得 100 分，连续无误每次多加 10 分，单次最高 200 分。每答对 10 题升一级，目标速度每次增加 1 词/分钟，最高 30。按 Esc 暂停或继续。</p>';
    content.querySelectorAll('input').forEach(input=>input.oninput=()=>{
      const key=input.dataset.option;
      if (key) state[key]=input.checked;
      else {
        state.volume=Number(input.value);
        state.music=!!state.volume;
        content.querySelector('[data-option=music]').checked=state.music;
      }
      if (key==='music' && state.music && !state.volume) {
        state.volume=45;
        content.querySelector('[type=range]').value=45;
      }
      if (!key || key==='music') {musicStarted=true;updateMusic();}
      if (key==='speech' && !state.speech) sound.stop();
      if (key==='motion') resizeScene();
      save();
    });
  }
  if (name==='levels') {
    content.innerHTML='<p>'+label+' · '+decks[state.deck].length+' 条<br>每关 10 题。切换关卡将重置本关进度，保留累计记录。</p><div class="levelList"></div>';
    const levels=Array.from({length:25},(_,i)=>i+1);
    if(book.level>25) levels.push(book.level);
    for(const level of levels) {
      const button=document.createElement('button');
      button.innerHTML=pad(level)+'<small>'+speed(level)+' WPM</small>';
      if (level===book.level) button.setAttribute('aria-current','true');
      button.onclick=()=>{
        if (level!==book.level) {
          sound.stop();
          book.level=level;
          book.progress=book.streak=0;
          nextCard();
          save();
        }
        panel.close();
      };
      content.lastChild.append(button);
    }
  }
  if (name==='history') {
    content.innerHTML='<p>'+label+' · 累计答对 '+book.total+' 题<br>'+(book.history.length?'最近 '+book.history.length+' 条，点击可重听发音。':'还没有记录，完成第一题后就能在这里复习。')+'</p><div class="records"></div>';
    for (const [index,skipped] of book.history) {
      const [word,ipa,definition]=decks[state.deck][index];
      const button=document.createElement('button');
      button.className='record';
      button.innerHTML='<span><em></em><small></small></span>'+icon('volume');
      button.firstChild.prepend(word+' ');
      button.querySelector('em').textContent='/'+ipa+'/';
      button.querySelector('small').textContent=(skipped?'已跳过 · ':'')+definition;
      button.onclick=()=>speak(word);
      content.lastChild.append(button);
    }
  }
  impact.pause(true);
  panel.showModal();
}
for(const key of ['settings','levels','history','pause']) $(key).onclick=()=>openPanel(key);
$('close').onclick=()=>panel.close();
panel.onclick=event=>{
  if(event.target===panel) {
    const rect=panel.getBoundingClientRect();
    if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) panel.close();
  }
};
panel.onclose=()=>{
  impact.pause(false);
  clock=performance.now();
  if (mode==='typing') entry.focus({preventScroll:true});
};
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) {
    save();
    sound.stop();
    if (mode==='typing') openPanel('pause');
  }
  updateMusic();
});
window.addEventListener('blur',()=>{
  if (mode==='typing') openPanel('pause');
});
window.addEventListener('pagehide',save);

const canvas=$('stars'), ctx=canvas.getContext('2d');
let stars=[], meteors=[], w, h, nextMeteor=0, lastPaint=0;
function resizeScene() {
  clearMeaning();
  const scale=Math.min(2,devicePixelRatio);
  w=canvas.parentElement.clientWidth;
  h=canvas.parentElement.clientHeight;
  canvas.width=w*scale;canvas.height=h*scale;
  canvas.style.width=w+'px';canvas.style.height=h+'px';
  ctx.scale(scale,scale);
  impact.resize(w,h,scale);
  fieldHeight=field.clientHeight;
  fieldTop=field.offsetTop;
  fieldWidth=field.clientWidth;
  sourceSize=$('source').offsetHeight;
  stars=Array.from({length:Math.floor(w*h/4400)},()=>({
    x:Math.random()*w,y:Math.random()*h*.77,r:Math.random()*1.15+.2,t:Math.random()*30
    }));
  meteors=[];
  if (fleet.length>laneCount()) {
    // Keep the locked word and its partially typed letters during rotation.
    if (target===fleet[2]) {
      const j=book.index+1;
      [book.order[j],book.order[j+1]]=[book.order[j+1],book.order[j]];
      [fleet[1],fleet[2]]=[fleet[2],fleet[1]];
    }
    fleet.pop().el.remove();
    fleet.forEach((f,i)=>f.lane=i);
  }
  if (mode==='ready' && fleet.length<laneCount()) nextCard();
  fit();
  moveFleet(0);
  paintStars(0);
}
function fire(points) {
  if (!state.motion) return;
  const startX=w/2+Math.sin(aimAngle)*sourceSize*.46;
  const startY=fieldTop+fieldHeight+sourceSize*(.5-Math.cos(aimAngle)*.46);
  impact.fire(target,position,points,startX,startY,time*.00083);
}
function paintStars(now) {
  if (now && now-lastPaint<33) return;
  const dt=Math.min(now-lastPaint,60);
  lastPaint=now;
  ctx.clearRect(0,0,w,h);
  curves.horizon(ctx,w,fieldTop+fieldHeight,sourceSize,now);
  ctx.fillStyle='#fff5e3';
  for(const s of stars) {
    ctx.globalAlpha=.45+.44*Math.sin(now*.0017+s.t);
    ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();
  }
  if (now>nextMeteor) {
    meteors.push({x:w*(Math.random()<.5?.29:.95),y:Math.random()*.38*h,age:0});
    nextMeteor=now+3200+Math.random()*5000;
  }
  for (const m of meteors) {
    m.age+=dt;
    const x=m.x-m.age*.32,y=m.y+m.age*.19;
    const tail=ctx.createLinearGradient(x,y,x+120,y-71);
    tail.addColorStop(0,'#fff');tail.addColorStop(1,'#b5d5ff00');
    ctx.strokeStyle=tail;ctx.globalAlpha=Math.max(0,Math.sin(m.age/900*Math.PI));
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+120,y-71);ctx.stroke();
  }
  meteors=meteors.filter(m=>m.age<900);
  ctx.globalAlpha=1;
}
function resize() {
  const height=window.visualViewport?.height || innerHeight;
  document.documentElement.style.setProperty('--h',height+'px');
  document.body.classList.toggle('compact',height<570);
  resizeScene();
}
window.addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
selectDeck(state.deck);
resize();
updateMusic();
requestAnimationFrame(tick);
