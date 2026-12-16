/**
 * Client-Side Photo Studio Canvas Engine
 * -------------------------------------
 * Renders single-photo filters/frames and 2-to-6 photo collages onto HTML5
 * Canvas and exports high-res Blobs ready for IndexedDB gallery storage.
 */

export const STUDIO_FILTERS = [
  {
    id: 'original',
    name: 'Natural',
    cssFilter: '',
    tint: null,
    swatch: 'linear-gradient(135deg, #fff5f8, #f7d9e4)',
  },
  {
    id: 'rose-glow',
    name: 'Rose Glow',
    cssFilter: 'brightness(1.05) saturate(1.12) contrast(1.02)',
    tint: 'rgba(244, 152, 188, 0.14)',
    swatch: 'linear-gradient(135deg, #ffd4e5, #ee8eb5)',
  },
  {
    id: 'peach-dream',
    name: 'Peach Dream',
    cssFilter: 'brightness(1.06) saturate(1.16) sepia(0.16) contrast(0.97)',
    tint: 'rgba(255, 196, 178, 0.14)',
    swatch: 'linear-gradient(135deg, #ffe2d2, #f5a995)',
  },
  {
    id: 'film-35mm',
    name: '35mm Film',
    cssFilter: 'contrast(1.09) saturate(0.92) sepia(0.18) brightness(0.98)',
    tint: 'rgba(232, 180, 196, 0.09)',
    swatch: 'linear-gradient(135deg, #eed2db, #c68fa3)',
  },
  {
    id: 'cotton-pastel',
    name: 'Soft Pastel',
    cssFilter: 'brightness(1.11) contrast(0.9) saturate(1.06)',
    tint: 'rgba(255, 224, 238, 0.16)',
    swatch: 'linear-gradient(135deg, #fff1f8, #f9cbe0)',
  },
  {
    id: 'bw-editorial',
    name: 'B&W Classic',
    cssFilter: 'grayscale(1) contrast(1.12) brightness(1.04)',
    tint: null,
    swatch: 'linear-gradient(135deg, #f3edf0, #7a656f)',
  },
];

export const COLLAGE_COUNTS = [2, 3, 4, 5, 6];

export const COLLAGE_LAYOUTS = [
  { id: 'duo-side', name: 'Side by Side', slots: 2, width: 1080, height: 780 },
  { id: 'duo-stack', name: 'Top & Bottom', slots: 2, width: 860, height: 1120 },
  { id: 'trio-editorial', name: '1 Big + 2', slots: 3, width: 1080, height: 1080 },
  { id: 'trio-strip', name: 'Photo Strip', slots: 3, width: 680, height: 1280 },
  { id: 'quad-grid', name: '2×2 Grid', slots: 4, width: 1080, height: 1080 },
  { id: 'quad-feature', name: '1 Big + 3', slots: 4, width: 1080, height: 1080 },
  { id: 'penta-grid', name: '2 + 3 Mix', slots: 5, width: 1080, height: 1040 },
  { id: 'hexa-grid', name: '2×3 Grid', slots: 6, width: 960, height: 1200 },
  { id: 'hexa-wide', name: '3×2 Wide', slots: 6, width: 1200, height: 880 },
];

export const FRAME_THEMES = [
  { id: 'blush-white', name: 'Cream', bg: '#fff8fa', text: '#5c2a40' },
  { id: 'soft-petal', name: 'Petal', bg: '#fde6ef', text: '#5c2a40' },
  { id: 'rosewater', name: 'Rose', bg: '#fbd1e2', text: '#5c2a40' },
  { id: 'berry-ink', name: 'Berry', bg: '#5a263c', text: '#fff5f8' },
];

export const STUDIO_STICKERS = ['', '💕', '🌸', '✨', '🎀', '🦋'];

export function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load photo for editing.'));
    img.src = src;
  });
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawEmptySlotPlaceholder(ctx, x, y, w, h, cornerRadius, slotNum) {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, cornerRadius);
  ctx.fillStyle = 'rgba(253, 224, 236, 0.72)';
  ctx.fill();
  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(201, 91, 135, 0.55)';
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.fillStyle = '#a84770';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`+ Photo ${slotNum}`, x + w / 2, y + h / 2);
  ctx.restore();
}

