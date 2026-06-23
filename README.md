## React SQL Editor Monorepo

这是一个基于 **pnpm workspace** 管理的 **React SQL Editor** 组件库工程

工程目标是提供一个可发布的 **React** **SQL** 编辑器组件包，并通过 `apps/playground` 提供产品级 **SQL Workbench Demo**

在线 Demo：[https://wanglufei-567.github.io/SQLEditor/](https://wanglufei-567.github.io/SQLEditor/)

## 一、产品定位

`react-sql-editor` 面向需要在 **React** 应用中嵌入 **SQL** 编辑体验的开发者

它聚焦以下能力：

- 基于 **CodeMirror 6** 的编辑器内核
- `mysql` / `postgresql` / `hive` / `spark` / `trino` / `generic` 方言切换
- **SQL** 格式化
- 基于 **dt-sql-parser** / **ANTLR4** parser 的结构化语法检查和错误数量反馈
- 自定义关键字高亮和字段标记
- 浅色 / 深色编辑器主题
- 可发布到 **npm** 的组件包结构

它不是数据库客户端，不负责数据库连接、查询执行、账号系统或云端保存

## 二、工程结构

```text
.
├── apps
│   └── playground
│       └── React SQL Editor 产品级演示应用
├── packages
│   └── react-sql-editor
│       └── 可发布到 npm 的组件包
├── pnpm-workspace.yaml
└── package.json
```

## 三、核心命令

```bash
pnpm install
pnpm dev
pnpm test
pnpm typecheck
pnpm build
pnpm build:demo
```

## 四、Workspace 边界

- `packages/react-sql-editor` 是后续 **npm** 发布对象
- `apps/playground` 只负责本地演示、产品展示和集成验证
- 根目录只负责 workspace 编排，不承载组件源码和 Demo 源码
- Demo 通过 `react-sql-editor: workspace:*` 消费组件包
- `dist` 和 `apps/playground/dist` 是构建产物，不作为手写源码维护

## 五、验证门槛

发布或展示前至少运行：

```bash
pnpm test
pnpm typecheck
pnpm build
pnpm build:demo
```

本地产品体验检查：

```bash
pnpm dev
```

打开 **Vite** 本地地址后，检查方言切换、格式化、语法检查开关、主题切换、复制反馈和响应式布局

## 六、发布路径

后续发布 **npm** 包时，在组件包 workspace 内执行发布流程：

```bash
pnpm --filter react-sql-editor build
pnpm --filter react-sql-editor publish
```

发布前应确认 `packages/react-sql-editor/README.md`、`LICENSE`、`dist` 和 `package.json` 的 `exports` 字段完整

## 七、GitHub Pages

`main` 分支推送后会通过 **GitHub Actions** 自动构建 `apps/playground`，并将 `apps/playground/dist` 部署为仓库主页

手动触发路径：

```bash
gh workflow run "Deploy Playground"
```
