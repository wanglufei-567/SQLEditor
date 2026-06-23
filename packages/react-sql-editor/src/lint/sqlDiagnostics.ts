import type { SqlDiagnostic, SqlDialect } from '../types';
import { sqlLintIssuesToDiagnostics } from './antlrErrorAdapter';
import { lintSql, type LintSqlOptions } from './sqlLintEngine';

export { lintSql } from './sqlLintEngine';
export type { LintSqlOptions } from './sqlLintEngine';
export type { SqlLintIssue, SqlLintRule } from './sqlLintTypes';

export async function collectSqlDiagnostics(
  source: string,
  dialect: SqlDialect,
  options?: LintSqlOptions,
): Promise<SqlDiagnostic[]> {
  return sqlLintIssuesToDiagnostics(source, await lintSql(source, dialect, options));
}
