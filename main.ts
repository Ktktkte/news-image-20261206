// Today's News in One Image — Sunday 6 December 2026
// Hand-built renderer: 5x7 bitmap font + hand-built PNG encoder.
// Node built-ins only, no network, deterministic output.
// SPDX-License-Identifier: MIT
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
void HERE; // all paths resolve from the script file; output goes to $MAKEFUN_OUTPUT_DIR

// ---------------------------------------------------------------- font (5x7)
// Each glyph: 7 rows, each row a 5-bit mask (bit 4 = leftmost pixel).
const FONT: Record<string, number[]> = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01111],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b00010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b10101, 0b01010],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
  "0": [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
  "1": [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  "2": [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
  "3": [0b11111, 0b00010, 0b00100, 0b00010, 0b00001, 0b10001, 0b01110],
  "4": [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  "5": [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  "6": [0b00110, 0b01000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
  "7": [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  "8": [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  "9": [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00010, 0b01100],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0b01100, 0b01100],
  ",": [0, 0, 0, 0, 0b01100, 0b00100, 0b01000],
  ":": [0, 0b01100, 0b01100, 0, 0b01100, 0b01100, 0],
  ";": [0, 0b01100, 0b01100, 0, 0b01100, 0b00100, 0b01000],
  "!": [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0, 0b00100],
  "?": [0b01110, 0b10001, 0b00001, 0b00110, 0b00100, 0, 0b00100],
  "'": [0b00100, 0b00100, 0b01000, 0, 0, 0, 0],
  '"': [0b01010, 0b01010, 0, 0, 0, 0, 0],
  "-": [0, 0, 0, 0b01110, 0, 0, 0],
  "(": [0b00010, 0b00100, 0b01000, 0b01000, 0b01000, 0b00100, 0b00010],
  ")": [0b01000, 0b00100, 0b00010, 0b00010, 0b00010, 0b00100, 0b01000],
  "/": [0b00001, 0b00010, 0b00010, 0b00100, 0b01000, 0b01000, 0b10000],
  "%": [0b11001, 0b11010, 0b00010, 0b00100, 0b01000, 0b01011, 0b10011],
  $: [0b00100, 0b01111, 0b10100, 0b01110, 0b00101, 0b11110, 0b00100],
  "&": [0b01100, 0b10010, 0b10100, 0b01000, 0b10101, 0b10010, 0b01101],
  "+": [0, 0b00100, 0b00100, 0b11111, 0b00100, 0b00100, 0],
  "=": [0, 0, 0b11111, 0, 0b11111, 0, 0],
  "•": [0, 0, 0b01110, 0b01110, 0, 0, 0],
  _: [0, 0, 0, 0, 0, 0, 0b11111],
};
const GLYPH_W = 5;
const GLYPH_H = 7;

type RGB = [number, number, number];
const PAPER: RGB = [248, 244, 236];
const INK: RGB = [22, 22, 22];
const NAVY: RGB = [18, 33, 62];
const NAVY2: RGB = [30, 52, 92];
const RED: RGB = [178, 34, 34];
const GOLD: RGB = [196, 148, 44];
const GREEN: RGB = [34, 120, 60];
const CARD: RGB = [255, 255, 255];
const BORDER: RGB = [178, 168, 148];
const GREY: RGB = [96, 96, 96];
const WHITE: RGB = [255, 255, 255];
const SKY: RGB = [214, 232, 244];
const SAND: RGB = [232, 214, 178];

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);
function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
    }
  }
}
function border(x: number, y: number, w: number, h: number, c: RGB, t = 2): void {
  rect(x, y, w, t, c);
  rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c);
  rect(x + w - t, y, t, h, c);
}
function hline(x: number, y: number, w: number, c: RGB, t = 2): void {
  rect(x, y, w, t, c);
}

// ---------------------------------------------------------------- text
function textWidth(s: string, scale: number): number {
  return s.length * (GLYPH_W + 1) * scale - scale;
}
function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < GLYPH_H; r++) {
      const row = g[r];
      for (let col = 0; col < GLYPH_W; col++) {
        if (row & (1 << (4 - col))) {
          rect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += (GLYPH_W + 1) * scale;
  }
}
function drawTextCentered(x: number, y: number, w: number, s: string, scale: number, c: RGB): void {
  drawText(x + Math.floor((w - textWidth(s, scale)) / 2), y, s, scale, c);
}
// Wrap text to lines fitting maxW at given scale; returns lines.
function wrap(s: string, scale: number, maxW: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, scale) <= maxW || !cur) {
      cur = trial;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(x: number, y: number, s: string, scale: number, maxW: number, c: RGB, lh?: number): number {
  const lines = wrap(s, scale, maxW);
  const lineH = lh ?? (GLYPH_H + 3) * scale;
  lines.forEach((ln, i) => drawText(x, y + i * lineH, ln, scale, c));
  return y + lines.length * lineH;
}

// ---------------------------------------------------------------- PNG encoder
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- masthead
function drawMasthead(): void {
  rect(0, 0, W, 106, NAVY);
  rect(0, 106, W, 4, GOLD);
  drawTextCentered(0, 16, W, "THE SUNDAY EDITION", 5, WHITE);
  drawTextCentered(0, 60, W, "SUNDAY 6 DECEMBER 2026", 2, [232, 214, 178]);
  drawTextCentered(0, 84, W, "ONE PAGE  •  ONE DAY  •  ALL STORIES SOURCED", 1, WHITE);
}

// ---------------------------------------------------------------- lead story
function drawLead(): void {
  const x = 16;
  const y = 122;
  const w = 992;
  const h = 296;
  rect(x, y, w, h, CARD);
  border(x, y, w, h, BORDER, 2);
  rect(x, y, w, 4, RED);
  drawText(x + 16, y + 14, "MARKETS  •  CRYPTO  —  LEAD STORY", 2, RED);
  const headY = drawPara(x + 16, y + 40, "BITCOIN STEADIES NEAR $44,600 AFTER PLUNGE BELOW $42,000", 3, 640, INK, 30);
  const body =
    "Bitcoin crashed to about $41,679 on Coinbase late Friday, its lowest since January 2024. " +
    "It slid from near $47,500 to below $42,000 in about half an hour. " +
    "$3.62 billion in leveraged positions was liquidated in 24 hours; about 497,000 traders were caught out. " +
    "Fear & Greed sits at 8-9, extreme fear. US spot bitcoin ETFs saw $715.6 million of net outflows on 4 Dec.";
  const bodyEnd = drawPara(x + 16, headY + 6, body, 2, 640, INK, 19);
  void bodyEnd;
  drawText(x + 16, y + h - 24, "SOURCE: COINDESK  •  QNC NEWS  •  COINGLASS  •  6 DEC 2026", 1, GREY);
  // Chart: bars $59,642 (3 Dec) -> $41,679 (low) -> $44,600 (now)
  const cx0 = 700;
  const cy0 = y + 44;
  const cw = 292;
  const ch = 170;
  rect(cx0, cy0, cw, ch + 34, [244, 240, 230]);
  border(cx0, cy0, cw, ch + 34, BORDER, 1);
  drawText(cx0 + 10, cy0 + 8, "BITCOIN PRICE, USD", 1, GREY);
  const vals: Array<[string, number, RGB]> = [
    ["$59,642", 59642, NAVY2],
    ["$41,679", 41679, RED],
    ["$44,600", 44600, GREEN],
  ];
  const labels = ["3 DEC", "LOW", "NOW"];
  const bw = 62;
  const gap = 22;
  vals.forEach(([lab, v, col], i) => {
    const bh = Math.round((v / 60000) * (ch - 40));
    const bx = cx0 + 14 + i * (bw + gap);
    const by = cy0 + ch - 22 - bh;
    rect(bx, by, bw, bh, col);
    drawText(bx, by - 12, lab, 1, INK);
    drawText(bx + 8, cy0 + ch - 16, labels[i], 1, GREY);
  });
  drawText(cx0 + 10, cy0 + ch + 12, "FROM NEAR $47,500 TO BELOW $42,000", 1, GREY);
  drawPara(cx0, y + h - 40, "SELL-OFF FOLLOWED 2 DEC NSA/CISA WARNING ON POST-QUANTUM MOVE", 1, cw, RED, 10);
}

// ---------------------------------------------------------------- small scenes
// Simple flat geometric illustration per card, drawn in a 92x56 box.
function drawScene(kind: string, x: number, y: number): void {
  const w = 92;
  const h = 56;
  rect(x, y, w, h, SKY);
  border(x, y, w, h, BORDER, 1);
  if (kind === "chip") {
    // Nvidia chip silhouette
    rect(x + 26, y + 12, 40, 32, NAVY);
    rect(x + 34, y + 20, 24, 16, GREEN);
    for (let i = 0; i < 4; i++) {
      rect(x + 28 + i * 10, y + 4, 4, 8, NAVY);
      rect(x + 28 + i * 10, y + 44, 4, 8, NAVY);
    }
    rect(x + 6, y + 44, 80, 4, RED); // down arrow bar
    rect(x + 70, y + 22, 4, 22, RED);
    rect(x + 62, y + 22, 12, 4, RED);
  } else if (kind === "ship") {
    // Strait of Hormuz: waves + ship
    rect(x + 22, y + 20, 48, 12, NAVY);
    rect(x + 34, y + 8, 20, 12, NAVY2);
    rect(x + 40, y + 2, 3, 8, INK);
    rect(x, y + 36, w, 5, [90, 140, 190]);
    rect(x, y + 44, w, 5, [90, 140, 190]);
    rect(x + 10, y + 30, 12, 4, RED);
  } else if (kind === "temple") {
    // Tirupati temple dome
    rect(x + 30, y + 22, 32, 22, GOLD);
    rect(x + 22, y + 38, 48, 6, NAVY);
    // dome
    for (let i = 0; i < 12; i++) rect(x + 38 + i, y + 12 + Math.abs(i - 6), 1, 10 - Math.abs(i - 6), GOLD);
    rect(x + 44, y + 4, 4, 8, GOLD);
    rect(x + 40, y + 28, 12, 8, NAVY);
  } else if (kind === "henna") {
    // Henna hand motif: palm + dots
    rect(x + 36, y + 8, 20, 34, [232, 190, 150]);
    for (let i = 0; i < 4; i++) rect(x + 38 + i * 5, y + 2, 3, 10, [232, 190, 150]);
    rect(x + 30, y + 16, 6, 14, [232, 190, 150]);
    rect(x + 42, y + 18, 8, 8, RED);
    rect(x + 40, y + 30, 12, 3, RED);
    rect(x + 62, y + 46, 6, 6, RED);
    rect(x + 24, y + 46, 6, 6, RED);
  } else if (kind === "skyline") {
    // Bali skyline + sun
    rect(x + 62, y + 6, 16, 16, GOLD);
    rect(x + 8, y + 26, 16, 22, NAVY2);
    rect(x + 28, y + 18, 16, 30, NAVY);
    rect(x + 48, y + 30, 16, 18, NAVY2);
    rect(x + 68, y + 22, 16, 26, NAVY);
    rect(x, y + 48, w, 4, GREEN);
  } else if (kind === "podium") {
    // White House podium
    rect(x + 26, y + 24, 40, 22, NAVY);
    rect(x + 20, y + 44, 52, 4, NAVY);
    rect(x + 40, y + 10, 12, 14, [232, 190, 150]);
    rect(x + 34, y + 20, 24, 6, INK);
    rect(x + 44, y + 30, 4, 8, WHITE);
  } else if (kind === "chess") {
    // Chessboard
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++)
        if ((r + c) % 2 === 0) rect(x + 14 + c * 16, y + 4 + r * 12, 16, 12, INK);
    // king piece on the board
    rect(x + 40, y + 14, 12, 22, GOLD);
    rect(x + 36, y + 34, 20, 4, GOLD);
    rect(x + 44, y + 8, 4, 6, GOLD);
  }
}

