import {previewShare} from './share.js';
import {loadCloset,saveCloset,downloadBackup,readBackup} from './store.js';
import {mountStudio, slots} from './studio.js';
import {catalog} from './catalog.js';
import {editPhoto, attachCutoutImport} from './photo.js';
const $=s=>document.querySelector(s);
const categories={tops:'Superiores',blouses:'Blusas',jackets:'Chamarras',vests:'Chalecos',glasses:'Gafas',necklaces:'Collares',bottoms:'Inferiores',shoes:'Calzado',dresses:'Vestidos y enterizos',coats:'Abrigos y capas',socks:'Medias y calcetines',bags:'Bolsos',accessories:'Accesorios',hats:'Sombreros',jewelry:'Joyería'};
const seed={items:catalog,looks:[]};
const panel=$('#panel'),body=$('#modalBody'),screen=$('#screen');
function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function pic(item){return '<img draggable="false" src="'+esc(item.image)+'" alt="'+esc(item.name)+'">';}
function modal(title,html){$('#modalTitle').textContent=title;body.innerHTML=html;if(!panel.open)panel.showModal();}
$('#close').onclick=()=>panel.close();
let toast;function say(msg){$('#status').textContent=msg;clearTimeout(toast);toast=setTimeout(()=>$('#status').textContent='',3000);}
let state,tab='probador',filter='all',upper='tops',dress=false,picked={},extras=[],busy=false;
const locks=new Set();
const choices=k=>state.items.filter(i=>i.category===k);
const current=k=>choices(k).find(i=>i.id===picked[k])??choices(k)[0];
const base=()=>dress?['dresses','shoes']:[upper,'bottoms','shoes'];
const outfit=()=>slots.filter(k=>base().includes(k)||extras.includes(k)).map(current).filter(Boolean);
function selectSlot(key) {
    if(key==='dresses') dress=true;
    else if(key==='tops'||key==='blouses'){upper=key;dress=false;}
    else if(key==='bottoms') dress=false;
    else if(key!=='shoes'&&!extras.includes(key)) extras.push(key);
}
async function saveOutfit() {
    if(base().some(k=>!current(k))){say('Completa las prendas base del look');return;}
    const look={id:crypto.randomUUID(),date:new Date().toISOString(),items:outfit().map(i=>i.id)};
    if(await commit({...state,looks:[look,...state.looks]}))say('Look guardado en Mis looks');
}
function shuffleOutfit() {
    for(const k of [...base(),...extras]){
        if(locks.has(current(k)?.id))continue;
        const others=choices(k).filter(i=>i!==current(k));
        if(others.length)picked[k]=others[Math.floor(Math.random()*others.length)].id;
    }
}
async function commit(next){if(busy)return false;busy=true;try{await saveCloset(next);state=next;return true;}catch(e){alert(e.message||'No se pudo guardar.');return false;}finally{busy=false;}}
const paths={shuffle:'M3 6h3c4 0 6 12 11 12h4m-4-4 4 4-4 4M3 18h3c2 0 4-3 5-5m3-5c1-1 2-2 4-2h3m-4-4 4 4-4 4',heart:'M20 4c-3-2-6-1-8 2-2-3-5-4-8-2-5 4-1 9 8 16 9-7 13-12 8-16z',hanger:'M10 6a2 2 0 1 1 3 2c-1 1-1 1-1 3L2 17v2h20v-2l-10-6',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7'};
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';}
document.querySelectorAll('nav button').forEach((b,i)=>{b.innerHTML=icon(['hanger','grid','heart'][i])+'<span>'+b.textContent+'</span>';b.onclick=()=>{location.hash=b.dataset.tab;};});
function guide(){const text={probador:'Desliza cada categoría para probar otra prenda. Toca el candado de una prenda para conservarla al usar Aleatorio.',closet:'Fotografía una prenda sobre un fondo liso para recortarla mejor.',looks:'Aquí puedes volver a ver tus combinaciones favoritas.'};return '<aside class="guide"><img src="art/bunny.svg" alt="Mr. Carrots, tu conejo guía"><div><strong>Mr. Carrots</strong><p>'+text[tab]+'</p><button data-action="guide">Pregúntale a Mr. Carrots</button></div></aside>';}
function fitting(){
    mountStudio(screen,{
        categories,choices,current,enabled:()=>slots.filter(k=>base().includes(k)||extras.includes(k)),select:selectSlot,
        isLocked:key=>locks.has(current(key)?.id),
        toggleLock:key=>{const id=current(key)?.id;if(id){if(locks.has(id))locks.delete(id);else locks.add(id);}},
        share:()=>previewShare(outfit(),modal,say),
        selectItem:(key,id)=>{locks.delete(current(key)?.id);picked[key]=id;},remove:key=>{locks.delete(current(key)?.id);extras=extras.filter(k=>k!==key);},
        optional:key=>!base().includes(key),
        add,save:saveOutfit,shuffle:shuffleOutfit,guide
    });
}
function closet(){
    const filters=Object.entries({all:'Todas',...categories}).map(([key,label])=>
        '<button data-filter="'+key+'">'+label+'</button>'
    ).join('');
    screen.innerHTML='<div class="heading"><h1>Mi clóset</h1><button class="primary" data-action="add">＋ Prenda</button></div>'
        +guide()+'<div class="chips" role="group" aria-label="Categorías">'+filters+'</div><div class="closet-results"></div>';
    updateClosetFilter();
}
function updateClosetFilter(){
    for(const button of screen.querySelectorAll('[data-filter]')){
        const selected=button.dataset.filter===filter;
        button.classList.toggle('on',selected);
        button.setAttribute('aria-pressed',String(selected));
    }
    const items=state.items.filter(i=>filter==='all'||i.category===filter);
    const cards=items.map(i=>'<button class="card" data-item="'+esc(i.id)+'">'+pic(i)
        +'<small>'+categories[i.category]+'</small><span class="cardname">'+esc(i.name)+'</span></button>');
    screen.querySelector('.closet-results').innerHTML=cards.length
        ? '<div class="grid">'+cards.join('')+'</div>'
        : '<p class="empty">Aquí aparecerán tus prendas de esta categoría.</p>';
}
function piecesOf(look){
    const pieces=look.items.map(id=>state.items.find(i=>i.id===id)).filter(Boolean);
    return pieces.sort((a,b)=>slots.indexOf(a.category)-slots.indexOf(b.category));
}
function looks(){
    screen.innerHTML='<div class="heading"><h1>Mis looks</h1></div>'+guide()+'<div class="grid saved-grid"></div>';
    const grid=screen.querySelector('.grid');
    for(const look of state.looks){
        const pieces=piecesOf(look);
        const card=document.createElement('button');
        card.className='card';card.dataset.look=look.id;
        card.innerHTML='<div class="saved-pieces"></div><span class="cardname"></span>';
        card.querySelector('.cardname').textContent=new Date(look.date).toLocaleDateString('es-MX',{month:'long',day:'numeric'});
        grid.append(card);
        card.firstElementChild.innerHTML=pieces.map(pic).join('');
    }
    if(!state.looks.length)grid.innerHTML='<p class="empty">Guarda tu primera combinación desde el probador.</p>';
}
function render(){tab=location.hash.slice(1);if(!['closet','looks','probador'].includes(tab))tab='probador';document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));({probador:fitting,closet,looks})[tab]();}
function add(preset=filter){modal('Nueva prenda','<form id="new"><div class="modalbuttons"><label class="pick">Galería<input type="file" accept="image/*"></label><label class="pick">Cámara<input type="file" accept="image/*" capture="environment"></label></div><img hidden class="preview" alt="Vista previa"><label>Categoría<select required id="category"><option value="">Elige una categoría</option>'+Object.entries(categories).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><label>Nombre o estilo<input maxlength="80" id="name" placeholder="Ej. Blusa de oficina"></label><button disabled class="primary" id="addsave">Guardar prenda</button></form>');let photo;if(preset!=='all')$('#category').value=preset;
attachCutoutImport($('#new'), result=>{photo=result;const preview=body.querySelector('.preview');preview.hidden=false;preview.src=result;$('#addsave').disabled=false;});
body.querySelectorAll('input[type=file]').forEach(input=>input.onchange=async()=>{let file=input.files[0];input.value='';if(!file)return;try{let result=await editPhoto(file, {autoCut:input.hasAttribute("capture")});if(result){photo=result;let preview=body.querySelector('.preview');preview.hidden=false;preview.src=result;$('#addsave').disabled=false;}}catch(e){alert(e.message);}});
$('#new').onsubmit=async e=>{e.preventDefault();let category=$('#category').value;if(!photo||!category)return;let i={id:crypto.randomUUID(),image:photo,name:$('#name').value.trim()||categories[category],category};if(await commit({...state,items:[i,...state.items]})){filter=category;if(tab==='probador'){selectSlot(category);picked[category]=i.id;}panel.close();render();say('Prenda guardada');}};}
$('#backup').onclick=()=>{modal('Respaldo del clóset','<p>Guarda prendas, fotos y looks en un archivo. Puedes restaurarlo en este iPhone o llevarlo a otro.</p><div class="modalbuttons"><button class="primary" id="export">Exportar respaldo</button><label class="pick">Restaurar archivo<input type="file" accept=".json,application/json" id="import"></label></div>');$('#export').onclick=()=>downloadBackup(state);$('#import').onchange=async e=>{let file=e.target.files[0];e.target.value='';if(!file)return;try{let next=await readBackup(file);if(confirm('¿Reemplazar el clóset de este dispositivo por '+next.items.length+' prendas y '+next.looks.length+' looks?')&&await commit(next)){locks.clear();picked={};extras=[];upper='tops';dress=false;panel.close();render();say('Respaldo restaurado');}}catch(e){alert(e.message);}};};
screen.onclick=async e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;
if(d.filter){filter=d.filter;b.focus({preventScroll:true});updateClosetFilter();return;}
if(d.item){let i=state.items.find(i=>i.id===d.item);modal(i.name,'<div class="lookpics">'+pic(i)+'</div><button class="primary" id="try-item">Probar esta prenda</button><label>Categoría<select id="reclass">'+Object.entries(categories).map(([key,label])=>'<option value="'+key+'" '+(key===i.category?'selected':'')+'>'+label+'</option>').join('')+'</select></label><button id="move">Guardar categoría</button> <button id="remove">Eliminar prenda</button>');$('#try-item').onclick=()=>{
    selectSlot(i.category);locks.delete(current(i.category)?.id);picked[i.category]=i.id;locks.add(i.id);
    panel.close();location.hash='probador';say('Prenda fija para Aleatorio');
};$('#move').onclick=async()=>{let category=$('#reclass').value;if(await commit({...state,items:state.items.map(item=>item.id===i.id?{...item,category}:item)})){panel.close();render();say('Categoría guardada');}};$('#remove').onclick=async()=>{if(confirm('¿Eliminar esta prenda y los looks que la incluyen?')&&await commit({items:state.items.filter(x=>x.id!==i.id),looks:state.looks.filter(l=>!l.items.includes(i.id))})){panel.close();render();}};return;}
if(d.look){let l=state.looks.find(l=>l.id===d.look);modal('Look guardado','<div class="saved-pieces">'+piecesOf(l).map(pic).join('')+'</div><button class="primary" id="share-look">Compartir imagen</button> <button id="remove">Eliminar look</button>');$('#share-look').onclick=()=>previewShare(piecesOf(l),modal,say);$('#remove').onclick=async()=>{if(confirm('¿Eliminar este look?')&&await commit({...state,looks:state.looks.filter(x=>x.id!==l.id)})){panel.close();render();}};return;}
switch(d.action){case 'add':add();break;
case 'guide':modal('Mr. Carrots te guía','<img class="preview" src="art/bunny.svg" alt="Mr. Carrots"><p><b>1. Arma tu clóset.</b> En Mi clóset toca ＋ Prenda. Elige cámara o galería, o pega un recorte desde Fotos del iPhone.</p><p><b>2. Prueba un look.</b> Desliza a la izquierda o derecha en cada categoría. Usa Capas y prendas para cambiar la base o añadir accesorios.</p><p><b>3. Guárdalo.</b> Toca el corazón. Para llevar tu clóset a otro teléfono, usa Respaldo.</p><p><b>En iPhone.</b> Abre el enlace en Safari, toca Compartir y selecciona Agregar a inicio. Abre la app desde su ícono antes de cargar tu ropa.</p><a href="wardrobe/credits.html" target="_blank" rel="noopener">Créditos de las fotografías</a>');break;}};
try{state=await loadCloset(seed);render();window.addEventListener('hashchange',render);}catch(e){screen.textContent='No se pudo abrir el clóset. '+e.message;$('#backup').disabled=true;}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>say('El modo sin conexión aún no está disponible'));
