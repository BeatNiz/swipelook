import {renderAvatar} from './avatar.js';

export const slots = [
  'hats','glasses','necklaces','accessories','jewelry','tops','blouses',
  'dresses','vests','jackets','coats','bags','bottoms','socks','shoes'
];

// The editor has one fixed-size stage. Changing equipment updates that stage in place.
export function mountStudio(host, model) {
  const {categories, choices, current, equipped, select, selectItem, remove, add, save, shuffle, guide} = model;
  let active = model.active;
  host.innerHTML = `<div class="heading"><h1>El probador</h1><button type="button" class="shuffle">Aleatorio</button></div>
    <div class="studio"><section class="mirror" aria-label="Maniquí de cuerpo completo">
    <div class="pattern"></div><div class="mirror-head"><h2>Tu maniquí</h2><span class="equipped-count"></span></div>
    <div class="avatar-stage"></div></section>
    <section class="equipment" aria-label="Equipar prendas">
    <div class="worn-slots" aria-label="Piezas del look"></div>
    <label class="slot-label" for="equipment-slot">Parte del conjunto</label><select id="equipment-slot"></select>
    <div class="picker-row"><button class="previous" aria-label="Prenda anterior">‹</button><div class="choice"><img class="item-photo" alt=""><div><span class="chosen"></span><small class="position"></small></div></div><button class="next" aria-label="Prenda siguiente">›</button></div>
    <div class="equip-actions"><button class="slot-action"></button><button class="primary save">Guardar look</button></div>
    </section></div><div class="studio-guide">${guide()}</div>`;
  const find = s=>host.querySelector(s);
  const selector = find('select');
  for (const key of slots) selector.add(new Option(categories[key],key));
  const draw = ()=>{
    const worn = equipped();
    renderAvatar(find('.avatar-stage'), worn);
    find('.equipped-count').textContent = worn.length+' piezas';
    selector.value = active;
    for (const opt of selector.options) opt.textContent = categories[opt.value]+(worn.some(i=>i.category===opt.value)?' · puesta':'');
    const bar = find('.worn-slots'), offset = bar.scrollLeft;
    bar.replaceChildren(...worn.map(piece=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=categories[piece.category];
      button.setAttribute('aria-pressed',String(piece.category===active));
      button.onclick=()=>{active=piece.category;select(active);draw();};
      return button;
    }));
    bar.scrollLeft=offset;
    const options = choices(active), item = current(active);
    const thumb = find('.item-photo');
    thumb.hidden=!item;
    if(item)thumb.src=item.image;
    find('.chosen').textContent = item?.name ?? 'Sin prendas';
    find('.position').textContent = options.length ? (options.indexOf(item)+1)+' de '+options.length : categories[active];
    for (const button of host.querySelectorAll('.previous,.next')) button.disabled = options.length<2;
    const action = find('.slot-action');
    action.textContent = options.length ? 'Quitar del look' : 'Agregar prenda';
    action.hidden = options.length>0 && !model.optional(active);
    action.disabled = options.length>0 && !worn.some(i=>i.category===active);
  };
  function change(step) {
    const options = choices(active);
    if(options.length<2)return;
    selectItem(active,options[(options.indexOf(current(active))+step+options.length)%options.length].id);
    draw();
  }
  selector.onchange = ()=>{active=selector.value;select(active);draw();};
  find('.previous').onclick=()=>change(-1);
  find('.next').onclick=()=>change(1);
  find('.shuffle').onclick=()=>{shuffle();draw();};
  find('.save').onclick=save;
  find('.slot-action').onclick=()=>{
    if(!choices(active).length){add(active);return;}
    remove(active);active=model.baseKey();select(active);draw();
  };
  const mirror=find('.mirror');
  let start;
  mirror.addEventListener('touchstart', e=>{const t=e.touches[0];start=[t.clientX,t.clientY];},{passive:true});
  mirror.addEventListener('touchend',e=>{
    if(!start)return;
    const t=e.changedTouches[0], dx=t.clientX-start[0], dy=t.clientY-start[1];
    if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.5)change(dx<0?1:-1);
    start=null;
  },{passive:true});
  draw();
}
