// THIS IS THE SECENE 2 CRATED BY JOYCE LIN ZILING //
// BASIC LOGIC IS INTO THREE PARTS //

// ======================= lzl.js structure ====================== //
// -- global variable section --
// -- function preload --
// -- function setup --
// -- function draw --
// -- event responsive section --

// ======================= lzl.js storyline ====================== //
// SCENE 2 - STEP 1 词语漂浮，词语之间连丝线 //

// SCENE 2 - STEP 2 全部元素都变淡然后text文本框出现，之后检测声音 //
// -- 逻辑核心：基于时间的转场，将 10 秒分为三个阶段：
// 0-8秒：正常执行 Step 1（星空、词语、连线）。
// 8-10秒：执行“变淡/遮罩”效果。
// 10秒后：触发打字机效果，开始检测声音。

// SCENE 2 - STEP 3 用户声音检测，触发后续场景 //
// 当对着microphone说话时，这些词语会对你的声音产生反馈。-- 不和你说什么有关系，而是和说没说话有关系！
// -- 当检测到声音时，触发一个“聚拢”效果，所有词语向中心聚集，然后开始“爆炸”。
// --- 阶段 A：立体螺旋汇聚 ---
// --- 阶段 B：高能粒子球 ---
// --- 阶段 C：最终立体炸开 ---

// SCENE 2 - STEP 4 鼠标拖动驱动的空间旋转拖尾效果 //
// mouse拖动的时候有长长的拖尾效果


// ========================== GLOBAL VARIABLE ======================= //
// ------------------- SCENE 2 - STEP 1 词语漂浮，词语之间连丝线 ------------------- // 
let wordsData;
let words = [];
let stars = []; // 存背景星星粒子

let camOffset;
let isDragging = false;
let lastMouse;
// ---------- SCENE 2 - STEP 2 全部元素都变淡然后text文本框出现，之后检测声音 ---------- // 
let typewriterText = "Say what HOME means to you";
let displayCount = 0; // 当前显示的字符数量
let mic; // 麦克风对象
let isListening = false; // 是否开始监听声音
// ------------------ SCENE 2 - STEP 3 + STEP 4 检测声音之后，声音交互反馈 ------------------- // 
let isTriggered = false; // 是否触发了声音转场
let sceneAlpha = 255; // 用来控制所有词语的集体消失
// --------- 聚拢词语之后的相关变量 --------- //
//因为用以前的星星的话怎么搞都失败，因为还有黑色遮罩呢，太多if else和条件了，所以直接重新清场重开，新建立全新的专门用语聚拢和爆炸的星星
let explosionStars = []; // 专门负责聚拢和炸开的新星星组
let explosionPhase = 0; // 0: 等待, 1: 聚拢成球, 2: 炸开
let phaseTimer = 0; // 记录状态切换的时间点
// ------------------ HOVER OVERLAY LAYER ------------------- //
let hoverLayer;
let hoverGlyphs = [];
let hoverCharList = [ // hover 字符list
  "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
  "#", "@", "$", "%", "+", "=", "-", "*", "/"
];

// ========================= FUNCTION PRELOAD ======================= //
function preload() {
  wordsData = loadJSON("../global_words.json"); // ../ 代表回到上一層目錄
}

// ============================= SET UP ============================= //
function setup() {
  createCanvas(windowWidth, windowHeight);
  startTime = millis(); // 记录web打开运行到现在的毫秒数

  camOffset = createVector(0, 0);

  // 1. 创建背景的星星粒子 --------------------------------- //
  for (let i = 0; i < 600; i++) { //600个点
    stars.push({
      pos: createVector(random(width), random(height)),
      size: random(1, 3), // 星星的大小，原本是0.5，2
      brightness: random(70, 255), // 星星的亮度，原来是50，200
      blinkSpeed: random(0.01, 0.05), // 闪烁速度
      offset: random(1000) // 闪烁偏移量
    });
  }

  //引入的字体
  textFont('IBM Plex Mono');

  // 2. 创建str文字们成object了 ---------------------------- //
  if (wordsData && wordsData.words) { //检查加没加载成功+数组json里的是否正常
    for (let i = 0; i < wordsData.words.length; i++) {
      words.push(new Word(wordsData.words[i]));
    }
  }

  // 3. 设置麦克风输入 ------------------------------------- //
  mic = new p5.AudioIn();
  mic.start();

  // 4. 创建悬停层（给鼠标闪烁字符hoveing效果的） ------------------------------------- //
  hoverLayer = createGraphics(windowWidth, windowHeight);
  hoverLayer.clear(); // 完全透明
  hoverLayer.textFont('IBM Plex Mono');
  hoverLayer.textAlign(CENTER, CENTER);
}

