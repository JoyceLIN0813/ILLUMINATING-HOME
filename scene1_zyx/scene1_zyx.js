// ============================================================
// SCENE 1 — “DISCOVERY” (Created by Nicole Yuxuan Zhang)
// ------------------------------------------------------------
// Storyline / Render Pipeline:
//   1) Draw star background
//   2) Draw house wireframe (twinkling dots)
//   3) Draw floating words (clipped to house mask)
//   4) Draw black overlay + flashlight cut-out (liquid shape)
//   5) Draw flashlight glow + inner flow texture
//   6) (Optional) Draw camera preview for debugging
// ============================================================


// ============================================================
// 1) GLOBAL VARIABLES / CONFIG
// ============================================================

// ---------- Music ----------
let landingMusic;
let landingStarted = false;

// ---------- Assets ----------
const WORDS_PATH = "../global_words.json";
let wordsData;

// ---------- Words ----------
let wordObjs = [];
const WORD_SIZE = 12;

// Word look
const WORD_BASE_A = 175;
const USE_DOT_TEXT = true; // false = normal text (faster), true = dotted text (heavier)

// Dotted text cache (used only when USE_DOT_TEXT === true)
let tmpTextG;
const DOT_STEP = 1;
const DOT_R = 0.5;
const DOT_ALPHA_MULT = 1.25;
const DOT_CACHE = {};

// Word flicker timing
const CHANGE_MIN_MS = 900;
const CHANGE_MAX_MS = 2200;
const FADE_MS = 140;

// Word density / mask boundary safety
const MASK_PADDING = 28;
const MIN_DIST = 20;
const EDGE_MARGIN = 6;

// Word micro drift
const DRIFT_R = 6;
const DRIFT_SPEED = 0.002;

// Layout collision spacing (used by current word layout)
const BOX_PAD = 8;
const LINE_H = WORD_SIZE + 14;
const GAP_X = 14;
const MAX_WORDS = 600;

// ---------- Mask / Overlay ----------
let maskG;        // white = allowed region, transparent = blocked
let overlayG;     // black overlay buffer
let overlayAlpha = 240;

// ---------- Flashlight ----------
let flashlightR = 200;

// Liquid polygon params (current flashlight shape)
const LIQUID_RES = 40;
const LIQUID_SMOOTH = 3;
const DRAG_FORCE = 3.5;

// Flashlight flow texture
let flowG;
let flowOffX = 0, flowOffY = 0;
let flowSpeed = 0;

const FLOW_RES = 160;
const FLOW_STEP = 2;
const FLOW_NOISE_S = 0.055;
const FLOW_BANDS = 8;

// Movement-driven morph inject (kept for future extension)
let edgeOffX = 0, edgeOffY = 0;
let edgeSpeed = 0;
const EDGE_INJECT = 0.012;

// Flashlight center inertia
let fx = 0, fy = 0;

// ---------- House geometry ----------
let house = {
  cx: 0,
  cy: 0,
  w: 520,
  h: 420
};

// ---------- Stars background ----------
let starObjs = [];
const STAR_COUNT = 400;
const STAR_MIN_R = 0.3;
const STAR_MAX_R = 1.2;
const STAR_MIN_A = 40;
const STAR_MAX_A = 160;
const STAR_TWINKLE_MIN = 0.007;
const STAR_TWINKLE_MAX = 0.008;

// ---------- House wireframe dots ----------
let houseDotObjs = [];
const HOUSE_DOT_STEP = 3;
const HOUSE_DOT_R = 0.8;
const HOUSE_DOT_A_MIN = 100;
const HOUSE_DOT_A_MAX = 255;
const HOUSE_TWINKLE_MIN = 0.006;
const HOUSE_TWINKLE_MAX = 0.007;

// ============================================================
// HAND CONTROL (MediaPipe Hands)
// Control logic (current):
//   - Position follows palm center continuously (mirrored)
//   - Radius controlled by pinch distance (thumb-index)
// NOTE: MOVE_ONLY_WHEN_FIST is currently unused (legacy idea).
// ============================================================
let videoEl, mpHands;
let handLM = null;
let handsBusy = false;

