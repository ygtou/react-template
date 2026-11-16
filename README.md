# React 模板

基于 Vite + React + TypeScript 的 SPA 起步模板，使用 [React Router](https://reactrouter.com/) 数据模式、Tailwind CSS、Zustand 和 Axios。

## 环境要求

- Node.js `^20.19.0 || >=22.12.0`（Vite 8）
- [pnpm](https://pnpm.io/) 10
- 运行 `pnpm test` 需要 Node.js `>=22.12`（Vitest 5）

## 快速开始

```bash
pnpm install
cp .env.example .env
pnpm dev
```

应用运行在 http://localhost:3001。

## 脚本

| 脚本 | 说明 |
| --- | --- |
| `pnpm dev` | 启动 Vite 开发服务器，端口 3001 |
| `pnpm build` | 生产构建 |
| `pnpm preview` | 预览生产构建 |
| `pnpm test` | 运行 Vitest |
| `pnpm typecheck` | 使用 `tsc -b` 做类型检查 |
| `pnpm lint` | 使用 ESLint 检查 |
| `pnpm lint:fix` | 使用 ESLint 检查并自动修复 |

## 环境变量

将 `.env.example` 复制为 `.env`。变量都以 Vite 前缀命名，不含密钥：

- `VITE_APP_TITLE` — 文档标题辅助变量
- `VITE_BASE_URL` — 后端地址；开发服务器会把 `/api` 代理到该地址
- `VITE_LOGIN_URL` — 请求封装使用的登录路由
- `VITE_TOKEN_KEY` — 存放登录 token 的 `sessionStorage` 键名

## 路由

本项目在 Vite SPA 中使用 React Router 数据 API（`createBrowserRouter` + `RouterProvider`）。路由对象写在 `src/router/routes.tsx`；页面模块在 `src/pages`，不是基于文件的路由。

```tsx
import { Link } from 'react-router'

<Link to="/login">Login</Link>
```

鉴权跳转在路由 loader 中完成。根布局和错误边界在 `src/router/RootLayout.tsx`。

## 样式

本项目使用 [Tailwind CSS](https://tailwindcss.com/) v4（`src/styles/tailwind.css`）。

若要移除 Tailwind：

1. 从 `src/styles/styles.css` 中去掉 Tailwind 的导入
2. 从 `vite.config.ts` 中移除 `tailwindcss()`
3. 卸载 `@tailwindcss/vite`、`tailwindcss` 及相关插件

## 测试

[Vitest](https://vitest.dev/) 的配置在 `vite.config.ts`。测试文件放在源码旁边（`*.test.ts`），运行 `pnpm test`。鉴权守卫测试会挂载带 `RouterProvider` 的 `createMemoryRouter`。

## 了解更多

- [Vite](https://vite.dev/)
- [React Router](https://reactrouter.com/)
- [Tailwind CSS](https://tailwindcss.com/)
