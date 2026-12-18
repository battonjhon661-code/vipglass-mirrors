export const labels = {
  shape: {wave:'Волна', arch:'Арка', round:'Круг', capsule:'Капсула', rect:'Прямоугольник'},
  frame: {none:'Без рамы', chrome:'Хром', gold:'Латунь', black:'Графит'},
  light: {none:'Без подсветки', warm:'Тёплый', day:'Нейтральный', cool:'Холодный'},
  tint: {clear:'Осветлённое', silver:'Серебро', bronze:'Бронза', graphite:'Графит'},
  edge: {polish:'Полировка', bevel:'Фацет'}
};
export const defaults = {shape:'wave',width:800,height:1100,frame:'chrome',light:'none',tint:'silver',edge:'polish',kind:'Зеркало на заказ',example:''};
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
  // A preset is a starting point. Keep the final order consistent with its options.
  if(config.kind==='Без рамы' && config.frame!=='none') config.kind='В раме';
  if(config.kind==='В раме' && config.frame==='none') config.kind='Без рамы';
  if(config.kind==='С подсветкой' && config.light==='none')
    config.kind=config.frame==='none'?'Без рамы':'В раме';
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
