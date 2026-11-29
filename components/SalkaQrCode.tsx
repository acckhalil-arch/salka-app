'use client';

import React, { useMemo } from 'react';

// مصفوفة QR مولدة محلياً (Zero external network calls)
function generateQrMatrix(text: string): boolean[][] {
  const bytes = Array.from(new TextEncoder().encode(text));
  // Version 6-L (41x41 modules, capacity up to 134 bytes - fits wa.me URL cleanly)
  const size = 41;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r: number, c: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        reserved[nr][nc] = true;
        if (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) {
          grid[nr][nc] =
            dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
        } else {
          grid[nr][nc] = false;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Alignment pattern at (32, 32) for Version 6
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const nr = 32 + dr;
      const nc = 32 + dc;
      reserved[nr][nc] = true;
      grid[nr][nc] = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Format info reservation
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = true;
    reserved[size - 1 - i][8] = true;
  }
  reserved[size - 8][8] = true;
  grid[size - 8][8] = true;

  // Build byte-mode data stream (Mode 0100 + 8-bit length + bytes + terminator + pad)
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }
  pushBits(0, 4);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCodewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    dataCodewords.push(byte);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataCodewords.length < 136) {
    dataCodewords.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  // Reed-Solomon GF(256) ECC (2 blocks of 68 data + 18 ECC for V6-L)
  const gfExp = new Array<number>(512).fill(0);
  const gfLog = new Array<number>(256).fill(0);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    gfExp[i] = x;
    gfLog[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) gfExp[i] = gfExp[i - 255];

  const gfMul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : gfExp[gfLog[a] + gfLog[b]]);

  // Generator polynomial of degree 18
  let gen = [1];
  for (let i = 0; i < 18; i++) {
    const next = new Array<number>(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], gfExp[i]);
    }
    gen = next;
  }

  const computeEcc = (block: number[]) => {
    const res = [...block, ...new Array<number>(18).fill(0)];
    for (let i = 0; i < block.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 1; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(block.length);
  };

  const b1 = dataCodewords.slice(0, 68);
  const b2 = dataCodewords.slice(68, 136);
  const e1 = computeEcc(b1);
  const e2 = computeEcc(b2);

  const finalCodewords: number[] = [];
  for (let i = 0; i < 68; i++) {
    finalCodewords.push(b1[i], b2[i]);
  }
  for (let i = 0; i < 18; i++) {
    finalCodewords.push(e1[i], e2[i]);
  }

  const allBits: number[] = [];
  for (let cIdx = 0; cIdx < finalCodewords.length; cIdx++) {
    const cw = finalCodewords[cIdx];
    for (let i = 7; i >= 0; i--) allBits.push((cw >> i) & 1);
  }
  while (allBits.length < 1383) allBits.push(0);

  // Zigzag placement with Mask 0 ((r + c) % 2 === 0)
  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!reserved[r][c]) {
          const bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          const masked = (r + c) % 2 === 0 ? bit ^ 1 : bit;
          grid[r][c] = masked === 1;
        }
      }
    }
    upward = !upward;
  }

  // Format bits for Level L (01) + Mask 0 (000) -> 111011111000100
  const formatBits = [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0];
  const fCoords1 = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  const fCoords2 = [
    [size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8],
    [size - 5, 8], [size - 6, 8], [size - 7, 8],
    [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5],
    [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1],
  ];
  for (let i = 0; i < 15; i++) {
    const val = formatBits[i] === 1;
    grid[fCoords1[i][0]][fCoords1[i][1]] = val;
    grid[fCoords2[i][0]][fCoords2[i][1]] = val;
  }

  return grid;
}

export default function SalkaQrCode({
  value,
  size = 200,
  alt = 'كود QR للتبليغ الفوري عبر واتساب منصة سالكة',
}: {
  value: string;
  size?: number;
  alt?: string;
}) {
  const matrix = useMemo(() => generateQrMatrix(value), [value]);
  const modules = matrix.length;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-2 -2 ${modules + 4} ${modules + 4}`}
      role="img"
      aria-label={alt}
      style={{ display: 'block', width: `${size}px`, height: `${size}px` }}
    >
      <title>{alt}</title>
      <rect x={-2} y={-2} width={modules + 4} height={modules + 4} fill="#ffffff" />
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" /> : null
        )
      )}
    </svg>
  );
}
