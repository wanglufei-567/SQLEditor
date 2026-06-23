## React SQL Editor

**React SQL Editor** 是一个直接基于 **CodeMirror 6** 构建的 **SQL** 聚焦型 **React** 组件包

它不依赖 `@uiw/react-codemirror`，只复用 **CodeMirror 6** 的 `EditorState`、`EditorView` 和 extension 生态

## 一、定位

这个包适合需要在业务系统、内部工具、数据产品或低代码平台中嵌入 **SQL** 编辑体验的 **React** 项目

核心能力：

- 直接集成 **CodeMirror 6** `EditorState` / `EditorView`
- 支持 `mysql`、`postgresql`、`hive`、`spark`、`trino`、`generic` 方言切换
- 基于 `sql-formatter` 提供 **SQL** 格式化
- 基于 **CodeMirror Decoration** 提供自定义关键字高亮
- 基于 **CodeMirror Decoration** 提供字段背景标记
- 基于 **dt-sql-parser** / **ANTLR4** parser 的 lint pipeline 提供 **SQL** 诊断
- 内置工具栏、状态栏、浅色主题和深色主题
- 导出 formatter、linter 和 highlight extension 工具函数

## 二、Install

```bash
pnpm add react-sql-editor
```

也可以使用 **npm**：

```bash
npm install react-sql-editor
```

## 三、Basic Usage

```tsx
import { SQLEditor } from 'react-sql-editor';
import 'react-sql-editor/style.css';

export function Demo() {
  return (
    <SQLEditor
      defaultValue="select id, email from users where id = 1"
      dialect="postgresql"
      highlight={{
        keywords: ['email'],
        fields: ['id', 'email'],
      }}
    />
  );
}
```

## 四、Controlled Usage

```tsx
import { useState } from 'react';
import { SQLEditor, type SqlDialect } from 'react-sql-editor';
import 'react-sql-editor/style.css';

export function ControlledEditor() {
  const [value, setValue] = useState('select * from users');
  const [dialect, setDialect] = useState<SqlDialect>('mysql');

  return (
    <SQLEditor
      value={value}
      onChange={setValue}
      dialect={dialect}
      onDialectChange={setDialect}
      formatOptions={{ keywordCase: 'upper', tabWidth: 2 }}
      theme="light"
    />
  );
}
```

## 五、Labels And Localization

`labels` 用于覆盖工具栏和状态栏文案，适合中文产品或多语言应用

```tsx
<SQLEditor
  defaultValue="select * from users"
  labels={{
    dialect: '方言',
    format: '格式化',
    formatAriaLabel: '格式化 SQL',
    ready: '无错误',
    lintDisabled: '语法检查已关闭',
    formatted: '已格式化',
    formatUnchanged: '格式未变化',
    lines: (count) => `${count} 行`,
    errorCount: (count) => `${count} 个错误`,
  }}
/>
```

## 六、Utility API

```ts
import {
  createFieldHighlightExtension,
  createKeywordHighlightExtension,
  createSqlLinter,
  formatSql,
  lintSql,
} from 'react-sql-editor';

const formatted = formatSql('select * from users', {
  dialect: 'mysql',
  keywordCase: 'upper',
});

const issues = await lintSql('selecst id from users whaere status = 1', 'mysql');
const parserOnlyIssues = await lintSql('selehct id from users', 'mysql', {
  keywordSpelling: false,
});
const linter = createSqlLinter({ dialect: 'mysql' });
const keywordHighlight = createKeywordHighlightExtension({ keywords: ['revenue'] });
const fieldHighlight = createFieldHighlightExtension({ fields: ['user_id'] });
```

## 七、Lint Architecture

`react-sql-editor` 的 lint 能力以 **dt-sql-parser** 为 parser 内核，**dt-sql-parser** 自身基于 **ANTLR4** 生成的 parser、visitor 和 listener 构建

当前 lint pipeline 分为三层：

