async function createLookImage(pieces) {
  const columns = pieces.length < 4 ? 1 : pieces.length < 9 ? 2 : 3;
  const rows = Math.ceil(pieces.length / columns);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1440;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f8f6f0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#29291f';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('SwipeLook', 52, 94);
  ctx.fillStyle = '#ced997';
  ctx.fillRect(52, 120, 976, 6);
  const cellWidth = 976 / columns;
  const cellHeight = 1240 / rows;
  for (const [index, item] of pieces.entries()) {
    const image = new Image();
    image.src = item.image;
    await image.decode();
    const x = 52 + (index % columns) * cellWidth;
    const y = 150 + Math.floor(index / columns) * cellHeight;
    const scale = Math.min((cellWidth - 32) / image.naturalWidth, (cellHeight - 56) / image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    ctx.drawImage(image, x + (cellWidth - w)/2, y + (cellHeight - 46 - h)/2, w, h);
    ctx.fillStyle = '#393b30';
    ctx.font = '26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.name, x + cellWidth/2, y + cellHeight - 16, cellWidth - 18);
  }
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw Error('PNG');
  return new File([blob], 'SwipeLook.png', {type:'image/png'});
}

export async function previewShare(pieces, modal, say) {
  if (!pieces.length) { say('Agrega una prenda al look para compartirlo.'); return; }
  modal('Compartir look', '<div class="share-preview"><p role="status">Preparando imagen…</p></div>');
  const box = document.querySelector('.share-preview');
  const panel = box.closest('dialog');
  try {
    const file = await createLookImage(pieces);
    if (!box.isConnected || !panel.open) return;
    const url = URL.createObjectURL(file);
    panel.addEventListener('close', () => URL.revokeObjectURL(url), {once:true});
    box.innerHTML = '<img alt="Imagen del conjunto para compartir"><p></p><div class="modalbuttons"><button class="primary">Compartir imagen</button><a download="SwipeLook.png">Descargar PNG</a></div>';
    box.querySelector('img').src = url;
    box.querySelector('a').href = url;
    const share = box.querySelector('button');
    const native = !!navigator.canShare?.({files:[file]});
    share.hidden = !native;
    const hint = box.querySelector('p');
    hint.textContent = native ? 'Elige WhatsApp en el menú de compartir.' : 'Descarga la imagen y adjúntala en WhatsApp.';
    share.onclick = async () => {
      try { await navigator.share({files:[file]}); }
      catch(error) {
        if(error.name !== 'AbortError') hint.textContent = 'Puedes descargar el PNG y adjuntarlo en WhatsApp.';
      }
    };
  } catch {
    if(box.isConnected) box.textContent='No se pudo preparar la imagen. Comprueba que se vean todas las fotos y vuelve a intentarlo.';
  }
}
