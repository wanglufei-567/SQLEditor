import type { SqlDialect } from '../types';
import { createSqlParserSnapshot } from './parserSnapshot';
import { antlrSyntaxRule } from './rules/antlrSyntaxRule';
import { keywordSpellingRule } from './keywordSpelling';
import type { SqlLintIssue, SqlLintRule } from './sqlLintTypes';

const DEFAULT_LINT_RULES: readonly SqlLintRule[] = [keywordSpellingRule, antlrSyntaxRule];

const RULE_PRIORITY: Record<string, number> = {
  'keyword-spelling': 0,
  'syntax/antlr': 1,
};

export type LintSqlOptions = {
  rules?: readonly SqlLintRule[];
  keywordSpelling?: boolean;
};

export async function lintSql(
  sourceText: string,
  dialect: SqlDialect,
  options: LintSqlOptions = {},
): Promise<SqlLintIssue[]> {
  if (sourceText.trim().length === 0) {
    return [];
  }

  const snapshot = await createSqlParserSnapshot(sourceText, dialect);
  const context = {
    sourceText,
    dialect,
    parser: snapshot.parser,
    parserErrors: snapshot.parserErrors,
    tokens: snapshot.tokens,
  };

  const rules = resolveLintRules(options);
  const issues = rules.flatMap((rule) => rule.run(context));

  return normalizeSqlLintIssues(issues);
}

function resolveLintRules(options: LintSqlOptions): readonly SqlLintRule[] {
  if (options.rules) {
    return options.rules;
  }

  if (options.keywordSpelling === false) {
    return [antlrSyntaxRule];
  }

  return DEFAULT_LINT_RULES;
}

function normalizeSqlLintIssues(issues: readonly SqlLintIssue[]): SqlLintIssue[] {
  const issueByRange = new Map<string, SqlLintIssue>();

  for (const issue of issues) {
    const key = getIssueRangeKey(issue);
    const previous = issueByRange.get(key);

    if (!previous || getRulePriority(issue) < getRulePriority(previous)) {
      issueByRange.set(key, issue);
    }
  }

  return Array.from(issueByRange.values()).sort((left, right) => {
    if (left.startLine !== right.startLine) {
      return left.startLine - right.startLine;
    }

    if (left.startColumn !== right.startColumn) {
      return left.startColumn - right.startColumn;
    }

    return getRulePriority(left) - getRulePriority(right);
  });
}

function getIssueRangeKey(issue: SqlLintIssue): string {
  return [
    issue.startLine,
    issue.startColumn,
    issue.endLine,
    issue.endColumn,
  ].join(':');
}

function getRulePriority(issue: SqlLintIssue): number {
  return RULE_PRIORITY[issue.ruleId] ?? 100;
}
