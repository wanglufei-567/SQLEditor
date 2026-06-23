import type { Diagnostic } from '@codemirror/lint';
import type { ParseError } from 'dt-sql-parser';
import type { SqlDialect } from '../types';
import type { SqlParserAdapter, SqlToken } from './parserRegistry';

export type SqlLintRuleId = 'syntax/antlr' | 'keyword-spelling' | (string & {});

export type SqlLintSource = 'dt-sql-parser/antlr4' | 'react-sql-editor' | (string & {});

export type SqlLintIssue = ParseError & {
  dialect: SqlDialect;
  severity: Diagnostic['severity'];
  source: SqlLintSource;
  ruleId: SqlLintRuleId;
};

export type SqlLintContext = {
  sourceText: string;
  dialect: SqlDialect;
  parser: SqlParserAdapter;
  parserErrors: readonly ParseError[];
  tokens: readonly SqlToken[];
};

export type SqlLintRule = {
  id: SqlLintRuleId;
  source: SqlLintSource;
  run(context: SqlLintContext): SqlLintIssue[];
};

type CreateSqlLintIssueOptions = {
  dialect: SqlDialect;
  source: SqlLintSource;
  ruleId: SqlLintRuleId;
  severity?: Diagnostic['severity'];
};

export function createSqlLintIssue(
  error: ParseError,
  options: CreateSqlLintIssueOptions,
): SqlLintIssue {
  return {
    ...error,
    dialect: options.dialect,
    severity: options.severity ?? 'error',
    source: options.source,
    ruleId: options.ruleId,
  };
}
