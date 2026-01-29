(() => {
    const overlay = () => document.getElementById("page-transition");
    const textEl  = () => document.getElementById("page-transition-text");
  
    // 粒子消散效果函数
    function createParticleDissolve(textElement, duration = 600) {
      if (!textElement) return;
      
      // 获取文字的样式和位置
      const textRect = textElement.getBoundingClientRect();
      const computedStyle = window.getComputedStyle(textElement);
      const fontSize = parseFloat(computedStyle.fontSize);
      const fontFamily = computedStyle.fontFamily;
      const color = computedStyle.color;
      const textContent = textElement.textContent;
      const lineHeight = parseFloat(computedStyle.lineHeight) || fontSize * 1.8;
      const textAlign = computedStyle.textAlign;
      
      // 创建临时canvas来渲染文字
      const tempCanvas = document.createElement('canvas');
      const tempCtx = tempCanvas.getContext('2d');
      const scale = window.devicePixelRatio || 1;
      
      tempCanvas.width = textRect.width * scale;
      tempCanvas.height = textRect.height * scale;
      tempCtx.scale(scale, scale);
      tempCtx.font = `${computedStyle.fontWeight || 'normal'} ${computedStyle.fontSize} ${fontFamily}`;
      tempCtx.fillStyle = color;
      tempCtx.textAlign = textAlign === 'center' ? 'center' : textAlign === 'right' ? 'right' : 'left';
      tempCtx.textBaseline = 'top';
      
      // 处理多行文字
      const lines = textContent.split('\n');
      lines.forEach((line, index) => {
        const y = index * lineHeight;
        const x = textAlign === 'center' ? textRect.width / 2 : 
                  textAlign === 'right' ? textRect.width : 0;
        tempCtx.fillText(line, x, y);
      });
      
      // 获取图像数据
      const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
      const data = imageData.data;
      
      // 创建覆盖全屏的粒子画布
      const canvas = document.createElement('canvas');
      canvas.style.position = 'fixed';
      canvas.style.left = '0';
      canvas.style.top = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.pointerEvents = 'none';
      canvas.style.zIndex = '100000';
      
      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;
      canvas.width = screenWidth * scale;
      canvas.height = screenHeight * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      
      textElement.style.opacity = '0'; // 隐藏原文字
      overlay().appendChild(canvas);
      
      // 文字中心在屏幕上的位置
      const textCenterX = textRect.left + textRect.width / 2;
      const textCenterY = textRect.top + textRect.height / 2;
      
      // 创建粒子数组
      const particles = [];
      const particleSize = 2.5;
      const step = Math.max(2, Math.floor(particleSize * scale));
      
      // 从图像数据中提取粒子（只取不透明的像素）
      for (let y = 0; y < tempCanvas.height; y += step) {
        for (let x = 0; x < tempCanvas.width; x += step) {
          const index = (y * tempCanvas.width + x) * 4;
          const alpha = data[index + 3];
          
          if (alpha > 128) { // 只取不透明的像素
            // 粒子在文字内的相对位置
            const relativeX = x / scale;
            const relativeY = y / scale;
            
            // 转换为屏幕坐标（相对于整个画布）
            const screenX = textRect.left + relativeX;
            const screenY = textRect.top + relativeY;
            
            // 计算粒子相对于文字中心的偏移
            const offsetX = relativeX - textRect.width / 2;
            const offsetY = relativeY - textRect.height / 2;
            const distance = Math.sqrt(offsetX * offsetX + offsetY * offsetY);
            
            // 计算从中心向外的角度，加上随机性
            const baseAngle = Math.atan2(offsetY, offsetX);
            const angle = baseAngle + (Math.random() - 0.5) * 1.2; // 增加随机偏移范围
            
            // 速度根据距离和随机值确定，让粒子飞得更远
            const baseSpeed = 2 + distance * 0.05; // 距离越远速度越快
            const speed = baseSpeed + Math.random() * 2;
            
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            
            particles.push({
              x: screenX,
              y: screenY,
              vx: vx,
              vy: vy,
              size: particleSize * (0.6 + Math.random() * 0.8),
              initialAlpha: 1,
              alpha: 1,
              color: `rgba(${data[index]}, ${data[index + 1]}, ${data[index + 2]}, 1)`
            });
          }
        }
      }
      
      // 缓动函数（ease-out，让淡出更自然）
      function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
      }
      
      // 动画循环
      let startTime = null;
      function animate(currentTime) {
        if (!startTime) startTime = currentTime;
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easedProgress = easeOutCubic(progress);
        
        // 清除整个画布
        ctx.clearRect(0, 0, screenWidth, screenHeight);
        
        // 更新和绘制粒子
        particles.forEach(particle => {
          // 更新位置
          particle.x += particle.vx;
          particle.y += particle.vy;
          
          // 轻微阻力，让粒子逐渐减速
          particle.vx *= 0.995;
          particle.vy *= 0.995;
          
          // 使用缓动函数更新透明度，让淡出更平滑
          particle.alpha = particle.initialAlpha * (1 - easedProgress);
          
          // 只绘制在屏幕范围内的粒子
          if (particle.x >= -50 && particle.x <= screenWidth + 50 && 
              particle.y >= -50 && particle.y <= screenHeight + 50 &&
              particle.alpha > 0.01) {
            // 绘制粒子
            ctx.save();
            ctx.globalAlpha = particle.alpha;
            ctx.fillStyle = particle.color;
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, particle.size / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        });
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          // 动画结束，清理
          canvas.remove();
        }
      }
      
      requestAnimationFrame(animate);
    }
  
    // 立即检查并设置遮罩初始状态（在 DOMContentLoaded 之前），避免闪烁
    const show = sessionStorage.getItem("transition_show");
    if (show === "1") {
      // 尝试立即设置样式（如果元素已存在）
      const trySetInitial = () => {
        const ov = document.getElementById("page-transition");
        const tx = document.getElementById("page-transition-text");
        if (ov) {
          ov.style.opacity = "1";
          ov.style.pointerEvents = "auto";
          ov.classList.add("is-active");
          // 也立即设置文字内容，如果有的话
          const msg = sessionStorage.getItem("transition_text");
          if (tx && msg) {
            tx.textContent = msg;
            tx.style.opacity = "1";
            tx.style.transform = "translateY(0)";
          }
        }
      };
      // 立即尝试
      trySetInitial();
      // 如果元素还没加载，在下一帧再试
      requestAnimationFrame(trySetInitial);
    }
  
    // 进入页面：如果 sessionStorage 有标记 -> 显示文字，然后淡出
    window.addEventListener("DOMContentLoaded", () => {
      const show = sessionStorage.getItem("transition_show");
      if (show !== "1") return;
  
      const msg = sessionStorage.getItem("transition_text") || "";
  
      sessionStorage.removeItem("transition_show");
      sessionStorage.removeItem("transition_text");
  
      const ov = overlay();
      const tx = textEl();
      if (!ov || !tx) return;
  
      // 设置文字内容（如果之前没有设置的话）
      if (!tx.textContent) {
        tx.textContent = msg;
      }
      
      // 确保遮罩和文字是显示状态
      ov.classList.add("is-active");
      ov.classList.remove("is-fadeout");
      // 清理文字的内联样式，让 CSS 类控制
      tx.style.opacity = "";
      tx.style.transform = "";
  
      // 先停一下，再让文字以粒子效果消散，再整个遮罩淡出
      setTimeout(() => {
        // 触发粒子消散效果（增加时长让粒子有足够时间扩散到全屏）
        createParticleDissolve(tx, 2000);
        
        // 延迟后开始遮罩淡出，让粒子效果先展示
        setTimeout(() => {
          ov.style.opacity = "";
          ov.style.pointerEvents = "";
          ov.classList.add("is-fadeout");
        }, 200);
      }, 3000); // 文字停留时间：从450ms增加到1200ms
      setTimeout(() => ov.classList.remove("is-active", "is-fadeout"), 4400); // 总时长相应延长
    });
  
    // 离开当前页：先黑屏+文字出现，再跳转；并给下一页写入“进入也播”的标记
    window.gotoWithTransition = function (url, msg = "") {
      sessionStorage.setItem("transition_show", "1");
      sessionStorage.setItem("transition_text", msg);
  
      const ov = overlay();
      const tx = textEl();
  
      // 如果当前页没有遮罩元素，就直接跳
      if (!ov || !tx) {
        window.location.href = url;
        return;
      }
  
      tx.textContent = msg;
  
      ov.classList.add("is-active");
      ov.classList.remove("is-fadeout");
  
      setTimeout(() => {
        window.location.href = url;
      }, 480);
    };
  })();