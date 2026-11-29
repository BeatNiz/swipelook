/* Local-only photo editor. A removed pixel must be connected to the frame
   and close to a color representative of the backdrop. */
function cutBackdrop(source, tolerance) {
  const {width, height, data} = source;
  const result = new ImageData(new Uint8ClampedArray(data), width, height);
  const samples = [];
  function sample(x, y) {
    const i = (y * width + x) * 4;
    if (data[i + 3] > 220) samples.push([data[i], data[i + 1], data[i + 2]]);
  }
  for (let n = 0; n <= 20; n++) {
    const x = Math.round((width - 1) * n / 20);
    const y = Math.round((height - 1) * n / 20);
    sample(x, 0); sample(x, height - 1); sample(0, y); sample(width - 1, y);
  }
  const distance = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  const ordered = samples.map(color => ({
    color, count: samples.filter(other => distance(color, other) < 25).length
  })).sort((a, b) => b.count - a.count);
  const palette = [];
  for (const {color, count} of ordered) {
    if (count < Math.max(2, samples.length * 0.11)) break;
    if (palette.every(other => distance(color, other) >= 25)) palette.push(color);
    if (palette.length === 4) break;
  }
  const seen = new Uint8Array(width * height);
  const queue = new Uint32Array(width * height);
  let head = 0, tail = 0;
  function offer(pixel) {
    if (seen[pixel]) return;
    seen[pixel] = 1;
    const i = pixel * 4;
    if (data[i + 3] !== 0 && !palette.some(color =>
      Math.abs(data[i] - color[0]) <= tolerance &&
      Math.abs(data[i + 1] - color[1]) <= tolerance &&
      Math.abs(data[i + 2] - color[2]) <= tolerance)) return;
    result.data[i + 3] = 0;
    queue[tail++] = pixel;
  }
  for (let x = 0; x < width; x++) { offer(x); offer((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { offer(y * width); offer((y + 1) * width - 1); }
  while (head < tail) {
    const p = queue[head++], x = p % width;
    if (x > 0) offer(p - 1);
    if (x + 1 < width) offer(p + 1);
    if (p >= width) offer(p - width);
    if (p + width < seen.length) offer(p + width);
  }
  return result;
}

export async function editPhoto(file, {autoCut = false} = {}) {
  if (!file) return null;
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
  } catch {
    throw new Error("El iPhone no pudo abrir esta imagen. Prueba una foto JPEG o PNG.");
  } finally { URL.revokeObjectURL(url); }

  const dialog = document.createElement("dialog");
  dialog.className = "sl-photo-editor";
  dialog.setAttribute("aria-label", "Editar foto de la prenda");
  dialog.innerHTML = `
    <style>
      .sl-photo-editor{box-sizing:border-box;width:min(94vw,30rem);max-height:90dvh;overflow:auto;border:1px solid #aa939b;border-radius:20px;background:#fffbfa;color:#382831;padding:1rem;box-shadow:0 1rem 4rem #0004;font:1rem/1.4 system-ui;overscroll-behavior:contain}
      .sl-photo-editor::backdrop{background:#24172199}
      .sl-photo-editor *{box-sizing:border-box}
      .sl-photo-editor h2{margin:0 0 .7rem;font:600 1.5rem/1.2 Georgia,serif}
      .sl-photo-editor p{font:normal .9rem/1.4 system-ui;margin:.4rem 0}
      .sl-photo-editor .stage{display:grid;place-items:center;border-radius:12px;overflow:hidden;background:repeating-conic-gradient(#f3e9eb 0 25%,#fff 0 50%) 0 0/18px 18px}
      .sl-photo-editor canvas{position:static;display:block;width:auto;height:auto;max-width:100%;max-height:40dvh;touch-action:pan-y}
      .sl-photo-editor .row{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap;margin:.65rem 0}
      .sl-photo-editor button{position:static;flex:1;display:block;border:1px solid #a58a96;border-radius:11px;background:#fff;color:#382831;padding:.5rem .65rem;min-height:44px;font:600 .9rem system-ui;white-space:nowrap}
      .sl-photo-editor button[aria-pressed=true],.sl-photo-editor .accept{background:#613349;color:white}
      .sl-photo-editor button:disabled{opacity:.5}
      .sl-photo-editor [hidden]{display:none!important}
      .sl-photo-editor label{display:flex;gap:.75rem;align-items:center;font:.9rem system-ui;margin:.5rem 0}
      .sl-photo-editor input{min-width:3rem;width:auto;flex:1;accent-color:#783855}
      .sl-photo-editor .error{color:#9e193e}
      @media(prefers-color-scheme:dark){.sl-photo-editor{background:#29232a;color:#fff}.sl-photo-editor .error{color:#ffbcc9}}
    </style>
    <h2>Editar foto</h2>
    <div class="stage"><canvas aria-label="Vista previa de la prenda"></canvas></div>
    <div class="row"><button data-role="original" aria-pressed="true">Original</button><button data-role="cut" aria-pressed="false">Quitar fondo</button></div>
    <section hidden data-role="settings">
      <p>Funciona mejor con un fondo liso. Ajusta el recorte o borra los restos con el dedo.</p>
      <label>Tolerancia <input data-role="tolerance" type="range" min="4" max="95" value="34"></label>
      <div class="row"><button data-role="erase" aria-pressed="false">Borrador</button><button data-role="undo" disabled>Deshacer trazo</button></div>
      <label hidden data-role="sizeLabel">Grosor <input data-role="size" type="range" min="1" max="18" value="5"></label>
    </section>
    <p hidden role="alert" class="error"></p>
    <div class="row"><button data-role="cancel">Cancelar</button><button data-role="save" class="accept">Usar foto</button></div>`;
  const control = name => dialog.querySelector('[data-role="' + name + '"]');
  const canvas = dialog.querySelector("canvas");
  const ratio = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  const ctx = canvas.getContext("2d", {willReadFrequently:true});
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const original = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let trimmed, cut = false, erase = false, activePointer = null;
  const strokes = [];
  function line(from, to, width) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = width; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x + 0.01, to.y); ctx.stroke();
    ctx.restore();
  }
  function render() {
    if (cut && !trimmed) trimmed = cutBackdrop(original, Number(control("tolerance").value));
    ctx.putImageData(cut ? trimmed : original, 0, 0);
    if (cut) for (const {points, width} of strokes) points.forEach((p,i) => line(points[Math.max(i - 1, 0)], p, width));
    control("settings").hidden = !cut;
    control("original").setAttribute("aria-pressed", String(!cut));
    control("cut").setAttribute("aria-pressed", String(cut));
    control("erase").setAttribute("aria-pressed", String(erase));
    control("sizeLabel").hidden = !erase;
    control("undo").disabled = !strokes.length;
    canvas.style.touchAction = cut && erase ? "none" : "pan-y";
  }
  if (autoCut) {
    const candidate = cutBackdrop(original, Number(control("tolerance").value));
    let visible = 0, removed = 0;
    for (let alpha = 3; alpha < original.data.length; alpha += 4) {
      if (!original.data[alpha]) continue;
      visible++;
      if (!candidate.data[alpha]) removed++;
    }
    // A nearly blank or unchanged mask is a poor first preview.
    const fraction = visible ? removed / visible : 0;
    cut = fraction >= 0.025 && fraction <= 0.985;
    if (cut) trimmed = candidate;
    const feedback = document.createElement("p");
    feedback.textContent = cut
      ? "Recorte automático listo. Revisa los bordes antes de usar la foto."
      : "Se conservó la original. Prueba Quitar fondo para ajustar el recorte.";
    dialog.querySelector("h2").after(feedback);
    render();
  }
  control("cut").onclick = () => { cut = true; render(); };
  control("original").onclick = () => { cut = false; erase = false; render(); };
  control("tolerance").onchange = () => { trimmed = null; render(); };
  control("erase").onclick = () => { erase = !erase; render(); };
  control("undo").onclick = () => { strokes.pop(); render(); };
  function position(event) {
    const rect = canvas.getBoundingClientRect();
    return {x: (event.clientX - rect.left) * canvas.width / rect.width,
            y: (event.clientY - rect.top) * canvas.height / rect.height};
  }
  canvas.onpointerdown = event => {
    if (!cut || !erase || activePointer !== null) return;
    activePointer = event.pointerId; canvas.setPointerCapture(activePointer);
    const p = position(event), width = Math.max(canvas.width, canvas.height) * Number(control("size").value) / 100;
    strokes.push({points:[p], width}); line(p,p,width); control("undo").disabled = false;
  };
  canvas.onpointermove = event => {
    if (event.pointerId !== activePointer) return;
    const stroke = strokes.at(-1), p = position(event);
    line(stroke.points.at(-1), p, stroke.width); stroke.points.push(p);
  };
  canvas.onlostpointercapture = () => { activePointer = null; };
  document.body.append(dialog);
  return new Promise(resolve => {
    let value = null;
    dialog.onclose = () => {
      dialog.remove(); canvas.width = canvas.height = 1;
      resolve(value);
    };
    control("cancel").onclick = () => dialog.close();
    control("save").onclick = () => {
      const output = encodeGarmentCanvas(canvas, ctx);
      if (!output) {
        const msg = dialog.querySelector(".error");
        msg.textContent = "No quedan píxeles visibles. Reduce la tolerancia, deshaz un trazo o elige Original.";
        msg.hidden = false; return;
      }
      if (output === "data:,") {
        const msg = dialog.querySelector(".error");
        msg.textContent = "No se pudo guardar la imagen. Intenta con una foto más pequeña.";
        msg.hidden = false; return;
      }
      value = output; dialog.close();
    };
    dialog.showModal();
  });
}

