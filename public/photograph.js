export function hash(text) {
  let value = 2166136261;
  for (const character of text) {
    value = Math.imul(value ^ character.codePointAt(0), 16777619);
  }
  return value >>> 0;
}

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ seed >>> 15, 1 | seed);
    n ^= n + Math.imul(n ^ n >>> 7, 61 | n);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

function polygon(ctx, fill, points) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
}

function line(ctx, color, width, points) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.stroke();
}

function corridor(ctx, scene, rand, x, y) {
  const light = ctx.createRadialGradient(x, y, 14, x, y, 615);
  light.addColorStop(0, '#958d78');
  light.addColorStop(.3, '#4b493e');
  light.addColorStop(1, '#141613');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 840, 540);
  const wall = ctx.createLinearGradient(0, 0, 840, 0);
  wall.addColorStop(0, '#161916');
  wall.addColorStop(.49, '#4b493d');
  wall.addColorStop(1, '#20211c');
  polygon(ctx, wall, [[0, 0], [x - 30, y - 60], [x - 28, y + 48], [0, 540]]);
  polygon(ctx, wall, [[840, 0], [x + 29, y - 60], [x + 26, y + 48], [840, 540]]);
  const floor = ctx.createLinearGradient(0, y + 45, 0, 540);
  floor.addColorStop(0, '#585243');
  floor.addColorStop(.38, '#37332b');
  floor.addColorStop(1, '#26251f');
  polygon(ctx, floor, [[0, 540], [x - 32, y + 45], [x + 28, y + 45], [840, 540]]);
  const portal = scene === 'stairs' ? '#aea997' : '#b8ac8f';
  ctx.fillStyle = portal;
  ctx.fillRect(x - 17, y - 35, 34, 79);
  ctx.fillStyle = '#393932';
  ctx.fillRect(x - 18, y + 43, 37, 4);

  for (let i = 1; i < 7; i++) {
    const depth = 1.48 ** i;
    for (const side of [-1, 1]) {
      const edge = x + side * 29 * depth;
      const farEdge = x + side * 23 * depth;
      polygon(ctx, i % 2 ? '#171a176a' : '#12151268', [
        [farEdge, y - 28 * depth], [edge, y - 39 * depth], [edge, y + 41 * depth], [farEdge, y + 28 * depth],
      ]);
      line(ctx, '#b9ae8526', Math.max(1, depth * .29), [[edge, y - 39 * depth], [edge, y + 41 * depth]]);
    }
  }
  for (let i = 0; i < 9; i++) {
    const size = 42 * 1.35 ** i;
    const floorY = y + size * .94;
    const archTop = y - size * 1.67;
    ctx.beginPath();
    ctx.moveTo(x - size, floorY);
    ctx.lineTo(x - size, archTop + size * .48);
    ctx.quadraticCurveTo(x - size * .73, archTop, x, archTop);
    ctx.quadraticCurveTo(x + size * .73, archTop, x + size, archTop + size * .48);
    ctx.lineTo(x + size, floorY);
    ctx.strokeStyle = `rgba(16,15,13,${.20 + i * .05})`;
    ctx.lineWidth = size * .145;
    ctx.stroke();
    ctx.strokeStyle = `rgba(184,162,131,${.14 + rand() * .09})`;
    ctx.lineWidth = Math.max(1, size * .019);
    ctx.stroke();
    line(ctx, '#19191488', Math.max(1, size * .016), [[x - size, floorY], [x + size, floorY]]);
  }
  if (scene === 'stairs') {
    for (let i = 0; i < 13; i++) {
      const run = 45 * 1.18 ** i;
      const level = y + run;
      polygon(ctx, i % 2 ? '#2b2b24' : '#34342b', [[x - run, level], [x + run, level], [x + run * 1.13, level + run * .12], [x - run * 1.13, level + run * .12]]);
      line(ctx, '#a597784e', Math.max(1, run * .015), [[x - run, level], [x + run, level]]);
      line(ctx, '#151613d0', Math.max(1, run * .02), [[x - run, level + run * .14], [x + run, level + run * .14]]);
    }
    line(ctx, '#181912', 7, [[-30, y + 10], [x - 24, y + 15]]);
    line(ctx, '#554d3a', 2, [[-30, y + 7], [x - 24, y + 13]]);
  } else {
    for (let i = -6; i <= 6; i++) {
      line(ctx, '#b7a2841b', 1, [[x + i * 5, y + 50], [x + i * 128, 540]]);
    }
  }
}