let ctrlX = 0, ctrlY = 0;
let pctrlX = 0, pctrlY = 0;
let targetR = 200;

const MIN_R = 80;
const MAX_R = 420;


// ============================================================
// 2) PRELOAD
// ============================================================
function preload() {
  wordsData = loadJSON(WORDS_PATH);
  landingMusic = loadSound("../resources/music_landingpage.mp3");
}

// ============================================================
// 3) SETUP
// ============================================================
function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  userStartAudio(); //音乐

  // house layout (full screen-ish)
  const base = min(width, height);
  house.w = width * 0.92;
  house.h = height * 0.92;
  house.cx = width / 2;
  house.cy = height / 2 + 10;

  // build mask
  maskG = createGraphics(width, height);
  maskG.pixelDensity(1);
  buildHouseMask();
  maskG.loadPixels();

  // overlay buffer
  overlayG = createGraphics(width, height);
  overlayG.pixelDensity(1);

  // flow texture buffer
  flowG = createGraphics(FLOW_RES, FLOW_RES);
  flowG.pixelDensity(1);
  flowG.noStroke();

  // flashlight center initial
  fx = width / 2;
  fy = height / 2;

  // typography
  textFont("IBM Plex Mono");
  textSize(WORD_SIZE);
  textAlign(CENTER, CENTER);
  noStroke();

  // offscreen for dotted text (only used if USE_DOT_TEXT === true)
  tmpTextG = createGraphics(10, 10);
  tmpTextG.pixelDensity(1);
  tmpTextG.textFont("IBM Plex Mono");
  tmpTextG.textSize(WORD_SIZE);
  tmpTextG.textAlign(CENTER, CENTER);
  tmpTextG.noStroke();

  // init systems
  initWords();
  initStars();
  initHouseDots();
  initHandControl();
}


// ============================================================
// 4) DRAW (Main Loop)
// ============================================================
function draw() {
  background(0);

  // --- hand tracking update ---
  runHandModel();
  updateHandControl();

  // --- apply control to flashlight ---
  flashlightR = lerp(flashlightR, targetR, 0.20);
  fx = lerp(fx, ctrlX, 0.22);
  fy = lerp(fy, ctrlY, 0.22);

  // movement drives edge injection (kept, even if not directly used yet)
  const vx = ctrlX - pctrlX;
  const vy = ctrlY - pctrlY;
  pctrlX = ctrlX;
  pctrlY = ctrlY;

  edgeOffX += vx * EDGE_INJECT;
  edgeOffY += vy * EDGE_INJECT;
  edgeSpeed = lerp(edgeSpeed, Math.sqrt(vx * vx + vy * vy), 0.22);
  edgeOffX = lerp(edgeOffX, 0, 0.08);
  edgeOffY = lerp(edgeOffY, 0, 0.08);

  // --- render pipeline ---
  drawStars();                 // background stars
  drawHouseDots();             // house wireframe dots
  updateAndDrawWords();        // floating words inside house mask
  drawOverlayWithFlashlight(); // black overlay with hole
  drawLightHalo();             // glow + flow texture inside hole
  drawCameraPreview();         // debug camera preview
}


// ============================================================
// 5) HAND TRACKING (MediaPipe Hands)
// ============================================================
function initHandControl() {
  // camera
  videoEl = createCapture(VIDEO);
  videoEl.size(640, 480);
  videoEl.hide();
  videoEl.elt.setAttribute("playsinline", "");

  // mediapipe hands
  mpHands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
  });

  mpHands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
  });

  mpHands.onResults((res) => {
    if (res.multiHandLandmarks && res.multiHandLandmarks.length > 0) {
      handLM = res.multiHandLandmarks[0];
    } else {
      handLM = null;
    }
  });

  // init control state
  ctrlX = width / 2;
  ctrlY = height / 2;
  pctrlX = ctrlX;
  pctrlY = ctrlY;
  targetR = flashlightR;
}

async function runHandModel() {
  if (!videoEl || !mpHands) return;
  if (handsBusy) return;

  const v = videoEl.elt;
  if (!v || v.readyState < 2) return; // HAVE_CURRENT_DATA

  handsBusy = true;
  try {
    await mpHands.send({ image: v });
  } catch (e) {
    console.error("mpHands.send error:", e);
  }
  handsBusy = false;
}

