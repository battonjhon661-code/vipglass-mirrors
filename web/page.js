import {labels,config,defaults,update,sizes} from './config.js';
import {initFit} from './fit.js';
import {initMaterials} from './materials.js';
import {initRequest} from './request.js';

const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const arrow='<svg class="ne" aria-hidden="true"><use href="#i-arrow"/></svg>';
const photo=key=>'photos/mirror-'+key+'.webp';
const types=[
  ['С подсветкой','backlit-round','Подсветка за полотном даёт рассеянный свет на стене. Лицевая световая полоса удобна для макияжа и бритья.',{shape:'round',width:900,light:'warm',frame:'none'}],
  ['В раме','brass-round','Тонкий профиль обводит силуэт. Выберите хром, латунь или графит в тон фурнитуре и смесителю.',{shape:'round',width:1000,frame:'gold'}],
  ['Без рамы','frameless-arch','Открытый край оставим гладким или добавим фацет. Для ниши изготовим полотно с учётом зазоров по периметру.',{shape:'arch',width:700,height:1700,frame:'none'}],
  ['Панно','panel-bevel','Собираем стену из отдельных зеркальных плиток. По эскизу согласуем размер секций, раскладку и ширину фацета.',{shape:'rect',width:2100,height:2100,frame:'none',edge:'bevel'}],
  ['Декоративные','freeform','Повторим плавную линию с вашего эскиза. Оттенок отражения и профиль можно подобрать в примерочной.',{shape:'wave',width:920,height:980,frame:'none'}],
  ['Архитектурные','wall','Зеркальные стены и облицовка для ниш, дверей и колонн. Продумываем раскрой, стыки, подъём и крепление.',{shape:'rect',width:1800,height:2400,frame:'none'}],
  ['Поворотные','pivot','Полотно на оси поворачивается к свету. При замере проверим свободное пространство и подберём опору под вес зеркала.',{shape:'capsule',width:680,height:1600}],
  ['Smart-зеркала','smart','Обсудим сенсорное управление, регулировку света и обогрев от запотевания. Отметьте нужные функции в комментарии к заявке.',{shape:'rect',width:1150,height:850,light:'day',frame:'none'}]
];
const products=types.map(([title,img,description,options])=>({title,img,description,config:{...defaults,kind:title,...options}}));
const examples=[
  ['Гостиная','Янтарное панно','decorative-bronze',3,{width:1800,height:1200,tint:'bronze',edge:'polish'},'Четыре состаренных полотна над консолью. Тёплая патина перекликается с цветом дерева.'],
  ['Ванная','Контур света','combined-light',0,{shape:'rect',width:1400,height:850,light:'warm'},'Встроенная световая полоса освещает лицо, а второй контур даёт тёплый ореол на стене.'],
  ['Прихожая','Тонкая линия','metal-rect',1,{shape:'rect',width:720,height:1300,frame:'black'},'Узкий графитовый профиль выделяет отражение на фоне матовой стены.'],
  ['Гардеробная','До потолка','door',5,{width:870,height:2380,tint:'clear'},'Зеркальная дверь скрывает полки и сохраняет цельную линию встроенного шкафа.'],
  ['Ванная','Лунный свет','front-light',0,{width:850,light:'day'},'Узкое световое кольцо оставляет свободной основную часть зеркала над раковиной.'],
  ['Гостиная','Ритм отражений','panel-geometric',3,{width:2300,height:1250,edge:'polish'},'Круглые и арочные фрагменты образуют одну композицию над длинной консолью.'],
  ['Прихожая','Мягкий контур','freeform',4,{width:1050,height:1000},'Плавная форма поддерживает изгиб вазы, а открытый край не утяжеляет стену.'],
  ['Гардеробная','В полный рост','frameless-arch',2,{width:760,height:1860},'Арочное полотно без рамы рядом с открытыми секциями гардероба.']
].map(([room,title,img,i,options,text])=>({room,title,img,text,setup:{...products[i].config,...options,example:room+' — '+title}}));
function goToFit(setup){
  update(setup);
  if (location.hash!=='#try') location.hash='try';
  else $('#try').scrollIntoView({block:'start'});
  if(['Ванная','Прихожая','Гостиная'].includes(setup.example.split(' — ')[0])){
    all('#try [data-room]').find(el=>el.textContent.trim()===setup.example.split(' — ')[0])?.click();
  }
}
const header=$('#site-header'),menu=$('#nav-toggle');
function showMenu(open) {
  header.classList.toggle('expanded',open);
  menu.setAttribute('aria-expanded',open);
  menu.querySelector('use').setAttribute('href',open?'#i-close':'#i-mobile');
}
menu.onclick=()=>showMenu(!header.classList.contains('expanded'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))showMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')showMenu(false)});
const navLinks=all('#nav a').map(link=>[link,$(link.hash)]);
function syncNav(){
  header.classList.toggle('docked',scrollY>16);
  const dark=$('#inside').getBoundingClientRect();
  header.classList.toggle('night',dark.top<=header.offsetHeight*.55&&dark.bottom>header.offsetHeight*.55);
  const marker=header.offsetHeight+innerHeight*.25;
  navLinks.forEach(([a,section])=>{
    const rect=section.getBoundingClientRect();
    a.classList.toggle('active',rect.top<=marker&&rect.bottom>marker);
  });
}
addEventListener('scroll',syncNav,{passive:true});syncNav();
const dialog=$('#detail'), panel=$('#detail-content');
$('.dismiss').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
function openType(i){
  const item=products[i];
  dialog.className='product-dialog';
  dialog.setAttribute('aria-label',item.title);
  panel.innerHTML=`<img src="${photo(item.img)}" alt="${item.title}"><div>
    <p class="caption">Каталог зеркал</p><h3>${item.title}</h3><p>${item.description}</p>
    <button class="action primary">Примерить форму ${arrow}</button>
    <button class="ink-link">К расчёту ${arrow}</button></div>`;
  panel.querySelector('.primary').onclick=()=>{dialog.close();goToFit(item.config)};
  panel.querySelector('.ink-link').onclick=()=>{dialog.close();update(item.config);location.hash='quote'};
  dialog.showModal();
}
for (const [i,{img,title}] of products.entries()){
  const tile=document.createElement('button');
  tile.className='type';
  tile.setAttribute('aria-haspopup','dialog');
  tile.innerHTML=`<figure><img loading="lazy" decoding="async" src="${photo(img)}" alt=""></figure><span>${title} ${arrow}</span>`;
  tile.onclick=()=>openType(i);
  $('#types').append(tile);
  const link=document.createElement('a');
  link.href='#catalog';link.textContent=title;
  link.onclick=e=>{e.preventDefault();openType(i)};
  $('#footer-catalog').append(link);
}
const filters=['Все',...new Set(examples.map(x=>x.room))];
let list=examples,index=0;
function selectRoom(room){
  list=room==='Все'?examples:examples.filter(x=>x.room===room);
  all('#rooms button').forEach(el=>el.setAttribute('aria-pressed',el.textContent===room));
  const buttons=list.map((x,i)=>{
    const button=document.createElement('button');
    button.setAttribute('aria-label',x.title);
    button.innerHTML=`<img loading="lazy" alt="" src="${photo(x.img)}">`;
    button.onclick=()=>displayProject(i);
    return button;
  });
  $('#filmstrip').replaceChildren(...buttons);
  displayProject(0);
}
function displayProject(i){
  index=(i+list.length)%list.length;
  const {setup,img,title,room,text}=list[index];
  const pic=new Image();pic.alt=title;pic.src=photo(img);pic.decoding='async';
  const display=$('#project-image');
  display.querySelector('img')?.remove();display.append(pic);
  $('#project-number').textContent=String(index+1).padStart(2,'0')+'  /  '+String(list.length).padStart(2,'0');
  const desc=$('#portfolio-description');
  const dimensions=(setup.shape==='round'?'Ø '+setup.width:setup.width+' × '+setup.height)+' мм';
  desc.innerHTML=`<p class="caption">${room}</p><h3>${title}</h3><p>${text}</p>
    <dl><div><dt>Размер</dt><dd>${dimensions}</dd></div><div><dt>Полотно</dt><dd>${labels.tint[setup.tint]}</dd></div>
    <div><dt>Отделка</dt><dd>${setup.frame==='none'?labels.edge[setup.edge]:labels.frame[setup.frame]}</dd></div>
    <div><dt>Подсветка</dt><dd>${setup.light==='none'?'Нет':labels.light[setup.light]+' свет'}</dd></div></dl>`;
  if(!reduce.matches){
    pic.animate([{opacity:.42,transform:'scale(1.05)'},{opacity:1,transform:'none'}],{duration:570,easing:'ease-out'});
    desc.animate([{opacity:.35,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:380,easing:'ease-out'});
  }
  all('#filmstrip button').forEach((el,k)=>el.setAttribute('aria-pressed',k===index));
}
filters.forEach(text=>{
 const b=document.createElement('button');b.textContent=text;b.onclick=()=>selectRoom(text);$('#rooms').append(b);
});
selectRoom('Все');
$('#project-next').onclick=()=>displayProject(index+1);
$('#project-prev').onclick=()=>displayProject(index-1);
$('#project-apply').onclick=()=>goToFit(list[index].setup);
const showImage=$('#project-image');
let startX=null;
showImage.onpointerdown=e=>{startX=e.clientX};
showImage.onpointercancel=()=>{startX=null};
showImage.onpointerup=e=>{
 if(startX!==null&&Math.abs(e.clientX-startX)>34){displayProject(index+(startX>e.clientX?1:-1));startX='swipe'}
};
showImage.ondragstart=()=>false;
showImage.onclick=e=>{
  if(startX==='swipe'&&e.detail)return;
  const item=list[index];
  dialog.className='image-dialog';dialog.setAttribute('aria-label',item.title);
  panel.innerHTML=`<img alt="${item.title}" src="${photo(item.img)}">`;
  dialog.showModal();
};
const film=$('#work-video'),toggle=$('#work-pause');
let play=!reduce.matches,onScreen=false;
function syncFilm(){
 if(onScreen&&play&&!document.hidden&&!dialog.open)film.play().catch(()=>{});
 else film.pause();
 toggle.querySelector('use').setAttribute('href',play?'#i-pause':'#i-play');
 toggle.setAttribute('aria-label',play?'Приостановить видео':'Включить видео');
}
toggle.onclick=()=>{play=!play;syncFilm()};
new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;syncFilm()}).observe(film);
document.addEventListener('visibilitychange',syncFilm);
new MutationObserver(syncFilm).observe(dialog,{attributeFilter:['open']});
document.body.classList.toggle('still',reduce.matches);
reduce.addEventListener('change',()=>document.body.classList.toggle('still',reduce.matches));
initFit();
initMaterials();
initRequest();
if(location.hash&&performance.getEntriesByType('navigation')[0]?.type==='navigate'){
 const target=document.getElementById(location.hash.slice(1));
 if(target)requestAnimationFrame(()=>target.scrollIntoView({behavior:'instant'}));
}
