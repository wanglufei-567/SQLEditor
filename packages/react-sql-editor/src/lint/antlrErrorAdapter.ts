import type { SqlDiagnostic } from '../types';
import type { SqlLintIssue } from './sqlLintTypes';

export function sqlLintIssuesToDiagnostics(
  source: string,
  issues: readonly SqlLintIssue[],
): SqlDiagnostic[] {
  const lineStarts = getLineStarts(source);

  return issues.map((issue) => {
    const rawFrom = positionToOffset(lineStarts, issue.startLine, issue.startColumn);
    const from = Math.min(rawFrom, Math.max(0, source.length - 1));
    const end = positionToOffset(lineStarts, issue.endLine, issue.endColumn);
    const to = Math.min(source.length, Math.max(end, from + 1));

    return {
      from,
      to,
      severity: issue.severity,
      message: formatLintIssueMessage(issue),
      dialect: issue.dialect,
      source: issue.source,
      ruleId: issue.ruleId,
    };
  });
}

function formatLintIssueMessage(issue: SqlLintIssue): string {
  if (issue.ruleId === 'syntax/antlr') {
    return `SQL 语法错误：${issue.message}`;
  }

  return issue.message;
}

function getLineStarts(source: string): number[] {
  const starts = [0];
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] === '\n') {
      starts.push(index + 1);
    }
  }
  return starts;
}

function positionToOffset(lineStarts: number[], line: number, column: number): number {
  const lineStart = lineStarts[Math.max(0, line - 1)] ?? 0;
  return lineStart + Math.max(0, column - 1);
}