// --- gesture utilities (some are legacy but safe to keep) ---
function distLM(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function palmCenter(lm) {
  const idx = [0, 5, 9, 13, 17];
  let sx = 0, sy = 0;
  for (let i of idx) { sx += lm[i].x; sy += lm[i].y; }
  return { x: sx / idx.length, y: sy / idx.length };
}

function fingerExtended(lm, tip, pip, wrist) {
  return distLM(lm[tip], lm[wrist]) > distLM(lm[pip], lm[wrist]) * 1.05;
}

function isFist(lm) {
  const wrist = 0;
  const indexExt = fingerExtended(lm, 8, 6, wrist);
  const middleExt = fingerExtended(lm, 12, 10, wrist);
  const ringExt = fingerExtended(lm, 16, 14, wrist);
  const pinkyExt = fingerExtended(lm, 20, 18, wrist);

  const extCount = [indexExt, middleExt, ringExt, pinkyExt].filter(Boolean).length;
  return extCount <= 1;
}

function updateHandControl() {
  if (!handLM) return;

  // mirror for intuitive control
  const c = palmCenter(handLM);
  const x = (1 - c.x) * width;
  const y = c.y * height;

  // position follows palm
  ctrlX = lerp(ctrlX, x, 0.35);
  ctrlY = lerp(ctrlY, y, 0.35);

  // radius from pinch
  const pinch = distLM(handLM[4], handLM[8]);
  const pinchMin = 0.03;
  const pinchMax = 0.18;
  const t = constrain((pinch - pinchMin) / (pinchMax - pinchMin), 0, 1);
  targetR = lerp(MIN_R, MAX_R, t);
}


// ============================================================
// 6) CAMERA PREVIEW (Debug UI)
// ============================================================
function drawCameraPreview() {
  if (!videoEl) return;

  const pad = 16;
  const camW = 220;
  const camH = 165;
  const x = width - camW - pad;
  const y = pad;

  push();

  // background panel
  noStroke();
  fill(0, 160);
  rect(x - 6, y - 6, camW + 12, camH + 12, 10);

  // mirrored camera
  translate(x + camW, y);
  scale(-1, 1);
  image(videoEl, 0, 0, camW, camH);

  pop();

  // border
  push();
  noFill();
  stroke(255, 120);
  strokeWeight(1);
  rect(x - 6, y - 6, camW + 12, camH + 12, 10);
  pop();
}


// ============================================================
// 7) HOUSE MASK (Text Clipping Region)
// ============================================================
function buildHouseMask() {
  maskG.clear();

  // allowed region (white)
  maskG.noStroke();
  maskG.fill(255);

  const bodyW = house.w * 0.72;
  const bodyH = house.h * 0.52;
  const roofH = house.h * 0.35;

  const left0 = house.cx - bodyW / 2;
  const top0 = house.cy - bodyH / 2 + roofH * 0.35;
  const right0 = left0 + bodyW;
  const bottom0 = top0 + bodyH;

  // inset
  const left = left0 + MASK_PADDING;
  const right = right0 - MASK_PADDING;
  const top = top0 + MASK_PADDING;
  const bottom = bottom0 - MASK_PADDING;

  // body rect
  maskG.rect(left, top, right - left, bottom - top);

  // roof triangle
  const apexX = house.cx;
  const apexY = (top0 - roofH) + MASK_PADDING;
  maskG.triangle(apexX, apexY, left, top0 + MASK_PADDING, right, top0 + MASK_PADDING);

  // cut out holes (door + windows)
  maskG.erase();
  const HOLE_PAD = 18;

  // door
  const doorW = bodyW * 0.18;
  const doorH = bodyH * 0.42;
  const doorX = house.cx - doorW / 2;
  const doorY = bottom0 - doorH;
  maskG.rect(doorX - HOLE_PAD, doorY - HOLE_PAD, doorW + HOLE_PAD * 2, doorH + HOLE_PAD * 2);

  // windows
  const winW = bodyW * 0.18;
  const winH = bodyH * 0.18;
  const winY = top0 + bodyH * 0.28;
  const winLX = left0 + bodyW * 0.18 - winW / 2;
  const winRX = right0 - bodyW * 0.18 - winW / 2;

  maskG.rect(winLX - HOLE_PAD, winY - HOLE_PAD, winW + HOLE_PAD * 2, winH + HOLE_PAD * 2);
  maskG.rect(winRX - HOLE_PAD, winY - HOLE_PAD, winW + HOLE_PAD * 2, winH + HOLE_PAD * 2);

  maskG.noErase();
}

function inMask(x, y) {
  const ix = floor(constrain(x, 0, width - 1));
  const iy = floor(constrain(y, 0, height - 1));
  const idx = 4 * (iy * width + ix);
  return maskG.pixels[idx + 3] > 10;
}

function inMaskForText(x, y, txt) {
  const w = textWidth(txt) + 6;
  const h = WORD_SIZE + 6;

  const hx = w / 2;
  const hy = h / 2;

  return (
    inMask(x, y) &&
    inMask(x - hx, y) && inMask(x + hx, y) &&
    inMask(x, y - hy) && inMask(x, y + hy) &&
    inMask(x - hx, y - hy) && inMask(x + hx, y - hy) &&
    inMask(x - hx, y + hy) && inMask(x + hx, y + hy)
  );
}


// ============================================================
// 8) WORD SYSTEM (Layout + Flicker + Drift)
// ============================================================
function rectsOverlap(a, b) {
  return !(a.r < b.l || a.l > b.r || a.b < b.t || a.t > b.b);
}

function makeWordRect(cx, cy, txt) {
  const w = textWidth(txt);
  const h = WORD_SIZE;
  return {
    l: cx - w / 2 - BOX_PAD,
    r: cx + w / 2 + BOX_PAD,
    t: cy - h / 2 - BOX_PAD,
    b: cy + h / 2 + BOX_PAD
  };
}

function overlapsExisting(rect, rects) {
  for (let i = 0; i < rects.length; i++) {
    if (rectsOverlap(rect, rects[i])) return true;
  }
  return false;
}

// Layout words in a grid-like flow, but only accept placements inside mask
function initWords() {
  const arr = (wordsData && wordsData.words) ? wordsData.words : [];
  if (arr.length === 0) return;

  wordObjs = [];
  const placedRects = [];

  const bodyW = house.w * 0.72;
  const bodyH = house.h * 0.52;
  const roofH = house.h * 0.30;

  const left0 = house.cx - bodyW / 2;
  const top0 = house.cy - bodyH / 2 + roofH * 0.35;
  const right0 = left0 + bodyW;
  const bottom0 = top0 + bodyH;
  const apexY = top0 - roofH;

  const scanLeft = left0 - 10;
  const scanRight = right0 + 10;
  const scanTop = apexY - 10;
  const scanBottom = bottom0 + 10;

  let idx = 0;
  let row = 0;

  for (let y = scanTop; y <= scanBottom; y += LINE_H) {
    let x = scanLeft + (row % 2) * (GAP_X * 0.5);

    while (x <= scanRight) {
      const txt = arr[idx % arr.length];

      const w = textWidth(txt);
      const cx = x + w / 2;
      const cy = y;

      if (!inMaskForText(cx, cy, txt)) {
        x += 10;
        idx++;
        continue;
      }

      const rect = makeWordRect(cx, cy, txt);
      if (overlapsExisting(rect, placedRects)) {
        x += 10;
        idx++;
        continue;
      }

      placedRects.push(rect);

      wordObjs.push({
        text: txt,
        nextText: txt,

        x: cx, y: cy,
        ax: cx, ay: cy,

        phase: random(TWO_PI),

        alpha: WORD_BASE_A,
        dots: (USE_DOT_TEXT ? getDotsForWord(txt) : null),

        state: "idle",
        stateStart: 0,
        nextChange: millis() + random(CHANGE_MIN_MS, CHANGE_MAX_MS)
      });

      idx++;
      x += w + GAP_X;

      if (wordObjs.length >= MAX_WORDS) return;
    }

    row++;
  }
}

function updateAndDrawWords() {
  if (!wordObjs.length) return;

  const arr = (wordsData && wordsData.words) ? wordsData.words : [];
  if (arr.length === 0) return;

  const now = millis();
  noStroke();

  for (let o of wordObjs) {
    // schedule change
    if (o.state === "idle" && now >= o.nextChange) {
      o.state = "fadeOut";
      o.stateStart = now;

      let candidate = arr[floor(random(arr.length))];
      if (candidate === o.text && arr.length > 1) {
        candidate = arr[(arr.indexOf(candidate) + 1) % arr.length];
      }
      o.nextText = candidate;
    }

    // state machine
    if (o.state === "fadeOut") {
      const t = constrain((now - o.stateStart) / FADE_MS, 0, 1);
      o.alpha = lerp(WORD_BASE_A, 0, t);

      if (t >= 1) {
        o.text = o.nextText;
        if (USE_DOT_TEXT) o.dots = getDotsForWord(o.text);

        o.state = "fadeIn";
        o.stateStart = now;
      }
    } else if (o.state === "fadeIn") {
      const t = constrain((now - o.stateStart) / FADE_MS, 0, 1);
      o.alpha = lerp(0, WORD_BASE_A, t);

      if (t >= 1) {
        o.alpha = WORD_BASE_A;
        o.state = "idle";
        o.nextChange = now + random(CHANGE_MIN_MS, CHANGE_MAX_MS);
      }
    } else {
      o.alpha = WORD_BASE_A;
    }

    // micro drift around anchor
    const a = millis() * DRIFT_SPEED + o.phase;
    let dx = cos(a) * DRIFT_R;
    let dy = sin(a * 1.3) * (DRIFT_R * 0.7);

    let px = o.ax + dx;
    let py = o.ay + dy;

    // keep clean boundaries
    if (!inMaskForText(px, py, o.text)) {
      px = o.ax;
      py = o.ay;
    }

    // draw
    if (USE_DOT_TEXT) {
      drawDotsWord(o, px, py);
    } else {
      fill(255, o.alpha);
      text(o.text, px, py);
    }
  }
}


// ============================================================
// 9) DOTTED TEXT (Only used when USE_DOT_TEXT === true)
// ============================================================
function getDotsForWord(txt) {
  if (DOT_CACHE[txt]) return DOT_CACHE[txt];

  const w = ceil(textWidth(txt) + 24);
  const h = ceil(WORD_SIZE + 26);

  tmpTextG.resizeCanvas(w, h);
  tmpTextG.clear();
  tmpTextG.fill(255);
  tmpTextG.text(txt, w / 2, h / 2);

  tmpTextG.loadPixels();
  const pts = [];

  for (let y = 0; y < h; y += DOT_STEP) {
    for (let x = 0; x < w; x += DOT_STEP) {
      const idx = 4 * (y * w + x);
      const a = tmpTextG.pixels[idx + 3];
      if (a > 5) {
        pts.push({
          dx: x - w / 2,
          dy: y - h / 2,
          w: a / 255
        });
      }
    }
  }

  DOT_CACHE[txt] = pts;
  return pts;
}

function drawDotsWord(o, px, py) {
  if (!o.dots) return;

  const base = constrain(o.alpha * DOT_ALPHA_MULT, 0, 255);
  const t = millis() * 0.0016 + o.phase;
  const blink = 0.95 + 0.05 * sin(t);

  noStroke();
  for (let p of o.dots) {
    const a = constrain(base * (0.35 + 0.65 * p.w) * blink, 0, 255);
    fill(255, a);
    circle(px + p.dx, py + p.dy, DOT_R * 2);
  }
}


// ============================================================
// 10) STARS (Background)
// ============================================================
function initStars() {
  starObjs = [];

  let tries = 0;
  while (starObjs.length < STAR_COUNT && tries < STAR_COUNT * 50) {
    tries++;

    const x = random(width);
    const y = random(height);

    // only outside house shape
    if (inHouseShape(x, y)) continue;

    starObjs.push({
      x, y,
      r: random(STAR_MIN_R, STAR_MAX_R),
      baseA: random(STAR_MIN_A, STAR_MAX_A),
      amp: random(40, 120),
      spd: random(STAR_TWINKLE_MIN, STAR_TWINKLE_MAX),
      phase: random(TWO_PI)
    });
  }
}

function drawStars() {
  noStroke();
  const t = millis();

  for (let s of starObjs) {
    const a = s.baseA + sin(t * s.spd + s.phase) * s.amp;
    const jitter = (noise(s.x * 0.01, s.y * 0.01, t * 0.0008) - 0.5) * 30;
    const alpha = constrain(a + jitter, 0, 255);

    fill(255, alpha);
    circle(s.x, s.y, s.r * 2);

    if (alpha > 160) {
      fill(255, alpha * 0.25);
      circle(s.x, s.y, s.r * 6);
    }
  }
}

// House shape test (roof triangle + body rect)
function inHouseShape(x, y) {
  const bodyW = house.w * 0.72;
  const bodyH = house.h * 0.52;
  const roofH = house.h * 0.35;

  const left = house.cx - bodyW / 2;
  const top = house.cy - bodyH / 2 + roofH * 0.35;
  const right = left + bodyW;
  const bottom = top + bodyH;

  const inBody = (x >= left && x <= right && y >= top && y <= bottom);
  if (inBody) return true;

  const apexX = house.cx;
  const apexY = top - roofH;

  return pointInTriangle(
    x, y,
    apexX, apexY,
    left, top,
    right, top
  );
}

function pointInTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const v0x = cx - ax, v0y = cy - ay;
  const v1x = bx - ax, v1y = by - ay;
  const v2x = px - ax, v2y = py - ay;

  const dot00 = v0x * v0x + v0y * v0y;
  const dot01 = v0x * v1x + v0y * v1y;
  const dot02 = v0x * v2x + v0y * v2y;
  const dot11 = v1x * v1x + v1y * v1y;
  const dot12 = v1x * v2x + v1y * v2y;

  const invDen = 1 / (dot00 * dot11 - dot01 * dot01);
  const u = (dot11 * dot02 - dot01 * dot12) * invDen;
  const v = (dot00 * dot12 - dot01 * dot02) * invDen;

  return (u >= 0) && (v >= 0) && (u + v <= 1);
}


