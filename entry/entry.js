// =================================================== //
//              ENTRY PAGE - called "index"            //
// =================================================== //

// ========= File Structure ========= //
// -- function preload() -- //
// -- function setup() -- //
// -- function draw() -- //
// -- function mousePressed() -- //
// -- function windowResized() -- //

// ========================================== GLOBAL VARIABLE ============================================ //
let scenes = [];
let navPoints = [];
let font;
let hoverIndex = -1;

let pathConfigs = [];

// 模拟场景数据
const sceneData = [
  { 
    name: "SCENE 1 | DISCOVERY", 
    sub: "Flicker of Shelter", 
    path: "scene1_zyx/scene1_zyx.html", 
    status: "active" 
  },
  { 
    name: "SCENE 2 | DECONSTRUCTION", 
    sub: "Whispers of Meaning", 
    path: "scene2_lzl/scene2_lzl.html", 
    status: "locked" 
  },
  { 
    name: "SCENE 3 | INTERNALIZATION", 
    sub: "Contours of Self", 
    path: "scene3_lwx/scene3_lwx.html", 
    status: "locked" 
  }
];

let img_zyx;
let img_lzl;
let img_lwx;

//============================================ PRELOAD FUNCTION =========================================== //
function preload() {
  preloadLandingMusic(); //新加入的音乐！
  img_zyx = loadImage('resources/resources1_zyx/resources1_zyx_1.png');
  img_lzl = loadImage('resources/resources2_lzl/resources2_lzl_1.png');
  img_lwx = loadImage('resources/resources3_lwx/resources3_lwx_1.jpg');
}
//============================================ SET UP FUNCTION =========================================== //
function setup() {
  createCanvas(windowWidth, windowHeight);
  userStartAudio();
  
  // ------------------ 偏移路径的代码 ------------------ //
  for (let i = 0; i < 2; i++) {
    pathConfigs.push({
      offset1: random(180, 350), 
      offset2: random(150, 280),
      dir: random() > 0.5 ? 1 : -1 
    });
  }

  // 初始化三个场景物体
  for (let i = 0; i < 3; i++) {
    scenes.push({
      basePos: createVector(width * 0.25 + i * (width * 0.25), height * 0.45),
      z: i * 150, // 越往后越远
      data: sceneData[i],
      noiseSeed: random(1000)
    });
  }
  
  textFont('IBM Plex Mono');
}

//============================================ DRAW FUNCTION =========================================== //
function draw() {
  background(0);
  // 1. 绘制贯穿背景的线性路径 (从亮到暗, 从粗到细)
  drawPathLine();
  // 2. 绘制场景截图占位与文字
  for (let i = 0; i < scenes.length; i++) {
    drawSceneNode(scenes[i], i);
  }
}

//==============================================  FUNCTION ============================================== //
// ------------------- S型银河环绕路径 ------------------- //
function drawPathLine() {
  for (let i = 0; i < scenes.length - 1; i++) {
    let s1 = scenes[i];
    let s2 = scenes[i+1];

    let p1 = getFloatingPos(s1);
    let p2 = getFloatingPos(s2);
    let cfg = pathConfigs[i];

    // --- 非对称 S 型路径逻辑 ---
    let cp1x = lerp(p1.x, p2.x, 0.25); 
    let cp1y = p1.y + cfg.offset1 * cfg.dir; 
    
    let cp2x = lerp(p1.x, p2.x, 0.65);
    let cp2y = p2.y - cfg.offset2 * cfg.dir; 
    let starCount = map(i, 0, 2, 180, 80); 
    
    push();
    for (let j = 0; j <= starCount; j++) {
      let t = j / starCount;
      
      // 基础贝塞尔位置
      let bx = bezierPoint(p1.x, cp1x, cp2x, p2.x, t);
      let by = bezierPoint(p1.y, cp1y, cp2y, p2.y, t);

      // --- 静态散布（位置固定，不再左右扭动） ---
      let nSeed = i * 1000 + j; 
      // 这里的角度和半径是基于 j 的，所以位置在路径周围是锁死的
      let staticAngle = noise(nSeed * 0.1) * TWO_PI;
      let staticRadius = noise(nSeed * 0.2) * map(i, 0, 2, 55, 15);
      
      let x = bx + cos(staticAngle) * staticRadius;
      let y = by + sin(staticAngle) * staticRadius;

      // --- 动态闪烁（Blink / 呼吸感） ---
      // 参照 scene2_lzl 的节奏：0.02
      let blink = noise(nSeed, frameCount * 0.02); 
      let alpha = map(i, 0, 2, 255, 50); 
      
      stroke(255, alpha * blink);
      let sWeight = map(i, 0, 2, 2.8, 1.0) * (blink + 0.2);
      strokeWeight(sWeight);
      point(x, y);

      // 偶尔的核心亮斑（像恒星一样）
      if (blink > 0.92) {
        stroke(255, alpha * 0.3);
        strokeWeight(sWeight * 3.5);
        point(x, y);
      }
    }
    pop();
  }
}

