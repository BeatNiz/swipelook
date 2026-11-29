// Front-view fitting coordinates on the same 220 × 480 grid as the dress form.
// Each image keeps its own aspect ratio within the anatomical fitting area.
const frames = {
  socks:       [68, 343, 84, 94],
  bottoms:     [68, 171, 84, 249],
  dresses:     [50, 86, 120, 244],
  tops:        [44, 88, 132, 107],
  blouses:     [44, 88, 132, 107],
  vests:       [63, 90, 94, 101],
  jackets:     [38, 85, 144, 134],
  coats:       [32, 82, 156, 200],
  necklaces:   [91, 81, 38, 39],
  accessories: [85, 79, 50, 66],
  jewelry:     [25, 226, 25, 18],
  bags:        [134, 198, 56, 69],
  shoes:       [60, 403, 100, 49],
  glasses:     [88, 38, 44, 16],
  hats:        [77, 2, 66, 32]
};
const stackingOrder = Object.keys(frames);
const svgNS = 'http://www.w3.org/2000/svg';
const trimmedBounds = new Map();

function svgElement(tag, attributes) {
  const element = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function fittingArea(item) {
  const name = item.name.toLocaleLowerCase('es');
  if (item.category === 'bottoms' && /falda|skirt|short|bermuda/.test(name)) {
    return [52, 168, 116, /larga|maxi/.test(name) ? 230 : 95];
  }
  if (item.category === 'shoes' && /bota|botín|botines|boot/.test(name)) return [66, 380, 88, 72];
  if (item.category === 'accessories' && /cinturón|cinturon|correa|belt/.test(name)) return [79, 161, 62, 17];
  if (item.category === 'jewelry' && /arete|pendiente|earring/.test(name)) return [82, 49, 56, 20];
  return frames[item.category];
}

// Ignore transparent margins from the camera editor, iOS cutouts and old backups.
// Keep the original artwork and crop only its SVG viewport; no photo is rewritten.
function measureArtwork(source) {
  if (trimmedBounds.has(source)) return trimmedBounds.get(source);
  const result = new Promise(resolve => {
    const image = new Image();
    image.onload = () => {
      try {
        const scale = 180 / Math.max(image.naturalWidth, image.naturalHeight);
        const canvas = document.createElement('canvas');
        const width = canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        const height = canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const ctx = canvas.getContext('2d', {willReadFrequently: true});
        ctx.drawImage(image, 0, 0, width, height);
        const pixels = ctx.getImageData(0, 0, width, height).data;
        let left = width, top = height, right = -1, bottom = -1;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            if (pixels[(y * width + x) * 4 + 3] < 16) continue;
            left = Math.min(left, x); right = Math.max(right, x);
            top = Math.min(top, y); bottom = Math.max(bottom, y);
          }
        }
        if (right < left || bottom < top) return resolve(null);
        resolve({width, height, viewBox: [left, top, right - left + 1, bottom - top + 1].join(' ')});
      } catch { resolve(null); }
    };
    image.onerror = () => resolve(null);
    image.src = source;
  });
  if (trimmedBounds.size >= 24) trimmedBounds.delete(trimmedBounds.keys().next().value);
  trimmedBounds.set(source, result);
  return result;
}

function mountLayer(scene, item, frame) {
  const [x, y, width, height] = frame;
  const align = item.category === 'shoes' ? 'xMidYMax meet' : 'xMidYMin meet';
  const viewport = svgElement('svg', {x, y, width, height, preserveAspectRatio: align, 'data-slot': item.category});
  const garment = svgElement('image', {href: item.image, width, height, preserveAspectRatio: align});
  viewport.append(garment);
  scene.append(viewport);
  measureArtwork(item.image).then(bounds => {
    if (!bounds || !viewport.isConnected) return;
    garment.setAttribute('width', bounds.width);
    garment.setAttribute('height', bounds.height);
    garment.setAttribute('preserveAspectRatio', 'none');
    viewport.setAttribute('viewBox', bounds.viewBox);
  });
}

export function renderAvatar(container, items) {
  if (!container) return;
  const ordered = items.filter(item => item && Object.hasOwn(frames, item.category) && item.image)
    .sort((a, b) => stackingOrder.indexOf(a.category) - stackingOrder.indexOf(b.category));
  container.classList.add('avatar-stage');
  const names = ordered.map(item => item.name).join(', ');
  const scene = svgElement('svg', {
    viewBox: '0 0 220 480',
    class: 'avatar-figure',
    role: 'img',
    'aria-label': names ? 'Maniquí con ' + names : 'Maniquí sin prendas'
  });
  scene.append(svgElement('ellipse', {cx: 110, cy: 452, rx: 59, ry: 4, fill: '#82755c', opacity: '.15'}));
  scene.append(svgElement('image', {href: './art/mannequin.svg', width: 220, height: 480}));
  for (const item of ordered) {
    const frame = fittingArea(item);
    // Catalog footwear and socks are photographed individually. Mirror the
    // second foot only for these known assets; personal photos can show a pair.
    const isSingle = item.image.includes('wardrobe/') &&
      ((item.category === 'shoes' && ['shoe-1', 'shoe-2', 'shoe-3'].includes(item.id)) ||
        (item.category === 'socks' && item.id === 'socks'));
    if (isSingle) {
      const [, y, , height] = frame;
      const width = item.category === 'socks' ? 30 : 44;
      const leftFoot = [86 - width / 2, y, width, height];
      mountLayer(scene, item, leftFoot);
      const right = svgElement('g', {transform: 'translate(220) scale(-1 1)'});
      scene.append(right);
      mountLayer(right, item, leftFoot);
    } else {
      mountLayer(scene, item, frame);
    }
  }
  container.replaceChildren(scene);
}

