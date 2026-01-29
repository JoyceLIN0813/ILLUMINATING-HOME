//==========================================
// global_nav.js

function getRootPrefix() {
    const p = window.location.pathname;
    const inSub =
      p.includes("/scene1_zyx/") ||
      p.includes("/scene2_lzl/") ||
      p.includes("/scene3_lwx/");
    return inSub ? "../" : "./";
  }
  
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  
  function pOfStep(step, totalSteps = 4) {
    const denom = totalSteps - 1;
    return (clamp(step, 1, totalSteps) - 1) / denom; // 0~1
  }
  
  function setFill(nav, p) {
    nav.style.setProperty("--fill", String(p));
  }
  
  function setNodesOn(nav, upto) {
    const nodes = Array.from(nav.querySelectorAll(".pNode"));
    nodes.forEach((b) => {
      const s = Number(b.dataset.step || 1);
      b.classList.toggle("isOn", s <= upto);
    });
  }
  
  function initProgressNav(step0to3) {
    const nav = document.getElementById("progressNav");
    if (!nav) return;
  
    const total = 4;
    const step = clamp(Number(step0to3 ?? 0) + 1, 1, total); // 1~4
    const base = getRootPrefix();
  
    const links = [
      `${base}index.html`,
      `${base}scene1_zyx/scene1_zyx.html`,
      `${base}scene2_lzl/scene2_lzl.html`,
      `${base}scene3_lwx/scene3_lwx.html`,
    ];

    const transitionTexts = [
      "ENTRY\nILLUMINATING HOME",
      "SCENE 1 | DISCOVERY 发现\nIn darkness, the shape of home is incomplete. As you move the light, fragments of words and flickering structures briefly surface. Home does not exist all at once it reveals itself through acts of searching.\n黑暗之中, 家的轮廓并不完整. 你移动光源, 只能看到片段的词语, 闪烁的线条与不稳定的边缘. 家的意义并非一开始就存在, 而是在一次次照亮中被暂时显现.",
      "SCENE 2 — LZL | DECONSTRUCTION 结构\nWords begin to drift, connect, and affect one another. Your touch recalls fragments of meaning. When you speak, order collapseslanguage cannot contain home, only scatter it into stardust.\n词语开始漂浮, 牵连, 彼此影响. 当你触碰它们, 意义被短暂唤醒. 当你开口说话, 秩序随之崩塌 -- 语言无法承载家的全部, 只能将它拆散成星屑.",
      "SCENE 3 | INTERNALIZATION 内化\nWords begin to drift, connect, and affect one another.Your touch recalls fragments of meaning.When you speak, order collapseslanguage cannot contain home, only scatter it into stardust.\n当词语进入你的轮廓,家不再位于屏幕之中.它随你的身体轻微震动,逐渐收缩,凝聚.最终,它不再被看见,而被感知.",
    ];
  
    // 进入页面：从 nav_from 的进度开始 -> 动画到当前 step
    const fromRaw = Number(sessionStorage.getItem("nav_from") || step);
    sessionStorage.removeItem("nav_from");
    const fromStep = clamp(fromRaw, 1, total);
  
    setFill(nav, pOfStep(fromStep, total));
    setNodesOn(nav, fromStep);
  
    requestAnimationFrame(() => {
      setFill(nav, pOfStep(step, total));
      setNodesOn(nav, step);
    });
  
    // 点击：先让进度条跑到目标，再跳转（并把 from 传给下一页）
    Array.from(nav.querySelectorAll(".pNode")).forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
  
        const toStep = clamp(Number(btn.dataset.step || 1), 1, total);
        if (toStep === step) return;
  
        sessionStorage.setItem("nav_from", String(step));
  
        // 当前页先演动画
        setFill(nav, pOfStep(toStep, total));
        
        // 使用遮罩过渡效果跳转
        const url = links[toStep - 1];
        const msg = transitionTexts[toStep - 1] || "";
        
        setTimeout(() => {
          if (typeof window.gotoWithTransition === "function") {
            window.gotoWithTransition(url, msg);
          } else {
            window.location.href = url;
          }
        }, 520);
      });
    });
  }
  
  async function mountGlobalNav() {
    const base = getRootPrefix();
  
    let mount = document.getElementById("navMount");
    if (!mount) {
      mount = document.createElement("div");
      mount.id = "navMount";
      document.body.appendChild(mount);
    }
  
    const res = await fetch(`${base}global_nav_aside.html`);
    const html = await res.text();
    mount.innerHTML = html;
  
    // 页面里要提前设置：window.__NAV_STEP__ = 0/1/2/3
    initProgressNav(window.__NAV_STEP__ ?? 0);
  }
  
  document.addEventListener("DOMContentLoaded", mountGlobalNav);