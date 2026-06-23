import type { Diagnostic } from '@codemirror/lint';

export type SqlDialect =
  | 'mysql'
  | 'postgresql'
  | 'hive'
  | 'spark'
  | 'trino'
  | 'generic';

export type SqlEditorTheme = 'light' | 'dark';

export type SqlDiagnostic = Diagnostic & {
  dialect?: SqlDialect;
  ruleId?: string;
};

export type SqlFormatOptions = {
  dialect: SqlDialect;
  keywordCase?: 'upper' | 'lower' | 'preserve';
  tabWidth?: number;
};

export type SqlHighlightOptions = {
  keywords?: string[];
  fields?: string[];
};
