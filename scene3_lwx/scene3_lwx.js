// ============================================================
// SCENE 3 (LWX)
// ------------------------------------------------------------
// Storyline / Render Pipeline:
//   1) Initial State: Text particles fill the full screen (using a
//      large circular mask that encompasses everything).
//   2) Constriction: The circular mask shrinks over time, gradually
//      limiting the visible text particles to ONLY the area defined
//      by the user's real-time body segmentation (via ml5.js).
//   3) Live Interaction: User sees their own silhouette composed of
//      floating text particles.
//   4) Outro Sequence:
//      - The silhouette dissolves into the word "HOME".
//      - "Home has already taken root within you." caption fades in.
//
// 故事线 / 渲染流程：
//   1) 初始状态：文字粒子填满全屏（使用一个包含所有内容的大圆形遮罩）。
//   2) 收缩阶段：圆形遮罩随时间收缩，逐渐将可见的文字粒子限制在
//      由用户实时身体分割（通过 ml5.js）定义的区域内。
//   3) 实时互动：用户看到由浮动文字粒子组成的自己轮廓的剪影。
//   4) 结尾序列：
//      - 剪影溶解变成 "HOME" 这个词。
//      - "Home has already taken root within you." 字幕淡入。
// ============================================================

// ================================================================
// 全局变量
// ================================================================
// ---------- Music ---------- //
let landingMusic;
let landingStarted = false;

let wordsData;
let video;
let bodySegmentation;
let segmentationResults;

let pg;
let maskPg;
let bodyMaskPg;
let frozenBodyMaskPg;
let homeMaskPg;

let particles = [];
let animStartTime;

// ================================================================
// 时间参数
// ================================================================
const LIVE_AFTER_ENTRY_MS = 8000;
const PREROLL_MS = 5000;
const OUTRO_MS = 2500;

const ENTRY_WAIT_MS = 1000;
const ENTRY_SHRINK_MS = 8000;

const HOME_REVEAL_START = 0.0;
const HOME_REVEAL_END = 1.0;

const OUTRO_CAPTION = "Home has already taken root within you.";

const FONT_BUCKETS_SMALL = [12, 14, 16, 18, 20, 24, 32];
const FONT_BUCKETS_BIG = [40, 48, 64, 72];

let phase = "ENTRY";
let capturedFreeze = false;
const OUTRO_SPAWN_TOTAL = 300;
let outroSpawnedCount = 0;

let homeMaskBuilt = false;

// ================================================================
// WordParticle 类
// ================================================================
class WordParticle {
  constructor(word, x, y, fontSize) {
    this.word = word;
    this.pos = createVector(x, y);
    this.vel = createVector(random(-0.45, 0.45), random(-0.45, 0.45));
    this.fontSize = fontSize;

    push();
    textSize(this.fontSize);
    this.size = textWidth(word);
    pop();
  }

  constrainWrap() {
    if (this.pos.x < 0) this.pos.x = width;
    if (this.pos.x > width) this.pos.x = 0;
    if (this.pos.y < 0) this.pos.y = height;
    if (this.pos.y > height) this.pos.y = 0;
  }

  updateNormal() {
    this.pos.add(this.vel);
  }

  display(g) {
    g.text(this.word, this.pos.x, this.pos.y);
  }
}

// ================================================================
// p5.js 生命周期函数
// ================================================================
function preload() {
  wordsData = loadJSON("../global_words.json");
  bodySegmentation = ml5.bodySegmentation("SelfieSegmentation", modelLoaded);
  landingMusic = loadSound("../resources/music_landingpage.mp3");
}

