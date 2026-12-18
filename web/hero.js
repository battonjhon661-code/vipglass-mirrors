import {makePrism} from './lens.js';
import {config, update, labels, defaults} from './config.js';

const $=s=>document.querySelector(s), hero=$('#top'), stage=$('.studio'), canvas=$('#prism'), still=$('.static-render img');
const lake=$('#water'), grip=$('#drag'), pause=$('#pause');
const picks=[...document.querySelectorAll('.form-buttons button')], shapes=picks.map(el=>el.dataset.form);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(v,h));
const fade=t=>{t=clamp(t);return t*t*(3-2*t)};
let current=Math.max(0,shapes.indexOf(config.shape)), device=null, active=false, paused=reduce.matches;
let mode=picks.map((_,i)=>+(i===current)), from=mode, phase=1, direction=1, time=0, last=0;
let mx=0,my=0,tx=0,ty=0,turn=0,rotation=0,hold=null,suppress=false,raf=0,position=0;
function choose(i,apply=true){
  i=(i+picks.length)%picks.length;
  if(current!==i){
    from=[...mode];direction=(i-current+3)%3===1?1:-1;phase=reduce.matches?1:0;
    current=i;
    still.src='media/prism-'+i+'.webp';
    if(!device&&!reduce.matches)still.animate([{opacity:.55,transform:'rotateY(-38deg)'},{opacity:1,transform:'none'}],{duration:420});
  }
  picks.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  $('#form-name').textContent=labels.shape[shapes[i]];
  $('#sequence b').textContent='0'+(i+1);
  $('#sequence').style.setProperty('--pos',i);
  if(apply){
    const shape=shapes[i],height=shape==='round'?config.width:(config.shape==='round'?Math.round(config.width*1.35):config.height);
    update({shape,height,kind:defaults.kind,example:''});
  }
  sync();
}
picks.forEach((p,i)=>p.onclick=()=>choose(i));
$('#prev').onclick=()=>choose(current-1);
$('#next').onclick=()=>choose(current+1);
window.addEventListener('mirrorchange',()=>{
  const i=shapes.indexOf(config.shape);
  if(i>=0&&i!==current)choose(i,false);
});
for (const el of [canvas,grip,still.parentElement]){
  el.onpointerdown=e=>{
    if(e.button!==0||hold)return;
    hold={id:e.pointerId,x:e.clientX};
    el.setPointerCapture(e.pointerId);suppress=false;
  };
  el.onpointermove=e=>{
    if(e.pointerId!==hold?.id)return;
    let dx=e.clientX-hold.x;
    suppress=Math.abs(dx)>7;
    turn=clamp(dx/stage.clientWidth*3.1,-.82,.82);
    invalidate();
  };
  el.onlostpointercapture=el.onpointercancel=()=>{hold=null;turn=0;invalidate()};
  el.onpointerup=e=>{
    if(!hold)return;
    const dx=e.clientX-hold.x;
    if(Math.abs(dx)>30)choose(current+(dx<0?1:-1));
    hold=null; turn=0;invalidate();
  };
}
grip.onclick=e=>{if(!suppress||!e.detail)choose(current+1)};
stage.onpointermove=e=>{
  if(paused||hold||e.pointerType!=='mouse')return;
  tx=(e.clientX/stage.clientWidth-.5)*.37;ty=(e.clientY/stage.clientHeight-.5)*.29;
};
stage.onpointerleave=()=>{tx=ty=0};
function invalidate(){
  if(!raf&&active&&!document.hidden)raf=requestAnimationFrame(draw);
}
function draw(now){
  raf=0;
  if(!active||document.hidden)return;
  const dt=Math.min(.105,(now-last)/1000);
  if(dt<.021&&phase===1&&turn===0&&!paused&&position===0){invalidate();return}
  last=now;
  if(!paused)time+=dt;
  const k=1-Math.exp(-dt*13);
  phase=Math.min(1,phase+dt*1.55);
  mx+=(tx-mx)*k;my+=(ty-my)*k;rotation+=(turn-rotation)*k;
  const swing=rotation+direction*Math.sin(phase*Math.PI)*.74;
  mode=from.map((v,j)=>v+(+(j===current)-v)*fade((phase-.1)/.8));
  if(device)device.draw(time,swing,mx,my,mode,position,1);
  else {
    still.style.transform='rotateY('+(rotation*33)+'deg) scale('+(1+position*.4)+')';
  }
  if((!paused&&device&&(position<1||current===0))||phase<1||Math.abs(turn-rotation)>.002)invalidate();
}
function sync(){
  pause.setAttribute('aria-label',paused?'Включить анимацию':'Приостановить анимацию');
  pause.querySelector('use').setAttribute('href',paused?'#i-play':'#i-pause');
  if(device&&active&&!paused&&current===0&&!document.hidden)lake.play().catch(()=>{});
  else lake.pause();
  invalidate();
}
pause.onclick=()=>{paused=!paused;sync()};
function fitText(){
  const title=$('#headline span');
  const mobile=stage.clientWidth<=760||stage.clientWidth<=stage.clientHeight;
  title.style.setProperty('--stretch',stage.clientWidth*(mobile?.91:.94)/Math.max(title.offsetWidth,1));
}
function measure(){
  device?.size();
  fitText();
  readScroll();
}
function readScroll(){
  const rect=hero.getBoundingClientRect();
  const next=rect.bottom>0&&rect.top<innerHeight&&!document.querySelector('dialog[open]');
  if(next!==active){active=next;sync()}
  if(!next)return;
  const p=reduce.matches||!device?0:clamp(-rect.top/Math.max(1,rect.height-stage.clientHeight));
  position=fade(p);
  stage.style.setProperty('--fly',1-fade(p*2.7));
  if(stage.inert !== (p>.42))stage.inert=p>.42;
  stage.style.pointerEvents=p>.4?'none':'';
  invalidate();
}
document.addEventListener('visibilitychange',sync);
window.addEventListener('scroll',readScroll,{passive:true});
new ResizeObserver(measure).observe(stage);
new MutationObserver(readScroll).observe($('#detail'),{attributeFilter:['open']});
document.fonts.ready.then(fitText);
choose(current,false);measure();
canvas.addEventListener('webglcontextlost',()=>{device=null;canvas.classList.remove('ready');readScroll();sync()});
if(!navigator.connection?.saveData&&!new URLSearchParams(location.search).has('lite')){
  makePrism(canvas,lake,invalidate).then(d=>{device=d;readScroll();sync()}).catch(()=>{canvas.classList.remove('ready')});
}