// ============================== DRAW =============================== //
function draw() {
  // ================== SCENE 2 - HOVER DETECTION ================== //
  let hoverActive = true; // 以后你想关很方便
  if (hoverActive) {
    spawnHoverGlyphs(mouseX, mouseY);
  }
  // =================== SCENE 2 - STEP 1 词语漂浮，词语之间连丝线 =================== //
  // -------- 炸开阶段，我们才开启“残影”模式 -----------//
  if (isTriggered && sceneAlpha < 10) {
    push();
    resetMatrix(); // 确保背景遮罩覆盖全屏
    noStroke();
    fill(0, 30); // 30是透明度，越小拖尾越长
    rect(0, 0, width, height);
    pop();
  } else {
    background(0);
  } // 普通阶段，正常黑色背景

  // ================= drag screen - Parallax Offset ================= //
  // 处理拖动逻辑
  if (mouseIsPressed) {
    let mouseDelta = createVector(mouseX - pmouseX, mouseY - pmouseY);
    camOffset.add(mouseDelta.mult(0.5));
  }
  push(); // --- 开启摄像机影响 --- 记得后面要关掉用pop // 
  translate(camOffset.x, camOffset.y);

  // =================== alrady done dont delete ==================== //
  // 1. 更新词语位置和抖动 -------------------------------- //
  for (let w of words) {
    w.update();
  }

  // 2. 词语网络-丝线 ------------------------------------- //
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      let w1 = words[i];
      let w2 = words[j];
      let d = dist(w1.pos.x, w1.pos.y, w2.pos.x, w2.pos.y);

      // 限制1 -- 距离感应半径1000px才link --------------------------- //
      if (d < 1000) { //感应半径 - “半透明丝线”，且随着词语飘远，线条会自然淡出
        // 限制2 -- 满足可以连线的半径以内的词，也只有60%的概率才link ---- //
        let connectionChance = noise(i * 0.5, j * 0.5);
        if (connectionChance < 0.6) {
          // 时间1 -- 新增鼠标感应，鼠标靠近的线就更亮 ----------------- //
          // step 1. 计算这条线的中心点
          let midX = (w1.pos.x + w2.pos.x) / 2;
          let midY = (w1.pos.y + w2.pos.y) / 2;
          // step 2. 计算鼠标到中心的距离
          let mouseD = dist(mouseX, mouseY, midX, midY);
          // step 3. 基础线条透明度 + 粗细 受距离和深度的共同影响
          let baseAlpha = map(d, 0, 300, 150, 0) * (w1.z / 2.0);
          // step 4. 鼠标加成线条透明度：如果鼠标靠近(100px以内)，增加亮度
          let mouseEffect = map(mouseD, 0, 100, 2.5, 1.0, true); // 靠近时亮度翻 2.5 倍
          // 最终线条透明度
          let finalAlpha = baseAlpha * mouseEffect;
          stroke(255, finalAlpha * (sceneAlpha / 255)); // 线条透明度也受整体场景透明度影响 <---------改整体透明度
          strokeWeight(0.8 * w1.z); //线条粗细也受z轴深度影响，近处更粗 <---------改线条粗细
          line(w1.pos.x, w1.pos.y, w2.pos.x, w2.pos.y);
        }
      }
    }
  }

  // 3. 绘制文字 ------------------------------------------- //
  for (let w of words) {
    w.display();
  }

  // 4. 绘制背景星空粒子 --------------------------------------- //
  push(); //开启独立的绘图状态
  for (let s of stars) {
    // noise增加呼吸闪烁感
    let currentAlpha = s.brightness * noise(frameCount * s.blinkSpeed + s.offset);
    stroke(255, currentAlpha);
    strokeWeight(s.size);
    point(s.pos.x, s.pos.y);
    // 让星星有极其微小的漂移感
    s.pos.x += 0.05;
    s.pos.y += 0.02;
    // 星星出界后从另一边回来
    if (s.pos.x > width) s.pos.x = 0;
    if (s.pos.y > height) s.pos.y = 0;
  }
  pop(); //恢复绘图状态，确保不影响后面的文字和线

  // =============== drag screen section里的关掉摄像机 ============== //
  pop(); // --- 关闭摄像机影响 ---

  // =================== SCENE 2 - STEP 2 文字打字机效果 + 声音监听 =================== //
  // ------------------ 1. 半透明遮罩层逻辑 (8000ms - 10000ms) -------------------- //
  // 遮罩逻辑：
  // 在 480 帧到 600 帧之间（即 8s-10s），慢慢变黑，最终只遮住 60% (透明度约 150)
  // 只要 frameCount 超过 480 (8秒)，就盖一层半透明黑布
  if (frameCount > 480) {
    let alphaValue = map(frameCount, 480, 600, 0, 150, true);
    push(); // 1. 开启保护壳：保证这层黑布不影响别人
    resetMatrix(); // 2. 坐标复位：不管你鼠标怎么拖，黑布永远固定在屏幕上
    noStroke();
    fill(0, alphaValue); // 3. 只遮住 60% (150/255)
    rect(0, 0, width, height);
    pop(); // 4. 关闭保护壳：后面的代码（比如打字机）不受影响
  }
  // ----------------- 2. 打字机逻辑：从 600 帧开始（即 10s 后） -------------------- //
  if (frameCount >= 600) {
    // 打字机逻辑：
    let speed = 0.15;
    if (displayCount < typewriterText.length) {
      displayCount += speed;
    }
    let currentString = typewriterText.substring(0, floor(displayCount));

    // 绘制发光的打字机文字：
    push();
    drawingContext.shadowBlur = 16; //字的发光，原本20有点太亮了，你看着改吧
    drawingContext.shadowColor = color(255);

    fill(255);
    textSize(28);
    textAlign(CENTER, CENTER);
    textFont('IBM Plex Mono');
    let cursor = (floor(frameCount / 30) % 2 === 0) ? "_" : "";
    text(currentString + cursor, width / 2, height / 2);
    pop();
    // ----------- 3. 声音检测 (只有 10s 后才开始在控制台报数，不干扰画面) ----------- //
    let vol = mic.getLevel();
    if (vol > 0.05) {
      console.log("检测到声音!");
    }
  }

  // =================== SCENE 2 - STEP 3 用户声音检测，触发后续场景 =================== //
  let vol = mic.getLevel();
  if (vol > 0.03 && !isTriggered) { // 稍微提高一点点阈值，避免杂音触发 <---------改触发阈值，1的话好像很难有变化，回去再试试
    isTriggered = true; // 只要大声说一次话，就锁定触发状态
    console.log("场景已切换！");
  }
  // Duplicate loop logic merged into Word.update()
  // ------------- 听到声音，词组聚拢以后，触发后续场景的补丁 ----------- //
  if (isTriggered) {
    // 1. 黑色遮罩继续变深 ----------------------------------------- //
    push();
    resetMatrix();
    let finalBlackout = map(sceneAlpha, 255, 0, 150, 255);
    noStroke();
    fill(0, finalBlackout);
    rect(0, 0, width, height);
    pop();
    // 2. 核心补丁：当场景黑透了，开始生成“银河系” --------------------- //
    if (sceneAlpha < 5 && explosionPhase === 0) {
      explosionPhase = 1;
      phaseTimer = frameCount;
      for (let i = 0; i < 1000; i++) { //之前是800个，我改成1000
        explosionStars.push({
          angle: random(TWO_PI),
          // 注意：这里的 pos 改为三维向量的前两个值，代表在 3D 空间平面的初始位置
          pos: createVector(random(-width, width), random(-height, height)),
          z: random(0, 1000), // 初始深度：0近，1000远
          size: random(2, 4), //之前是1，3
          brightness: random(200, 255), //之前是155亮度
          offset: random(1000),
          blinkSpeed: random(0.01, 0.04),
          escaped: false,
          v3: null
        });
      }
    }
  }
  // 3: 新星星的银河变化 ------------------------------------------- //
  if (explosionPhase >= 1) {
    push();
    resetMatrix();
    let center = createVector(width / 2, height / 2);
    let elapsed = frameCount - phaseTimer;

    explosionStars.sort((a, b) => b.z - a.z); // 排序：让远处的星星先画，近处的后画（解决遮挡关系，增强立体感）

    for (let s of explosionStars) {
      // A. 透视投影计算 - 假设 Z 轴从 0 到 1000。Z 越小，离镜头越近，画得越大 ------------------ //
      let perspective = 600 / (600 + s.z);
      let screenX = center.x + s.pos.x * perspective;
      let screenY = center.y + s.pos.y * perspective;

      // B. 发光效果补丁：只给靠近摄像机的星点加光晕 ------------------ //
      let alpha = s.brightness * noise(frameCount * s.blinkSpeed + s.offset);
      if (s.z < 200) {
        // 距离越近 (z越小)，发光半径越大 (30)，距离远一点 (z到200)，发光变小 (5)
        drawingContext.shadowBlur = map(s.z, -300, 200, 90, 5); //增加模糊半径：从60提升到90
        drawingContext.shadowColor = 'white';
      } else {
        drawingContext.shadowBlur = 0;
      }
      let currentSize = s.size * perspective;
      // 颜色也根据深度变淡
      stroke(255, alpha * map(s.z, -300, 1000, 1, 0.1));
      strokeWeight(currentSize);
      // C. 根据不同阶段，更新星星位置 ---------------------------------- //
      if (explosionPhase === 1) {
        // ------------------- 阶段 A：非对称立体螺旋 -------------------- //
        s.angle += 0.02;

        // 1. 深度随机化：让不同粒子在 Z 轴上散得更开，形成厚度不一的星云带
        let zThickness = map(noise(s.offset, frameCount * 0.01), 0, 1, -150, 150);
        s.z = lerp(s.z, 200 + zThickness, 0.03);

        // 2. 距离控制：引入 wave 噪声让圆周出现“凹凸”感
        let targetDist = map(elapsed, 0, 200, width, 80, true);
        // 这个 noise 控制了圆环的粗细变化，有些地方会往里缩，有些往外扩
        let radialDistortion = map(noise(s.angle * 0.5, s.offset), 0, 1, 0.6, 1.4);

        // 3. 【重点】粗细不均逻辑：改变绘制的大小
        // 利用 angle 产生分段效果，让某些角度的粒子变大变亮，某些变小变暗
        let clumping = map(cos(s.angle * 2 + s.offset), -1, 1, 0.5, 2.5);
        s.tempSize = s.size * clumping; // 存一个临时大小供下面 stroke 使用

        // 4. 计算最终位置
        let finalX = cos(s.angle) * targetDist * radialDistortion;
        let finalY = sin(s.angle) * targetDist * radialDistortion * 0.7;

        s.pos.x = lerp(s.pos.x, finalX, 0.08);
        s.pos.y = lerp(s.pos.y, finalY, 0.05);

        if (elapsed > 200) explosionPhase = 2;

      } else if (explosionPhase === 2) {
        // ------------------- 阶段 B：高能粒子球 ---------------------- //
        // 用 Perlin Noise 模拟核心的涌动感，而不是 Random
        let n = noise(s.offset, frameCount * 0.02);
        s.pos.add(createVector(cos(s.angle), sin(s.angle)).mult(n * 2));

        // 层次逃逸：有的快有的慢，有的深有的浅
        if (elapsed > 260 && random(1) < 0.03 && !s.escaped) {
          s.escaped = true;
          // 重点：v3 的 Z 轴决定了它是冲向你还是飞向远方
          // random(-1, 1) 让星星在空间中全方位散开，而不是全贴脸上
          s.v3 = p5.Vector.random3D();
          let power = random(1) > 0.8 ? random(15, 30) : random(2, 8); // 速度分层
          s.v3.mult(power);
        }
        if (s.escaped) {
          s.pos.x += s.v3.x;
          s.pos.y += s.v3.y;
          s.z += s.v3.z; //s.z += s.v3.z * 0.2 速度减慢20%
          s.z = constrain(s.z, -300, 1000); //将下限从-150改为-300这意味着星星离摄像机最近的距离被锁死在-300，这使得星星不会飞出屏幕太远，而是被锁死在-300这个距离上
        }
        if (elapsed > 400) explosionPhase = 3;

        // ------------------- 阶段 C：最终立体炸开 -------------------- //
      } else if (explosionPhase === 3) {
        // --- 1. 基础物理位移（保持不变） ---
        if (!s.v3) s.v3 = p5.Vector.random3D().mult(random(10, 30));
        s.pos.x += s.v3.x; s.pos.y += s.v3.y; s.z += s.v3.z;
        if (s.z < -150) { s.z = -150; s.v3.z = 0; }
        s.v3.mult(0.96);
        s.pos.x += map(noise(s.offset + frameCount * 0.01), 0, 1, -0.2, 0.2);
        s.pos.y += map(noise(s.offset + 500 + frameCount * 0.01), 0, 1, -0.2, 0.2);

        // ======================== SCENE 2 - STEP 4 惯性旋转拖尾 ====================== //
        if (mouseIsPressed) {
          let prevX = screenX;
          let prevY = screenY;

          // A. 计算目标旋转量 ------------------------------ //
          let dx = mouseX - pmouseX;
          let currentAngle = atan2(s.pos.y, s.pos.x);
          let radius = dist(0, 0, s.pos.x, s.pos.y);
          // 使用 0.1 这种较小的系数，让它产生一种“拖不动”的沉重感/丝滑感
          let targetRotation = dx * 0.008 * map(s.z, -300, 1000, 2.0, 0.2);
          // 使用 lerp 让角度变化平滑化，不会一闪而过
          let smoothedAngle = currentAngle + (targetRotation * 0.3);
          s.pos.x = cos(smoothedAngle) * radius;
          s.pos.y = sin(smoothedAngle) * radius;
          s.pos.x += dx * 0.5 * perspective;

          // B. 更新坐标并画线 ------------------------------ //
          let nextP = 600 / (600 + s.z);
          screenX = center.x + s.pos.x * nextP;
          screenY = center.y + s.pos.y * nextP;

          push();
          resetMatrix();
          strokeWeight(currentSize * 0.8);
          stroke(255, alpha * 0.5); // alpha乘 0.3让线若隐若现，不那么刺眼
          line(prevX, prevY, screenX, screenY);
          pop();
        }
      }
      point(screenX, screenY);
    }
    pop();
  }
  if (hoverActive && !isTriggered) { //hovering效果不要在step34出现，所以加判断
    spawnHoverGlyphs(mouseX, mouseY);
    drawHoverLayer();
  }
}