function modelLoaded() {
  console.log("BodySegmentation Model Loaded");
}

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  userStartAudio(); //音乐
  background(0);

  const constraints = {
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    audio: false,
  };

  video = createCapture(constraints, { flipped: true });
  video.size(640, 360);
  video.hide();

  bodySegmentation.detectStart(video, gotResults);

  textFont("IBM Plex Mono");

  pg = createGraphics(width, height);
  pg.pixelDensity(1);
  pg.textFont("IBM Plex Mono");

  maskPg = createGraphics(width, height);
  maskPg.pixelDensity(1);

  bodyMaskPg = createGraphics(width, height);
  bodyMaskPg.pixelDensity(1);

  frozenBodyMaskPg = createGraphics(width, height);
  frozenBodyMaskPg.pixelDensity(1);

  homeMaskPg = createGraphics(width, height);
  homeMaskPg.pixelDensity(1);
  homeMaskPg.textFont("IBM Plex Mono");

  initParticles();

  homeMaskBuilt = false;
  ensureHomeMaskFontReady();

  animStartTime = millis();
}

function gotResults(results) {
  segmentationResults = results;
}

function windowResized() {
  pixelDensity(1);
  resizeCanvas(windowWidth, windowHeight);

  pg = createGraphics(width, height);
  pg.pixelDensity(1);
  pg.textFont("IBM Plex Mono");

  maskPg = createGraphics(width, height);
  maskPg.pixelDensity(1);

  bodyMaskPg = createGraphics(width, height);
  bodyMaskPg.pixelDensity(1);

  frozenBodyMaskPg = createGraphics(width, height);
  frozenBodyMaskPg.pixelDensity(1);

  homeMaskPg = createGraphics(width, height);
  homeMaskPg.pixelDensity(1);
  homeMaskPg.textFont("IBM Plex Mono");

  initParticles();

  capturedFreeze = false;
  outroSpawnedCount = 0;

  homeMaskBuilt = false;
  ensureHomeMaskFontReady();
}

// ================================================================
// 粒子初始化与生成
// ================================================================
function initParticles() {
  if (!wordsData || !wordsData.words) return;

  particles = [];
  const numParticles = int(constrain((width * height) / 4500, 700, 1400));

  for (let i = 0; i < numParticles; i++) {
    const word = wordsData.words[i % wordsData.words.length];
    const x = random(width);
    const y = random(height);

    const isBig = random() < 0.1;
    const fontSize = isBig ? random(FONT_BUCKETS_BIG) : random(FONT_BUCKETS_SMALL);

    particles.push(new WordParticle(word, x, y, fontSize));
  }

  particles.sort((a, b) => a.fontSize - b.fontSize);
}

function spawnOutroParticles(count = 300) {
  if (!wordsData || !wordsData.words) return;

  const xMin = width * 0.25;
  const xMax = width * 0.75;
  const yMin = height * 0.25;
  const yMax = height * 0.75;

  for (let i = 0; i < count; i++) {
    const word = random(wordsData.words);
    const x = random(xMin, xMax);
    const y = random(yMin, yMax);

    const isBig = random() < 0.08;
    const fontSize = isBig ? random(FONT_BUCKETS_BIG) : random(FONT_BUCKETS_SMALL);

    particles.push(new WordParticle(word, x, y, fontSize));
  }

  particles.sort((a, b) => a.fontSize - b.fontSize);
}

// ================================================================
// HOME Mask 构建
// ================================================================
function buildHomeMask() {
  homeMaskPg.clear();
  homeMaskPg.background(0, 0);

  homeMaskPg.push();
  homeMaskPg.fill(255);
  homeMaskPg.noStroke();
  homeMaskPg.textAlign(CENTER, CENTER);

  homeMaskPg.textFont("IBM Plex Mono");
  homeMaskPg.textStyle(BOLD);

  const s = min(width, height);
  const fontSize = s * 0.36;
  homeMaskPg.textSize(fontSize);

  homeMaskPg.drawingContext.font = `800 ${fontSize}px "IBM Plex Mono", monospace`;

  homeMaskPg.text("HOME", width / 2, height / 2 - s * 0.03);
  homeMaskPg.pop();
}