// ---------------------------------------------------------------- grid cards
interface Card {
  kicker: string;
  headline: string;
  body: string;
  source: string;
  scene: string;
}
const CARDS: Card[] = [
  {
    kicker: "TECH",
    headline: "NVIDIA SLIDES 7.8% AS QUARTERLY FILING DELAYED",
    body: "Shares closed down 7.8% at $138.81 on Friday 4 Dec after Nvidia told regulators it could not file its Form 10-Q on time, disclosing material weaknesses in reporting controls. About $281 billion of market value evaporated in a day.",
    source: "REUTERS • AP • SEC FILING • 6 DEC 2026",
    scene: "chip",
  },
  {
    kicker: "MIDDLE EAST",
    headline: "IRAN CLAIMS US JET DOWNED BY FRIENDLY FIRE NEAR HORMUZ",
    body: "Iran's military command claimed on Saturday 5 Dec that a US F-16 that crashed near the Strait of Hormuz on Friday was mistakenly shot down by friendly fire from another American F-16. Pakistan called on the UN Security Council to act to protect commercial shipping.",
    source: "NEWS REPORTS • 6 DEC 2026",
    scene: "ship",
  },
  {
    kicker: "INDIA",
    headline: "MODI JOINS POLICE CHIEFS' MEET IN TIRUPATI",
    body: "PM Narendra Modi attends the 61st All India Conference of Directors General of Police in Tirupati, Andhra Pradesh. India secured 52nd position in the first governance index released by an India-chaired multilateral organisation. Modi visits Canada on 11-12 Dec to seal a major trade agreement.",
    source: "THE DAILY JAGRAN • 6 DEC 2026",
    scene: "temple",
  },
  {
    kicker: "CULTURE",
    headline: "HENNA JOINS UNESCO HERITAGE LIST",
    body: "Henna has been recognised by UNESCO as Intangible Cultural Heritage, taking India's total to 17.",
    source: "THE DAILY JAGRAN • 6 DEC 2026",
    scene: "henna",
  },
  {
    kicker: "INDONESIA • ECONOMY",
    headline: "INDONESIA PITCHES $194BN PIPELINE IN BALI",
    body: "Indonesia showcased a $194-billion investment pipeline at the inaugural New Asia Forum in Bali to attract global investors.",
    source: "THE DAILY JAGRAN • 6 DEC 2026",
    scene: "skyline",
  },
  {
    kicker: "AMERICAS",
    headline: "TRUMP PICKS WALTZ AS PRESS SECRETARY",
    body: "President Donald Trump picks UN Ambassador Mike Waltz as the next White House press secretary, starting 1 January 2027.",
    source: "THE DAILY JAGRAN • 6 DEC 2026",
    scene: "podium",
  },
  {
    kicker: "SPORT",
    headline: "RAHUL NAMED ODI VICE-CAPTAIN; GUKESH DRAWS AGAIN",
    body: "KL Rahul is India's new ODI vice-captain for the Sri Lanka series, replacing Shreyas Iyer. World champion D Gukesh drew the eighth game against Uzbekistan's Javokhir Sindarov at the World Chess Championship.",
    source: "THE DAILY JAGRAN • 6 DEC 2026",
    scene: "chess",
  },
];

