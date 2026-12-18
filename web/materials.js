import { config, labels, update } from './config.js';

const tints = ['clear','silver','bronze','graphite'];
const finishes = { frame:'Профиль', edge:'Кромка', light:'Подсветка' };
const captions = {
  tint: {
    clear:'Осветлённое стекло почти не даёт зеленоватого отлива. Выбирайте его, если важны точные оттенки кожи, ткани и стен.',
    silver:'Классическое светлое отражение. У такого зеркала по краю заметен лёгкий зеленоватый оттенок стекла.',
    bronze:'Тёплый медовый тон смягчает отражение. Хорошо сочетается с орехом, латунью и светлым камнем.',
    graphite:'Дымчатое зеркало приглушает яркие блики. Подойдёт для панно в гостиной или акцентной стены в прихожей.'
  },
  frame: {
    chrome:'Хром отражает цвета комнаты. На светлой стене тонкий профиль почти сливается с зеркалом.',
    gold:'Латунь даёт мягкий золотистый блик. Подберите её в тон смесителю, ручкам мебели или светильникам.',
    black:'Тёмный матовый профиль подчёркивает силуэт и особенно чётко читается на светлой стене.'
  },
  edge: {
    polish:'Шлифуем срез и полируем его до прозрачности. Вдоль полотна остаётся тонкая ровная линия.',
    bevel:'По периметру снимаем фаску. В скошенной грани отражается свет, и у зеркала появляется сверкающая окантовка.'
  },
  light: {
    none:'Без подсветки зеркало отражает только свет комнаты. Для этого варианта не нужна розетка за полотном.',
    warm:'Тёплый ореол смягчает свет вокруг зеркала. Сочетается с деревом и камнем в спальне или прихожей.',
    day:'Нейтральное свечение без выраженного жёлтого или голубого оттенка. Подходит для ванной и гардеробной.',
    cool:'Холодный свет подчёркивает силуэт. Попробуйте его с хромированным профилем и серой плиткой.'
  }
};
const contours = {
  wave:'M8 52C1 45 12 36 11 28C9 12 12 12 24 6C37-2 48 5 41 21C35 36 48 54 28 56C19 58 13 57 8 52Z',
  capsule:'M8 18A16 16 0 0 1 40 18V42A16 16 0 0 1 8 42Z',
  rect:'M7 3H41V57H7Z', round:'M2 30A22 22 0 1 1 46 30A22 22 0 1 1 2 30Z',
  arch:'M6 21A18 18 0 0 1 42 21V57H6Z'
};
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const icon = (cls='') => `<svg aria-hidden="true" class="${cls}"><use href="#i-arrow"/></svg>`;
const swatches = (type) => Object.keys(captions[type]).map(key => {
  const name = labels[type][key];
  return `<button type="button" class="mat-chip" data-${type}="${key}" aria-label="${name}">
    <i aria-hidden="true"></i><span>${type==='light'&&key==='none' ? 'Нет' : name}</span>
  </button>`;
}).join('');
const shot = (name,src) => `<video data-shot="${name}" preload="none" muted playsinline loop disablepictureinpicture
  poster="mat-media/${src}.jpg" src="mat-media/${src}.webm"></video>`;

function reveal(node) {
  if (!motion.matches) node.animate([
    {opacity:.22,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}
  ],{duration:380,easing:'cubic-bezier(.16,.76,.32,1)'});
}