function ensureHomeMaskFontReady() {
  if (homeMaskBuilt) return;

  if (document && document.fonts && document.fonts.load) {
    document.fonts
      .load('800 120px "IBM Plex Mono"')
      .then(() => {
        homeMaskBuilt = true;
        buildHomeMask();
      })
      .catch(() => {
        homeMaskBuilt = true;
        buildHomeMask();
      });
  } else {
    homeMaskBuilt = true;
    buildHomeMask();
  }
}

function mousePressed() {
  if (!landingStarted) {
    userStartAudio();  // 必须在用户交互里
    landingMusic.setVolume(1);
    landingMusic.loop();
    landingStarted = true;
  }
}

// ================================================================
// 缓动函数
// ================================================================
function smoothstep(t) {
  t = constrain(t, 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOutQuad(t) {
  t = constrain(t, 0, 1);
  return t < 0.5 ? 2 * t * t : 1 - pow(-2 * t + 2, 2) / 2;
}

// ================================================================
// 阶段时序管理
// ================================================================
function getPhaseInfo(now) {
  const entryEnd = animStartTime + ENTRY_WAIT_MS + ENTRY_SHRINK_MS;

  if (now < entryEnd) return { phase: "ENTRY", k: 0, entryEnd };

  const liveEnd = entryEnd + LIVE_AFTER_ENTRY_MS;
  if (now < liveEnd) return { phase: "LIVE", k: 0, entryEnd, liveEnd };

  const preEnd = liveEnd + PREROLL_MS;
  if (now < preEnd) {
    const t = (now - liveEnd) / PREROLL_MS;
    return { phase: "PREROLL", k: smoothstep(t), entryEnd, liveEnd, preEnd };
  }

  const outroEnd = preEnd + OUTRO_MS;
  if (now < outroEnd) {
    const t = (now - preEnd) / OUTRO_MS;
    return { phase: "OUTRO", k: easeInOutQuad(t), entryEnd, liveEnd, preEnd, outroEnd };
  }

  return { phase: "HOLD", k: 1, entryEnd };
}

// ================================================================
// 主绘制循环
// ================================================================
function draw() {
  background(0);

  ensureHomeMaskFontReady();

  const now = millis();
  const info = getPhaseInfo(now);
  phase = info.phase;

  // -------- 分割遮罩处理 --------
  let maskImg = null;
  if (segmentationResults) {
    if (Array.isArray(segmentationResults) && segmentationResults.length > 0) {
      maskImg = segmentationResults[0].mask;
    } else if (segmentationResults.mask) {
      maskImg = segmentationResults.mask;
    }
  }

  // -------- 更新身体遮罩 --------
  if (maskImg) {
    bodyMaskPg.clear();
    bodyMaskPg.background(0, 0);

    const s = max(width / maskImg.width, height / maskImg.height);
    const w = maskImg.width * s;
    const h = maskImg.height * s;
    const x = (width - w) / 2;
    const y = (height - h) / 2;

    bodyMaskPg.push();
    bodyMaskPg.translate(x + w, y);
    bodyMaskPg.scale(-1, 1);
    bodyMaskPg.image(maskImg, 0, 0, w, h);
    bodyMaskPg.pop();
  }

  // -------- OUTRO 渐变进度 --------
  let kReveal = 0;
  if (phase === "OUTRO") {
    const t = constrain((info.k - HOME_REVEAL_START) / (HOME_REVEAL_END - HOME_REVEAL_START), 0, 1);
    kReveal = smoothstep(t);
  } else if (phase === "HOLD") {
    kReveal = 1;
  }

  // -------- 冻结身体遮罩 --------
  if (maskImg && !capturedFreeze) {
    frozenBodyMaskPg.clear();
    frozenBodyMaskPg.image(bodyMaskPg, 0, 0);
  }

  if (!capturedFreeze && ((phase === "OUTRO" && kReveal >= 0.999) || phase === "HOLD")) {
    capturedFreeze = true;
  }

  const bodyMaskForEnding = frozenBodyMaskPg;

  // -------- 确保粒子存在 --------
  if (particles.length === 0 && wordsData && wordsData.words) {
    initParticles();
  }

  // -------- OUTRO 粒子生成 --------
  let spawnProg = 0;
  if (phase === "OUTRO") {
    spawnProg = constrain((now - info.preEnd) / OUTRO_MS, 0, 1);
  } else if (phase === "HOLD") {
    spawnProg = 1;
  }

  if (spawnProg > 0 && outroSpawnedCount < OUTRO_SPAWN_TOTAL) {
    const desired = floor(spawnProg * OUTRO_SPAWN_TOTAL);
    const toSpawn = desired - outroSpawnedCount;
    if (toSpawn > 0) {
      spawnOutroParticles(toSpawn);
      outroSpawnedCount += toSpawn;
    }
  }

  // -------- 粒子运动更新 --------
  for (const p of particles) {
    p.updateNormal();
    p.constrainWrap();
  }

  // -------- 渲染文字层 --------
  pg.clear();

  pg.fill(255);
  pg.noStroke();
  pg.textAlign(CENTER, CENTER);

  let lastSize = -1;
  for (const p of particles) {
    if (p.fontSize !== lastSize) {
      pg.textSize(p.fontSize);
      lastSize = p.fontSize;
    }
    p.display(pg);
  }

  // -------- 构建合成遮罩 --------
  maskPg.clear();
  maskPg.background(0, 0);

  const elapsed = now - animStartTime;
  const maxR = (dist(0, 0, width, height) / 2) * 1.1;
  let currentR = 0;

  if (elapsed < ENTRY_WAIT_MS) {
    currentR = maxR;
  } else if (elapsed < ENTRY_WAIT_MS + ENTRY_SHRINK_MS) {
    let t = (elapsed - ENTRY_WAIT_MS) / ENTRY_SHRINK_MS;
    t = t * t * (3 - 2 * t);
    currentR = map(t, 0, 1, maxR, 0);
  } else {
    currentR = 0;
  }

  if (phase === "OUTRO" || phase === "HOLD") {
    maskPg.push();
    maskPg.tint(255, 255 * (1 - kReveal));
    maskPg.image(bodyMaskForEnding, 0, 0);
    maskPg.pop();

    maskPg.push();
    maskPg.tint(255, 255 * kReveal);
    maskPg.image(homeMaskPg, 0, 0);
    maskPg.pop();
  } else {
    maskPg.image(bodyMaskPg, 0, 0);

    if (currentR > 1) {
      maskPg.push();
      maskPg.fill(255);
      maskPg.noStroke();
      maskPg.ellipse(width / 2, height / 2, currentR * 2);
      maskPg.pop();
    }
  }

  // -------- 应用裁剪 --------
  pg.drawingContext.globalCompositeOperation = "destination-in";
  pg.image(maskPg, 0, 0);
  pg.drawingContext.globalCompositeOperation = "source-over";

  image(pg, 0, 0);

  // -------- 字幕显示 --------
  if (phase === "OUTRO" || phase === "HOLD") {
    const captionT = constrain((info.k - 0.70) / 0.30, 0, 1);
    const ca = 255 * easeInOutQuad(captionT);

    push();
    textFont("IBM Plex Mono");
    textAlign(CENTER, CENTER);
    textSize(max(18, min(width, height) * 0.022));
    fill(255, ca);
    noStroke();
    text(OUTRO_CAPTION, width / 2, height * 0.7);
    pop();
  }

  // -------- 调试视频窗口 --------
  if (video) {
    push();
    translate(width - 160, height - 90);
    noStroke();
    fill(0, 100);
    rect(0, 0, 160, 90);
    image(video, 0, 0, 160, 90);
    pop();
  }
}
