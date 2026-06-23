import './styles.css';

export { SQLEditor } from './SQLEditor';
export type { SQLEditorLabels, SQLEditorProps } from './SQLEditor';
export { SUPPORTED_DIALECTS, getDialectConfig } from './dialects/dialects';
export type { DialectConfig } from './dialects/dialects';
export { formatSql } from './format/formatSql';
export { createKeywordHighlightExtension, createFieldHighlightExtension } from './extensions/highlightExtensions';
export { createSqlLinter } from './lint/createSqlLinter';
export type { CreateSqlLinterOptions } from './lint/createSqlLinter';
export { collectSqlDiagnostics, lintSql } from './lint/sqlDiagnostics';
export type { LintSqlOptions, SqlLintIssue, SqlLintRule } from './lint/sqlDiagnostics';
export type {
  SqlDialect,
  SqlDiagnostic,
  SqlEditorTheme,
  SqlFormatOptions,
  SqlHighlightOptions,
} from './types';
