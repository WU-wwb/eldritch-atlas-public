# 诡秘航图 · Eldritch Atlas

> 2–6 人合作或单人练习的克苏鲁风格实时策略调查游戏。  
> 在 1920 年代的全球海图上分头取证、抵抗末日危机，揭开三桩神话案件。

![诡秘航图](public/og-cover.jpg)

## 这是什么游戏

- **实时调查**：1 现实秒 = 1 游戏小时，阅读与投骰不会冻结世界时钟。
- **合作与分歧**：支持 2–6 名真人联机；单人可与电脑同伴练习。三人起可开启教团阵营分歧。
- **三案与终局**：15 座城市、6 名调查员、三桩神话案件；每局约 15–20 分钟（最长约 18 分 40 秒）。
- **可重复游玩**：三档难度、随机调查方向、45 条可触发遭遇与多种结局。
- **轻量运行**：纯 Web 前端，Vite 打包为静态站点，可部署在任意静态托管平台。

## 快速开始

需要 Node.js 20 及以上版本。

```bash
npm ci
npm run dev        # 本地开发与预览
npm run build      # 本地构建（保留默认 manifest）
npm run build:public  # 对外静态发布构建（输出到 dist/ 并执行发布检查）
```

公开仓库默认只带单人练习配置（`public/manifest.json` 为 `{"version":1}`）；`npm run build:public` 会输出可直接静态托管的 `dist/`：构建时会把 `dist/manifest.json` 写成 `{"version":1}`，页面据此隐藏“联机大厅”按钮，不会向访客浏览器请求 `127.0.0.1`。

### 启用公网联机 / 云存档

公网联机需要部署兼容 OhMyGame Game SDK 的游戏服务（或直接发布到 OhMyGame 平台）。构建时通过环境变量注入服务地址生成 `manifest.json`：

```bash
ATLAS_MULTIPLAYER_SERVER_URL=https://game-api.example.com \
ATLAS_CLOUD_SERVER_URL=https://game-api.example.com \
ATLAS_ACCOUNT_ISSUER=https://accounts.example.com \
npm run build:public
```

| 变量 | 说明 |
|---|---|
| `ATLAS_MULTIPLAYER_SERVER_URL` | 联机服务器 HTTPS 源；留空则关闭联机入口 |
| `ATLAS_CLOUD_SERVER_URL` | 云存档 / 排行榜服务 HTTPS 源；留空则使用浏览器本地存储 |
| `ATLAS_ACCOUNT_ISSUER` | OhMyGame 账号服务 HTTPS 源；留空则不提供账号登录 |
| `ATLAS_GAME_ID` | 覆盖默认游戏 ID |
| `ATLAS_DEPLOYMENT_ID` | 覆盖默认联机部署 ID |
| `ATLAS_ROOM_POLICY` | `invite-or-public`（默认）、`public`、`invite-only` 或 `drop-in` |

联机采用服务端权威房间 + 浏览器确定性 lockstep 规则，房间最多 6 人；断线席位保留 120 秒。公网部署必须使用 HTTPS，浏览器会拦截 HTTPS 页面连接 HTTP 服务。

## 发布建议

平台发布建议：

| 平台 | 适合场景 | 对外发布分支做法 |
|---|---|---|
| **OhMyGame** | 保留原生联机、账号与云存档 | 直接用 `npm run build`，由平台注册联机部署 |
| **itch.io** | 面向海外独立游戏玩家，HTML5 试玩 | 上传 `npm run build:public` 生成的 `dist/` 压缩包 |
| **GitHub Pages** | 免费演示页、作品集 | 构建命令 `npm run build:public`，输出目录 `dist` |
| **Cloudflare Pages / Netlify** | 自定义域名、CDN、预览部署 | 构建命令 `npm run build:public`，输出目录 `dist` |
| **TapTap（国内安卓 / PC）** | 国内独立游戏用户、后续正式版 | 用 Capacitor / Tauri 封装 `npm run build:public` 生成的 `dist/` |
| **Steam** | 桌面离线正式版 | 后续用 Tauri / Electron 封装，并接入 Steamworks |

## 操作与浏览器

- 桌面浏览器体验最佳（Chrome / Edge / Firefox / Safari 现代版本）。
- 支持鼠标与触屏操作；手机端按横屏设计，竖屏会提示旋转，小屏有专门布局。
- 首次进入游戏需要点击一次界面以解锁浏览器音频播放。
- 单人练习会自动保存对局进度到浏览器 `localStorage`，标题页可「继续调查」；终局或新调查会清除旧档。
- 标题页提供 16+ 适龄提示、健康游戏忠告与隐私说明入口。

## 目录结构

| 路径 | 内容 |
|---|---|
| `src/` | 游戏规则、界面、地图、音频与 OhMyGame SDK |
| `public/` | 运行时图片、音乐、音效、字体、图标与默认 `manifest.json` |
| `server/rules.ts` | 联机 lockstep 规则定义 |
| `design/build/`、`design/draft08/copy.json` | 运行时引用的卡牌/事件文案数据 |
| `tools/public-check.mjs` | 公开构建发布自检 |

## 许可与署名

- 游戏代码采用 [MIT License](LICENSE)。
- 第三方图标、字体、音效与音乐见 [CREDITS.md](CREDITS.md)，各自保留原许可；对外发布时请一并展示或链接该署名文件。
