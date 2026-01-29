HOME-project/ -- Readme_file_structure.markdown

---------- Each member have their own folder ------------
├── scene1_zyx (folder)
│   ├── scene1_zyx.html
│   ├── scene1_zyx.js         ← zyx p5 sketch
│   ├── scene1_zyx.css

├── scene2_lzl (folder)
│   ├── scene2_lzl.html
│   ├── scene2_lzl.js         ← lzl p5 sketch
│   ├── scene2_lzl.css

├── scene3_lwx (folder)
│   ├── scene3_lwx.html
│   ├── scene3_lwx.js         ← lwx p5 sketch
│   ├── scene3_lwx.css

------------ Entry / Index (Landing page) -----------------
├── index.html    ← landing page html
├── entry (folder)
│   └── entry.css
│   └── entry.js
├── transition.js    ← 页面之间跳转的中转：放了叙事描述

------------------------ global --------------------------
├── global_guideline.css     ← 全局规则
├── global_nav_aside.html     ← 全局规则
├── global_words.json        ← 共享词库（只存数据）

------------------------ resources -------------------------
├── resources/
│   └── music_landingpage.mp3
│   └── resources1_zyx (folder)
│           └── resources1_zyx_1.png
│   └── resources2_lzl (folder)
│           └── resources2_lzl_1.png
│   └── resources3_lwx (folder)
│           └── resources3_lwx_1.png

------------------ libraries (deafult) ----------------------
│── libraries/
│   ├── p5.min.js
│   ├── p5.sound.min.js
│   └── ml5.min.js