// ======================= EVENT RESPONSIVE SECTION ======================== //
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function startBigBang() {
  // 让文字显示进度 displayCount 停住或重置
  // 把所有 stars 的速度 vel 瞬间加大 50 倍
  for (let s of stars) {
    if (!s.exploded) {
      s.vel = p5.Vector.random2D().mult(random(10, 20));
      s.exploded = true;
    }
  }
}

// ------- 鼠标hovring字符立方体空间感效果 -------- //
function spawnHoverGlyphs(x, y) {
  let moveDist = dist(mouseX, mouseY, pmouseX, pmouseY); //加入记录pmouseX，pmouseY

  // 移动时：每 10 帧生成一次（原来是 4，太频繁了）
  // 不动时：每 30 帧生成一次（原来是 12）
  let interval = moveDist < 0.5 ? 30 : 10; // 不动慢生成，移动快生成
  if (frameCount % interval !== 0) return;

  let count = int(random(5, 10)); // 同时出现的字符数量

  for (let i = 0; i < count; i++) {
    hoverGlyphs.push({
      char: random(hoverCharList),

      // ⬇️ 在一个立方体体积里随机
      pos: createVector(
        x + random(-60, 60),
        y + random(-60, 60)
      ),
      z: random(-120, 120),

      // 👇 每个字符完全独立的生命参数
      life: random(30, 60),
      maxLife: random(30, 60),

      size: random(9, 16),

      // 👇 关键：每个字符有自己的亮度“相位”
      phase: random(TWO_PI),
      noiseSeed: random(1000), // 每个字符独立的噪声空间位置
      flickerSpeed: random(0.1, 0.5), // 闪烁变化速度
      softness: random(0.6, 1.0), // 明暗柔和度

      // 👇 每个字符的最大亮度不一样
      intensity: random(200, 255)
    });
  }
}

