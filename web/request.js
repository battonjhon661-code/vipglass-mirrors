import {labels,config,sizes} from './config.js';
import {fittingPhoto} from './fit.js';
import {makeZip} from './zip.js';

const $=s=>document.querySelector(s);
const allowed=/\.(?:png|jpe?g|heic|avif|webp|pdf|dwg|dxf)$/i;
const limit=25*1024*1024;
function specification(){
  const {kind,example,shape,frame,edge,light,tint}=config;
  return [
    ...(example?[['Ориентир',example]]:[]),
    ['Тип',kind],['Форма',labels.shape[shape]],['Размер',sizes()],
    ['Рама',labels.frame[frame]],['Полотно',labels.tint[tint]],
    ['Кромка',labels.edge[edge]],['Подсветка',labels.light[light]+(light==='none'?'':' свет')]
  ];
}
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
export function initRequest(){
  const form=$('#request'),picker=$('#files'),area=$('.picker'),list=$('#file-list'),status=$('#notice');
  const submit=form.querySelector('button[type=submit]'),fields=form.elements;
  let files=[],message='',downloadUrl;
  function reset(){
    status.replaceChildren();
    if(downloadUrl){URL.revokeObjectURL(downloadUrl);downloadUrl=null}
  }
  function review(){
    reset();
    const dl=document.createElement('dl');
    for(const [name,value] of specification()){
      const row=document.createElement('div');
      row.append(node('dt',name),node('dd',value));dl.append(row);
    }
    $('#review').replaceChildren(dl);
  }
  function renderFiles(){
    reset();
    list.replaceChildren(...files.map((file,i)=>{
      const el=document.createElement('li'),remove=node('button','×');
      remove.type='button';remove.setAttribute('aria-label','Убрать '+file.name);
      remove.onclick=()=>{files.splice(i,1);renderFiles()};
      el.append(node('span',file.name),remove);return el;
    }));
  }
  function add(incoming){
    const unique=[...incoming].filter(f=>!files.some(x=>x.name===f.name&&x.size===f.size&&x.lastModified===f.lastModified));
    const total=files.concat(unique);
    if(unique.some(f=>!f.size||!allowed.test(f.name)))return error('Выберите непустое изображение, PDF, DWG или DXF.');
    if(total.reduce((n,f)=>n+f.size,0)>limit)return error('Общий размер вложений превышает 25 МБ.');
    files=total;renderFiles();
  }
  function error(text){
    reset();
    status.append(node('p',text));
    status.classList.add('error');
  }
  picker.onchange=()=>{add(picker.files);picker.value=''};
  area.ondragover=e=>{e.preventDefault();area.classList.add('dragged')};
  area.ondragleave=()=>area.classList.remove('dragged');
  area.ondrop=e=>{e.preventDefault();area.classList.remove('dragged');add(e.dataTransfer.files)};
  form.oninput=e=>{
    e.target.setCustomValidity('');reset();
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    const name=fields.person.value.trim(),contact=fields.contact.value.trim(),note=fields.message.value.trim();
    if(!name){fields.person.setCustomValidity('Укажите имя.');form.reportValidity();return}
    const phone=contact.replace(/[\s()\-]/g,'');
    if(!/^\+?\d{7,15}$/.test(phone)&&!/^\S+@[^\s@]+\.[^\s@]{2,}$/.test(contact)){
      fields.contact.setCustomValidity('Укажите телефон с кодом города или электронную почту.');form.reportValidity();return;
    }
    submit.disabled=true;
    reset();
    status.textContent='Готовим файлы…';
    status.classList.remove('error');
    try{
      const data=specification();
      const attachments=files.slice();
      if($('#include-fit').checked)attachments.unshift(await fittingPhoto());
      message=['VIP Glass · Заявка на расчёт зеркала','',...data.map(([k,v])=>k+' — '+v),'','Имя — '+name,'Контакт — '+contact,note&&'Комментарий — '+note,
        ...(attachments.length?['','Вложения',...attachments.map(f=>f.name)]:[])].join('\n');
      const items=[{name:'Заявка.txt',data:message}];
      for(const [i,file] of attachments.entries()){
        const clean=file.name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_');
        items.push({name:'Вложения/'+(i+1)+'-'+clean,data:await file.arrayBuffer()});
      }
      const zip=new File([makeZip(items)],'VIP-Glass-'+config.width+'x'+config.height+'.zip',{type:'application/zip'});
      downloadUrl=URL.createObjectURL(zip);
      const save=node('a','Скачать ещё раз');save.download=zip.name;save.href=downloadUrl;
      const send=$('#contacts a[href^="https://max"]').cloneNode(true);
      const copy=node('button','Скопировать текст');copy.type='button';
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(message);copy.textContent='Скопировано'}
        catch{const box=node('textarea',message);box.readOnly=true;status.append(box);box.select()}
      };
      const row=node('div','');row.append(send,copy,save);
      if(navigator.canShare?.({files:[zip]})){
        const share=node('button','Поделиться');share.type='button';
        share.onclick=()=>navigator.share({files:[zip],title:'VIP Glass'}).catch(()=>{});
        row.append(share);
      }
      status.replaceChildren(node('strong','Заявка готова'),node('p','Прикрепите скачанный ZIP к сообщению мастеру. Заявка ещё не отправлена.'),row);
      save.click();
      status.scrollIntoView({block:'nearest'});
    }catch{error('Не удалось собрать архив. Проверьте вложения и повторите попытку.')}
    finally{submit.disabled=false}
  };
  window.addEventListener('mirrorchange',review);
  review();
}
