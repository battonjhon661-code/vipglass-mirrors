import { config, labels, update } from './config.js';

const {shape:shapes,frame:frames} = labels;
const lights = { none:'Нет', warm:'Тёплая', day:'Нейтральная', cool:'Холодная' };
const rooms = [
  { title:'Ванная', wall:'room', reflection:'reflection', center:.41, span:2200, limit:.515 },
  { title:'Гостиная', wall:'lounge', reflection:'lounge-reflection', center:.46, span:2000, limit:.64 },
  { title:'Прихожая', wall:'hall', reflection:'hall-reflection', center:.44, span:1900, limit:.61 },
  { title:'Своё фото', reflection:'lounge-reflection', center:.50, span:2000, limit:.83 }
];
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const icons = {
  upload:'M4 13v5q0 2 2 2h12q2 0 2-2v-5M12 15V3m-5 5 5-5 5 5',
  save:'M4 15v4q0 1 1 1h14q1 0 1-1v-4M12 3v12m-5-5 5 5 5-5',
  center:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  photo:'M3 4H21V20H3ZM3 17l5-5 3 3 4-5 6 7M10 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  arrow:'M4 5l15 15M6 20h13V7',
  plus:'M4 12h16M12 4v16', minus:'M4 12h16',
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;

// All contours run clockwise from the top. Sampling them in millimetres keeps
// the arch and capsule ends circular even on very wide or tall mirrors.
function silhouette(shape, w, h) {
  if (shape === 'wave') return 'M493 24C653 0 752 152 691 324C642 462 608 487 647 646C702 871 487 973 271 976C85 979 -56 846 68 617C141 482 103 432 120 309C138 179 340 47 493 24Z';
  const r = shape === 'rect' ? Math.min(w,h)*.034 : Math.min(w,h)/2;
  const b = shape === 'arch' ? Math.min(w,h)*.015 : r;
  return `M${w/2} 0H${w-r}A${r} ${r} 0 0 1 ${w} ${r}V${h-b}A${b} ${b} 0 0 1 ${w-b} ${h}H${b}A${b} ${b} 0 0 1 0 ${h-b}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
}
function outline({shape, width, height}) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', silhouette(shape, width, height));
  const length = path.getTotalLength();
  const dots = Array.from({length:192}, (_,i) => path.getPointAtLength(length*i/192));
  const xs = dots.map(p=>p.x), ys = dots.map(p=>p.y);
  const x = Math.min(...xs), y = Math.min(...ys);
  const sx = width/(Math.max(...xs)-x), sy = height/(Math.max(...ys)-y);
  return dots.flatMap(p=>[(p.x-x)*sx-width/2, (p.y-y)*sy-height/2]);
}
function glyph(shape) {
  const w = shape === 'round' ? 1000 : shape === 'capsule' ? 560 : 738;
  return `<svg viewBox="0 0 ${w} 1000" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="${silhouette(shape,w,1000)}"/></svg>`;
}
function options(type, values) {
  return Object.entries(values).map(([id,name])=>{
    const visual = type === 'shape' ? glyph(id) : type === 'frame' ? '<i></i>' : '';
    return `<button data-${type}="${id}" aria-label="${name}" title="${name}">${visual}${type==='shape'?'':name}</button>`;
  }).join('');
}
function dimensions(id, title) {
  return `<label class="fit-dimension"><span>${title}</span>
    <div><input data-size="${id}" type="number" inputmode="numeric" min="300" max="2500" step="1" required>мм</div>
  </label>`;
}
const markup = `
  <div class="fit-intro">
    <h2 class="heading" id="fit-title">Примерочная</h2>
    <p>Передвигайте зеркало по стене. Загрузите фото своей комнаты, чтобы примерить его дома.</p>
  </div>
  <div class="fit-grid">
    <div class="fit-visual">
      <div class="fit-stage">
        <canvas tabindex="0" aria-label="Зеркало в интерьере. Перемещайте его мышью, пальцем или стрелками клавиатуры."></canvas>
        <div class="fit-top">
          <div class="fit-rooms fit-glass" role="group" aria-label="Помещение">
            ${rooms.slice(0,3).map((r,i)=>`<button data-room="${i}">${r.title}</button>`).join('')}
          <button data-room="3" hidden title="Моё фото" aria-label="Вернуться к моему фото">${icon('photo')}</button>
          </div>
          <button class="fit-upload fit-glass" aria-label="Загрузить своё фото">${icon('upload')}<span>Своё фото</span><small>Фото</small></button>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden>
        </div>
        <div class="fit-bottom">
          <button class="fit-center fit-glass" aria-label="Вернуть зеркало в центр и сбросить масштаб" title="По центру">${icon('center')}</button>
          <div class="fit-zoom fit-glass">
            <button aria-label="Уменьшить примерку" data-zoom="-10">${icon('minus')}</button>
            <output aria-label="Масштаб примерки"></output>
            <button aria-label="Увеличить примерку" data-zoom="10">${icon('plus')}</button>
          </div>
        </div>
      </div>
      <p class="fit-notice" role="status" hidden></p>
    </div>
    <div class="fit-panel">
      <div>
        <div class="fit-label"><h3>Форма</h3><span data-fit-name></span></div>
        <div class="fit-shapes" role="group" aria-label="Форма зеркала">${options('shape', shapes)}</div>
      </div>
      <div class="fit-sizes">${dimensions('width','Ширина')}${dimensions('height','Высота')}</div>
      <div>
        <div class="fit-label"><h3>Рама</h3></div>
        <div class="fit-frames" role="group" aria-label="Отделка рамы">${options('frame', frames)}</div>
      </div>
      <div>
        <div class="fit-label"><h3>Подсветка</h3></div>
        <div class="fit-lights" role="group" aria-label="Подсветка">${options('light', lights)}</div>
      </div>
      <div class="fit-actions">
        <a href="#quote">К расчёту ${icon('arrow')}</a>
        <button class="fit-save" title="Сохранить примерку как фото">${icon('save')} Сохранить</button>
      </div>
    </div>
  </div>
  <p class="fit-note">Масштаб и отражение условные. Точные размеры уточним при замере.</p>
`;

const images = new Map();
function source(name) {
  if (!images.has(name)) {
    const img = new Image();
    img.src = new URL('./fit-media/'+name+'.webp', import.meta.url);
    images.set(name, img);
  }
  return images.get(name);
}
function cover(ctx, img, w, h, mx=.5, my=.5, zoom=1) {
  const s = Math.max(w/img.width,h/img.height)*zoom;
  ctx.drawImage(img, (w-img.width*s)*mx, (h-img.height*s)*my, img.width*s, img.height*s);
}

const metal = {
  chrome:['#39404c','#a8b1c2','#ffffff','#b8bec9','#434756','#f7fcff','#ffffff','#8997a2','#353645','#d9e8ff','#ffffff'],
  gold:['#735030','#c59046','#fff4d8','#dfb67c','#854516','#ffdf94','#fffde0','#d3a665','#71491a','#ffca7e','#ffefd2'],
  black:['#13171d','#373b41','#89929c','#35383d','#131417','#38393e','#575a61','#15161c','#0c0d0e','#393c42','#585962']
};
const glow = {warm:'#ffbc70', day:'#fff9e6', cool:'#b2d8ff'};
const film = {clear:'#fffce604', silver:'#93b0c41c', bronze:'#b75b214f', graphite:'#1c202778'};

function gradient(ctx,w,h,colors,reverse=false) {
  const g = ctx.createLinearGradient(0,reverse?h:0,w,reverse?0:h);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}

// The same drawing routine is used for preview and export. Local controls
// are HTML and never get baked into the image.
function paint(ctx, {scene, glass, view, room, reflect, pose, wall, tilt}) {
  const {w,h,s} = scene;
  ctx.save();
  ctx.scale(s,s);
  ctx.beginPath();
  ctx.rect(0,0,w,h);
  ctx.clip();
  cover(ctx,wall,w,h);
  ctx.fillStyle = glass.light==='none' ? '#171a2008' : '#171a2025';
  ctx.fillRect(0,0,w,h);
  // Large formats initially fit the clear wall above the tap or console.
  const fitted = Math.min(h/room.span, h*room.limit/pose.height, w*.87/pose.width);
  const scale = Math.min(fitted*view.zoom/100, w*.95/pose.width, h*.94/pose.height);
  const mw = scale*pose.width, mh = scale*pose.height;
  const cx = clamp(w*view.x, mw/2, w-mw/2);
  const cy = clamp(h*view.y, mh/2, h-mh/2);
  ctx.translate(cx-mw/2, cy-mh/2);
  const path = new Path2D();
  for(let i=0; i<pose.points.length; i+=2) {
    const x = pose.points[i]*scale+mw/2, y = pose.points[i+1]*scale+mh/2;
    if (i===0) path.moveTo(x,y); else path.lineTo(x,y);
  }
  path.closePath();
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.fillStyle = '#36353c';
  const unit = clamp(Math.min(mw,mh)/250,.55,2.1);
  ctx.shadowOffsetY = 9*unit*s;
  ctx.shadowOffsetX = (room===rooms[1]?-5:5)*unit*s;
  ctx.shadowColor = '#201b19aa';
  ctx.shadowBlur = 17*unit*s;
  ctx.fill(path);
  ctx.shadowBlur = 5*unit*s;
  ctx.shadowOffsetY *= .46;
  ctx.fill(path);
  if (glow[glass.light]) {
    ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
    ctx.fillStyle = ctx.shadowColor = glow[glass.light];
    for (const spread of [75,38,18]) {
      ctx.shadowBlur = spread*unit*s;
      ctx.fill(path);
    }
    ctx.lineWidth = 7*unit;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.stroke(path);
  }
  ctx.restore();

  ctx.save();
  ctx.clip(path);
  // Moving the mirror changes the portion of the opposite wall in view.
  const pan = clamp(.5+(cx/w-.5)*.8+tilt*.1,0,1);
  cover(ctx, reflect, mw, mh, pan, cy/h, 1.18);
  ctx.fillStyle = film[glass.tint] || film.clear;
  ctx.fillRect(0,0,mw,mh);
  const sweep = pose.sweep || 0;
  const shift = mw*(tilt*.28+sweep*.55);
  const shine = ctx.createLinearGradient(-mw*.1+shift,0,mw*.94+shift,mh*.55);
  for (const [stop,alpha] of [[0,0],[.22,.05],[.45,.14],[.46,.03],[.77,0],[1,.09]]) {
    shine.addColorStop(stop,`rgba(230,242,255,${alpha*(1+sweep)})`);
  }
  ctx.fillStyle = shine;
  ctx.fillRect(0,0,mw,mh);
  const stroke = (px, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = px*unit;
    ctx.stroke(path);
  };
  if (glass.edge==='bevel') {
    const edge = glass.frame==='none'?17:24;
    stroke(edge+2,'#26293b55');
    stroke(edge+1,'#ffffffaa');
    stroke(edge,gradient(ctx,mw,mh,['#ffffffe6','#424965aa','#ffffff','#413c3f','#fcf8edd9','#48536ba1','#fffdf3aa']));
  }
  if (metal[glass.frame]) {
    const colors = metal[glass.frame];
    stroke(15,'#201e26ac');
    stroke(13, gradient(ctx,mw,mh,colors,true));
    stroke(10, '#161b25d6');
    stroke(8, gradient(ctx,mw,mh,colors));
    stroke(3, glass.frame==='black'?'#16181a':'#ffffff98');
  } else {
    stroke(3, '#222933b0');
    stroke(1.7, '#ecfaffc0');
  }
  ctx.restore();
  ctx.restore();
  return {x:cx,y:cy,mw,mh,w,h,path};
}

let capture;
export async function fittingPhoto() {
  if (!capture) throw new Error('Примерочная ещё не загружена.');
  return capture();
}

export function initFit() {
  const root = document.getElementById('try');
  if (!root || root.querySelector('.fit-grid')) return;
  root.innerHTML = markup;
  root.setAttribute('aria-labelledby','fit-title');
  const get = selector => root.querySelector(selector);
  const all = selector => root.querySelectorAll(selector);
  const canvas = get('canvas');
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let room = rooms[0], userPhoto, hit, drag, order = 0;
  let loaded, active = false, frameId = 0, tilt = 0, desiredTilt = 0;
  let view = { x:.5, y:room.center, zoom:100 };
  let target, current, previous, start, key;
  let messageTimer;

  function notice(message) {
    const note = get('.fit-notice');
    note.textContent = message;
    note.hidden = !message;
    clearTimeout(messageTimer);
    if(message) messageTimer = setTimeout(()=>notice(''),5500);
  }
  function queue() {
    if (active && loaded && !frameId) frameId = requestAnimationFrame(render);
  }
  function render(now) {
    frameId = 0;
    if (!active || !loaded) return;
    const t = reduce.matches ? 1 : clamp((now-start)/445,0,1);
    const mix = .5-.5*Math.cos(t*Math.PI);
    const lerp = (a,b)=>a+(b-a)*mix;
    current = t===1 ? target : {
      width:lerp(previous.width, target.width),
      height:lerp(previous.height, target.height),
      sweep:Math.sin(t*Math.PI),
      points:previous.points.map((a,i)=>lerp(a,target.points[i]))
    };
    tilt += (desiredTilt-tilt)*.22;
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    const s = Math.min(2,window.devicePixelRatio || 1,1800/Math.max(cw,ch));
    if(canvas.width!==Math.round(cw*s)) canvas.width = Math.round(cw*s);
    if(canvas.height!==Math.round(ch*s)) canvas.height = Math.round(ch*s);
    const {wall} = loaded;
    const fit = Math.min(cw/wall.width,ch/wall.height);
    const w = room===rooms[3] ? wall.width*fit : cw, h = room===rooms[3] ? wall.height*fit : ch;
    const left = (cw-w)/2, top = (ch-h)/2;
    ctx.fillStyle = '#e6e8ed';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.translate(left*s,top*s);
    hit = {...paint(ctx,{scene:{w,h,s},glass:config,room,pose:current,view,tilt,...loaded}),left,top};
    ctx.restore();
    if (t<1 || Math.abs(desiredTilt-tilt)>.005) queue();
  }
  async function loadScene(r) {
    const wall = r.wall ? source(r.wall) : userPhoto;
    const reflect = source(r.reflection);
    await Promise.all([wall.decode(),reflect.decode()]);
    return {wall,reflect};
  }
  function syncView() {
    get('output').textContent = view.zoom+'%';
    all('[data-zoom]').forEach(btn=>{
      const next = view.zoom+Number(btn.dataset.zoom);
      btn.disabled = next<40 || next>180;
    });
    queue();
  }
  function center() {
    view = { x:.5, y:room.center, zoom:100 };
    syncView();
  }
  async function chooseRoom(next) {
    const stamp = ++order;
    try {
      const scene = await loadScene(next);
      if (stamp!==order) return;
      room = next;
      loaded = scene;
      all('[data-room]').forEach(b=>b.setAttribute('aria-pressed',rooms[b.dataset.room]===room));
      get('[data-room="3"]').hidden = !userPhoto;
      const upload = get('.fit-upload');
      upload.querySelector('span').textContent = userPhoto ? 'Заменить фото' : 'Своё фото';
      upload.setAttribute('aria-label', userPhoto ? 'Заменить фото' : 'Загрузить своё фото');
      center();
      if (!reduce.matches) canvas.animate([{opacity:.64},{opacity:1}],{duration:420});
    } catch {
      if (stamp===order) notice('Не удалось открыть фотографию. Выберите другой файл.');
    }
  }

  function sync() {
    const {shape,width,height} = config;
    const next = [shape,width,height].join('-');
    if (key!==next) {
      key = next;
      target = {width,height,points:outline(config)};
      previous = current || target;
      start = performance.now()-(current?0:450);
    }
    for (const field of ['shape','frame','light']) {
      all(`[data-${field}]`).forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset[field]===config[field]));
    }
    get('[data-fit-name]').textContent = shapes[shape];
    get('.fit-dimension span').textContent = shape==='round' ? 'Диаметр' : 'Ширина';
    get('[data-size="height"]').closest('label').hidden = shape==='round';
    all('[data-size]').forEach(input=>{
      if (input!==document.activeElement) input.value = config[input.dataset.size];
    });
    queue();
  }
  all('[data-size]').forEach(input=>{
    input.addEventListener('input',()=>{
      if (input.validity.valid) update({[input.dataset.size]: input.valueAsNumber});
    });
    input.addEventListener('blur',()=>{
      if (!input.validity.valid) notice('Укажите целое число от 300 до 2500 мм. Оставили прежний размер.');
      input.value = config[input.dataset.size];
    });
    input.addEventListener('keydown',e=>{ if (e.key==='Enter') input.blur(); });
  });
  const sizes = new Map();
  all('[data-shape]').forEach(btn=>btn.onclick=()=>{
    const shape = btn.dataset.shape;
    if (shape===config.shape) return;
    sizes.set(config.shape, {width:config.width,height:config.height});
    const portrait = {width:config.width,height:Math.round(Math.min(2500,config.width*1.45))};
    const remembered = sizes.get(shape) || (config.shape==='round' ? portrait : {});
    update({shape,...remembered});
  });
  all('[data-light],[data-frame]').forEach(btn=>btn.onclick=()=>{
    const type = btn.dataset.light ? 'light' : 'frame';
    update({[type]:btn.dataset[type]});
  });
  all('[data-room]').forEach(btn=>btn.onclick=()=>chooseRoom(rooms[btn.dataset.room]));
  get('.fit-center').onclick = center;
  all('[data-zoom]').forEach(btn=>btn.onclick=()=>{
    view.zoom = clamp(view.zoom+Number(btn.dataset.zoom),40,180);
    syncView();
  });
  const file = get('input[type="file"]');
  get('.fit-upload').onclick = ()=>file.click();
  file.onchange = async ()=>{
    const item = file.files[0];
    file.value = '';
    if (!item) return;
    if (!/^image\/(jpeg|png|webp|avif)$/.test(item.type)) return notice('Выберите фото в формате JPG, PNG, WebP или AVIF.');
    if (item.size>25*1024*1024) return notice('Выберите фото размером до 25 МБ.');
    const stamp = ++order;
    const url = URL.createObjectURL(item);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (stamp!==order) return;
      userPhoto = img;
      await chooseRoom(rooms[3]);
    } catch {
      notice('Файл не открылся. Попробуйте другое фото.');
    } finally { URL.revokeObjectURL(url); }
  };

  function point(e) {
    const r = canvas.getBoundingClientRect();
    return { x:e.clientX-r.left-hit.left, y:e.clientY-r.top-hit.top };
  }
  function inside(p) {
    return ctx.isPointInPath(hit.path,p.x-hit.x+hit.mw/2,p.y-hit.y+hit.mh/2);
  }
  function move(x,y) {
    view.x = clamp(x,hit.mw/(2*hit.w),1-hit.mw/(2*hit.w));
    view.y = clamp(y,hit.mh/(2*hit.h),1-hit.mh/(2*hit.h));
    queue();
  }
  canvas.onpointerdown = e=>{
    if (!hit || !e.isPrimary || e.button!==0) return;
    const p = point(e);
    if (!inside(p)) return;
    drag = { id:e.pointerId, dx:p.x-hit.x, dy:p.y-hit.y };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  };
  canvas.onpointermove = e=>{
    if (!hit || !e.isPrimary) return;
    const p = point(e);
    if (drag?.id===e.pointerId) move((p.x-drag.dx)/hit.w,(p.y-drag.dy)/hit.h);
    else canvas.style.cursor = inside(p)?'grab':'default';
    if (!reduce.matches && e.pointerType==='mouse') {
      desiredTilt = clamp((p.x/hit.w-.5)*2,-1,1);
      queue();
    }
  };
  canvas.onpointerleave = ()=>{desiredTilt=0;queue();};
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e=>{
    if (drag?.id===e.pointerId) { drag=null; canvas.style.cursor='grab'; }
  };
  canvas.addEventListener('touchstart',e=>{
    if (hit && e.cancelable && e.touches.length===1 && inside(point(e.touches[0]))) e.preventDefault();
  },{passive:false});
  canvas.onkeydown = e=>{
    const d = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if (!d || !hit) return;
    e.preventDefault();
    move((hit.x+d[0]*8)/hit.w,(hit.y+d[1]*8)/hit.h);
  };

  capture = async ()=>{
    const selected = room;
    const camera = {...view}, glass={...config}, pose=target;
    const {wall,reflect} = loaded || await loadScene(selected);
    const aspect = selected===rooms[3] ? wall.width/wall.height : (canvas.clientWidth/canvas.clientHeight || 1.4);
    const out = document.createElement('canvas');
    out.width = Math.max(1,Math.round(2048*Math.min(aspect,1)));
    out.height = Math.max(1,Math.round(2048*Math.min(1/aspect,1)));
    const s = out.height/(hit?.h || 600);
    const scene = {w:out.width/s,h:out.height/s,s};
    paint(out.getContext('2d'), {scene,room:selected,glass,pose,view:camera,wall,reflect,tilt});
    const jpeg = await new Promise(resolve=>out.toBlob(resolve,'image/jpeg',.94));
    if (!jpeg) throw new Error('Не удалось сохранить примерку.');
    return new File([jpeg],`VIP-Glass-${glass.width}x${glass.height}.jpg`,{type:jpeg.type});
  };
  get('.fit-save').onclick = async function(){
    this.disabled = true;
    try {
      const image = await fittingPhoto();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(image);
      link.download = image.name;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    } catch { notice('Не удалось сохранить примерку. Попробуйте ещё раз.'); }
    finally { this.disabled=false; }
  };
  window.addEventListener('mirrorchange',sync);
  new ResizeObserver(queue).observe(canvas);
  new IntersectionObserver(([entry])=>{
    active = entry.isIntersecting;
    if (active && !loaded) chooseRoom(room);
    else queue();
  }, {rootMargin:'500px 0px'}).observe(canvas);
  sync();
  syncView();
}