// ============================================================
// 11) HOUSE WIREFRAME DOTS
// ============================================================
function addDotsOnSegment(x1, y1, x2, y2, step) {
  const d = dist(x1, y1, x2, y2);
  const n = max(2, floor(d / step));

  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = lerp(x1, x2, t);
    const y = lerp(y1, y2, t);

    houseDotObjs.push({
      x, y,
      r: random(HOUSE_DOT_R * 0.75, HOUSE_DOT_R * 1.25),
      baseA: random(HOUSE_DOT_A_MIN, HOUSE_DOT_A_MAX),
      amp: random(25, 90),
      spd: random(HOUSE_TWINKLE_MIN, HOUSE_TWINKLE_MAX),
      phase: random(TWO_PI)
    });
  }
}

function initHouseDots() {
  houseDotObjs = [];

  const bodyW = house.w * 0.72;
  const bodyH = house.h * 0.52;
  const roofH = house.h * 0.35;

  const left = house.cx - bodyW / 2;
  const top = house.cy - bodyH / 2 + roofH * 0.35;
  const right = left + bodyW;
  const bottom = top + bodyH;

  const apexX = house.cx;
  const apexY = top - roofH;

  const step = HOUSE_DOT_STEP;

  // roof
  addDotsOnSegment(apexX, apexY, left, top, step);
  addDotsOnSegment(apexX, apexY, right, top, step);
  addDotsOnSegment(left, top, right, top, step);

  // body rectangle
  addDotsOnSegment(left, top, right, top, step);
  addDotsOnSegment(right, top, right, bottom, step);
  addDotsOnSegment(right, bottom, left, bottom, step);
  addDotsOnSegment(left, bottom, left, top, step);

  // door
  const doorW = bodyW * 0.18;
  const doorH = bodyH * 0.42;
  const doorX = house.cx - doorW / 2;
  const doorY = bottom - doorH;

  addDotsOnSegment(doorX, doorY, doorX + doorW, doorY, step);
  addDotsOnSegment(doorX + doorW, doorY, doorX + doorW, doorY + doorH, step);
  addDotsOnSegment(doorX + doorW, doorY + doorH, doorX, doorY + doorH, step);
  addDotsOnSegment(doorX, doorY + doorH, doorX, doorY, step);

  // knob cluster
  const kx = doorX + doorW * 0.90;
  const ky = doorY + doorH * 0.55;
  for (let i = 0; i < 10; i++) {
    houseDotObjs.push({
      x: kx + random(-2.2, 2.2),
      y: ky + random(-2.2, 2.2),
      r: random(HOUSE_DOT_R * 0.7, HOUSE_DOT_R * 1.4),
      baseA: random(80, 180),
      amp: random(20, 60),
      spd: random(HOUSE_TWINKLE_MIN, HOUSE_TWINKLE_MAX),
      phase: random(TWO_PI)
    });
  }

  // windows + grids
  const winW = bodyW * 0.18;
  const winH = bodyH * 0.18;
  const winY = top + bodyH * 0.28;
  const winLX = left + bodyW * 0.18 - winW / 2;
  const winRX = right - bodyW * 0.18 - winW / 2;

  function windowDots(x, y) {
    addDotsOnSegment(x, y, x + winW, y, step);
    addDotsOnSegment(x + winW, y, x + winW, y + winH, step);
    addDotsOnSegment(x + winW, y + winH, x, y + winH, step);
    addDotsOnSegment(x, y + winH, x, y, step);

    addDotsOnSegment(x + winW / 2, y, x + winW / 2, y + winH, step);
    addDotsOnSegment(x, y + winH / 2, x + winW, y + winH / 2, step);
  }

  windowDots(winLX, winY);
  windowDots(winRX, winY);
}