function waterfront(ctx, scene, rand, x, y) {
  const sky = ctx.createLinearGradient(0, 0, 0, 540);
  sky.addColorStop(0, '#5b605c');
  sky.addColorStop(.45, '#abae9f');
  sky.addColorStop(.49, '#a6a799');
  sky.addColorStop(.7, '#555b55');
  sky.addColorStop(1, '#282e2b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 840, 540);
  for (let i = 0; i < 2400; i++) {
    const depth = rand() ** 2;
    const start = rand() * 840;
    const length = 1 + depth * rand() * 95;
    const level = y + depth * (540 - y);
    ctx.fillStyle = rand() > .46 ? '#c5cabc26' : '#171d1a32';
    ctx.fillRect(start, level, length, .5 + depth * 2.3);
  }
  if (scene === 'fog') {
    for (let i = 0; i < 160; i++) {
      const left = rand() * 840;
      const far = Math.abs(x - left) / 470;
      const height = 2 + far * rand() * 102;
      polygon(ctx, '#272e2a2c', [[left - height * .22, y + 15], [left, y + 11 - height], [left + height * .15, y + 15]]);
    }
    return;
  }
  polygon(ctx, '#272a25', [[x - 7, y + 1], [x + 7, y + 1], [735, 540], [46, 540]]);
  for (let i = 0; i < 33; i++) {
    const depth = .007 * 1.19 ** i;
    const level = y + depth * (540 - y);
    const left = x - 7 + (53 - x) * depth;
    const right = x + 7 + (734 - x) * depth;
    line(ctx, '#706b59a0', depth * 3 + .3, [[left, level], [right, level + depth * 4]]);
    line(ctx, '#121715bf', depth * 2 + .3, [[left, level + depth * 4], [right, level + depth * 8]]);
    if (i % 3 !== 0) continue;
    for (const post of [left, right]) {
      line(ctx, '#242923', depth * 26 + .4, [[post, level + depth * 15], [post - 7 * depth, level - 140 * depth]]);
      line(ctx, '#8f897260', depth * 4 + .5, [[post - 6 * depth, level + depth * 11], [post - 12 * depth, level - 137 * depth]]);
    }
  }
  for (const edge of [52, 737]) {
    line(ctx, '#30352e', 5, [[x, y + 1], [edge, 407]]);
    line(ctx, '#938d735e', 2, [[x, y], [edge, 403]]);
  }
}

function grain(ctx, rand, haze, missing, seed) {
  const { width, height } = ctx.canvas;
  const frame = ctx.getImageData(0, 0, width, height);
  const pixels = frame.data;
  const streaks = new Float32Array(height);
  for (let y = 0; y < height; y++) {
    streaks[y] = missing ? (y % 5 === 0 ? -8 : rand() < .037 ? (rand() - .45) * 33 : 0) : 0;
  }
  const fog = Array.from({ length: 21 * 15 }, () => rand());
  for (let y = 0; y < height; y++) {
    const fy = y / height * 13;
    const yi = Math.floor(fy);
    const dy = fy - yi;
    for (let x = 0; x < width; x++) {
      const fx = x / width * 19;
      const xi = Math.floor(fx);
      const dx = fx - xi;
      const near = fog[yi * 21 + xi] * (1 - dx) + fog[yi * 21 + xi + 1] * dx;
      const far = fog[(yi + 1) * 21 + xi] * (1 - dx) + fog[(yi + 1) * 21 + xi + 1] * dx;
      const drift = (near * (1 - dy) + far * dy - .3) * haze;
      const vignette = 1 - .48 * ((x / width - .49) ** 2 + (y / height - .38) ** 2);
      const i = (y * width + x) * 4;
      const halftone = (x % 4 === (y % 2) * 2 && y % 3 !== 0) ? -Math.max(0, 1 - Math.abs(pixels[i] - 135) / 135) * 17 : 0;
      const texture = (rand() - .5) * 24 + (rand() - .5) * 12 + streaks[y] + drift + halftone;
      for (let c = 0; c < 3; c++) pixels[i + c] = pixels[i + c] * vignette + texture;
    }
  }
  ctx.putImageData(frame, 0, 0);
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = rand() > .5 ? '#f7eee568' : '#211a174d';
    ctx.fillRect(rand() * width, rand() * height, rand() * 2 + .5, rand() * 1.5 + .4);
  }
  if (missing) {
    for (let i = 0; i < 8; i++) {
      const y = (seed % 41 + 49 * i + rand() * 11) % height;
      ctx.fillStyle = i % 2 ? '#f3e1cc2b' : '#10090970';
      ctx.fillRect(rand() * 70, y, width * (.22 + rand() * .73), 1 + rand() * 2);
    }
  }
}

