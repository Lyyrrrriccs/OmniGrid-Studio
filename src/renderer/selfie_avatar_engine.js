(function attachSelfieAvatarEngine(globalScope) {
  'use strict';

  const SIZE = 512;

  const STYLES = {
    'dark-comic': {
      id: 'dark-comic',
      name: 'Dark Comic',
      glowColor: '#ef4444',
      inkColor: [10, 5, 14],
      rimColor: [239, 68, 68],
      rimColor2: [248, 113, 113],
      shadowTint: [22, 10, 26],
      satBoost: 1.18,
      halftone: true,
      levels: 5
    },
    'neon-anime': {
      id: 'neon-anime',
      name: 'Neon Anime',
      glowColor: '#ff2e97',
      inkColor: [12, 6, 22],
      rimColor: [255, 46, 151],
      rimColor2: [56, 189, 248],
      shadowTint: [26, 14, 46],
      satBoost: 1.28,
      halftone: false,
      levels: 5
    },
    'retro-80s': {
      id: 'retro-80s',
      name: '80s Retro',
      glowColor: '#e11d48',
      inkColor: [12, 7, 10],
      rimColor: [225, 29, 72],
      rimColor2: [56, 189, 248],
      shadowTint: [16, 24, 34],
      satBoost: 1.15,
      halftone: true,
      levels: 5
    },
    'clean-cel': {
      id: 'clean-cel',
      name: 'Clean Cel',
      glowColor: '#38bdf8',
      inkColor: [14, 16, 24],
      rimColor: [56, 189, 248],
      rimColor2: [125, 211, 252],
      shadowTint: [18, 22, 34],
      satBoost: 1.12,
      halftone: false,
      levels: 6
    }
  };

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function loadImageFromUrl(src) {
    return new Promise((resolve, reject) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }

  function computeBustCrop(srcW, srcH, face) {
    const minDim = Math.min(srcW, srcH);
    if (face && face.box && face.box.w > 0.03) {
      const box = face.box;
      const faceCx = (box.x + box.w * 0.5) * srcW;
      const faceCy = (box.y + box.h * 0.5) * srcH;
      const idealCrop = (box.w * srcW) / 0.39;
      const cropS = clamp(idealCrop, minDim * 0.34, minDim);
      const cropX = clamp(faceCx - cropS * 0.5, 0, Math.max(0, srcW - cropS));
      const cropY = clamp(faceCy - cropS * 0.41, 0, Math.max(0, srcH - cropS));
      return { cropX, cropY, cropS };
    }
    const cropS = minDim;
    return {
      cropX: Math.max(0, (srcW - cropS) * 0.5),
      cropY: Math.max(0, (srcH - cropS) * 0.22),
      cropS
    };
  }

  function mapLandmarks(face, srcW, srcH, crop) {
    const scale = SIZE / crop.cropS;
    const mapPoly = (pts) => (Array.isArray(pts) ? pts : []).map(([nx, ny]) => [
      (nx * srcW - crop.cropX) * scale,
      (ny * srcH - crop.cropY) * scale
    ]);
    if (face && Array.isArray(face.leftEye) && face.leftEye.length >= 4 && Array.isArray(face.outerLips) && face.outerLips.length >= 6) {
      return {
        detected: true,
        leftEye: mapPoly(face.leftEye),
        rightEye: mapPoly(face.rightEye),
        leftEyebrow: mapPoly(face.leftEyebrow),
        rightEyebrow: mapPoly(face.rightEyebrow),
        outerLips: mapPoly(face.outerLips),
        innerLips: mapPoly(face.innerLips),
        nose: mapPoly(face.nose)
      };
    }
    return {
      detected: false,
      leftEye: [[194, 196], [210, 188], [228, 196], [210, 204]],
      rightEye: [[284, 196], [302, 188], [318, 196], [302, 204]],
      leftEyebrow: [[182, 174], [210, 166], [234, 174]],
      rightEyebrow: [[278, 174], [302, 166], [330, 174]],
      outerLips: [[224, 276], [240, 270], [256, 272], [272, 270], [288, 276], [272, 290], [256, 293], [240, 290]],
      innerLips: [[232, 277], [256, 277], [280, 277], [256, 281]],
      nose: [[256, 206], [242, 240], [256, 246], [270, 240]]
    };
  }

  function polyStats(pts, fallback) {
    if (!pts || !pts.length) return fallback;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, sx = 0, sy = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      sx += x;
      sy += y;
    }
    return {
      cx: sx / pts.length,
      cy: sy / pts.length,
      w: Math.max(4, maxX - minX),
      h: Math.max(3, maxY - minY),
      minX, maxX, minY, maxY
    };
  }

  // Fast 2-pass edge-preserving bilateral filter (a-trous step 2 -> step 1) on 512x512 RGBA
  function bilateralSmooth(srcData, w, h) {
    const steps = [2, 1];
    let cur = new Uint8ClampedArray(srcData);
    let nxt = new Uint8ClampedArray(srcData.length);
    const offsets = [-2, -1, 0, 1, 2];
    const sigmaColor2 = 2.0 * 30 * 30;
    const invSigmaColor2 = 1.0 / sigmaColor2;

    for (let p = 0; p < steps.length; p++) {
      const step = steps[p];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const ci = (y * w + x) * 4;
          const cr = cur[ci], cg = cur[ci + 1], cb = cur[ci + 2];
          let sr = 0, sg = 0, sb = 0, wSum = 0;
          for (let oy = 0; oy < offsets.length; oy++) {
            const ny = clamp(y + offsets[oy] * step, 0, h - 1);
            const wy2 = offsets[oy] * offsets[oy];
            for (let ox = 0; ox < offsets.length; ox++) {
              const nx = clamp(x + offsets[ox] * step, 0, w - 1);
              const ni = (ny * w + nx) * 4;
              const dr = cur[ni] - cr;
              const dg = cur[ni + 1] - cg;
              const db = cur[ni + 2] - cb;
              const dc2 = dr * dr + dg * dg + db * db;
              const spW = 1.0 / (1.0 + 0.35 * (wy2 + offsets[ox] * offsets[ox]));
              const weight = spW * Math.exp(-dc2 * invSigmaColor2);
              sr += cur[ni] * weight;
              sg += cur[ni + 1] * weight;
              sb += cur[ni + 2] * weight;
              wSum += weight;
            }
          }
          const inv = 1.0 / (wSum || 1);
          nxt[ci] = clamp(Math.round(sr * inv), 0, 255);
          nxt[ci + 1] = clamp(Math.round(sg * inv), 0, 255);
          nxt[ci + 2] = clamp(Math.round(sb * inv), 0, 255);
          nxt[ci + 3] = 255;
        }
      }
      const tmp = cur;
      cur = nxt;
      nxt = tmp;
    }
    return cur;
  }

  function applyCelStyle(smoothed, w, h, style) {
    const out = new Uint8ClampedArray(smoothed.length);
    const lumBuf = new Float32Array(w * h);
    const levels = style.levels || 5;
    const [inkR, inkG, inkB] = style.inkColor;
    const [shR, shG, shB] = style.shadowTint;

    for (let i = 0, p = 0; i < w * h; i++, p += 4) {
      lumBuf[i] = (0.299 * smoothed[p] + 0.587 * smoothed[p + 1] + 0.114 * smoothed[p + 2]) / 255;
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const p = i * 4;
        let r = smoothed[p], g = smoothed[p + 1], b = smoothed[p + 2];
        const lum = lumBuf[i];

        // Smoothstep cel-band quantization in luminance space
        const scaled = lum * levels;
        const band = Math.floor(scaled);
        const frac = scaled - band;
        const soft = smoothstep(0.38, 0.62, frac);
        const qLum = clamp((band + soft) / levels, 0.03, 0.99);
        const targetLum = lum * 0.16 + qLum * 0.84;

        const ratio = lum > 0.015 ? (targetLum / lum) : 1;
        r *= ratio;
        g *= ratio;
        b *= ratio;

        // Vibrancy / saturation boost
        const mid = (r + g + b) / 3;
        r = mid + (r - mid) * style.satBoost;
        g = mid + (g - mid) * style.satBoost;
        b = mid + (b - mid) * style.satBoost;

        // Grade deep shadows with comic shadow tint
        if (targetLum < 0.34) {
          const shMix = smoothstep(0.34, 0.08, targetLum) * 0.34;
          r = r * (1 - shMix) + shR * shMix;
          g = g * (1 - shMix) + shG * shMix;
          b = b * (1 - shMix) + shB * shMix;
        }

        // Crisp subtle comic halftone dots on shadows
        if (style.halftone && targetLum < 0.28) {
          const dot = Math.sin(x * 1.15) * Math.sin(y * 1.15);
          if (dot > 0.62) {
            r *= 0.86;
            g *= 0.86;
            b *= 0.86;
          }
        }

        // Sobel ink contour detection
        const xm = x > 0 ? x - 1 : 0;
        const xp = x < w - 1 ? x + 1 : w - 1;
        const ym = y > 0 ? y - 1 : 0;
        const yp = y < h - 1 ? y + 1 : h - 1;

        const tl = lumBuf[ym * w + xm], tc = lumBuf[ym * w + x], tr = lumBuf[ym * w + xp];
        const ml = lumBuf[y * w + xm], mr = lumBuf[y * w + xp];
        const bl = lumBuf[yp * w + xm], bc = lumBuf[yp * w + x], br = lumBuf[yp * w + xp];

        const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
        const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        const edge = Math.sqrt(gx * gx + gy * gy);
        const inkMix = smoothstep(0.22, 0.50, edge) * 0.88;

        out[p] = clamp(Math.round(r * (1 - inkMix) + inkR * inkMix), 0, 255);
        out[p + 1] = clamp(Math.round(g * (1 - inkMix) + inkG * inkMix), 0, 255);
        out[p + 2] = clamp(Math.round(b * (1 - inkMix) + inkB * inkMix), 0, 255);
        out[p + 3] = 255;
      }
    }
    return out;
  }

  function applyCutoutAndOutline(celData, maskData, w, h, style, opts) {
    const alphaArr = new Float32Array(w * h);
    const removeBg = Boolean(opts.removeBg);
    const useOutline = Boolean(opts.outline);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        let a = 1.0;
        if (removeBg) {
          if (maskData) {
            const mv = maskData[i * 4];
            a = smoothstep(90, 178, mv);
          } else {
            const dx = (x - w * 0.5) / (w * 0.39);
            const dy = (y - h * 0.56) / (h * 0.45);
            const dist = Math.sqrt(dx * dx + dy * dy);
            a = 1.0 - smoothstep(0.92, 1.0, dist);
          }
          // Smooth comic vignette crop at bottom so waist/chest never terminates harshly
          if (y > h * 0.90) {
            const t = (y - h * 0.90) / (h * 0.10);
            const edgeFactor = Math.abs(x - w * 0.5) / (w * 0.5);
            a *= (1.0 - smoothstep(0.75, 1.0, t + edgeFactor * 0.25));
          }
        }
        alphaArr[i] = clamp(a, 0, 1);
      }
    }

    const dilated = new Float32Array(w * h);
    const eroded = new Float32Array(w * h);
    const rOut = useOutline ? 4 : 1;
    const rIn = 5;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let maxA = 0;
        let minA = 1;
        const lim = Math.max(rOut, rIn);
        for (let oy = -lim; oy <= lim; oy++) {
          const ny = clamp(y + oy, 0, h - 1);
          for (let ox = -lim; ox <= lim; ox++) {
            const nx = clamp(x + ox, 0, w - 1);
            const d2 = ox * ox + oy * oy;
            const av = alphaArr[ny * w + nx];
            if (d2 <= rOut * rOut && av > maxA) maxA = av;
            if (d2 <= rIn * rIn && av < minA) minA = av;
          }
        }
        dilated[y * w + x] = maxA;
        eroded[y * w + x] = minA;
      }
    }

    const baseOut = new Uint8ClampedArray(celData.length);
    const [inkR, inkG, inkB] = style.inkColor;
    const [rim1R, rim1G, rim1B] = style.rimColor;
    const [rim2R, rim2G, rim2B] = style.rimColor2 || style.rimColor;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const p = i * 4;
        const a = alphaArr[i];
        let r = celData[p], g = celData[p + 1], b = celData[p + 2];

        // Rim-light along inside silhouette edge (stronger toward right/left edges)
        if (removeBg && a > 0.15) {
          const rimBand = clamp((a - eroded[i]) * 0.72, 0, 0.75);
          if (rimBand > 0.02) {
            const rightSide = x >= w * 0.5;
            const rr = rightSide ? rim2R : rim1R;
            const rg = rightSide ? rim2G : rim1G;
            const rb = rightSide ? rim2B : rim1B;
            r = clamp(Math.round(r * (1 - rimBand * 0.65) + rr * (rimBand * 0.75)), 0, 255);
            g = clamp(Math.round(g * (1 - rimBand * 0.65) + rg * (rimBand * 0.75)), 0, 255);
            b = clamp(Math.round(b * (1 - rimBand * 0.65) + rb * (rimBand * 0.75)), 0, 255);
          }
        }

        if (removeBg && useOutline) {
          const outlineAlpha = clamp(dilated[i] * (1.0 - a * 0.9), 0, 1);
          const finalAlpha = Math.max(a, dilated[i]);
          const fgMix = a;
          baseOut[p] = clamp(Math.round(r * fgMix + inkR * (1 - fgMix)), 0, 255);
          baseOut[p + 1] = clamp(Math.round(g * fgMix + inkG * (1 - fgMix)), 0, 255);
          baseOut[p + 2] = clamp(Math.round(b * fgMix + inkB * (1 - fgMix)), 0, 255);
          baseOut[p + 3] = clamp(Math.round(Math.max(a, outlineAlpha) * 255), 0, 255);
          if (finalAlpha < 0.02) baseOut[p + 3] = 0;
        } else {
          baseOut[p] = r;
          baseOut[p + 1] = g;
          baseOut[p + 2] = b;
          baseOut[p + 3] = clamp(Math.round(a * 255), 0, 255);
        }
      }
    }

    return baseOut;
  }

  function makeCanvas(rgbaData, w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.putImageData(new ImageData(new Uint8ClampedArray(rgbaData), w, h), 0, 0);
    return c;
  }

  function sampleSkinPatch(data, w, h, cx, cy) {
    let sr = 0, sg = 0, sb = 0, count = 0;
    for (let oy = -3; oy <= 3; oy++) {
      const y = clamp(Math.round(cy + oy), 0, h - 1);
      for (let ox = -4; ox <= 4; ox++) {
        const x = clamp(Math.round(cx + ox), 0, w - 1);
        const p = (y * w + x) * 4;
        if (data[p + 3] > 200) {
          sr += data[p];
          sg += data[p + 1];
          sb += data[p + 2];
          count++;
        }
      }
    }
    if (!count) return [218, 178, 152];
    return [Math.round(sr / count), Math.round(sg / count), Math.round(sb / count)];
  }

  function drawBlinkFrame(baseRgba, lm, style) {
    const c = makeCanvas(baseRgba, SIZE, SIZE);
    const ctx = c.getContext('2d');
    const [inkR, inkG, inkB] = style.inkColor;

    for (const eyePts of [lm.leftEye, lm.rightEye]) {
      const st = polyStats(eyePts, null);
      if (!st) continue;
      const [er, eg, eb] = sampleSkinPatch(baseRgba, SIZE, SIZE, st.cx, st.minY - Math.max(4, st.h * 0.85));
      const rx = st.w * 0.72;
      const ry = Math.max(st.h * 0.85, st.w * 0.34);

      ctx.save();
      const lidGrad = ctx.createRadialGradient(st.cx, st.cy - ry * 0.25, rx * 0.1, st.cx, st.cy, Math.max(rx, ry));
      lidGrad.addColorStop(0, `rgb(${er},${eg},${eb})`);
      lidGrad.addColorStop(0.75, `rgba(${er},${eg},${eb},0.96)`);
      lidGrad.addColorStop(1, `rgba(${er},${eg},${eb},0)`);
      ctx.fillStyle = lidGrad;
      ctx.beginPath();
      ctx.ellipse(st.cx, st.cy, rx * 1.15, ry * 1.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle eyelid crease
      ctx.strokeStyle = `rgba(${Math.max(0, er - 42)},${Math.max(0, eg - 42)},${Math.max(0, eb - 40)},0.55)`;
      ctx.lineWidth = Math.max(1.4, st.w * 0.045);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(st.cx - rx * 0.72, st.cy - ry * 0.18);
      ctx.quadraticCurveTo(st.cx, st.cy - ry * 0.55, st.cx + rx * 0.72, st.cy - ry * 0.18);
      ctx.stroke();

      // Clean comic closed eyelash arc
      ctx.strokeStyle = `rgb(${inkR},${inkG},${inkB})`;
      ctx.lineWidth = Math.max(2.6, st.w * 0.11);
      ctx.beginPath();
      ctx.moveTo(st.cx - rx * 0.82, st.cy - ry * 0.02);
      ctx.quadraticCurveTo(st.cx, st.cy + ry * 0.42, st.cx + rx * 0.82, st.cy - ry * 0.02);
      ctx.stroke();
      ctx.restore();
    }
    return c.toDataURL('image/png');
  }

  function warpJawDown(srcRgba, w, h, mouthSt, dropPx) {
    const out = new Uint8ClampedArray(srcRgba);
    const mx = mouthSt.cx;
    const my = mouthSt.cy;
    const halfW = Math.max(24, mouthSt.w * 1.38);
    const chinBot = Math.min(h - 2, my + mouthSt.w * 1.65 + dropPx);
    const startY = Math.max(0, Math.floor(my - mouthSt.h * 0.15));

    for (let y = startY; y <= chinBot; y++) {
      const vt = smoothstep(startY, my + mouthSt.w * 0.45, y) * (1.0 - smoothstep(my + mouthSt.w * 1.15, chinBot, y));
      if (vt <= 0.002) continue;
      for (let x = Math.max(0, Math.floor(mx - halfW)); x <= Math.min(w - 1, Math.ceil(mx + halfW)); x++) {
        const dx = Math.abs(x - mx) / halfW;
        if (dx >= 1) continue;
        const ht = Math.cos(dx * Math.PI * 0.5);
        const shift = dropPx * vt * ht * ht;
        if (shift < 0.25) continue;
        const sy = clamp(y - shift, 0, h - 1.001);
        const y0 = Math.floor(sy);
        const y1 = Math.min(h - 1, y0 + 1);
        const fy = sy - y0;
        const i0 = (y0 * w + x) * 4;
        const i1 = (y1 * w + x) * 4;
        const p = (y * w + x) * 4;
        out[p] = clamp(Math.round(srcRgba[i0] * (1 - fy) + srcRgba[i1] * fy), 0, 255);
        out[p + 1] = clamp(Math.round(srcRgba[i0 + 1] * (1 - fy) + srcRgba[i1 + 1] * fy), 0, 255);
        out[p + 2] = clamp(Math.round(srcRgba[i0 + 2] * (1 - fy) + srcRgba[i1 + 2] * fy), 0, 255);
        out[p + 3] = clamp(Math.round(srcRgba[i0 + 3] * (1 - fy) + srcRgba[i1 + 3] * fy), 0, 255);
      }
    }
    return out;
  }

  function drawOpenMouth(ctx, mouthSt, openRatio, style, baseRgba) {
    const mx = mouthSt.cx;
    const my = mouthSt.cy + mouthSt.h * (openRatio > 0.7 ? 0.36 : 0.22);
    const rx = mouthSt.w * (openRatio > 0.7 ? 0.44 : 0.39);
    const ry = Math.max(mouthSt.w * (openRatio > 0.7 ? 0.30 : 0.17), 5);
    const [inkR, inkG, inkB] = style.inkColor;
    const [lipR, lipG, lipB] = sampleSkinPatch(baseRgba, SIZE, SIZE, mx, mouthSt.cy);

    ctx.save();
    // Dark comic mouth cavity
    ctx.beginPath();
    ctx.moveTo(mx - rx, my - ry * 0.12);
    ctx.quadraticCurveTo(mx, my - ry * 0.48, mx + rx, my - ry * 0.12);
    ctx.quadraticCurveTo(mx + rx * 0.92, my + ry * 1.12, mx, my + ry * 1.15);
    ctx.quadraticCurveTo(mx - rx * 0.92, my + ry * 1.12, mx - rx, my - ry * 0.12);
    ctx.closePath();
    ctx.fillStyle = '#240710';
    ctx.fill();
    ctx.clip();

    // Clean comic upper teeth band
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(mx - rx * 0.76, my - ry * 0.44, rx * 1.52, ry * 0.56, 3);
    ctx.fill();

    // Subtle tongue curve on shout
    if (openRatio > 0.7) {
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.ellipse(mx, my + ry * 0.92, rx * 0.58, ry * 0.42, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Warm lip edge & crisp ink outline around open mouth
    ctx.save();
    ctx.strokeStyle = `rgb(${inkR},${inkG},${inkB})`;
    ctx.lineWidth = Math.max(2.2, mouthSt.w * 0.045);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - rx, my - ry * 0.12);
    ctx.quadraticCurveTo(mx, my - ry * 0.48, mx + rx, my - ry * 0.12);
    ctx.quadraticCurveTo(mx + rx * 0.92, my + ry * 1.12, mx, my + ry * 1.15);
    ctx.quadraticCurveTo(mx - rx * 0.92, my + ry * 1.12, mx - rx, my - ry * 0.12);
    ctx.closePath();
    ctx.stroke();

    // Lower lip highlight arc
    ctx.strokeStyle = `rgba(${clamp(lipR + 18, 0, 255)},${clamp(lipG + 10, 0, 255)},${clamp(lipB + 10, 0, 255)},0.75)`;
    ctx.lineWidth = Math.max(2.0, mouthSt.w * 0.055);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - rx * 0.68, my + ry * 1.24);
    ctx.quadraticCurveTo(mx, my + ry * 1.48, mx + rx * 0.68, my + ry * 1.24);
    ctx.stroke();
    ctx.restore();
  }

  function drawTalkingFrame(baseRgba, lm, style) {
    const mouthSt = polyStats(lm.outerLips, { cx: 256, cy: 282, w: 62, h: 20 });
    const dropPx = Math.max(6, Math.round(mouthSt.w * 0.16));
    const warped = warpJawDown(baseRgba, SIZE, SIZE, mouthSt, dropPx);
    const c = makeCanvas(warped, SIZE, SIZE);
    const ctx = c.getContext('2d');
    drawOpenMouth(ctx, mouthSt, 0.52, style, baseRgba);
    return c.toDataURL('image/png');
  }

  function drawShoutFrame(baseRgba, lm, style) {
    const mouthSt = polyStats(lm.outerLips, { cx: 256, cy: 282, w: 62, h: 20 });
    const dropPx = Math.max(11, Math.round(mouthSt.w * 0.28));
    const warped = warpJawDown(baseRgba, SIZE, SIZE, mouthSt, dropPx);
    const c = makeCanvas(warped, SIZE, SIZE);
    const ctx = c.getContext('2d');
    const [inkR, inkG, inkB] = style.inkColor;
    const [r1, g1, b1] = style.rimColor;
    const [r2, g2, b2] = style.rimColor2 || style.rimColor;

    drawOpenMouth(ctx, mouthSt, 1.0, style, baseRgba);

    // Fierce furrowed comic eyebrow strokes
    for (const [pts, dir] of [[lm.leftEyebrow, 1], [lm.rightEyebrow, -1]]) {
      const bSt = polyStats(pts, null);
      if (!bSt) continue;
      ctx.save();
      ctx.strokeStyle = `rgb(${inkR},${inkG},${inkB})`;
      ctx.lineWidth = Math.max(2.6, bSt.w * 0.085);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bSt.cx - bSt.w * 0.48, bSt.cy + (dir > 0 ? -3 : 4));
      ctx.lineTo(bSt.cx + bSt.w * 0.48, bSt.cy + (dir > 0 ? 4 : -3));
      ctx.stroke();
      ctx.restore();
    }

    // Crisp hype eye glints
    for (const eyePts of [lm.leftEye, lm.rightEye]) {
      const eSt = polyStats(eyePts, null);
      if (!eSt) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(eSt.cx - eSt.w * 0.14, eSt.cy - eSt.h * 0.18, Math.max(2.0, eSt.w * 0.10), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Dynamic comic hype aura rays & diamond sparks behind the cutout
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    const rays = [
      [-155, -135, -105, -90],
      [155, -135, 105, -90],
      [-210, -10, -145, -8],
      [210, -10, 145, -8],
      [-185, 110, -125, 80],
      [185, 110, 125, 80]
    ];
    for (let i = 0; i < rays.length; i++) {
      const [x1, y1, x2, y2] = rays[i];
      const useSecond = i % 2 === 1;
      ctx.fillStyle = useSecond ? `rgba(${r2},${g2},${b2},0.85)` : `rgba(${r1},${g1},${b1},0.85)`;
      ctx.strokeStyle = `rgb(${inkR},${inkG},${inkB})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(256 + x1, 240 + y1);
      ctx.lineTo(256 + x2 - 7, 240 + y2 - 7);
      ctx.lineTo(256 + x2 + 7, 240 + y2 + 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const sparks = [[56, 110, 11, false], [456, 118, 12, true], [64, 340, 10, true], [448, 336, 11, false]];
    for (const [sx, sy, sr, alt] of sparks) {
      ctx.fillStyle = alt ? `rgb(${r2},${g2},${b2})` : `rgb(${r1},${g1},${b1})`;
      ctx.strokeStyle = `rgb(${inkR},${inkG},${inkB})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr);
      ctx.lineTo(sx + sr * 0.55, sy);
      ctx.lineTo(sx, sy + sr);
      ctx.lineTo(sx - sr * 0.55, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    return c.toDataURL('image/png');
  }

  async function generateAvatarPack(options) {
    const t0 = performance.now();
    const { sourceCanvas, analysis = {}, styleId = 'dark-comic', removeBg = true, outline = true } = options || {};
    if (!sourceCanvas) throw new Error('Kein Ausgangsbild übergeben.');
    const style = STYLES[styleId] || STYLES['dark-comic'];
    const srcW = sourceCanvas.width;
    const srcH = sourceCanvas.height;
    const crop = computeBustCrop(srcW, srcH, analysis.face);
    const lm = mapLandmarks(analysis.face, srcW, srcH, crop);

    // Draw cropped portrait to 512x512 canvas
    const workCanvas = document.createElement('canvas');
    workCanvas.width = SIZE;
    workCanvas.height = SIZE;
    const wCtx = workCanvas.getContext('2d', { willReadFrequently: true });
    wCtx.drawImage(sourceCanvas, crop.cropX, crop.cropY, crop.cropS, crop.cropS, 0, 0, SIZE, SIZE);
    const srcImgData = wCtx.getImageData(0, 0, SIZE, SIZE);

    let maskData = null;
    if (removeBg && analysis.hasMask && analysis.maskDataUrl) {
      const maskImg = await loadImageFromUrl(analysis.maskDataUrl);
      if (maskImg) {
        const mCanvas = document.createElement('canvas');
        mCanvas.width = SIZE;
        mCanvas.height = SIZE;
        const mCtx = mCanvas.getContext('2d', { willReadFrequently: true });
        mCtx.drawImage(maskImg, crop.cropX, crop.cropY, crop.cropS, crop.cropS, 0, 0, SIZE, SIZE);
        maskData = mCtx.getImageData(0, 0, SIZE, SIZE).data;
      }
    }

    const smoothed = bilateralSmooth(srcImgData.data, SIZE, SIZE);
    const celData = applyCelStyle(smoothed, SIZE, SIZE, style);
    const baseRgba = applyCutoutAndOutline(celData, maskData, SIZE, SIZE, style, { removeBg, outline });

    const idleUrl = makeCanvas(baseRgba, SIZE, SIZE).toDataURL('image/png');
    const blinkUrl = drawBlinkFrame(baseRgba, lm, style);
    const talkingUrl = drawTalkingFrame(baseRgba, lm, style);
    const shoutUrl = drawShoutFrame(baseRgba, lm, style);

    return {
      frames: { idle: idleUrl, talking: talkingUrl, blink: blinkUrl, shout: shoutUrl },
      style,
      detectedFace: lm.detected,
      hasVisionMask: Boolean(maskData),
      elapsedMs: Math.round(performance.now() - t0)
    };
  }

  globalScope.SelfieAvatarEngine = {
    STYLES,
    generateAvatarPack
  };
})(window);