function drawImageCover(
  ctx,
  img,
  dx,
  dy,
  dw,
  dh,
  cornerRadius,
  filterString,
  tintColor,
  warmth
) {
  ctx.save();
  drawRoundedRectPath(ctx, dx, dy, dw, dh, cornerRadius);
  ctx.clip();

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = dw / dh;

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  if (filterString && 'filter' in ctx) {
    ctx.filter = filterString;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  if ('filter' in ctx) {
    ctx.filter = 'none';
  }

  if (tintColor) {
    ctx.fillStyle = tintColor;
    ctx.fillRect(dx, dy, dw, dh);
  }

  if (warmth !== 0) {
    const alpha = Math.min(0.24, Math.abs(warmth) / 140);
    ctx.fillStyle =
      warmth > 0
        ? `rgba(255, 178, 130, ${alpha})`
        : `rgba(218, 175, 255, ${alpha})`;
    ctx.fillRect(dx, dy, dw, dh);
  }

  ctx.restore();
}

function buildFilterString(filterId, brightness, contrast) {
  const preset =
    STUDIO_FILTERS.find((f) => f.id === filterId) || STUDIO_FILTERS[0];
  const parts = [];
  if (preset.cssFilter) parts.push(preset.cssFilter);
  if (brightness !== 100) parts.push(`brightness(${(brightness / 100).toFixed(2)})`);
  if (contrast !== 100) parts.push(`contrast(${(contrast / 100).toFixed(2)})`);
  return {
    filterString: parts.join(' ').trim(),
    tintColor: preset.tint,
  };
}

function getLayoutRects(layoutId, width, height, padding, hasFooter) {
  const footerHeight = hasFooter ? Math.round(height * 0.095) : 0;
  const innerX = padding;
  const innerY = padding;
  const innerW = width - padding * 2;
  const innerH = height - padding * 2 - footerHeight;
  const gap = padding;

  if (layoutId === 'duo-side') {
    const cellW = (innerW - gap) / 2;
    return [
      { x: innerX, y: innerY, w: cellW, h: innerH },
      { x: innerX + cellW + gap, y: innerY, w: cellW, h: innerH },
    ];
  }

  if (layoutId === 'duo-stack') {
    const cellH = (innerH - gap) / 2;
    return [
      { x: innerX, y: innerY, w: innerW, h: cellH },
      { x: innerX, y: innerY + cellH + gap, w: innerW, h: cellH },
    ];
  }

  if (layoutId === 'trio-editorial') {
    const topH = innerH * 0.54 - gap / 2;
    const botH = innerH - topH - gap;
    const botW = (innerW - gap) / 2;
    return [
      { x: innerX, y: innerY, w: innerW, h: topH },
      { x: innerX, y: innerY + topH + gap, w: botW, h: botH },
      { x: innerX + botW + gap, y: innerY + topH + gap, w: botW, h: botH },
    ];
  }

  if (layoutId === 'trio-strip') {
    const cellH = (innerH - gap * 2) / 3;
    return [
      { x: innerX, y: innerY, w: innerW, h: cellH },
      { x: innerX, y: innerY + cellH + gap, w: innerW, h: cellH },
      { x: innerX, y: innerY + (cellH + gap) * 2, w: innerW, h: cellH },
    ];
  }

  if (layoutId === 'quad-feature') {
    const topH = innerH * 0.58 - gap / 2;
    const botH = innerH - topH - gap;
    const botW = (innerW - gap * 2) / 3;
    return [
      { x: innerX, y: innerY, w: innerW, h: topH },
      { x: innerX, y: innerY + topH + gap, w: botW, h: botH },
      { x: innerX + botW + gap, y: innerY + topH + gap, w: botW, h: botH },
      { x: innerX + (botW + gap) * 2, y: innerY + topH + gap, w: botW, h: botH },
    ];
  }

  if (layoutId === 'penta-grid') {
    const topH = innerH * 0.52 - gap / 2;
    const botH = innerH - topH - gap;
    const topW = (innerW - gap) / 2;
    const botW = (innerW - gap * 2) / 3;
    return [
      { x: innerX, y: innerY, w: topW, h: topH },
      { x: innerX + topW + gap, y: innerY, w: topW, h: topH },
      { x: innerX, y: innerY + topH + gap, w: botW, h: botH },
      { x: innerX + botW + gap, y: innerY + topH + gap, w: botW, h: botH },
      { x: innerX + (botW + gap) * 2, y: innerY + topH + gap, w: botW, h: botH },
    ];
  }

  if (layoutId === 'hexa-grid') {
    const cellW = (innerW - gap) / 2;
    const cellH = (innerH - gap * 2) / 3;
    return [
      { x: innerX, y: innerY, w: cellW, h: cellH },
      { x: innerX + cellW + gap, y: innerY, w: cellW, h: cellH },
      { x: innerX, y: innerY + cellH + gap, w: cellW, h: cellH },
      { x: innerX + cellW + gap, y: innerY + cellH + gap, w: cellW, h: cellH },
      { x: innerX, y: innerY + (cellH + gap) * 2, w: cellW, h: cellH },
      { x: innerX + cellW + gap, y: innerY + (cellH + gap) * 2, w: cellW, h: cellH },
    ];
  }

  if (layoutId === 'hexa-wide') {
    const cellW = (innerW - gap * 2) / 3;
    const cellH = (innerH - gap) / 2;
    return [
      { x: innerX, y: innerY, w: cellW, h: cellH },
      { x: innerX + cellW + gap, y: innerY, w: cellW, h: cellH },
      { x: innerX + (cellW + gap) * 2, y: innerY, w: cellW, h: cellH },
      { x: innerX, y: innerY + cellH + gap, w: cellW, h: cellH },
      { x: innerX + cellW + gap, y: innerY + cellH + gap, w: cellW, h: cellH },
      { x: innerX + (cellW + gap) * 2, y: innerY + cellH + gap, w: cellW, h: cellH },
    ];
  }

  // quad-grid (2x2)
  const cellW = (innerW - gap) / 2;
  const cellH = (innerH - gap) / 2;
  return [
    { x: innerX, y: innerY, w: cellW, h: cellH },
    { x: innerX + cellW + gap, y: innerY, w: cellW, h: cellH },
    { x: innerX, y: innerY + cellH + gap, w: cellW, h: cellH },
    { x: innerX + cellW + gap, y: innerY + cellH + gap, w: cellW, h: cellH },
  ];
}

function drawVectorHeart(ctx, cx, cy, size, fill) {
  ctx.save();
  ctx.translate(cx, cy - size * 0.65);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size * 0.1, -size * 0.15, -size * 0.95, -size * 0.1, -size * 0.95, size * 0.42);
  ctx.bezierCurveTo(-size * 0.95, size * 0.88, -size * 0.25, size * 1.18, 0, size * 1.42);
  ctx.bezierCurveTo(size * 0.25, size * 1.18, size * 0.95, size * 0.88, size * 0.95, size * 0.42);
  ctx.bezierCurveTo(size * 0.95, -size * 0.1, size * 0.1, -size * 0.15, 0, size * 0.35);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawVectorSticker(ctx, sticker, cx, cy) {
  ctx.save();
  ctx.shadowColor = 'rgba(92, 42, 64, 0.25)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;

  if (sticker === '💕') {
    drawVectorHeart(ctx, cx - 10, cy + 2, 18, '#f06292');
    drawVectorHeart(ctx, cx + 14, cy - 8, 13, '#ff9ec2');
  } else if (sticker === '🌸') {
    ctx.translate(cx, cy);
    for (let i = 0; i < 5; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -14, 9, 14, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f9a8c9';
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe08a';
    ctx.fill();
  } else if (sticker === '✨') {
    const drawStar = (x, y, r, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        const ox = Math.cos(a) * r;
        const oy = Math.sin(a) * r;
        const ix = Math.cos(a + Math.PI / 4) * (r * 0.28);
        const iy = Math.sin(a + Math.PI / 4) * (r * 0.28);
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    };
    drawStar(cx - 4, cy + 2, 20, '#ffd466');
    drawStar(cx + 16, cy - 14, 11, '#ff9ec2');
  } else if (sticker === '🎀') {
    ctx.translate(cx, cy);
    ctx.fillStyle = '#ee6292';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-24, -20, -24, 0);
    ctx.quadraticCurveTo(-24, 18, 0, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(24, -20, 24, 0);
    ctx.quadraticCurveTo(24, 18, 0, 2);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#d9487a';
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.lineTo(-14, 22);
    ctx.moveTo(2, 4);
    ctx.lineTo(14, 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#ff9ec2';
    ctx.fill();
  } else if (sticker === '🦋') {
    ctx.translate(cx, cy);
    ctx.fillStyle = '#f282af';
    ctx.beginPath();
    ctx.ellipse(-12, -6, 14, 11, -0.45, 0, Math.PI * 2);
    ctx.ellipse(12, -6, 14, 11, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbc0d8';
    ctx.beginPath();
    ctx.ellipse(-9, 10, 10, 8, 0.35, 0, Math.PI * 2);
    ctx.ellipse(9, 10, 10, 8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c2a40';
    ctx.beginPath();
    ctx.ellipse(0, 2, 3, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.font = '50px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sticker, cx, cy);
  }
  ctx.restore();
}

export async function renderStudioCanvas(canvas, config) {
  const {
    mode,
    images,
    filterId,
    brightness,
    contrast,
    warmth,
    frameThemeId,
    padding,
    cornerRadius,
    caption,
    sticker,
    collageLayoutId,
  } = config;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const theme =
    FRAME_THEMES.find((t) => t.id === frameThemeId) || FRAME_THEMES[0];
  const { filterString, tintColor } = buildFilterString(
    filterId,
    brightness,
    contrast
  );
  const trimmedCaption = caption.trim();
  const hasFooter = Boolean(trimmedCaption) || padding >= 24;

  if (mode === 'single') {
    const img = images[0];
    if (!img) return;
    const targetW = 1080;
    const aspect = img.naturalHeight / img.naturalWidth;
    const clampedAspect = Math.max(0.68, Math.min(1.42, aspect));
    const photoW = targetW - padding * 2;
    const photoH = Math.round(photoW * clampedAspect);
    const footerH = trimmedCaption ? 104 : padding >= 28 ? 64 : 0;
    const targetH = photoH + padding * 2 + footerH;

    canvas.width = targetW;
    canvas.height = targetH;

    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, targetW, targetH);

    drawImageCover(
      ctx,
      img,
      padding,
      padding,
      photoW,
      photoH,
      cornerRadius,
      filterString,
      tintColor,
      warmth
    );

    if (trimmedCaption) {
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 600 38px Georgia, serif';
      ctx.fillText(trimmedCaption, targetW / 2, padding + photoH + footerH / 2 + 6);
    }

    if (sticker) {
      drawVectorSticker(ctx, sticker, targetW - padding - 46, padding + photoH - 42);
    }
    return;
  }

  // Collage Mode (supports null slots cleanly)
  const layout =
    COLLAGE_LAYOUTS.find((l) => l.id === collageLayoutId) || COLLAGE_LAYOUTS[0];
  canvas.width = layout.width;
  canvas.height = layout.height;

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, layout.width, layout.height);

  const rects = getLayoutRects(
    layout.id,
    layout.width,
    layout.height,
    Math.max(10, padding),
    hasFooter
  );

  rects.forEach((rect, idx) => {
    const img = images[idx];
    if (!img) {
      drawEmptySlotPlaceholder(
        ctx,
        rect.x,
        rect.y,
        rect.w,
        rect.h,
        cornerRadius,
        idx + 1
      );
      return;
    }

    drawImageCover(
      ctx,
      img,
      rect.x,
      rect.y,
      rect.w,
      rect.h,
      cornerRadius,
      filterString,
      tintColor,
      warmth
    );
  });

  if (trimmedCaption) {
    ctx.fillStyle = theme.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 600 34px Georgia, serif';
    ctx.fillText(
      trimmedCaption,
      layout.width / 2,
      layout.height - Math.round(layout.height * 0.052)
    );
  }

  if (sticker) {
    drawVectorSticker(
      ctx,
      sticker,
      layout.width - Math.max(14, padding) - 38,
      layout.height - 42
    );
  }
}

export function exportCanvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to export studio photo.'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      0.92
    );
  });
}