function missingEmulsion(ctx, patch, seed) {
  const { x, y, width, height } = patch;
  const rand = random(seed ^ 0xde60bb);
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  const points = Array.from({ length: 27 }, (_, i) => {
    const angle = i / 27 * Math.PI * 2;
    const edge = .74 + rand() * .31;
    const skew = Math.sin(angle * 3 + seed % 7) * .13;
    return [centerX + (Math.cos(angle) * (edge + skew) + .24 * Math.sin(angle)) * width / 2,
      centerY + Math.sin(angle) * height * (edge + skew) / 2];
  });
  const fibre = ctx.createRadialGradient(centerX - width * .09, centerY - height * .12, 0, centerX, centerY, width * .55);
  fibre.addColorStop(0, '#e0cfb4');
  fibre.addColorStop(.49, '#d7c3a5');
  fibre.addColorStop(.79, '#ad8b6bd6');
  fibre.addColorStop(1, '#3b211a9e');
  ctx.save();
  ctx.filter = 'blur(1.3px)';
  polygon(ctx, fibre, points);
  ctx.strokeStyle = '#412c255f';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.filter = 'none';
  ctx.clip();
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 3 ? '#52382629' : '#f5e9d27a';
    ctx.fillRect(x + rand() * width, y + rand() * height, 1 + rand() * 5, 1 + rand() * 1.4);
  }
  ctx.restore();
}