function initSamples(root) {
  const stage = root.querySelector('.mat-deck');
  const film = stage.querySelector('video');
  const still = stage.querySelector('img');
  const desc = root.querySelector('.mat-tone-copy');
  const buttons = [...root.querySelectorAll('.mat-chip[data-tint]')];
  let selected = -1;
  let progress = tints.indexOf(config.tint), frame = 0, drag = null, seen = false;
  const wrap = n => (n%4 + 4)%4;

  // One continuous orbit. Frame 0 follows frame 143 when dragging past graphite.
  function seek() {
    if (film.seeking || film.error || film.readyState < 1 || motion.matches) return;
    const time = wrap(Math.round(progress*36)/36)*1.2 + .002;
    if (Math.abs(film.currentTime-time) > .016) film.currentTime = time;
    else film.style.opacity = '1';
  }
  function spin(target) {
    cancelAnimationFrame(frame);
    const start = progress;
    const delta = target - start;
    if (motion.matches || film.readyState < 2 || !seen || Math.abs(delta)<.002) {
      progress = target;
      seek();
      return;
    }
    const duration = Math.min(1150,310+475*Math.abs(delta));
    const begin = performance.now();
    function move(now) {
      const t = Math.max(0, Math.min(1, (now-begin)/duration));
      progress = start+delta*(t*t*(3-2*t));
      seek();
      if (t<1) frame = requestAnimationFrame(move);
      else progress = wrap(target);
    }
    frame = requestAnimationFrame(move);
  }
  function render() {
    const next = tints.indexOf(config.tint);
    if (selected === next) return;
    if (selected >= 0) reveal(desc);
    selected = next;
    desc.textContent = captions.tint[config.tint];
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    root.querySelector('.mat-count').textContent = '0'+(next+1)+' / 04';
    still.src = 'mat-media/mirror-'+next+'.jpg';
    still.alt = 'Образец зеркала, ' + labels.tint[config.tint];
    spin(next+Math.round((progress-next)/4)*4);
  }
  film.onloadeddata = film.onseeked = seek;
  film.onerror = () => {film.style.opacity='0'};
  motion.addEventListener('change',()=>{
    if (motion.matches) film.style.opacity='0';
    else if (seen && film.readyState < 1) {film.preload='auto';film.load()}
    spin(selected);
  });

  // Warm up the film near the section. Only a deliberate selection edits the order.
  new IntersectionObserver(([entry], observer)=>{
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (motion.matches) return;
    film.preload = 'auto';
    film.load();
  },{rootMargin:'700px 0px'}).observe(stage);
  new IntersectionObserver(([entry])=>{
    seen = entry.isIntersecting;
    if (!seen && !drag) spin(selected);
  }).observe(stage);
  buttons.forEach(b=>b.onclick=()=>update({tint:b.dataset.tint}));
  stage.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{
    update({tint:tints[wrap(selected+Number(b.dataset.step))]});
  });
  stage.addEventListener('pointerdown', e=>{
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button')) return;
    cancelAnimationFrame(frame);
    drag={id:e.pointerId,x:e.clientX,start:progress,width:stage.clientWidth};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e=>{
    if (e.pointerId!==drag?.id) return;
    progress = drag.start+(drag.x-e.clientX)/(.56*drag.width);
    seek();
  });
  function release(e) {
    if (e.pointerId!==drag?.id) return;
    const dx = (drag.x-e.clientX)/drag.width;
    const shift = Math.sign(dx)*Math.max(1, Math.round(Math.abs(dx)/.56));
    const target = e.type==='pointerup' && Math.abs(dx)>.055 ? wrap(selected+shift) : selected;
    drag=null;
    if (target===selected) spin(selected+Math.round((progress-selected)/4)*4);
    else update({tint:tints[target]});
  }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('lostpointercapture', release);
  window.addEventListener('mirrorchange',render);
  render();
}

function initFinish(root) {
  let tab = 'frame', last='', visible=false, paused=motion.matches;
  const tabs=[...root.querySelectorAll('[data-panel]')];
  const panels=[...root.querySelectorAll('.mat-choices')];
  const clip=root.querySelector('.mat-clip');
  const shots=[...clip.querySelectorAll('[data-shot]')];
  const toggle=clip.querySelector('.mat-play');
  const desc=root.querySelector('.mat-description');
  function sync() {
    const active=clip.querySelector('video.mat-on');
    toggle.hidden=!active || !!active.error;
    toggle.setAttribute('aria-label', paused ? 'Воспроизвести видео' : 'Приостановить видео');
    toggle.querySelector('use').setAttribute('href', paused ? '#i-play' : '#i-pause');
    for (const film of shots) {
      if (film.tagName!=='VIDEO') continue;
      if (active===film && visible && !document.hidden && !paused && !document.querySelector('dialog[open]')) {
        film.play().catch(error=>{
          if (error.name==='NotAllowedError' && active.classList.contains('mat-on')) {
            paused=true;sync();
          }
        });
      } else film.pause();
    }
  }
  function render() {
    root.querySelector('.mat-link-shape span').textContent = 'Форма «'+labels.shape[config.shape]+'»';
    root.querySelector('.mat-shape path').setAttribute('d',tab==='light' ? contours.round : contours[config.shape]);
    const key = config[tab];
    if (tab+key===last) return;
    const noFrame = tab==='frame' && key==='none';
    const sample = noFrame ? 'chrome' : key;
    tabs.forEach(b=>{
      const active=b.dataset.panel===tab;
      b.setAttribute('aria-selected',String(active));
      b.tabIndex=active?0:-1;
    });
    panels.forEach(panel=>{
      panel.hidden=panel.id!=='mat-'+tab;
      if (!panel.hidden) {
        panel.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[tab]===key)));
      }
    });
    clip.dataset.finish=sample;
    const shot=tab==='edge' ? sample : tab;
    shots.forEach(s=>s.classList.toggle('mat-on',s.dataset.shot===shot));
    desc.textContent=noFrame ? 'Сейчас зеркало без рамы. На видео показан хром. Выберите профиль, чтобы добавить его в проект.' : captions[tab][sample];
    clip.querySelector('.mat-id strong').textContent=labels[tab][sample];
    clip.querySelector('.mat-id small').textContent=({frame:'Образец профиля',edge:'Обработка кромки',light:'Свет в интерьере'})[tab];
    if (last && visible) {
      reveal(desc);
      reveal(clip.querySelector('.mat-id'));
      if (!motion.matches) clip.querySelector('.mat-shine').animate([
        {transform:'translateX(-100%)'},{transform:'translateX(100%)'}
      ],{duration:740,easing:'ease-out'});
    }
    last=tab+key;
    sync();
  }
  tabs.forEach((b,i)=>{
    b.onclick=()=>{tab=b.dataset.panel;render()};
    b.onkeydown=e=>{
      const ix={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key];
      if (ix===undefined) return;
      e.preventDefault();
      tabs[ix].focus();
      tabs[ix].click();
    };
  });
  for (const k in finishes) root.querySelectorAll(`.mat-chip[data-${k}]`).forEach(b=>{
    b.onclick=()=>update({[k]:b.dataset[k]});
  });
  toggle.onclick=()=>{paused=!paused;sync()};
  shots.forEach(s=>s.onerror=sync);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(clip);
  motion.addEventListener('change',()=>{paused=motion.matches;sync()});
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']});
  window.addEventListener('mirrorchange',render);
  render();
}