function drawHouseDots() {
  noStroke();
  const t = millis();

  for (let d of houseDotObjs) {
    const a = d.baseA + sin(t * d.spd + d.phase) * d.amp;
    const alpha = constrain(a, 0, 255);

    fill(255, alpha);
    circle(d.x, d.y, d.r * 2);

    if (alpha > 160) {
      fill(255, alpha * 0.18);
      circle(d.x, d.y, d.r * 6);
    }
  }
}


// ============================================================
// 12) FLASHLIGHT OVERLAY (Cut-out)
// ============================================================
function drawOverlayWithFlashlight() {
  overlayG.clear();
  overlayG.background(0, overlayAlpha);

  const ctx = overlayG.drawingContext;
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";

  // liquid polygon
  let poly = getLiquidPolygon(fx, fy, flashlightR);

  ctx.beginPath();
  if (poly.length > 0) {
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
  }
  ctx.closePath();

  // feather edge
  ctx.shadowColor = "rgba(0,0,0,1)";
  ctx.shadowBlur = 30;
  ctx.fillStyle = "rgba(0,0,0,1)";
  ctx.fill();

  ctx.restore();
  image(overlayG, 0, 0);
}


// ============================================================
// 13) FLASHLIGHT HALO + FLOW TEXTURE
// ============================================================
function drawLightHalo() {
  updateFlowTexture();

  const ctx = drawingContext;
  ctx.save();

  let poly = getLiquidPolygon(fx, fy, flashlightR * 1.02);

  // clip to flashlight shape
  ctx.beginPath();
  if (poly.length > 0) {
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
  }
  ctx.closePath();
  ctx.clip();

  // base gradient
  const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, flashlightR * 1.5);
  grad.addColorStop(0.0, "rgba(255,255,255,0.25)");
  grad.addColorStop(0.6, "rgba(255,255,255,0.10)");
  grad.addColorStop(1.0, "rgba(255,255,255,0.0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // flow texture layers
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = 0.42;

  let texSize = flashlightR * 2.5;
  ctx.drawImage(flowG.canvas, fx - texSize / 2, fy - texSize / 2, texSize, texSize);

  ctx.globalAlpha = 0.22;
  ctx.drawImage(
    flowG.canvas,
    fx - texSize / 2 + flowOffX,
    fy - texSize / 2 + flowOffY,
    texSize * 1.2,
    texSize * 1.2
  );

  ctx.restore();
}