function drawHoverLayer() {
  hoverLayer.clear();
  hoverLayer.resetMatrix();

  for (let i = hoverGlyphs.length - 1; i >= 0; i--) {
    let g = hoverGlyphs[i];

    g.life--;

    // 🟡 核心：非线性显影 + 闪烁
    let lifeRatio = g.life / g.maxLife;

    // 先显影 → 再衰减（像底片）
    let envelope = sin(lifeRatio * PI);

    // 独立闪烁
    let flicker = noise(g.phase + frameCount * 0.15);

    let alpha = g.intensity * envelope * flicker;

    let depthScale = map(g.z, -120, 120, 0.6, 1.5);

    hoverLayer.fill(230, alpha); // 更像投影/残影，而不是纯白 （从255改到230）
    hoverLayer.noStroke();
    hoverLayer.textSize(g.size * depthScale);
    hoverLayer.text(g.char, g.pos.x, g.pos.y);

    // 轻微漂移（让它“活着”）
    g.pos.x += random(-0.3, 0.3);
    g.pos.y += random(-0.3, 0.3);

    if (g.life <= 0) {
      hoverGlyphs.splice(i, 1);
    }
  }

  // 最后把 overlay 盖在主画布上
  image(hoverLayer, 0, 0);
}

// ========================== CLASS OPTIMIZATION ========================= //
class Word {
  constructor(textStr) {
    this.text = textStr;
    this.pos = createVector(random(width), random(height));
    this.z = random(0.8, 2.0); // 空间感 - 1.0是基准
    this.vel = createVector(random(-0.3, 0.3), random(-0.3, 0.3));
    this.noiseOffset = random(1000);
  }

