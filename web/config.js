export const labels = {
  shape: {wave:'Волна', arch:'Арка', round:'Круг', capsule:'Капсула', rect:'Прямоугольник'},
  frame: {none:'Без рамы', chrome:'Хром', gold:'Латунь', black:'Графит'},
  light: {none:'Без подсветки', warm:'Тёплый', day:'Нейтральный', cool:'Холодный'},
  tint: {clear:'Осветлённое', silver:'Серебро', bronze:'Бронза', graphite:'Графит'},
  edge: {polish:'Полировка', bevel:'Фацет'}
};
export const categories = {
  plain:'Зеркала',
  lit:'Зеркала с подсветкой',
  metal:'Зеркала в металлической раме',
  panel:'Зеркальные панно',
  wall:'Зеркальная облицовка'
};
const legacyKinds = new Map([
  ['С подсветкой',categories.lit],['В раме',categories.metal],
  ['Панно',categories.panel],['Архитектурные',categories.wall]
]);
export const defaults = {shape:'wave',width:800,height:1100,frame:'chrome',light:'none',tint:'silver',edge:'polish',kind:categories.plain,example:''};
export const config = {...defaults};
const key='vip-glass-mirrors-01';
export function update(patch) {
  if(!patch || typeof patch!=='object')return;
  const before = {...config};
  for(const [k,v] of Object.entries(patch)){
    if (k==='width'||k==='height') {
      if(Number.isFinite(+v))config[k]=Math.max(300,Math.min(2500,Math.round(v)));
    } else if (Object.hasOwn(labels,k) && Object.hasOwn(labels[k],v)) config[k]=v;
    else if ((k==='kind'||k==='example') && typeof v==='string') config[k]=v.slice(0,100);
  }
  if(!Object.values(categories).includes(config.kind))
    config.kind=legacyKinds.get(config.kind) || categories.plain;
  if(config.kind===categories.lit && config.light==='none')
    config.kind=config.frame==='none'?categories.plain:categories.metal;
  if(config.kind===categories.metal && config.frame==='none')
    config.kind=config.light==='none'?categories.plain:categories.lit;
  if(config.kind===categories.plain && !('kind' in patch)){
    if(config.light!=='none')config.kind=categories.lit;
    else if('frame' in patch && config.frame!=='none')config.kind=categories.metal;
  }
  if(config.shape==='round'){
    if('height' in patch && !('width' in patch))config.width=config.height;
    config.height=config.width;
  }
  if(!Object.keys(before).some(k=>before[k]!==config[k]))return;
  try {localStorage.setItem(key,JSON.stringify(config))}catch{}
  window.dispatchEvent(new CustomEvent('mirrorchange',{detail:{...config}}));
}
try {update(JSON.parse(localStorage.getItem(key)))}catch{}
export const sizes=()=>config.shape==='round'?'Ø '+config.width+' мм':config.width+' × '+config.height+' мм';