function drawCard(x: number, y: number, w: number, h: number, c: Card): void {
  rect(x, y, w, h, CARD);
  border(x, y, w, h, BORDER, 2);
  rect(x, y, w, 3, GOLD);
  drawText(x + 12, y + 10, c.kicker, 1, RED);
  drawScene(c.scene, x + w - 104, y + 8);
  const headW = w - 128;
  const headEnd = drawPara(x + 12, y + 28, c.headline, 2, headW, INK, 19);
  const bodyY = Math.max(headEnd + 2, y + 72);
  drawPara(x + 12, bodyY, c.body, 1, w - 24, INK, 10);
  drawText(x + 12, y + h - 16, "SOURCE: " + c.source, 1, GREY);
}

function drawNumbersCard(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, NAVY);
  border(x, y, w, h, NAVY2, 2);
  drawText(x + 12, y + 10, "THE DAY IN NUMBERS", 1, GOLD);
  const rows: Array<[string, string]> = [
    ["$3.62BN", "LEVERAGED POSITIONS LIQUIDATED IN 24H"],
    ["497,000", "TRADERS CAUGHT OUT IN THE CRASH"],
    ["8-9", "FEAR & GREED INDEX: EXTREME FEAR"],
    ["$281BN", "NVIDIA MARKET VALUE LOST IN A DAY"],
  ];
  rows.forEach(([num, lab], i) => {
    const ry = y + 28 + i * 22;
    drawText(x + 12, ry, num, 2, WHITE);
    drawText(x + 150, ry + 3, lab, 1, [200, 210, 230]);
  });
  drawText(x + 12, y + h - 16, "SOURCES: COINGLASS • COINDESK • REUTERS • 6 DEC 2026", 1, [180, 190, 205]);
}

// ---------------------------------------------------------------- footer + main
function drawFooter(): void {
  rect(0, 984, W, 40, NAVY);
  drawTextCentered(
    0,
    999,
    W,
    "SOURCES: COINDESK  •  REUTERS  •  AP  •  THE DAILY JAGRAN  •  COINGLASS  •  SUNDAY 6 DECEMBER 2026 (UTC)",
    1,
    WHITE,
  );
}

function main(): void {
  fill(PAPER);
  drawMasthead();
  drawLead();
  const gx = [16, 520];
  const gy = [430, 566, 702, 838];
  const cw = 488;
  const ch = 128;
  for (let i = 0; i < 7; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawCard(gx[col], gy[row], cw, ch, CARDS[i]);
  }
  drawNumbersCard(gx[1], gy[3], cw, ch);
  drawFooter();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(HERE, "output");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.png"), encodePNG());
}

main();
