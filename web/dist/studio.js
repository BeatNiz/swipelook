export const slots = [
  'hats','glasses','necklaces','accessories','jewelry','tops','blouses',
  'dresses','vests','jackets','coats','bags','bottoms','socks','shoes'
];

// Nominal width and maximum height on one visual scale. The selected photo
// determines the row height, so a boot and a flat do not share a fixed box.
const garmentSizes = {
  hats: [47, 52], glasses: [32, 22], necklaces: [34, 46],
  accessories: [43, 76], jewelry: [22, 30], bags: [58, 80],
  tops: [100, 125], blouses: [98, 125], vests: [84, 114],
  jackets: [106, 144], coats: [108, 180], dresses: [100, 195],
  bottoms: [82, 168], socks: [29, 75], shoes: [47, 155]
};

function createRail(key, model, redraw) {
  const options=model.choices(key);
  const label=model.categories[key];
  const rail=document.createElement('section');
  rail.className='swipe-rail';
  rail.setAttribute('aria-label',label);
  rail.innerHTML='<div class="rail-head"><strong></strong><small></small></div><div class="rail-track"></div>';
  rail.querySelector('strong').textContent=label;
  const track=rail.querySelector('.rail-track');
  const counter=rail.querySelector('small');
  function action(text, description, cls, handler) {
    const button=document.createElement('button');
    button.textContent=text;
    button.setAttribute('aria-label',description+' · '+label);
    button.className=cls;
    button.onclick=handler;
    rail.append(button);
  }
  if(model.optional(key))action('×','Quitar','omit',()=>{model.remove(key);redraw();});
  const [width, maxHeight]=garmentSizes[key];
  rail.style.setProperty('--piece-width',width);
  if(!options.length){
    action('Agregar prenda','Agregar prenda','empty-rail',()=>model.add(key));
    return rail;
  }
  const lock=document.createElement('button');
  lock.className='rail-lock';
  function showLock(){
    const fixed=model.isLocked(key);
    lock.textContent=fixed?'🔒':'🔓';
    lock.setAttribute('aria-label','Fijar para Aleatorio · '+label);
    lock.setAttribute('aria-pressed',String(fixed));
    lock.title=fixed?'Liberar prenda':'Fijar prenda para Aleatorio';
  }
  lock.onclick=()=>{model.toggleLock(key);showLock();};
  rail.append(lock);
  showLock();
  let index=options.indexOf(model.current(key));
  function sizeToSelection(){
    const image=track.children[index]?.firstElementChild;
    if(!image?.naturalWidth)return;
    const height=Math.min(maxHeight,width*image.naturalHeight/image.naturalWidth);
    rail.style.setProperty('--piece-height',String(height));
  }
  for(const item of options){
    const frame=document.createElement('div');
    const image=new Image();
    image.addEventListener('load',sizeToSelection,{once:true});
    image.src=item.image;image.alt=item.name;image.draggable=false;
    frame.append(image);track.append(frame);
  }
  sizeToSelection();
  counter.textContent=(index+1)+' / '+options.length;
  track.onscroll=()=>{
    if(!track.clientWidth)return;
    const next=Math.min(options.length-1,Math.max(0,Math.round(track.scrollLeft/track.clientWidth)));
    if(next!==index){
      index=next;
      sizeToSelection();
      model.selectItem(key,options[next].id);
      showLock();
      counter.textContent=(next+1)+' / '+options.length;
    }
  };
  const step=delta=>track.scrollTo({left:((index+delta+options.length)%options.length)*track.clientWidth,behavior:'smooth'});
  if(options.length>1){
    action('‹','Anterior','back',()=>step(-1));
    action('›','Siguiente','forward',()=>step(1));
  }
  requestAnimationFrame(()=>{if(track.isConnected)track.scrollLeft=index*track.clientWidth;});
  return rail;
}

export function mountStudio(host, model) {
  host.innerHTML=`<div class="heading"><h1>El probador</h1><div class="actions"><button class="share">Compartir</button><button class="shuffle">Aleatorio</button></div></div>
  <div class="swipe-stage"><div class="pattern"></div><div class="rail-tools"><select aria-label="Añadir o cambiar categoría"></select><button class="primary save">Guardar look</button></div>
  <div class="rail-board" aria-label="Prendas del conjunto"></div></div><div class="studio-guide">${model.guide()}</div>`;
  const chooser=host.querySelector('select');
  const board=host.querySelector('.rail-board');
  function draw() {
    const keys=model.enabled();
    chooser.replaceChildren(new Option('Capas y prendas…',''));
    for(const key of slots){
      if(!keys.includes(key))chooser.add(new Option(model.categories[key],key));
    }
    board.classList.toggle('compact',keys.length>4);
    board.replaceChildren(...keys.map(k=>createRail(k,model,draw)));
  }
  chooser.onchange=()=>{if(chooser.value){model.select(chooser.value);draw();}};
  host.querySelector('.shuffle').onclick=()=>{model.shuffle();draw();};
  host.querySelector('.save').onclick=model.save;
  host.querySelector('.share').onclick=model.share;
  draw();
}