export function initMaterials() {
  const root = document.querySelector('#materials');
  root.setAttribute('aria-labelledby','mat-title');
  root.innerHTML=`
    <div class="mat-samples">
      <div class="mat-deck">
        <img loading="lazy" draggable="false" alt="">
        <video playsinline muted preload="none" src="mat-media/mirrors.mp4" disablepictureinpicture aria-hidden="true"></video>
        <div class="mat-nav">
          <button type="button" data-step="-1" aria-label="Предыдущий оттенок">${icon('mat-left')}</button>
          <button type="button" data-step="1" aria-label="Следующий оттенок">${icon()}</button>
        </div>
      </div>
      <div class="mat-palette">
        <div class="mat-eyebrow">Оттенки зеркала <svg viewBox="0 0 16 22" aria-hidden="true"><path fill="currentColor" stroke="none" d="M8 0Q8.5 10 16 11Q8.5 12 8 22Q7.5 12 0 11Q7.5 10 8 0Z"/></svg> <span class="mat-count"></span></div>
        <h2 id="mat-title">Материалы</h2>
        <div class="mat-tones" role="group" aria-label="Оттенок зеркала">${swatches('tint')}</div>
        <p class="mat-tone-copy" aria-live="polite"></p>
        <a href="#try" class="mat-apply">Примерить оттенок ${icon('ne')}</a>
      </div>
    </div>
    <div class="mat-finish" id="finish">
      <div class="mat-clip">
        <div aria-hidden="true" class="mat-film">
          ${shot('frame','edge')}${shot('polish','straight')}${shot('bevel','polish')}
          <div class="mat-room" data-shot="light"><img src="mat-media/backlight.webp" loading="lazy" alt=""></div>
        </div>
        <div class="mat-shine"></div>
        <div class="mat-id">
          <svg class="mat-shape" aria-hidden="true" viewBox="0 0 48 60"><path/></svg>
          <div><strong></strong><small></small></div>
        </div>
        <button type="button" class="mat-play"><svg aria-hidden="true"><use href="#i-pause"/></svg></button>
      </div>
      <div class="mat-select">
        <a class="mat-link-shape" href="#try"><span></span>${icon('mat-up')}</a>
        <h2>Последний <em class="pen">штрих</em></h2>
        <div role="tablist" aria-label="Отделка зеркала" class="mat-tabs">
          ${Object.entries(finishes).map(([k,label])=>`<button type="button" role="tab" data-panel="${k}" id="mat-tab-${k}" aria-controls="mat-${k}">${label}</button>`).join('')}
        </div>
        ${Object.keys(finishes).map(k=>`<div class="mat-choices" id="mat-${k}" role="tabpanel" aria-labelledby="mat-tab-${k}" hidden>${swatches(k)}</div>`).join('')}
        <p class="mat-description" aria-live="polite"></p>
        <div class="mat-actions"><a class="action primary" href="#try">Примерить зеркало ${icon('mat-up')}</a>
        <a class="mat-next" href="#quote">К расчёту ${icon('se')}</a></div>
      </div>
    </div>`;
  initSamples(root);
  initFinish(root);
}
