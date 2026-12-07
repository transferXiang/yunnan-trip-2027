# 云南春节亲子路书视频

以主网页为内容依据，90秒、1080×1920竖屏、24fps，实景照片＋动态路线＋大字字幕＋原创轻音乐。

`index.html` 是 HyperFrames 视频源码，`scenes.json` 是分镜文案与时间表。视频不替代完整路书，航班、商家接待和春节开放时间仍需核实。图片署名与来源见 `../assets/video/VIDEO_CREDITS.md`。

使用 HyperFrames 0.8.190：`npm run check`，`npm run render -- --output ../assets/video/yunnan-roadbook-2027.mp4 --fps 24 --quality high`。

设计来自同目录 `DESIGN.md`；GSAP 按 Standard License 使用，详见 https://gsap.com/standard-license/ 。

本次MP4交付采用已检查的10个HyperFrames关键画面，使用FFmpeg完成0.625秒柔和叠化与轻推近，并合成原创配乐。完整HTML动画源也保留，可在具备浏览器渲染权限的环境重新导出。
