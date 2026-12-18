/* The marker rig uses the projection of VIP Glass' nine-second studio film.
   The pre-rendered section can run as a loop or stop at either end of a move. */
(() => {
  'use strict';
  const root = document.getElementById('inside');
  if (!root) return;
  const find = sel => root.querySelector(sel);
  const all = sel => Array.from(root.querySelectorAll(sel));
  const camera = find('.inside-camera');
  const film = find('#insideFilm');
  const pins = find('.inside-points');
  const spots = all('.inside-points button');
  const items = all('.inside-items button');
  const fold = find('#insideSwitch');
  const loop = find('#insideLoop');
  const overlay = all('.inside-lines g').map((group, i) => {
    const line = group.querySelector('line');
    const dot = group.querySelector('circle');
    spots[i].style.left = Number(line.getAttribute('x1')) / 16 + '%';
    spots[i].style.top = Number(line.getAttribute('y1')) / 9 + '%';
    return {group, line, dot};
  });
  const OPEN = 2.5; // Corresponds to the poster frame.
  const CLOSED = 8.95;
  const signal = () => window.resonance?.tap?.('pick');
  const rotate = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const smooth = v => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
  let mode = 'loop';
  let active = 0;
  let visible = false;
  let time = OPEN;
  let raf = 0;
  let failed = false;
  let pending = OPEN;
  let stopAt = null;
  let working = false;
  const still = () => document.body.classList.contains('still');
  function label(button, text) {
    button.setAttribute('aria-label', text);
    button.title = text;
  }
  function project(t) {
    time = t;
    const phase = t * Math.PI * 2 / 9;
    const spread = smooth((t - .43) / 1.5) - smooth((t - 7.71) / 1.23);
    const folded = spread < .48;
    if (camera.classList.contains('folded') !== folded) {
      if (folded && pins.contains(document.activeElement)) {
        items[Math.max(active, 0)].focus({preventScroll:true});
      }
      camera.classList.toggle('folded', folded);
      pins.inert = folded;
    }
    const targetClosed = stopAt === null ? folded : stopAt === CLOSED;
    if (fold.dataset.folded !== String(targetClosed)) {
      fold.dataset.folded = String(targetClosed);
      fold.querySelector('span').textContent = targetClosed ? 'Разобрать зеркало' : 'Собрать зеркало';
    }
    if (spread < .39) return;
    const sc = 1.012 - .127 * spread + .032 * Math.cos(phase * 2);
    const yaw = .056 + spread * (1.09 + .075 * Math.cos(phase * 2));
    const pitch = .027 + .061 * Math.sin(phase * 2);
    const roll = .002 + spread * (.182 + .074 * Math.sin(phase));
    overlay.forEach(({line, dot}, i) => {
      let x = 0, y = [-236, 232, -177][i], z = [22 + 293 * spread, 7, -15 - 293 * spread][i];
      [x, z] = rotate(x, z, yaw);
      [y, z] = rotate(y, z, pitch);
      [x, y] = rotate(x, y, roll);
      const k = sc / (1 - z * sc / 1750);
      x = 493 + 11 * Math.sin(phase) + x * k;
      y = 477 + 9 * Math.cos(phase) + y * k;
      line.setAttribute('x2', x);
      line.setAttribute('y2', y);
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
    });
  }
  function select(index) {
    active = index;
    items.forEach((item, i) => {
      const current = i === active;
      item.setAttribute('aria-expanded', current);
      item.nextElementSibling.setAttribute('aria-hidden', !current);
      spots[i].setAttribute('aria-pressed', current);
      overlay[i].group.classList.toggle('active', current);
    });
  }
  function seek(t) {
    project(t);
    if (film.readyState >= 1) {
      pending = null;
      film.currentTime = t;
    } else {
      pending = t;
    }
  }
  function paint() {
    raf = 0;
    if (!working || film.paused) return;
    const now = film.currentTime;
    if (stopAt !== null && (now >= stopAt || (stopAt === CLOSED && now < .4))) {
      const end = stopAt;
      stopAt = null;
      mode = 'hold';
      film.pause();
      if (Math.abs(end - now) > .05) seek(end);
      else project(now);
      sync();
      return;
    }
    if (time !== now && !film.seeking) project(now);
    raf = requestAnimationFrame(paint);
  }
  function controls() {
    const playing = mode !== 'hold' && !still();
    label(loop, playing ? 'Пауза анимации устройства' : 'Включить показ по кругу');
    loop.querySelector('use').setAttribute('href', playing ? '#i-pause' : '#i-play');
    loop.hidden = still();
  }
  function sync() {
    controls();
    const run = visible && !document.hidden && !still() && mode !== 'hold' && !failed && !document.querySelector('dialog[open]');
    if (run === working) return;
    working = run;
    if (!run) {
      film.pause();
      cancelAnimationFrame(raf);
      raf = 0;
      root.classList.remove('is-running');
      return;
    }
    film.play().catch(err => {
      if (err.name === 'AbortError' || !working) return;
      mode = 'hold';
      stopAt = null;
      sync();
    });
  }
  function move(end) {
    film.pause();
    working = false;
    cancelAnimationFrame(raf);
    raf = 0;
    stopAt = null;
    if (still()) {
      mode = 'hold';
      seek(end);
      sync();
      return;
    }
    const stage = Math.min(1, Math.max(0, Math.min((time - .43) / 1.5, (8.94 - time) / 1.23)));
    mode = 'move';
    stopAt = end;
    seek(end === OPEN ? .43 + 1.5 * stage : 8.94 - 1.23 * stage);
    sync();
  }
  function focusPart(i) {
    select(i);
    signal();
    if (i < 0 || failed) return;
    if (time < 1.93 || time > 7.71) {
      move(OPEN);
    } else {
      mode = 'hold';
      stopAt = null;
      project(time);
      sync();
    }
  }
  items.forEach((item, i) => {
    item.onclick = () => focusPart(i === active ? -1 : i);
    spots[i].onclick = () => focusPart(i);
  });
  fold.onclick = () => {
    signal();
    move(fold.dataset.folded === 'true' ? OPEN : CLOSED);
  };
  loop.onclick = () => {
    mode = mode === 'hold' ? 'loop' : 'hold';
    stopAt = null;
    project(time);
    sync();
  };
  film.addEventListener('loadedmetadata', () => { if (pending !== null) seek(pending); });
  film.addEventListener('playing', () => {
    if (!working) { film.pause(); return; }
    root.classList.add('is-running');
    if (!raf) raf = requestAnimationFrame(paint);
  });
  film.addEventListener('seeked', () => { if (!working) project(film.currentTime); });
  function fallback() {
    failed = true;
    find('.inside-controls').hidden = true;
    film.hidden = true;
    camera.style.background = 'url(media/inside.jpg) center/cover no-repeat';
    project(OPEN);
    sync();
  }
  film.addEventListener('error', fallback);
  select(0);
  project(OPEN);
  if (film.error) fallback();
  else if (film.readyState >= 1) seek(OPEN);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(root);
  new MutationObserver(sync).observe(document.body, {attributeFilter:['class']});
  const modalChanges = new MutationObserver(sync);
  document.querySelectorAll('dialog').forEach(el => modalChanges.observe(el, {attributeFilter:['open']}));
  document.addEventListener('visibilitychange', sync);
  // A background video must never steal motion when the user asks for stills.
  sync();
})();