function updateFlowTexture() {
  // performance: update every other frame
  if (frameCount % 2 === 1) return;

  const vx = ctrlX - pctrlX;
  const vy = ctrlY - pctrlY;
  const sp = sqrt(vx * vx + vy * vy);
  flowSpeed = lerp(flowSpeed, sp, 0.18);

  flowOffX += vx * 0.015;
  flowOffY += vy * 0.015;

  const t = millis() * 0.00065;
  flowG.clear();

  for (let y = 0; y < FLOW_RES; y += FLOW_STEP) {
    for (let x = 0; x < FLOW_RES; x += FLOW_STEP) {
      const n = noise(
        x * FLOW_NOISE_S + flowOffX,
        y * FLOW_NOISE_S + flowOffY,
        t
      );

      const b = (n * FLOW_BANDS) % 1.0;
      let ridge = 1.0 - abs(b - 0.5) * 2.0;
      ridge = pow(max(0, ridge), 2.6);

      const a = ridge * (22 + flowSpeed * 0.9);
      flowG.fill(255, a);
      flowG.rect(x, y, FLOW_STEP, FLOW_STEP);
    }
  }
}


// ============================================================
// 14) FLASHLIGHT SHAPE (Liquid Polygon + Chaikin Smooth)
// ============================================================
function getLiquidPolygon(cx, cy, r) {
  let points = [];
  const t = millis() * 0.001;

  // “drag” from control delta vs inertia center
  let vx = (ctrlX - fx) * 0.1;
  let vy = (ctrlY - fy) * 0.1;

  let speed = sqrt(vx * vx + vy * vy);
  speed = constrain(speed, 0, 40);

  let moveAngle = atan2(vy, vx);

  for (let i = 0; i < LIQUID_RES; i++) {
    let ang = map(i, 0, LIQUID_RES, 0, TWO_PI);

    let nNoise = noise(cos(ang) + 10, sin(ang) + 10, t * 0.8);
    let rVar = r + (nNoise - 0.5) * 30;

    let angleDiff = ang - moveAngle;
    while (angleDiff < -PI) angleDiff += TWO_PI;
    while (angleDiff > PI) angleDiff -= TWO_PI;

    let stretch = 0;
    if (abs(angleDiff) > PI / 2) {
      stretch = map(abs(angleDiff), PI / 2, PI, 0, speed * DRAG_FORCE);
    } else {
      stretch = -speed * (DRAG_FORCE * 0.2);
    }

    let finalR = rVar + stretch;

    points.push({
      x: cx + cos(ang) * finalR,
      y: cy + sin(ang) * finalR
    });
  }

  return chaikinSmooth(points, LIQUID_SMOOTH);
}

