# AIDBA 官网（开源落地页）

基于 **Vite + React + TypeScript** 的静态介绍站，导航与信息结构参考 [Clawith](https://www.clawith.ai/)（Features / Architecture / Tech Stack / Quick Start / GitHub），内容来自本仓库 README。

## 语言 / Language

- **默认 English。** 顶栏 **EN | 中文** 切换，偏好存入 `localStorage`（键：`aidba-website-locale`）。
- **English by default.** Use **EN | 中文** in the header; preference is persisted in `localStorage` (`aidba-website-locale`).

## 开发

```bash
cd website
npm install
npm run dev
```

默认开发端口：`http://localhost:3010`

## 构建

```bash
npm run build
```

产物在 `website/dist/`，可部署到 GitHub Pages、Nginx、对象存储静态站点等。

## 配置

编辑 [`src/config.ts`](src/config.ts) 中的 `REPO_URL`，改为你的真实 GitHub（或 Gitee）仓库地址。

## 与主项目关系

- **独立依赖**：不共用 `app/ui` 的 node_modules，避免与主应用锁文件冲突。
- **许可证**：与主项目一致（GPL-3.0），页脚已标注。
