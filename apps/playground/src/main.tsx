import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Copy, CopyCheck, WandSparkles } from 'lucide-react';
import { SQLEditor, type SqlDialect, type SqlEditorTheme } from 'react-sql-editor';
import 'react-sql-editor/style.css';
import './playground.css';

const initialSql = 'select id, name, revenue from users whaere status = "active" order by revenue desc;';
const initialKeywords = 'revenue,status';
const initialFields = 'id,name,revenue,status';

function PlaygroundApp() {
  const [dialect, setDialect] = React.useState<SqlDialect>('mysql');
  const [theme, setTheme] = React.useState<SqlEditorTheme>('dark');
  const [toolbar, setToolbar] = React.useState(true);
  const [lint, setLint] = React.useState(true);
  const [keywordCase, setKeywordCase] = React.useState<'upper' | 'lower' | 'preserve'>('upper');
  const [sql, setSql] = React.useState(initialSql);
  const [keywords] = React.useState(initialKeywords);
  const [fields] = React.useState(initialFields);
  const [clipboardStatus, setClipboardStatus] = React.useState('待复制');

  const handleDialectChange = (nextDialect: SqlDialect) => {
    setDialect(nextDialect);
  };

  const handleSqlChange = (nextSql: string) => {
    setSql(nextSql);
    setClipboardStatus('待复制');
  };

  const copySql = async () => {
    if (!navigator.clipboard) {
      setClipboardStatus('当前环境不支持自动复制');
      return;
    }

    try {
      await navigator.clipboard.writeText(sql);
      setClipboardStatus('已复制');
    } catch {
      setClipboardStatus('复制失败，请手动复制');
    }
  };

  return (
    <main className={`minimal-app minimal-app--${theme}`}>
      <header className="minimal-topbar">
        <div className="topbar-left">
          <div className="topbar-title">
            <h1>SQL 编辑器</h1>
            <p>展示 SQL 输入、格式化、语法检查、方言切换和字段高亮</p>
          </div>
        </div>

        <nav className="topbar-right" aria-label="页面操作">
          <label className="topbar-theme">
            主题
            <select value={theme} onChange={(event) => setTheme(event.target.value as SqlEditorTheme)}>
              <option value="dark">深色</option>
              <option value="light">浅色</option>
            </select>
          </label>
          <a
            className="nav-action"
            href="https://github.com"
            aria-label="打开 GitHub"
            target="_blank"
            rel="noreferrer"
          >
            <GitHubIcon />
            <span>GitHub</span>
          </a>
        </nav>
      </header>

      <section className="editor-stage" aria-label="SQL 编辑器工作台">
        <div className="editor-card">
          <div className="control-bar" aria-label="编辑器控制">
            <label>
              大小写
              <select value={keywordCase} onChange={(event) => setKeywordCase(event.target.value as typeof keywordCase)}>
                <option value="upper">大写</option>
                <option value="lower">小写</option>
                <option value="preserve">保持原样</option>
              </select>
            </label>
            <label className="switch">
              <input type="checkbox" checked={toolbar} onChange={(event) => setToolbar(event.target.checked)} />
              工具栏
            </label>
            <label className="switch">
              <input type="checkbox" checked={lint} onChange={(event) => setLint(event.target.checked)} />
              语法检查
            </label>
          </div>

          <SQLEditor
            value={sql}
            onChange={handleSqlChange}
            dialect={dialect}
            onDialectChange={handleDialectChange}
            theme={theme}
            toolbar={toolbar}
            lint={lint}
            height="100%"
            formatOptions={{ keywordCase, tabWidth: 2 }}
            formatIcon={<WandSparkles size={15} aria-hidden="true" />}
            toolbarActions={
              <button className="copy-button" type="button" onClick={() => void copySql()}>
                {clipboardStatus === '已复制' ? <CopyCheck size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                <span>{clipboardStatus === '已复制' ? '已复制' : '复制 SQL'}</span>
              </button>
            }
            highlight={{
              keywords: splitCsv(keywords),
              fields: splitCsv(fields),
            }}
            labels={{
              dialect: 'Dialect',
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
        </div>
      </section>
    </main>
  );
}

function splitCsv(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function GitHubIcon() {
  return (
    <svg className="github-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.92.58.1.79-.25.79-.56v-2.13c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.16 1.18A10.9 10.9 0 0 1 12 6.07c.98 0 1.96.13 2.88.39 2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.15c0 .31.21.67.8.56A11.52 11.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

const rootElement = document.getElementById('root') as PlaygroundRootElement;
rootElement.__reactSqlEditorRoot ??= createRoot(rootElement);
rootElement.__reactSqlEditorRoot.render(
  <React.StrictMode>
    <PlaygroundApp />
  </React.StrictMode>,
);

type PlaygroundRootElement = HTMLElement & {
  __reactSqlEditorRoot?: Root;
};
