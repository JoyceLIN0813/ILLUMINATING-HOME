// ===== 同一首音乐 =====
// Landing：fade in
// Scene 1：继续播放
// Scene 2：stop
// Scene 3：重新播放 + fade out

let landingMusic;
let musicReady = false;

function preloadLandingMusic() {
  landingMusic = loadSound("resources/music_landingpage.mp3", () => {
    musicReady = true;
  });
}

function startLandingMusic() {
  if (!musicReady) return;

  landingMusic.setVolume(0);
  landingMusic.loop();
  landingMusic.fade(0.6, 4); // 4 秒渐入到 0.6
}

function stopLandingMusic() {
  if (landingMusic && landingMusic.isPlaying()) {
    landingMusic.stop();
  }
}

function fadeOutLandingMusic(duration = 3) {
  if (landingMusic && landingMusic.isPlaying()) {
    landingMusic.fade(0, duration);
  }
}