// 统一位置获取，确保连线和截图框同步波动
function getFloatingPos(s) {
  let fX = map(noise(s.noiseSeed + frameCount * 0.01), 0, 1, -15, 15);
  let fY = map(noise(s.noiseSeed + 500 + frameCount * 0.01), 0, 1, -15, 15);
  return { x: s.basePos.x + fX, y: s.basePos.y + fY };
}

// ------------------- 核心逻辑：截图物体渲染 ------------------- //
function drawSceneNode(s, index) {
  let p = getFloatingPos(s);
  let x = p.x;
  let y = p.y;

  let alpha = map(s.z, 0, 300, 255, 100);
  let size = map(s.z, 0, 300, 220, 140);

  // 【核心：检测鼠标是否悬停在当前节点上】
  let d = dist(mouseX, mouseY, x, y);
  let isHovered = (d < size * 0.6); // 判定范围稍微大一点，手感更好
  
  push();
  rectMode(CENTER);
  imageMode(CENTER); // 确保图片中心对齐

  // --- 统一的截图渲染逻辑（ZYX / LZL / LWX）---
  let imgs = [img_zyx, img_lzl, img_lwx];
  let img = imgs[index];

  let floatOffset = isHovered ? -12 : 0;

  // 每个场景都更新 hoverT（包括 locked）
if (s.hoverT === undefined) s.hoverT = 0;
const target = isHovered ? 1 : 0;
s.hoverT = lerp(s.hoverT, target, 0.12);

if (img) {
  // locked 也能有光晕，但稍微弱一点（不想弱就删掉 strength 这一行）
  const strength = (s.data.status === "active") ? 1.0 : 0.75;

  // 光晕永远画在 image() 前面 => 就会在图片背后
  if (s.hoverT > 0.01) {
    const GLOW_Y_SHIFT = 50;
    drawSoftGlow(x, y + floatOffset + GLOW_Y_SHIFT, size, s.hoverT * strength);
  }

  // 图片本体
  tint(255, 255);
  const IMG_Y_SHIFT = 50;
  image(img, x, y + floatOffset + IMG_Y_SHIFT, size, size * 0.6);
}
  
  // ---------------------------

  // --- 1. 绘制截图框 ---
if (isHovered && s.data.status === "active") {
  let glowSize = map(sin(frameCount * 0.1), -1, 1, 12, 22);
  drawingContext.shadowBlur = glowSize;
  drawingContext.shadowColor = 'rgba(255,255,255,0.55)';
  stroke(255, 210);
  strokeWeight(1.2);
  cursor(HAND);
} else {
  cursor(ARROW);
  drawingContext.shadowBlur = 0;
  stroke(255, alpha * 0.4);
  strokeWeight(1);
}

  noFill();
  drawingContext.setLineDash([2, 4]); 
  const NODE_Y_SHIFT = 50;
  rect(x, y + floatOffset + NODE_Y_SHIFT, size, size * 0.6, 2);
  pop();

  // --- 2. 核心：在此处同步 HTML 换行文字 ---
  let label = select(`#label-${index}`);
  if (label) {
    label.html(`
      <div class="name-line">${s.data.name}</div>
      <div class="sub-line">${s.data.sub}</div>
    `);

    // 同步位置 (在框的下方)
    let textY = y + (size * 0.3) + 80;
    label.position(x, textY);
    
    // 同步外观
    // 如果被选中，文字变亮，否则随 Z 轴变暗
    let targetAlpha = isHovered ? 1 : (alpha / 255);
    label.style('opacity', targetAlpha);
    label.style('transform', 'translateX(-50%)'); // 确保水平居中
    label.style('transition', 'all 0.3s ease');
  }
}

function drawSoftGlow(cx, cy, size, t) {
  const ctx = drawingContext;

  // 光晕大小（跟随 hover 过渡）
  const w = size * lerp(2.5, 2.5, t);
  const h = size * lerp(2.2, 2.2, t);

  ctx.save();

  // 让它像“光”一样叠加，但不会出现硬圈
  ctx.globalCompositeOperation = "lighter";

  // 真正连续的径向渐变
  const r = Math.max(w, h) * 0.55;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  const a0 = 0.28 * t;   // 中心强度
  const a1 = 0.10 * t;   // 中间
  const a2 = 0.00;       // 外部透明

  g.addColorStop(0.00, `rgba(235,240,255,${a0})`);
  g.addColorStop(0.45, `rgba(235,240,255,${a1})`);
  g.addColorStop(1.00, `rgba(235,240,255,${a2})`);

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// --- 辅助：检查是否没有任何节点被悬停 --- //
function anyHovered() {
  return scenes.some(s => {
    let p = getFloatingPos(s);
    return dist(mouseX, mouseY, p.x, p.y) < 100;
  });
}

// --- 音乐 --- //
let landingStarted = false;
function mousePressed() {
  if (!landingStarted) {
    startLandingMusic();
    landingStarted = true;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}