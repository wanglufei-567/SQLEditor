import type { Extension } from '@codemirror/state';
import { linter } from '@codemirror/lint';
import type { SqlDialect } from '../types';
import { collectSqlDiagnostics } from './sqlDiagnostics';
import type { LintSqlOptions } from './sqlLintEngine';

export type CreateSqlLinterOptions = LintSqlOptions & {
  dialect: SqlDialect;
};

export function createSqlLinter(options: CreateSqlLinterOptions): Extension {
  return linter((view) => collectSqlDiagnostics(view.state.doc.toString(), options.dialect, options), {
    delay: 250,
  });
}