// Transparent padding would shrink the garment inside its mannequin slot.
function encodeGarmentCanvas(canvas, ctx) {
  const {width, height} = canvas;
  const pixels = ctx.getImageData(0, 0, width, height).data;
  let left = width, right = -1, top = height, bottom = -1, transparent = false;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = pixels[(y * width + x) * 4 + 3];
      if (alpha < 255) transparent = true;
      if (!alpha) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = y;
    }
  }
  if (right < left) return null;
  if (!transparent) return canvas.toDataURL("image/jpeg", .84);
  if (left === 0 && top === 0 && right === width - 1 && bottom === height - 1)
    return canvas.toDataURL("image/png");
  const crop = document.createElement("canvas");
  crop.width = right - left + 1; crop.height = bottom - top + 1;
  crop.getContext("2d").drawImage(canvas, -left, -top);
  return crop.toDataURL("image/png");
}

export function attachCutoutImport(form, onPhoto) {
  const actions = form.querySelector(".modalbuttons");
  const pasteButton = document.createElement("button");
  pasteButton.type = "button";
  pasteButton.textContent = "Pegar recorte";
  actions.append(pasteButton);

  const help = document.createElement("details");
  help.style.margin = ".5rem 0 1rem";
  help.innerHTML = `<summary>Recortar con Fotos en el iPhone</summary>
    <ol><li>Abre la foto en Fotos. Mantén el dedo sobre la prenda hasta que se ilumine su contorno.</li>
    <li>Toca <strong>Copiar</strong>. Regresa aquí, toca <strong>Pegar recorte</strong> y autoriza el pegado si iOS te lo pide.</li></ol>
    <p>Si Fotos agrupa varias piezas, prueba con una foto de la prenda sola. También puedes abrir la foto en Galería y usar Quitar fondo o el borrador.</p>
    <label>Pegado manual<textarea rows="1" aria-label="Pegar imagen copiada" placeholder="Mantén pulsado aquí y elige Pegar"></textarea></label>`;
  actions.after(help);
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.style.margin = ".5rem 0";
  status.hidden = true;
  help.after(status);
  const manual = help.querySelector("textarea");
  const showMessage = text => {
    status.textContent = text;
    status.hidden = !text;
  };
  let editing = false;
  async function importBlob(blob) {
    if (editing || !form.isConnected) return;
    editing = true;
    try {
      const image = await editPhoto(blob);
      if (image && form.isConnected) {
        onPhoto(image);
        showMessage("Recorte listo para guardar.");
      }
    } catch (error) { showMessage(error.message); }
    finally { editing = false; }
  }
  function manualPaste(message) {
    help.open = true;
    showMessage(message);
    manual.focus();
  }
  pasteButton.onclick = async () => {
    showMessage("");
    if (typeof navigator.clipboard?.read !== "function") {
      manualPaste("Mantén pulsado el campo de pegado manual y elige Pegar.");
      return;
    }
    pasteButton.disabled = true;
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.includes("image/png") ? "image/png" :
          item.types.find(value => /^image\/(jpeg|webp|heic|heif)$/i.test(value));
        if (type) {
          await importBlob(await item.getType(type));
          return;
        }
      }
      manualPaste("Copia una prenda en Fotos y vuelve a pegarla aquí.");
    } catch {
      manualPaste("Usa el pegado manual o importa el recorte guardado desde Galería.");
    } finally { pasteButton.disabled = false; }
  };
  form.addEventListener("paste", event => {
    const files = [...(event.clipboardData?.files ?? [])];
    const image = files.find(file => file.type === "image/png") ??
      files.find(file => file.type.startsWith("image/"));
    if (!image) {
      if (event.target === manual) {
        event.preventDefault();
        showMessage("El portapapeles no contiene una imagen. Copia el sujeto desde Fotos.");
      }
      return;
    }
    event.preventDefault();
    importBlob(image);
  });
}