  update() {
    // A - 基础漂浮
    this.pos.add(this.vel);

    // B - Perlin Noise 细微抖动
    let jitterX = map(noise(this.noiseOffset), 0, 1, -1, 1);
    let jitterY = map(noise(this.noiseOffset + 100), 0, 1, -1, 1);
    this.pos.x += jitterX;
    this.pos.y += jitterY;
    this.noiseOffset += 0.01;

    // 聚拢效果 (Step 3 Logic Merged)
    if (isTriggered) {
      let center = createVector(width / 2, height / 2);
      let trueCenter = p5.Vector.sub(center, camOffset);
      let dir = p5.Vector.sub(trueCenter, this.pos);

      // 聚拢力
      this.pos.add(dir.mult(0.1));

      // 全局透明度衰减
      sceneAlpha -= 0.55;
      if (sceneAlpha < 0) sceneAlpha = 0;
    }

    // C - 边界反弹
    let margin = 40;
    if (this.pos.x < margin) {
      this.pos.x = margin;
      this.vel.x *= -1;
    } else if (this.pos.x > width - margin) {
      this.pos.x = width - margin;
      this.vel.x *= -1;
    }
    if (this.pos.y < margin) {
      this.pos.y = margin;
      this.vel.y *= -1;
    } else if (this.pos.y > height - margin) {
      this.pos.y = height - margin;
      this.vel.y *= -1;
    }
  }

  display() {
    let fontSize = 10 * this.z;
    let alpha = map(this.z, 0.8, 2.0, 100, 255);

    fill(255, alpha * (sceneAlpha / 255));
    noStroke();
    textSize(fontSize);

    // Depth Blur
    if (this.z < 1.0) {
      let blurVal = map(this.z, 0.8, 1.0, 2, 0);
      drawingContext.filter = `blur(${blurVal}px)`;
    } else {
      drawingContext.filter = 'none';
    }

    text(this.text, this.pos.x, this.pos.y);
    textAlign(CENTER, CENTER);

    drawingContext.filter = 'none';
  }
}