- Parser registry：按 dialect 懒加载 `mysql`、`postgresql`、`hive`、`spark`、`trino`、`generic` 对应的 **dt-sql-parser** parser
- Rule pipeline：默认把 **ANTLR4** 语法错误和关键字拼写错误转换成结构化 `SqlLintIssue`
- CodeMirror adapter：把 `SqlLintIssue` 转换成 **CodeMirror lint** `Diagnostic`

`lintSql()` 异步返回结构化 lint 结果，包含 `source`、`ruleId`、`dialect`、位置和严重级别；`collectSqlDiagnostics()` 面向 **CodeMirror** 使用

默认 lint 会同时展示 **dt-sql-parser** 的 parser 语法诊断和关键字拼写增强诊断，避免同一条语句中 parser 在第一个 fatal error 后只暴露单点错误；如果只需要 parser 原始诊断，可以传入 `{ keywordSpelling: false }`

当前内核覆盖已暴露 dialect 的 parser 级语法诊断，不连接数据库，不做表结构存在性、字段类型、权限、执行计划等数据库语义检查

## 八、Dialect Coverage

| Dialect | Parser lint | Formatter |
| --- | --- | --- |
| `mysql` | **dt-sql-parser** `MySQL` | **sql-formatter** `mysql` |
| `postgresql` | **dt-sql-parser** `PostgreSQL` | **sql-formatter** `postgresql` |
| `hive` | **dt-sql-parser** `HiveSQL` | **sql-formatter** `hive` |
| `spark` | **dt-sql-parser** `SparkSQL` | **sql-formatter** `spark` |
| `trino` | **dt-sql-parser** `TrinoSQL` | **sql-formatter** `trino` |
| `generic` | **dt-sql-parser** `GenericSQL` | **sql-formatter** `sql` |

`flink` 和 `impala` 暂不暴露为可选 dialect，因为当前虽然 **dt-sql-parser** 有 parser，但 **sql-formatter** 没有原生 formatter，无法满足“同一 dialect 同时支持 format 和 lint”的产品边界

## 九、Public Props

| Prop | Type | Description |
| --- | --- | --- |
| `value` | `string` | Controlled SQL value |
| `defaultValue` | `string` | Initial SQL value for uncontrolled usage |
| `onChange` | `(value: string) => void` | SQL change callback |
| `dialect` | `SqlDialect` | `mysql`、`postgresql`、`hive`、`spark`、`trino`、`generic` |
| `onDialectChange` | `(dialect: SqlDialect) => void` | Dialect change callback |
| `height` | `string \| number` | Editor height |
| `theme` | `"light" \| "dark"` | Built-in editor theme |
| `toolbar` | `boolean` | Show or hide the default toolbar |
| `formatOptions` | `object` | Keyword case and tab width |
| `highlight` | `object` | Custom keyword and field highlight config |
| `lint` | `boolean` | Enable or disable SQL diagnostics |
| `lintOptions` | `object` | Optional lint rule controls, such as disabling keyword spelling diagnostics |
| `className` | `string` | Custom class on the root element |
| `ariaLabel` | `string` | Accessible label for the editor surface |
| `formatIcon` | `ReactNode` | Optional icon shown before the format button label |
| `toolbarActions` | `ReactNode` | Optional extra actions rendered in the built-in toolbar |
| `labels` | `Partial<SQLEditorLabels>` | Override dialect, format, ready, lint disabled, formatted, unchanged, line count, and error count copy |

## 十、Scope

v1 包含：

- **SQL** 编辑
- `mysql` / `postgresql` / `hive` / `spark` / `trino` / `generic` 方言切换
- 格式化
- 基于 **dt-sql-parser** / **ANTLR4** parser 的结构化语法检查
- 默认关键字拼写增强诊断
- 关键字高亮
- 字段标记
- 浅色 / 深色主题
- labels 本地化

v1 不包含：

- 数据库连接
- **SQL** 执行
- 表结构自动补全
- 非 **SQL** 语言支持
- 公开 parser 注入
- 未同时具备 format 和 lint 支持的 dialect
- 数据库 schema 级语义校验
- 云端保存

## 十一、Development

```bash
pnpm install
pnpm --filter react-sql-editor test
pnpm --filter react-sql-editor typecheck
pnpm --filter react-sql-editor build
```