function chaikinSmooth(origPts, iterations) {
  if (iterations === 0) return origPts;

  let newPts = [];
  for (let i = 0; i < origPts.length; i++) {
    let p0 = origPts[i];
    let p1 = origPts[(i + 1) % origPts.length];

    let qx = 0.75 * p0.x + 0.25 * p1.x;
    let qy = 0.75 * p0.y + 0.25 * p1.y;

    let rx = 0.25 * p0.x + 0.75 * p1.x;
    let ry = 0.25 * p0.y + 0.75 * p1.y;

    newPts.push({ x: qx, y: qy });
    newPts.push({ x: rx, y: ry });
  }

  return chaikinSmooth(newPts, iterations - 1);
}


// ============================================================
// 15) EVENTS
// ============================================================
function windowResized() {
  pixelDensity(1);
  resizeCanvas(windowWidth, windowHeight);

  const base = min(width, height);
  house.w = width * 0.98;
  house.h = height * 0.92;
  house.cx = width / 2;
  house.cy = height / 2 + 10;

  // rebuild mask/overlay
  maskG = createGraphics(width, height);
  maskG.pixelDensity(1);
  buildHouseMask();
  maskG.loadPixels();

  overlayG = createGraphics(width, height);
  overlayG.pixelDensity(1);

  // rebuild flow buffer
  flowG = createGraphics(FLOW_RES, FLOW_RES);
  flowG.pixelDensity(1);
  flowG.noStroke();

  fx = width / 2;
  fy = height / 2;

  initWords();
  initStars();
  initHouseDots();
}

function mousePressed() {
  if (!landingStarted) {
    userStartAudio();  // 必须在用户交互里
    landingMusic.setVolume(1);
    landingMusic.loop();
    landingStarted = true;
  }
}