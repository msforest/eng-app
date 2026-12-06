#!/usr/bin/env node
/**
 * 英语单词闯关 · 教育主题应用图标生成器
 *
 * 纯 Node 实现，零第三方依赖：
 *   蓝色圆角底 + 白色字母 A + 右上角金色星星
 *   2x2 超采样抗锯齿 → RGBA → 手写 PNG 编码 → 手拼 ICO
 *
 * 生成的文件名与原 scripts/generate-icons.mjs 完全一致，
 * tauri.conf.json 的 bundle.icon 无需改动。
 */
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, '..', 'src-tauri', 'icons');

// ---------- 调色板（与小程序主题一致）----------
const BLUE_TOP = [43, 126, 245, 255];    // #2b7ef5
const BLUE_BOTTOM = [18, 86, 200, 255];  // #1256c8
const WHITE = [255, 255, 255, 255];
const GOLD = [245, 179, 1, 255];         // #f5b301

// ---------- PNG 编码器 ----------
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body) >>> 0, 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type RGBA
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- 几何辅助 ----------
function sdRoundRect(px, py, halfW, halfH, r) {
  const qx = Math.abs(px) - halfW + r;
  const qy = Math.abs(py) - halfH + r;
  const ax = Math.max(qx, 0);
  const ay = Math.max(qy, 0);
  return Math.hypot(ax, ay) + Math.min(Math.max(qx, qy), 0) - r;
}

/** 点到线段的距离 */
function distToSegment(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const len2 = vx * vx + vy * vy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / len2));
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

/** 点是否在多边形内（射线法） */
function pointInPolygon(px, py, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** 生成五角星顶点（设计坐标，中心 cx,cy；外半径 R，内半径 r） */
function starPoints(cx, cy, R, r) {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? R : r;
    pts.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
  }
  return pts;
}

// 字母 A 三条笔画（设计基准 64，中心略偏左给星星留位）
const A_STROKES = [
  [-14, 19, -1, -19],  // 左腿
  [-1, -19, 12, 19],   // 右腿
  [-7, 3, 5, 3],       // 横杠
];
const A_STROKE_W = 2.6;  // 半宽

// 星星：右上角（略向内收，给四周留白）
const STAR = starPoints(15, -15, 7.5, 3.3);

// 图标主体占画布比例：四周保留 10% 透明留白，
// 生成 Android 自适应图标时该留白会显示为主题底色（白色）边框。
const INNER_RATIO = 0.8;

// ---------- 渲染 ----------
function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const half = size / 2;
  const halfInner = half * INNER_RATIO;   // 主体半径（四周留白）
  const s = halfInner / 32;              // 设计基准 64 → 主体内 32 单位半径
  const corner = 11 * s;
  const ss = 3;              // 3x3 超采样

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy += 1) {
        for (let sx = 0; sx < ss; sx += 1) {
          const px = x + (sx + 0.5) / ss;
          const py = y + (sy + 0.5) / ss;
          const cx = px - half;
          const cy = py - half;

          if (sdRoundRect(cx, cy, halfInner, halfInner, corner) > 0) continue;

          // 设计坐标（中心为原点）
          const dx = cx / s;
          const dy = cy / s;

          // 判定优先级：字母 A > 星星 > 蓝色渐变底
          let col;
          const inA = A_STROKES.some(([x1, y1, x2, y2]) =>
            distToSegment(dx, dy, x1, y1, x2, y2) <= A_STROKE_W);
          if (inA) {
            col = WHITE;
          } else if (pointInPolygon(dx, dy, STAR)) {
            col = GOLD;
          } else {
            const t = Math.min(1, Math.max(0, (cy + halfInner) / (2 * halfInner)));
            col = [
              Math.round(BLUE_TOP[0] + (BLUE_BOTTOM[0] - BLUE_TOP[0]) * t),
              Math.round(BLUE_TOP[1] + (BLUE_BOTTOM[1] - BLUE_TOP[1]) * t),
              Math.round(BLUE_TOP[2] + (BLUE_BOTTOM[2] - BLUE_TOP[2]) * t),
              255,
            ];
          }
          r += col[0]; g += col[1]; b += col[2]; a += col[3];
        }
      }
      const n = ss * ss;
      const i = (y * size + x) * 4;
      rgba[i] = Math.round(r / n);
      rgba[i + 1] = Math.round(g / n);
      rgba[i + 2] = Math.round(b / n);
      rgba[i + 3] = Math.round(a / n);
    }
  }
  return rgba;
}

// ---------- ICO 容器 ----------
function encodeIco(entries) {
  const count = entries.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  const dir = Buffer.alloc(16 * count);
  let offset = 6 + 16 * count;
  entries.forEach((e, i) => {
    const o = i * 16;
    dir[o] = e.size >= 256 ? 0 : e.size;
    dir[o + 1] = e.size >= 256 ? 0 : e.size;
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(e.png.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += e.png.length;
  });
  return Buffer.concat([header, dir, ...entries.map((e) => e.png)]);
}

// ---------- 主流程 ----------
function main() {
  mkdirSync(OUT, { recursive: true });
  const written = [];
  const pngSizes = [
    [32, '32x32.png'],
    [128, '128x128.png'],
    [256, '128x128@2x.png'],
    [512, 'icon.png'],
  ];
  for (const [size, name] of pngSizes) {
    const buf = encodePng(size, size, renderIcon(size));
    writeFileSync(join(OUT, name), buf);
    written.push([name, buf.length]);
  }
  const icoEntries = [16, 32, 48, 64, 128, 256].map((size) => ({
    size,
    png: encodePng(size, size, renderIcon(size)),
  }));
  const ico = encodeIco(icoEntries);
  writeFileSync(join(OUT, 'icon.ico'), ico);
  written.push(['icon.ico', ico.length]);
  if (ico.length < 1024) throw new Error('icon.ico 体积异常');

  console.log('教育主题图标生成完成 →', OUT);
  for (const [name, bytes] of written) {
    console.log(`  ${name.padEnd(18)} ${String(bytes).padStart(8)} bytes`);
  }
}

main();