function figure(ctx, x, ground, photographed) {
  ctx.save();
  ctx.globalAlpha = photographed ? .23 : .27;
  ctx.filter = photographed ? 'blur(4.5px)' : 'blur(2px)';
  const density = ctx.createLinearGradient(x, ground - 76, x, ground + 3);
  density.addColorStop(0, '#252320d0');
  density.addColorStop(.55, '#1d1a17');
  density.addColorStop(1, '#4a403521');
  ctx.fillStyle = density;
  ctx.beginPath();
  ctx.ellipse(x + 2, ground - 66, 9, 13, -.18, 0, Math.PI * 2);
  ctx.moveTo(x - 19, ground - 4);
  ctx.bezierCurveTo(x - 16, ground - 29, x - 26, ground - 48, x - 5, ground - 57);
  ctx.bezierCurveTo(x + 17, ground - 58, x + 22, ground - 43, x + 15, ground - 24);
  ctx.quadraticCurveTo(x + 19, ground - 9, x + 12, ground + 1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPhoto(ctx, image, seed) {
  const { width, height } = ctx.canvas;
  const scale = Math.max(width / image.width, height / image.height) * (1.06 + seed % 16 / 100);
  const w = image.width * scale;
  const h = image.height * scale;
  ctx.filter = 'grayscale(1) sepia(.31) brightness(.84) contrast(1.06)';
  ctx.drawImage(image, -(w - width) * (.25 + seed % 51 / 100), -(h - height) * .45, w, h);
}

let fallbackCanvas;
export function drawExposure(canvas, { seed, scene, image, partial = false, haunted = false, last = false, damaged = true }) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const rand = random(seed);
  const x = 348 + rand() * 144;
  const y = 238 + rand() * 66;
  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (image) {
    drawPhoto(ctx, image, seed);
  } else {
    // Soften the composed negative once. A filter on each grain stroke stalls software canvas.
    fallbackCanvas ??= document.createElement('canvas');
    if (fallbackCanvas.width !== canvas.width) fallbackCanvas.width = canvas.width;
    if (fallbackCanvas.height !== canvas.height) fallbackCanvas.height = canvas.height;
    const fallback = fallbackCanvas.getContext('2d');
    if (scene === 'pier' || scene === 'fog') waterfront(fallback, scene, rand, x, y);
    else corridor(fallback, scene, rand, x, y);
    ctx.filter = 'blur(2px)';
    ctx.drawImage(fallbackCanvas, 0, 0);
  }
  ctx.restore();

  const halation = ctx.createRadialGradient(x, y - 4, 2, x, y - 4, 240);
  halation.addColorStop(0, last ? '#d6be918a' : '#deceb064');
  halation.addColorStop(.45, '#d0bc8f24');
  halation.addColorStop(1, '#d0bc8f00');
  ctx.fillStyle = halation;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const missing = damaged ? {
    x: 68 + seed % 582,
    y: 57 + seed % (partial ? 131 : 288),
    width: 85 + seed % 58,
    height: 49 + seed % 49,
  } : null;
  if (haunted && !last) {
    let figureX = x - 9;
    const right = missing && missing.x + missing.width;
    const ground = partial ? 307 : y + 100;
    if (missing && figureX + 23 > missing.x && figureX - 23 < right &&
        ground > missing.y && ground - 78 < missing.y + missing.height) {
      figureX = figureX < missing.x + missing.width / 2 ? missing.x - 26 : right + 26;
    }
    figure(ctx, figureX, ground, Boolean(image));
  }
  if (missing) missingEmulsion(ctx, missing, seed);
  grain(ctx, rand, scene === 'fog' ? 29 : 19, missing, seed);
  if (partial) {
    const start = 296;
    const shift = 4 + seed % 24;
    ctx.drawImage(canvas, 0, start, 840 - shift, 14, shift, start, 840 - shift, 14);
    const fault = ctx.createLinearGradient(0, start, canvas.width, canvas.height);
    fault.addColorStop(0, '#261b17');
    fault.addColorStop(.55, '#1b1411');
    fault.addColorStop(1, '#241a15');
    ctx.fillStyle = fault;
    ctx.fillRect(0, start + 14, 840, 230);
    ctx.fillStyle = '#80705b77';
    ctx.fillRect(0, start + 14, 840, 2);
    for (let i = 0; i < 1700; i++) {
      ctx.fillStyle = i % 2 ? '#ac967023' : '#0b090723';
      ctx.fillRect(rand() * 840, start + 16 + rand() * 228, rand() * 7, rand() * 2);
    }
    for (let i = 0; i < 21; i++) {
      ctx.fillStyle = i % 4 === 0 ? '#ceb08928' : '#82665015';
      ctx.fillRect(rand() * 86, start + 19 + rand() * 173, 80 + rand() * 720, 1 + (i % 2));
    }
  }
}

const photos = new Map();
export function loadPhoto(route) {
  if (!photos.has(route)) {
    photos.set(route, (async () => {
      // The probe avoids a 404 for an optional asset while keeping file URLs static.
      const offline = document.querySelector('#offline-note')?.hidden === false;
      if (offline) {
        if (route !== 'home') return null;
      } else {
        const response = await fetch(`/prints/?photo=${route}`);
        if (await response.text() !== 'available') return null;
      }
      const image = new Image();
      image.src = `/prints/photos/${route}.jpg`;
      await image.decode();
      return image;
    })().catch(() => null));
  }
  return photos.get(route);
}
